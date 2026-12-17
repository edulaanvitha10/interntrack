import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import internshipRoutes from "./routes/internshipRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import opportunityRoutes from "./routes/opportunityRoutes.js";
import savedInternshipRoutes from "./routes/savedInternshipRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";

dotenv.config();

const app = express();

// Normalize origins (strip any trailing slashes)
const allowedOrigins = [
  "http://localhost:5173",
  "https://interntrack-puce.vercel.app",
  process.env.CLIENT_URL
]
  .filter(Boolean)
  .map((url) => url.replace(/\/$/, ""));

const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (Postman/curl) or allowed origins
    if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ""))) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
};

// Middleware (MUST be before routes)
app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));

// Parse incoming JSON request bodies
app.use(express.json());

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/internships", internshipRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/opportunities", opportunityRoutes);
app.use("/api/saved-internships", savedInternshipRoutes);
app.use("/api/ai", aiRoutes);

// Test route
app.get("/", (req, res) => {
  res.send("Welcome to InternTrack API!");
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "InternTrack API is running"
  });
});

// Start server after MongoDB connects
const startServer = async () => {
  try {
    await connectDB();

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();