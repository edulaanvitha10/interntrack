import express from "express";
import Application from "../models/Application.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Protect all application routes
router.use(authMiddleware);

// GET - Dashboard Analytics Summary (Phase 3 ready, uses real user data)
router.get("/analytics/summary", async (req, res) => {
  try {
    const applications = await Application.find({
      userId: req.user.userId
    }).sort({ updatedAt: -1 });

    const total = applications.length;

    const statusCounts = {
      Applied: 0,
      "Under Review": 0,
      Shortlisted: 0,
      "Interview Scheduled": 0,
      Interview: 0,
      Selected: 0,
      Rejected: 0,
      Withdrawn: 0
    };

    const monthlyMap = {};
    const now = new Date();
    const upcomingDeadlines = [];
    const recentActivity = [];

    applications.forEach((app) => {
      if (statusCounts[app.status] !== undefined) {
        statusCounts[app.status] += 1;
      }

      const d = app.appliedDate ? new Date(app.appliedDate) : new Date(app.createdAt);
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      monthlyMap[monthKey] = (monthlyMap[monthKey] || 0) + 1;

      if (app.deadline && new Date(app.deadline) >= now) {
        upcomingDeadlines.push({
          _id: app._id,
          company: app.company,
          role: app.role,
          status: app.status,
          deadline: app.deadline,
          interviewDate: app.interviewDate,
          reminderNote: app.reminderNote
        });
      }

      if (Array.isArray(app.statusHistory) && app.statusHistory.length > 0) {
        app.statusHistory.forEach((entry) => {
          recentActivity.push({
            applicationId: app._id,
            company: app.company,
            role: app.role,
            status: entry.status,
            changedAt: entry.changedAt,
            note: entry.note
          });
        });
      } else {
        recentActivity.push({
          applicationId: app._id,
          company: app.company,
          role: app.role,
          status: app.status,
          changedAt: app.updatedAt || app.createdAt,
          note: ""
        });
      }
    });

    const interviews =
      statusCounts["Interview Scheduled"] + statusCounts.Interview;
    const shortlisted = statusCounts.Shortlisted;
    const selected = statusCounts.Selected;
    const rejected = statusCounts.Rejected;

    const interviewConversionRate =
      total > 0 ? Number(((interviews / total) * 100).toFixed(1)) : 0;
    const selectionConversionRate =
      total > 0 ? Number(((selected / total) * 100).toFixed(1)) : 0;

    const monthlyApplications = Object.entries(monthlyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, count]) => ({ month, count }));

    upcomingDeadlines.sort(
      (a, b) => new Date(a.deadline) - new Date(b.deadline)
    );

    recentActivity.sort(
      (a, b) => new Date(b.changedAt) - new Date(a.changedAt)
    );

    res.status(200).json({
      total,
      shortlisted,
      interviews,
      selected,
      rejected,
      statusCounts,
      interviewConversionRate,
      selectionConversionRate,
      monthlyApplications,
      upcomingDeadlines: upcomingDeadlines.slice(0, 10),
      recentActivity: recentActivity.slice(0, 15)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET - Fetch logged-in user's applications (with search, filter, sort)
router.get("/", async (req, res) => {
  try {
    const { search = "", status = "", sort = "latest" } = req.query;

    const filter = { userId: req.user.userId };

    if (search.trim()) {
      const s = search.trim();
      filter.$or = [
        { company: { $regex: s, $options: "i" } },
        { role: { $regex: s, $options: "i" } },
        { location: { $regex: s, $options: "i" } },
        { notes: { $regex: s, $options: "i" } }
      ];
    }

    if (status.trim() && status.trim().toLowerCase() !== "all") {
      filter.status = status.trim();
    }

    const sortOptions = {
      latest: { appliedDate: -1, createdAt: -1 },
      oldest: { appliedDate: 1, createdAt: 1 },
      company: { company: 1 },
      status: { status: 1 },
      deadline: { deadline: 1 }
    };

    const applications = await Application.find(filter).sort(
      sortOptions[sort] || sortOptions.latest
    );

    res.status(200).json(applications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST - Add a new application
router.post("/", async (req, res) => {
  try {
    const {
      company,
      role,
      location,
      status = "Applied",
      appliedDate,
      interviewDate,
      deadline,
      reminderNote,
      jobLink,
      notes
    } = req.body;

    const application = await Application.create({
      userId: req.user.userId,
      company,
      role,
      location,
      status,
      appliedDate,
      interviewDate: interviewDate || null,
      deadline: deadline || null,
      reminderNote: reminderNote || "",
      jobLink,
      notes,
      statusHistory: [
        {
          status,
          changedAt: appliedDate ? new Date(appliedDate) : new Date(),
          note: "Application created"
        }
      ]
    });

    res.status(201).json(application);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT - Update an application (auto-tracks statusHistory)
router.put("/:id", async (req, res) => {
  try {
    const existing = await Application.findOne({
      _id: req.params.id,
      userId: req.user.userId
    });

    if (!existing) {
      return res.status(404).json({
        message: "Application not found"
      });
    }

    const allowedFields = [
      "company",
      "role",
      "location",
      "status",
      "appliedDate",
      "interviewDate",
      "deadline",
      "reminderNote",
      "jobLink",
      "notes"
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        existing[field] = req.body[field];
      }
    });

    if (req.body.status && req.body.status !== existing.status) {
      existing.statusHistory.push({
        status: req.body.status,
        changedAt: new Date(),
        note: req.body.statusNote || ""
      });
    }

    const application = await existing.save();

    res.json(application);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE - Delete an application
router.delete("/:id", async (req, res) => {
  try {
    const application = await Application.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId
    });

    if (!application) {
      return res.status(404).json({
        message: "Application not found"
      });
    }

    res.json({
      message: "Application deleted successfully"
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

export default router;