import mongoose from "mongoose";

const savedInternshipSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    opportunityId: {
      type: String,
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

    jobLink: {
      type: String,
      default: ""
    },

    skills: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

savedInternshipSchema.index(
  { user: 1, opportunityId: 1 },
  { unique: true }
);

const SavedInternship = mongoose.model(
  "SavedInternship",
  savedInternshipSchema
);

export default SavedInternship;