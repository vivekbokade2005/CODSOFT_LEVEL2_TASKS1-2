import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { User, Job, Application, Notification } from "./models.js";
import { auth, allow } from "./middleware.js";
import { sendEmail } from "./email.js";

dotenv.config();
const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.join(__dirname, "../uploads");
fs.mkdirSync(uploadDir, { recursive: true });
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map(origin => origin.trim());

app.use(cors({
  origin: allowedOrigins,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json({ limit: "2mb" }));
app.use("/uploads", express.static(uploadDir));

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, uploadDir),
  filename: (_, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random()*1e9)}${path.extname(file.originalname).toLowerCase()}`)
});
const upload = multer({
  storage, limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_, file, cb) => {
    const ok = [".pdf", ".doc", ".docx"].includes(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : new Error("Only PDF, DOC and DOCX resumes are allowed."), ok);
  }
});
const safeUser = u => ({ id: u._id, name: u.name, email: u.email, role: u.role, phone: u.phone || "", location: u.location || "", headline: u.headline || "", skills: u.skills || [], company: u.company || "" });
const tokenFor = u => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
const notify = async (userId, message, link) => Notification.create({ user: userId, message, link });

app.get("/api/health", (_, res) => res.json({ message: "CareerConnect API is running" }));

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password, role, company } = req.body;
    if (!name || !email || !password || !["candidate", "employer"].includes(role))
      return res.status(400).json({ message: "Please complete all required fields." });
    if (password.length < 6) return res.status(400).json({ message: "Password must be at least 6 characters." });
    if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: "Email is already registered." });
    const user = await User.create({ name, email, password: await bcrypt.hash(password, 12), role, company });
    res.status(201).json({ token: tokenFor(user), user: safeUser(user) });
  } catch (e) { res.status(500).json({ message: e.message }); }
});
app.post("/api/auth/login", async (req, res) => {
  const user = await User.findOne({ email: (req.body.email || "").toLowerCase() });
  if (!user || !(await bcrypt.compare(req.body.password || "", user.password)))
    return res.status(401).json({ message: "Incorrect email or password." });
  res.json({ token: tokenFor(user), user: safeUser(user) });
});
app.get("/api/auth/me", auth, (req, res) => res.json({ user: safeUser(req.user) }));

app.get("/api/jobs", async (req, res) => {
  const { q = "", location = "", type = "" } = req.query;
  const filter = {};
  if (q) filter.$or = ["title", "company", "category", "description"].map(k => ({ [k]: { $regex: q, $options: "i" } }));
  if (location) filter.location = { $regex: location, $options: "i" };
  if (type) filter.type = type;
  const jobs = await Job.find(filter).populate("employer", "name company").sort({ featured: -1, createdAt: -1 });
  res.json(jobs);
});
app.get("/api/jobs/:id", async (req, res) => {
  const job = await Job.findById(req.params.id).populate("employer", "name company email");
  if (!job) return res.status(404).json({ message: "Job not found." });
  res.json(job);
});
app.post("/api/jobs", auth, allow("employer"), async (req, res) => {
  try {
    const data = { ...req.body, employer: req.user._id, company: req.body.company || req.user.company || req.user.name };
    const job = await Job.create(data); res.status(201).json(job);
  } catch (e) { res.status(400).json({ message: e.message }); }
});
app.put("/api/jobs/:id", auth, allow("employer"), async (req, res) => {
  const job = await Job.findOneAndUpdate({ _id: req.params.id, employer: req.user._id }, req.body, { new: true, runValidators: true });
  if (!job) return res.status(404).json({ message: "Job not found or not yours." });
  res.json(job);
});
app.delete("/api/jobs/:id", auth, allow("employer"), async (req, res) => {
  const job = await Job.findOneAndDelete({ _id: req.params.id, employer: req.user._id });
  if (!job) return res.status(404).json({ message: "Job not found or not yours." });
  await Application.deleteMany({ job: job._id }); res.json({ message: "Job deleted." });
});

app.put("/api/profile", auth, async (req, res) => {
  const allowed = ["name", "phone", "location", "headline", "skills", "company"];
  const update = {}; allowed.forEach(k => { if (req.body[k] !== undefined) update[k] = req.body[k]; });
  const user = await User.findByIdAndUpdate(req.user._id, update, { new: true });
  res.json({ user: safeUser(user) });
});
app.post("/api/applications/:jobId", auth, allow("candidate"), upload.single("resume"), async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ message: "Job not found." });
    const exists = await Application.findOne({ job: job._id, candidate: req.user._id });
    if (exists) return res.status(409).json({ message: "You have already applied for this job." });
    if (!req.file) return res.status(400).json({ message: "Please upload your resume." });
    const application = await Application.create({
      job: job._id, candidate: req.user._id, coverLetter: req.body.coverLetter,
      resumePath: `/uploads/${req.file.filename}`, resumeOriginalName: req.file.originalname
    });
    await notify(req.user._id, `Your application for ${job.title} at ${job.company} was submitted.`, "/dashboard");
    await notify(job.employer, `${req.user.name} applied for ${job.title}.`, "/dashboard");
    await sendEmail(req.user.email, "Application submitted", `Your application for ${job.title} at ${job.company} was submitted successfully.`);
    res.status(201).json({ message: "Application submitted successfully.", application });
  } catch (e) { res.status(400).json({ message: e.code === 11000 ? "You have already applied." : e.message }); }
});
app.get("/api/applications/mine", auth, allow("candidate"), async (req, res) => {
  const apps = await Application.find({ candidate: req.user._id }).populate("job").sort({ createdAt: -1 });
  res.json(apps);
});
app.get("/api/applications/employer", auth, allow("employer"), async (req, res) => {
  const jobs = await Job.find({ employer: req.user._id }).select("_id title");
  const apps = await Application.find({ job: { $in: jobs.map(j => j._id) } })
    .populate("candidate", "name email phone location headline skills")
    .populate("job", "title company").sort({ createdAt: -1 });
  res.json(apps);
});
app.patch("/api/applications/:id/status", auth, allow("employer"), async (req, res) => {
  if (!["Applied", "Reviewing", "Shortlisted", "Rejected"].includes(req.body.status))
    return res.status(400).json({ message: "Invalid status." });
  const appDoc = await Application.findById(req.params.id).populate("job");
  if (!appDoc) return res.status(404).json({ message: "Application not found." });
  if (String(appDoc.job.employer) !== String(req.user._id)) return res.status(403).json({ message: "Not your application." });
  appDoc.status = req.body.status; await appDoc.save();
  await notify(appDoc.candidate, `Your application for ${appDoc.job.title} is now: ${appDoc.status}.`, "/dashboard");
  const candidate = await User.findById(appDoc.candidate);
  await sendEmail(candidate.email, "Application status updated", `Your application for ${appDoc.job.title} is now ${appDoc.status}.`);
  res.json(appDoc);
});
app.get("/api/notifications", auth, async (req, res) => res.json(await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30)));
app.patch("/api/notifications/read", auth, async (req, res) => {
  await Notification.updateMany({ user: req.user._id }, { read: true }); res.json({ message: "Notifications marked as read." });
});

app.use((err, req, res, next) => res.status(400).json({ message: err.message || "Something went wrong." }));
const PORT = process.env.PORT || 5000;
mongoose.connect(process.env.MONGO_URI)
  .then(() => { console.log("MongoDB connected"); app.listen(PORT, () => console.log(`Server running on port ${PORT}`)); })
  .catch(err => { console.error("MongoDB connection failed:", err.message); process.exit(1); });
