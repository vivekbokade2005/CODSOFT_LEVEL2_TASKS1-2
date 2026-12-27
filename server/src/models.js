import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  role: { type: String, enum: ["candidate", "employer"], required: true },
  phone: String, location: String, headline: String, skills: [String], company: String
}, { timestamps: true });

const jobSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  company: { type: String, required: true },
  location: { type: String, required: true },
  type: { type: String, enum: ["Full-time", "Part-time", "Internship", "Contract", "Remote"], default: "Full-time" },
  category: String, salary: String, description: { type: String, required: true },
  requirements: String, employer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  featured: { type: Boolean, default: false }
}, { timestamps: true });

const applicationSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  coverLetter: String, resumePath: String, resumeOriginalName: String,
  status: { type: String, enum: ["Applied", "Reviewing", "Shortlisted", "Rejected"], default: "Applied" }
}, { timestamps: true });
applicationSchema.index({ job: 1, candidate: 1 }, { unique: true });

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  message: { type: String, required: true }, read: { type: Boolean, default: false },
  link: String
}, { timestamps: true });

export const User = mongoose.model("User", userSchema);
export const Job = mongoose.model("Job", jobSchema);
export const Application = mongoose.model("Application", applicationSchema);
export const Notification = mongoose.model("Notification", notificationSchema);
