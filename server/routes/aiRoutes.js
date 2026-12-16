import express from "express";
import User from "../models/User.js";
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

// 1. POST /api/ai/analyze-fit
router.post("/analyze-fit", async (req, res) => {
  try {
    const { company = "", role = "", skills = "", description = "" } = req.body;

    if (!role && !company) {
      return res.status(400).json({
        success: false,
        message: "Role or company details are required for fit analysis."
      });
    }

    const user = await User.findById(req.user.userId).select("-password");
    const userSkillsRaw = user?.skills || "";
    const userResume = user?.resumeText || "";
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
            (missingSkills[0] || jobSkills[0] || role)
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

// 2. POST /api/ai/cover-letter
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
    const candidateSkills = user?.skills || skills || "modern software development and problem-solving";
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

// 3. POST /api/ai/interview-prep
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
"behavioralQuestions" (array of 3 behavioral/situational questions),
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
        behavioralQuestions: [
          `Tell me about a time you had to learn an unfamiliar tool or framework under a tight deadline.`,
          `Describe a technical disagreement with a teammate and how you resolved it.`,
          `Why do you want to intern at ${company} in the ${role} role specifically?`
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

export default router;