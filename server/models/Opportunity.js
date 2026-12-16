import mongoose from "mongoose";

const opportunitySchema = new mongoose.Schema(
  {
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
    description: String,
    eligibility: String,
    applyLink: String,
    source: {
    type: String,
    default: "Manual"
    },
    externalId: {
    type: String,
    default: null
    },
    deadline: Date
  },
  { timestamps: true }
);

export default mongoose.model("Opportunity", opportunitySchema);