import express from "express";
import Opportunity from "../models/Opportunity.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Helper to normalize workMode matching (handles "Onsite" vs "On-site")
const normalizeMode = (value = "") =>
  String(value).toLowerCase().replace(/[^a-z]/g, "");

// Helper to match an item against combined filters
const matchesFilters = (item, { company, role, keywords, domain, workMode }) => {
  const companyText = String(item.company || "").toLowerCase();
  const roleText = String(item.title || item.role || "").toLowerCase();
  const domainText = String(item.domain || item.skills || "").toLowerCase();
  const descText = String(item.description || "").toLowerCase();
  const typeText = String(item.type || item.workMode || "").toLowerCase();
  const eligibilityText = String(item.eligibility || "").toLowerCase();

  if (company && !companyText.includes(company.toLowerCase())) {
    return false;
  }

  if (role && !roleText.includes(role.toLowerCase())) {
    return false;
  }

  if (keywords) {
    const terms = keywords
      .toLowerCase()
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const haystack = `${companyText} ${roleText} ${domainText} ${descText} ${eligibilityText}`;
    if (terms.length > 0 && !terms.some((term) => haystack.includes(term))) {
      return false;
    }
  }

  if (domain && domain.toLowerCase() !== "all") {
    const d = domain.toLowerCase();
    if (!domainText.includes(d) && !roleText.includes(d) && !descText.includes(d)) {
      return false;
    }
  }

  if (workMode && workMode.toLowerCase() !== "all") {
    const targetMode = normalizeMode(workMode);
    const itemMode = normalizeMode(typeText);
    const itemLoc = normalizeMode(item.city || item.location || "");
    if (!itemMode.includes(targetMode) && !itemLoc.includes(targetMode)) {
      return false;
    }
  }

  return true;
};

// 1. GET all saved opportunities with combined search, filters, and sorting
router.get("/", authMiddleware, async (req, res) => {
  try {
    const {
      search = "",
      company = "",
      role = "",
      keywords = "",
      location = "",
      domain = "",
      workMode = "",
      sort = "latest"
    } = req.query;

    const filter = {};
    const andConditions = [];

    if (search.trim()) {
      const s = search.trim();
      andConditions.push({
        $or: [
          { company: { $regex: s, $options: "i" } },
          { role: { $regex: s, $options: "i" } },
          { domain: { $regex: s, $options: "i" } },
          { description: { $regex: s, $options: "i" } },
          { eligibility: { $regex: s, $options: "i" } }
        ]
      });
    }

    if (company.trim()) {
      andConditions.push({ company: { $regex: company.trim(), $options: "i" } });
    }

    if (role.trim()) {
      andConditions.push({ role: { $regex: role.trim(), $options: "i" } });
    }

    if (keywords.trim()) {
      const terms = keywords
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      if (terms.length > 0) {
        andConditions.push({
          $or: terms.flatMap((term) => [
            { company: { $regex: term, $options: "i" } },
            { role: { $regex: term, $options: "i" } },
            { domain: { $regex: term, $options: "i" } },
            { description: { $regex: term, $options: "i" } },
            { eligibility: { $regex: term, $options: "i" } }
          ])
        });
      }
    }

    if (location.trim()) {
      andConditions.push({ location: { $regex: location.trim(), $options: "i" } });
    }

    if (domain.trim() && domain.trim().toLowerCase() !== "all") {
      andConditions.push({ domain: { $regex: domain.trim(), $options: "i" } });
    }

    if (workMode.trim() && workMode.trim().toLowerCase() !== "all") {
      const modeRegex =
        normalizeMode(workMode) === "onsite" ? /on-?site/i : new RegExp(workMode.trim(), "i");
      andConditions.push({ workMode: { $regex: modeRegex } });
    }

    if (andConditions.length > 0) {
      filter.$and = andConditions;
    }

    const sortOption =
      sort === "oldest"
        ? { createdAt: 1 }
        : sort === "company"
          ? { company: 1 }
          : { createdAt: -1 };

    const opportunities = await Opportunity.find(filter).sort(sortOption);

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

// 2. GET live internship opportunities (preserves Youth4work + local Opportunity fallback)
router.get("/live", authMiddleware, async (req, res) => {
  const {
    search = "",
    company = "",
    role = "",
    keywords = "",
    location = "",
    domain = "",
    workMode = "",
    sort = "relevance",
    page = 1
  } = req.query;

  const combinedQuery = [search, company, role, keywords, domain]
    .map((v) => String(v || "").trim())
    .filter(Boolean)
    .join(" ");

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
          query: combinedQuery,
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
      let filtered = data.results.filter((item) =>
        matchesFilters(item, {
          company: company.trim(),
          role: role.trim(),
          keywords: keywords.trim(),
          domain: domain.trim(),
          workMode: workMode.trim()
        })
      );

      if (sort === "latest") {
        filtered = [...filtered].sort(
          (a, b) => new Date(b.posted || 0) - new Date(a.posted || 0)
        );
      } else if (sort === "company") {
        filtered = [...filtered].sort((a, b) =>
          String(a.company || "").localeCompare(String(b.company || ""))
        );
      }

      return res.status(200).json({
        success: true,
        source: "live",
        count: filtered.length,
        opportunities: filtered,
        hasMore: Boolean(data.hasMore)
      });
    }
  } catch (error) {
    console.error("Live internship fetch fallback triggered:", error.message);
  }

  // Fallback to local Opportunity collection if external API fails or returns empty
  try {
    const filter = {};
    const andConditions = [];

    if (search.trim()) {
      const s = search.trim();
      andConditions.push({
        $or: [
          { company: { $regex: s, $options: "i" } },
          { role: { $regex: s, $options: "i" } },
          { domain: { $regex: s, $options: "i" } },
          { description: { $regex: s, $options: "i" } },
          { eligibility: { $regex: s, $options: "i" } }
        ]
      });
    }

    if (company.trim()) {
      andConditions.push({ company: { $regex: company.trim(), $options: "i" } });
    }

    if (role.trim()) {
      andConditions.push({ role: { $regex: role.trim(), $options: "i" } });
    }

    if (keywords.trim()) {
      const terms = keywords
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      if (terms.length > 0) {
        andConditions.push({
          $or: terms.flatMap((term) => [
            { company: { $regex: term, $options: "i" } },
            { role: { $regex: term, $options: "i" } },
            { domain: { $regex: term, $options: "i" } },
            { description: { $regex: term, $options: "i" } },
            { eligibility: { $regex: term, $options: "i" } }
          ])
        });
      }
    }

    if (location.trim()) {
      andConditions.push({ location: { $regex: location.trim(), $options: "i" } });
    }

    if (domain.trim() && domain.trim().toLowerCase() !== "all") {
      andConditions.push({ domain: { $regex: domain.trim(), $options: "i" } });
    }

    if (workMode.trim() && workMode.trim().toLowerCase() !== "all") {
      const modeRegex =
        normalizeMode(workMode) === "onsite" ? /on-?site/i : new RegExp(workMode.trim(), "i");
      andConditions.push({ workMode: { $regex: modeRegex } });
    }

    if (andConditions.length > 0) {
      filter.$and = andConditions;
    }

    const sortOption =
      sort === "company" ? { company: 1 } : { createdAt: -1 };

    const localOpportunities = await Opportunity.find(filter).sort(sortOption);

    const normalized = localOpportunities.map((item) => ({
      id: item.externalId || String(item._id),
      company: item.company,
      title: item.role,
      city: item.location,
      type: `${item.workMode || "Remote"} Internship`,
      skills: item.domain || "",
      domain: item.domain || "",
      workMode: item.workMode || "Remote",
      eligibility: item.eligibility || "",
      deadline: item.deadline || null,
      posted: item.createdAt ? new Date(item.createdAt).toLocaleDateString() : "Recent",
      url: item.applyLink || "",
      description: item.description || "",
      stipend: item.stipend || "Not disclosed"
    }));

    return res.status(200).json({
      success: true,
      source: "local",
      count: normalized.length,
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