import express from "express";
import Opportunity from "../models/Opportunity.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// 1. GET all saved opportunities with search and filters
router.get("/", authMiddleware, async (req, res) => {
  try {
    const { search, location, domain, workMode } = req.query;

    const filter = {};

    if (search) {
      filter.$or = [
        { company: { $regex: search, $options: "i" } },
        { role: { $regex: search, $options: "i" } }
      ];
    }

    if (location) {
      filter.location = { $regex: location, $options: "i" };
    }

    if (domain) {
      filter.domain = domain;
    }

    if (workMode) {
      filter.workMode = workMode;
    }

    const opportunities = await Opportunity.find(filter)
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: opportunities.length,
      opportunities
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch opportunities"
    });
  }
});


// 2. GET live internship opportunities (with local Opportunity fallback)
router.get("/live", authMiddleware, async (req, res) => {
  const { search = "", location = "", page = 1 } = req.query;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(
      "https://mcp.youth4work.com/api/v1/public/tools/search_jobs",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          query: search,
          city: location,
          type: "internship",
          page: Number(page)
        }),
        signal: controller.signal
      }
    );

    clearTimeout(timeoutId);

    const data = await response.json();

    if (response.ok && Array.isArray(data.results) && data.results.length > 0) {
      return res.status(200).json({
        success: true,
        source: "live",
        opportunities: data.results,
        hasMore: Boolean(data.hasMore)
      });
    }
  } catch (error) {
    console.error("Live internship fetch fallback triggered:", error.message);
  }

  // Fallback to local Opportunity collection if external API fails or returns empty
  try {
    const filter = {};
    if (search.trim()) {
      filter.$or = [
        { company: { $regex: search.trim(), $options: "i" } },
        { role: { $regex: search.trim(), $options: "i" } },
        { domain: { $regex: search.trim(), $options: "i" } }
      ];
    }
    if (location.trim()) {
      filter.location = { $regex: location.trim(), $options: "i" };
    }

    const localOpportunities = await Opportunity.find(filter).sort({ createdAt: -1 });

    const normalized = localOpportunities.map((item) => ({
      id: item.externalId || String(item._id),
      company: item.company,
      title: item.role,
      city: item.location,
      type: `${item.workMode || "Remote"} Internship`,
      skills: item.domain || "",
      posted: item.createdAt ? new Date(item.createdAt).toLocaleDateString() : "Recent",
      url: item.applyLink || "",
      description: item.description || "",
      stipend: item.stipend || "Not disclosed"
    }));

    return res.status(200).json({
      success: true,
      source: "local",
      opportunities: normalized,
      hasMore: false
    });
  } catch (fallbackError) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch live internships"
    });
  }
});


// 3. GET one opportunity by ID
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const opportunity = await Opportunity.findById(req.params.id);

    if (!opportunity) {
      return res.status(404).json({
        success: false,
        message: "Opportunity not found"
      });
    }

    res.status(200).json({
      success: true,
      opportunity
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch opportunity"
    });
  }
});


// 4. ADD a new opportunity
router.post("/", authMiddleware, async (req, res) => {
  try {
    const opportunity = await Opportunity.create(req.body);

    res.status(201).json({
      success: true,
      opportunity
    });

  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

export default router;