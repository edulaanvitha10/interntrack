import express from "express";
import Internship from "../models/Internship.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Add Internship
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { company, role, location, applicationDate, status, notes } = req.body;

    if (!company || !role) {
      return res.status(400).json({
        success: false,
        message: "Company and role are required"
      });
    }

    const internship = new Internship({
      userId: req.user.userId,
      company,
      role,
      location,
      applicationDate,
      status,
      notes
    });

    await internship.save();

    res.status(201).json({
      success: true,
      message: "Internship added successfully",
      internship
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to add internship"
    });
  }
});

// Get All Internships
router.get("/", authMiddleware, async (req, res) => {
  try {
    const internships = await Internship.find({
      userId: req.user.userId
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: internships.length,
      internships
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch internships"
    });
  }
});

// Update Internship
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const internship = await Internship.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.userId
      },
      req.body,
      {
        new: true,
        runValidators: true
      }
    );

    if (!internship) {
      return res.status(404).json({
        success: false,
        message: "Internship not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Internship updated successfully",
      internship
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update internship"
    });
  }
});
// Delete Internship
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const internship = await Internship.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId
    });

    if (!internship) {
      return res.status(404).json({
        success: false,
        message: "Internship not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Internship deleted successfully"
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete internship"
    });
  }
});

export default router;