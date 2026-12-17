import express from "express";
import User from "../models/User.js";
import Opportunity from "../models/Opportunity.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

// Helper to call Gemini API when GEMINI_API_KEY is configured
const callGemini = async (prompt, expectJson = false) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    ...(expectJson
      ? { generationConfig: { responseMimeType: "application/json" } }
      : {})
  };

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  return text.trim();
};

const parseSkillList = (str = "") =>
  str
    .split(/[,|\n;/]+/)
    .map((s) => s.trim())
    .filter(Boolean);

// 1. POST /api/ai/analyze-fit (Resume Match Score — preserved)
router.post("/analyze-fit", async (req, res) => {
  try {
    const {
      company = "",
      role = "",
      skills = "",
      description = "",
      resumeText = ""
    } = req.body;

    if (!role && !company) {
      return res.status(400).json({
        success: false,
        message: "Role or company details are required for fit analysis."
      });
    }

    const user = await User.findById(req.user.userId).select("-password");
    const userSkillsRaw = user?.skills || "";
    const userResume = resumeText || user?.resumeText || "";
    const targetRole = user?.targetRole || "";

    try {
      const prompt = `You are an expert internship career advisor for InternTrack.
Analyze the candidate's fit for this internship and return ONLY valid JSON with keys:
"matchScore" (number 0-100),
"summary" (string, 2 concise sentences),
"matchingSkills" (array of strings),
"missingSkills" (array of strings),
"resumeTips" (array of 3 actionable bullet strings).

Candidate Profile:
- Name: ${user?.name || "Student"}
- Target Role: ${targetRole || "Not specified"}
- Skills: ${userSkillsRaw || "Not specified"}
- Resume/Experience Summary: ${userResume || "Not specified"}

Internship Details:
- Company: ${company}
- Role: ${role}
- Required Skills: ${skills || "Not specified"}
- Description: ${description || "Not specified"}`;

      const aiText = await callGemini(prompt, true);
      if (aiText) {
        const parsed = JSON.parse(aiText);
        return res.status(200).json({
          success: true,
          source: "gemini",
          analysis: parsed
        });
      }
    } catch (aiErr) {
      console.error("Gemini analyze-fit fallback:", aiErr.message);
    }

    // Deterministic fallback when GEMINI_API_KEY is not set
    const jobSkills = parseSkillList(skills);
    const candidateSkills = parseSkillList(userSkillsRaw);
    const candidateCorpus = `${userSkillsRaw} ${userResume} ${targetRole}`.toLowerCase();

    const matchingSkills = jobSkills.filter((skill) =>
      candidateCorpus.includes(skill.toLowerCase())
    );
    const missingSkills = jobSkills.filter(
      (skill) => !candidateCorpus.includes(skill.toLowerCase())
    );

    let matchScore = 62;
    if (jobSkills.length > 0) {
      matchScore = Math.min(
        96,
        Math.max(35, Math.round((matchingSkills.length / jobSkills.length) * 70 + 25))
      );
    } else if (candidateSkills.length > 0) {
      matchScore = 74;
    }

    return res.status(200).json({
      success: true,
      source: "local-engine",
      analysis: {
        matchScore,
        summary: candidateSkills.length
          ? `Your profile aligns with ${matchingSkills.length} of ${jobSkills.length || "the core"} listed requirements for ${role} at ${company}.`
          : `Add your technical skills and resume summary in your Profile to unlock deeper personalized scoring for ${role} at ${company}.`,
        matchingSkills: matchingSkills.length
          ? matchingSkills
          : candidateSkills.slice(0, 4),
        missingSkills: missingSkills.slice(0, 5),
        resumeTips: [
          `Highlight hands-on projects demonstrating ${
            missingSkills[0] || jobSkills[0] || role
          } near the top of your resume.`,
          `Quantify project outcomes (latency, users, accuracy, or delivery speed) relevant to ${company}.`,
          `Mirror key terms from the ${role} listing in your skills and project bullet points.`
        ]
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to analyze internship fit"
    });
  }
});

// 2. POST /api/ai/cover-letter (preserved)
router.post("/cover-letter", async (req, res) => {
  try {
    const {
      company = "",
      role = "",
      skills = "",
      notes = "",
      tone = "professional"
    } = req.body;

    if (!company || !role) {
      return res.status(400).json({
        success: false,
        message: "Company and role are required."
      });
    }

    const user = await User.findById(req.user.userId).select("-password");

    try {
      const prompt = `Write a concise, high-impact internship cover letter (180-240 words) with a ${tone} tone.
Do not use bracketed placeholders like [Your Name]—use the candidate details provided below.

Candidate:
- Name: ${user?.name || "Applicant"}
- Email: ${user?.email || ""}
- Target Role: ${user?.targetRole || role}
- Skills: ${user?.skills || skills || "Software Development, Problem Solving"}
- Bio / Resume Summary: ${user?.resumeText || user?.bio || "Computer Science student passionate about building real-world software."}

Target Internship:
- Company: ${company}
- Role: ${role}
- Key Skills: ${skills || "Not specified"}
- Extra Context: ${notes || "None"}`;

      const letter = await callGemini(prompt, false);
      if (letter) {
        return res.status(200).json({
          success: true,
          source: "gemini",
          coverLetter: letter
        });
      }
    } catch (aiErr) {
      console.error("Gemini cover-letter fallback:", aiErr.message);
    }

    const candidateName = user?.name || "Candidate";
    const candidateSkills =
      user?.skills || skills || "modern software development and problem-solving";
    const summaryLine =
      user?.resumeText ||
      user?.bio ||
      `I am actively building practical projects in ${candidateSkills} and am eager to contribute to fast-paced engineering teams.`;

    const fallbackLetter = `Dear Hiring Team at ${company},

I am excited to apply for the ${role} position at ${company}. With hands-on experience in ${candidateSkills}, I am eager to bring strong execution, adaptability, and clean engineering practices to your team.

${summaryLine}

What draws me to ${company} is the opportunity to contribute directly to meaningful products while learning from experienced mentors. ${
      skills
        ? `My background aligns closely with your focus on ${skills}, and I am confident I can ramp up quickly and deliver reliable results.`
        : "I thrive in collaborative environments and enjoy turning ambiguous problems into well-tested solutions."
    }

Thank you for considering my application. I welcome the opportunity to discuss how my skills and enthusiasm can support ${company}'s upcoming goals.

Best regards,
${candidateName}${user?.email ? `\n${user.email}` : ""}`;

    return res.status(200).json({
      success: true,
      source: "local-engine",
      coverLetter: fallbackLetter
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to generate cover letter"
    });
  }
});

// 3. POST /api/ai/interview-prep (preserved + upgraded with HR Qs & suggested answers)
router.post("/interview-prep", async (req, res) => {
  try {
    const { company = "", role = "", skills = "", notes = "" } = req.body;

    if (!company || !role) {
      return res.status(400).json({
        success: false,
        message: "Company and role are required."
      });
    }

    const user = await User.findById(req.user.userId).select("-password");

    try {
      const prompt = `You are a technical interview coach for InternTrack.
Generate interview preparation material for this internship and return ONLY valid JSON with keys:
"technicalQuestions" (array of 4 realistic role-specific questions),
"hrQuestions" (array of 3 HR questions),
"behavioralQuestions" (array of 3 behavioral/situational questions),
"suggestedAnswers" (array of 3 concise objects with "question" and "answer"),
"prepChecklist" (array of 4 concise action items before the interview).

Company: ${company}
Role: ${role}
Role Skills: ${skills || "Not specified"}
Application Notes: ${notes || "None"}
Candidate Skills: ${user?.skills || "Not specified"}`;

      const aiText = await callGemini(prompt, true);
      if (aiText) {
        const parsed = JSON.parse(aiText);
        return res.status(200).json({
          success: true,
          source: "gemini",
          prep: parsed
        });
      }
    } catch (aiErr) {
      console.error("Gemini interview-prep fallback:", aiErr.message);
    }

    const focusSkill = parseSkillList(skills)[0] || role;

    return res.status(200).json({
      success: true,
      source: "local-engine",
      prep: {
        technicalQuestions: [
          `Walk through a project where you applied ${focusSkill}—what trade-offs did you make?`,
          `How do you debug performance bottlenecks or edge-case failures in ${focusSkill} applications?`,
          `Design a clean API or component structure for a core feature used by ${company}.`,
          `What testing and version-control practices do you follow before shipping code?`
        ],
        hrQuestions: [
          `Tell me about yourself and what sparked your interest in ${role}.`,
          `What are your strongest technical skills and one area you are actively improving?`,
          `Where do you see yourself growing during this internship at ${company}?`
        ],
        behavioralQuestions: [
          `Tell me about a time you had to learn an unfamiliar tool or framework under a tight deadline.`,
          `Describe a technical disagreement with a teammate and how you resolved it.`,
          `Why do you want to intern at ${company} in the ${role} role specifically?`
        ],
        suggestedAnswers: [
          {
            question: `Why do you want to intern at ${company}?`,
            answer: `Focus on ${company}'s product impact, connect it to a project you built using ${focusSkill}, and express eagerness to ship production code with mentorship.`
          },
          {
            question: "Tell me about a challenge you overcame.",
            answer: "Use the STAR method: briefly state the problem, explain the debugging steps you took, highlight the fix, and share the measurable outcome."
          }
        ],
        prepChecklist: [
          `Review ${company}'s recent product releases, tech blog, and mission.`,
          `Prepare 2 concise STAR-format stories highlighting ownership and debugging.`,
          `Revisit core fundamentals around ${skills || role} and data structures.`,
          `Draft 2 thoughtful questions to ask the interviewer about intern mentorship and team goals.`
        ]
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to generate interview prep"
    });
  }
});

// 4. POST /api/ai/resume-analyzer (NEW)
router.post("/resume-analyzer", async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password");
    const resumeText = (req.body.resumeText || user?.resumeText || "").trim();

    if (!resumeText) {
      return res.status(400).json({
        success: false,
        message: "Resume text is required for analysis."
      });
    }

    try {
      const prompt = `You are an expert technical recruiter and resume reviewer for InternTrack.
Analyze the resume text below and return ONLY valid JSON with keys:
"education" (string or array of strings),
"skills" (array of strings),
"projects" (array of strings),
"experience" (array of strings),
"strengths" (array of 3-4 concise strings),
"improvements" (array of 3-4 actionable strings),
"overallScore" (number 0-100).

Resume Text:
${resumeText}`;

      const aiText = await callGemini(prompt, true);
      if (aiText) {
        const parsed = JSON.parse(aiText);
        return res.status(200).json({
          success: true,
          source: "gemini",
          analysis: parsed
        });
      }
    } catch (aiErr) {
      console.error("Gemini resume-analyzer fallback:", aiErr.message);
    }

    const lines = resumeText
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean);
    const detectedSkills = parseSkillList(user?.skills || "");

    return res.status(200).json({
      success: true,
      source: "local-engine",
      analysis: {
        education: lines.find((l) => /b\.?tech|b\.?s|university|college|gpa/i.test(l)) || "Add your degree, college, and graduation year.",
        skills: detectedSkills.length ? detectedSkills : ["Add skills section clearly in your resume"],
        projects: lines.filter((l) => /project|built|developed|app|platform/i.test(l)).slice(0, 4),
        experience: lines.filter((l) => /intern|experience|work|developer/i.test(l)).slice(0, 3),
        strengths: [
          "Resume text successfully parsed and ready for matching.",
          "Include measurable results (%, latency, users) to stand out."
        ],
        improvements: [
          "Add a concise Technical Skills section grouped by Languages, Frameworks, and Tools.",
          "Start every project bullet point with a strong action verb.",
          "Include live demo and GitHub repository links for top projects."
        ],
        overallScore: resumeText.length > 300 ? 74 : 58
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to analyze resume"
    });
  }
});

// 5. POST /api/ai/recommendations (NEW)
router.post("/recommendations", async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password");
    const candidateSkills = req.body.skills || user?.skills || "";
    const targetRole = req.body.targetRole || user?.targetRole || "Software Intern";

    let opportunities = Array.isArray(req.body.opportunities)
      ? req.body.opportunities
      : [];

    if (opportunities.length === 0) {
      opportunities = await Opportunity.find().sort({ createdAt: -1 }).limit(15);
    }

    if (opportunities.length === 0) {
      return res.status(200).json({
        success: true,
        source: "local-engine",
        recommendations: [],
        message: "No opportunities available yet to recommend from."
      });
    }

    const formatted = opportunities.map((o) => ({
      id: o.id || String(o._id || ""),
      company: o.company || "",
      role: o.role || o.title || "",
      location: o.location || o.city || "Remote",
      domain: o.domain || o.skills || "",
      workMode: o.workMode || o.type || "Remote",
      applyLink: o.applyLink || o.url || ""
    }));

    try {
      const prompt = `You are an internship recommender for InternTrack.
Rank the top 5 best-matching internships for this candidate and return ONLY valid JSON with key "recommendations" containing an array of objects:
{ "id", "company", "role", "location", "matchScore" (0-100), "reason" (1 concise sentence explaining why it matches) }.

Candidate Target Role: ${targetRole}
Candidate Skills: ${candidateSkills || "General software development"}

Available Internships:
${JSON.stringify(formatted.slice(0, 12))}`;

      const aiText = await callGemini(prompt, true);
      if (aiText) {
        const parsed = JSON.parse(aiText);
        return res.status(200).json({
          success: true,
          source: "gemini",
          recommendations: parsed.recommendations || []
        });
      }
    } catch (aiErr) {
      console.error("Gemini recommendations fallback:", aiErr.message);
    }

    const skillTokens = parseSkillList(candidateSkills).map((s) => s.toLowerCase());
    const scored = formatted
      .map((item) => {
        const hay = `${item.company} ${item.role} ${item.domain}`.toLowerCase();
        const hits = skillTokens.filter((s) => hay.includes(s)).length;
        const matchScore = Math.min(
          95,
          Math.max(45, 50 + hits * 12 + (hay.includes(targetRole.toLowerCase()) ? 15 : 0))
        );
        return {
          ...item,
          matchScore,
          reason: hits
            ? `Matches ${hits} of your listed skills for ${item.role}.`
            : `Relevant ${item.domain || "tech"} opportunity aligned with your target role.`
        };
      })
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 5);

    return res.status(200).json({
      success: true,
      source: "local-engine",
      recommendations: scored
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to generate recommendations"
    });
  }
});

// 6. POST /api/ai/skill-gap (NEW)
router.post("/skill-gap", async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password");
    const role = req.body.role || user?.targetRole || "Software Engineer Intern";
    const requiredSkills = req.body.requiredSkills || req.body.skills || "";
    const candidateSkills = req.body.candidateSkills || user?.skills || "";

    try {
      const prompt = `You are a career mentor for InternTrack.
Perform a skill gap analysis for the candidate targeting "${role}".
Return ONLY valid JSON with keys:
"role" (string),
"matchingSkills" (array of strings),
"missingSkills" (array of strings),
"learningTopics" (array of 4-6 concise topics),
"roadmap" (array of 4 objects with "week" and "focus" strings).

Candidate Skills: ${candidateSkills || "Not specified"}
Target Role Requirements: ${requiredSkills || "Standard internship requirements"}`;

      const aiText = await callGemini(prompt, true);
      if (aiText) {
        const parsed = JSON.parse(aiText);
        return res.status(200).json({
          success: true,
          source: "gemini",
          skillGap: parsed
        });
      }
    } catch (aiErr) {
      console.error("Gemini skill-gap fallback:", aiErr.message);
    }

    const reqList = parseSkillList(requiredSkills);
    const candList = parseSkillList(candidateSkills).map((s) => s.toLowerCase());
    const matchingSkills = reqList.filter((s) => candList.includes(s.toLowerCase()));
    const missingSkills = reqList.filter((s) => !candList.includes(s.toLowerCase()));

    return res.status(200).json({
      success: true,
      source: "local-engine",
      skillGap: {
        role,
        matchingSkills,
        missingSkills: missingSkills.length ? missingSkills : ["System Design basics", "Unit Testing", "CI/CD pipelines"],
        learningTopics: [
          `Core fundamentals of ${missingSkills[0] || role}`,
          "REST API design, authentication, and error handling",
          "Automated testing and Git workflow best practices",
          "Performance optimization and deployment debugging"
        ],
        roadmap: [
          { week: "Week 1", focus: `Study fundamentals of ${missingSkills[0] || role}.` },
          { week: "Week 2", focus: "Build a mini-project applying the missing skills." },
          { week: "Week 3", focus: "Add tests, documentation, and deploy to production." },
          { week: "Week 4", focus: "Practice role-specific interview questions and refine resume bullets." }
        ]
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to perform skill gap analysis"
    });
  }
});

export default router;