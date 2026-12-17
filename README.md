# InternTrack

**InternTrack** is a full-stack MERN + AI internship discovery and application tracking platform designed to help students organize applications, discover relevant opportunities, and sharpen their career prep in one place.

**Live App:** [interntrack-puce.vercel.app](https://interntrack-puce.vercel.app)  
**Backend API:** [interntrack-m6qc.onrender.com](https://interntrack-m6qc.onrender.com)  
**Repository:** [github.com/edulaanvitha10/interntrack](https://github.com/edulaanvitha10/interntrack)

---

## Features

- **Authentication & Security:** JWT-based user registration, login, protected profile management, password change, and end-to-end **Forgot Password / Reset Password** flows powered by hashed, 15-minute expiring tokens and the **Resend HTTPS API**.
- **Internship Discovery & Bookmarking:** Search and filter internships, save opportunities for later, and manage curated opportunities cleanly.
- **Application Tracking:** Track every application status, manage deadlines, and view your progress across an analytics dashboard.
- **AI Career Tools:** Built-in AI-powered utilities including resume analysis and career preparation workflows.
- **Production-Ready Architecture:** Decoupled React frontend and Express 5 backend with normalized CORS origin handling, MongoDB Atlas persistence, and automated cloud deployments.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React (Vite), deployed on **Vercel** |
| **Backend** | Node.js, Express 5, deployed on **Render** |
| **Database** | MongoDB Atlas (Mongoose) |
| **Authentication** | JWT (`jsonwebtoken`), `bcryptjs`, Node `crypto` |
| **Email Service** | Resend HTTPS API (transactional password resets) |
| **Version Control** | Git & GitHub |

---

## Project Structure

```text
interntrack/
├── client/                 # React (Vite) frontend
│   └── src/
└── server/                 # Node.js / Express 5 backend
    ├── config/             # MongoDB connection (db.js)
    ├── middleware/         # JWT auth middleware
    ├── models/             # Mongoose schemas (User, etc.)
    ├── routes/             # auth, internships, applications, opportunities, saved, ai
    └── server.js           # Entry point, CORS & route mounting

##demo
<img width="1917" height="967" alt="login_page png" src="https://github.com/user-attachments/assets/03027997-6d65-47aa-a4a2-9c1172d8bb4f" />
<img width="1895" height="960" alt="Find_internships png" src="https://github.com/user-attachments/assets/a1bfcbe3-3195-460d-9c4d-dbf9822e14ca" />
<img width="1897" height="973" alt="dashboard png" src="https://github.com/user-attachments/assets/1e9e4a60-c9cc-4d45-be93-f6f8bc385be8" />
<img width="1897" height="967" alt="AI_career png" src="https://github.com/user-attachments/assets/9cd48585-41f0-48fe-95cc-e8c69c8be787" />






