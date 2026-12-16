import express from "express";
import SavedInternship from "../models/SavedInternship.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Save an internship
router.post("/", authMiddleware, async (req, res) => {
  try {
    const {
      opportunityId,
      company,
      role,
      location,
      jobLink,
      skills
    } = req.body;

    if (!opportunityId || !company || !role) {
      return res.status(400).json({
        success: false,
        message: "Required internship details are missing"
      });
    }

    const saved = await SavedInternship.create({
      user: req.user.userId,
      opportunityId,
      company,
      role,
      location,
      jobLink,
      skills
    });

    res.status(201).json({
      success: true,
      message: "Internship saved successfully",
      saved
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Internship is already saved"
      });
    }

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Get saved internships
router.get("/", authMiddleware, async (req, res) => {
  try {
    const saved = await SavedInternship.find({
      user: req.user.userId
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      saved
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Remove a saved internship
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const deleted = await SavedInternship.findOneAndDelete({
      _id: req.params.id,
      user: req.user.userId
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Saved internship not found"
      });
    }

    res.json({
      success: true,
      message: "Internship removed from saved list"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

export default router;