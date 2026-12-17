import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
  profilePicture: {
    type: String,
    default: ""
  },
  targetRole: {
    type: String,
    default: ""
  },
  skills: {
    type: String,
    default: ""
  },
  bio: {
    type: String,
    default: ""
  },
  resumeText: {
    type: String,
    default: ""
  },
  resetPasswordToken: {
    type: String,
    default: null
  },
  resetPasswordExpires: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

const User = mongoose.model("User", userSchema);

export default User;