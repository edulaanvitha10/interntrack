# 🚀 InternTrack — Full-Stack MERN + AI Internship Management Platform

**InternTrack** is a full-stack web application that helps students and job seekers discover live internships, manage their application pipeline, track analytics and deadlines, and optimize their candidacy with integrated Gemini AI career tools.

🔗 **Live Demo:** https://interntrack-puce.vercel.app/ 
⚙️ **Backend API:** [https://interntrack-m6qc.onrender.com/api/health](https://interntrack-m6qc.onrender.com/api/health)

---

## ✨ Key Features

- **🔐 Authentication & Career Profile:** JWT-based registration, login, protected routes, profile editing, password change, and saved resume/skills context used across AI tools.
- **🔎 Live Internship Discovery:** Real-time internship search via Youth4work with combined filtering (company, role, keywords, location, domain, Remote/Hybrid/On-site), sorting, bookmarking, and local MongoDB fallback.
- **📋 Application Pipeline Management:** Full CRUD tracking across 7+ stages (*Applied, Under Review, Shortlisted, Interview Scheduled, Selected, Rejected, Withdrawn*), inline status updates, status history, search/filter, interview dates, deadlines, and notes.
- **📊 Dashboard Analytics:** Interactive KPI cards, status distribution pie chart, monthly application bar chart, interview/selection conversion rates, upcoming deadlines, and recent activity timeline powered by live MongoDB data.
- **🤖 Gemini AI Career Suite:**
  - **AI Resume Analyzer:** Evaluates resume text for education, skills, projects, experience, strengths, and actionable improvements.
  - **Resume Match Score & Fit Analysis:** Compares your profile against target internships with matching/missing skills and tailoring tips.
  - **AI Job Recommendations:** Ranks opportunities based on your skills and target role with concise explanations.
  - **AI Cover Letter Generator:** Creates tailored, role-specific cover letters.
  - **Interview Preparation:** Generates technical, HR, and behavioral questions with suggested answers and prep checklists.
  - **Skill Gap Analysis:** Identifies missing skills and builds a 4-week learning roadmap.
- **📅 Calendar & Report Exports:** Upcoming interviews/deadlines tracker plus one-click **CSV** and **PDF** application report downloads.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, JavaScript (ES6+), CSS |
| **Backend** | Node.js, Express.js, JWT Authentication, CORS |
| **Database** | MongoDB Atlas, Mongoose ODM |
| **AI Integration** | Google Gemini API (`gemini-2.5-flash`) with deterministic fallback |
| **Deployment** | Vercel (Frontend), Render (Backend), GitHub CI/CD |

---

## 📁 Project Structure

```text
interntrack/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AnalyticsPanel.jsx
│   │   │   ├── CalendarExportPanel.jsx
│   │   │   └── ResumeAnalyzerPanel.jsx
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   └── package.json
├── server/
│   ├── config/db.js
│   ├── middleware/authMiddleware.js
│   ├── models/
│   │   ├── Application.js
│   │   ├── Internship.js
│   │   ├── Opportunity.js
│   │   ├── SavedInternship.js
│   │   └── User.js
│   ├── routes/
│   │   ├── aiRoutes.js
│   │   ├── applicationRoutes.js
│   │   ├── authRoutes.js
│   │   ├── internshipRoutes.js
│   │   ├── opportunityRoutes.js
│   │   └── savedInternshipRoutes.js
│   ├── server.js
│   └── package.json
└── README.md