import express from "express";
import Application from "../models/Application.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Protect all application routes
router.use(authMiddleware);

// GET - Fetch logged-in user's applications
router.get("/", async (req, res) => {
  try {
    const applications = await Application.find({
      userId: req.user.userId
    }).sort({ createdAt: -1 });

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
      status,
      appliedDate,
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
      jobLink,
      notes
    });

    res.status(201).json(application);

  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT - Update an application
router.put("/:id", async (req, res) => {
  try {
    const allowedFields = [
      "company",
      "role",
      "location",
      "status",
      "appliedDate",
      "jobLink",
      "notes"
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const application = await Application.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.userId
      },
      updates,
      {
        new: true,
        runValidators: true
      }
    );

    if (!application) {
      return res.status(404).json({
        message: "Application not found"
      });
    }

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