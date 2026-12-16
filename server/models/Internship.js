import mongoose from "mongoose";

const internshipSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    company: {
      type: String,
      required: true
    },
    role: {
      type: String,
      required: true
    },
    location: {
      type: String,
      default: "Remote"
    },
    domain: {
      type: String,
      default: "Technology"
    },
    workMode: {
      type: String,
      enum: ["Remote", "Hybrid", "On-site"],
      default: "Remote"
    },
    stipend: {
      type: String,
      default: "Not disclosed"
    },
    status: {
      type: String,
      enum: ["Applied", "Interview", "Selected", "Rejected"],
      default: "Applied"
    },
    applicationDate: {
      type: Date,
      default: Date.now
    },
    notes: {
      type: String,
      default: ""
    },
    description: {
      type: String,
      default: ""
    },
    eligibility: {
      type: String,
      default: ""
    },
    applyLink: {
      type: String,
      default: ""
    },
    deadline: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

const Internship = mongoose.model("Internship", internshipSchema);

export default Internship;