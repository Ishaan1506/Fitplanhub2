const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const SECRET = "fitplan_secret";

/* -------------------- DATABASE -------------------- */
mongoose.connect("mongodb://127.0.0.1:27017/fitplanhub")
  .then(() => console.log("MongoDB Connected"));

/* -------------------- MODELS -------------------- */
const UserSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  role: { type: String, enum: ["user", "trainer"] },
  subscriptions: [{ type: mongoose.Schema.Types.ObjectId, ref: "Plan" }]
});

const PlanSchema = new mongoose.Schema({
  title: String,
  description: String,
  price: Number,
  duration: String,
  trainer: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
});

const User = mongoose.model("User", UserSchema);
const Plan = mongoose.model("Plan", PlanSchema);

/* -------------------- MIDDLEWARE -------------------- */
function auth(req, res, next) {
  const token = req.headers.authorization;
  if (!token) return res.status(401).json({ msg: "No token" });

  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(401).json({ msg: "Invalid token" });
  }
}

/* -------------------- AUTH ROUTES -------------------- */
app.post("/api/auth/signup", async (req, res) => {
  const hashed = await bcrypt.hash(req.body.password, 10);
  const user = new User({ ...req.body, password: hashed });
  await user.save();
  res.json({ msg: "Signup successful" });
});

app.post("/api/auth/login", async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (!user) return res.status(400).json({ msg: "User not found" });

  const match = await bcrypt.compare(req.body.password, user.password);
  if (!match) return res.status(400).json({ msg: "Wrong password" });

  const token = jwt.sign(
    { id: user._id, role: user.role },
    SECRET
  );

  res.json({ token, role: user.role });
});

/* -------------------- PLAN ROUTES -------------------- */

// Create plan (Trainer only)
app.post("/api/plans", auth, async (req, res) => {
  if (req.user.role !== "trainer")
    return res.status(403).json({ msg: "Only trainers allowed" });

  const plan = new Plan({
    ...req.body,
    trainer: req.user.id
  });
  await plan.save();
  res.json(plan);
});

// Get all plans (Public)
app.get("/api/plans", async (req, res) => {
  const plans = await Plan.find().populate("trainer", "name");
  res.json(plans);
});

// Subscribe to plan (User)
app.post("/api/plans/subscribe/:id", auth, async (req, res) => {
  const user = await User.findById(req.user.id);
  user.subscriptions.push(req.params.id);
  await user.save();
  res.json({ msg: "Subscribed successfully" });
});

/* -------------------- SERVER -------------------- */
app.listen(5000, () => {
  console.log("Server running on http://localhost:5500");
});
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",        // your MySQL password
    database: "fitplanhub"
  });
  
  db.connect(() => console.log("MySQL Connected"));
  