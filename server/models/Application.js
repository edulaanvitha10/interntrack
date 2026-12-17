import mongoose from "mongoose";

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      required: true
    },
    changedAt: {
      type: Date,
      default: Date.now
    },
    note: {
      type: String,
      default: ""
    }
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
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
      default: ""
    },
    status: {
      type: String,
      enum: [
        "Applied",
        "Under Review",
        "Shortlisted",
        "Interview Scheduled",
        "Interview",
        "Selected",
        "Rejected",
        "Withdrawn"
      ],
      default: "Applied"
    },
    appliedDate: {
      type: Date,
      default: Date.now
    },
    interviewDate: {
      type: Date,
      default: null
    },
    deadline: {
      type: Date,
      default: null
    },
    reminderNote: {
      type: String,
      default: ""
    },
    jobLink: {
      type: String,
      default: ""
    },
    notes: {
      type: String,
      default: ""
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: []
    }
  },
  { timestamps: true }
);

const Application = mongoose.model("Application", applicationSchema);

export default Application;