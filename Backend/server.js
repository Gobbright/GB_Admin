require("dotenv").config();
const express  = require("express");
const cors     = require("cors");
const mongoose = require("mongoose");
const bcrypt   = require("bcryptjs");
const cron     = require("node-cron");

const authRoutes          = require("./routes/auth");
const attendanceRoutes    = require("./routes/attendance");
const employeeRoutes      = require("./routes/employees");
const Employee            = require("./models/Employee");
const { markAbsentToday } = require("./jobs/markAbsent");

const app  = express();
const PORT = process.env.PORT || 5001;

/* ─── CORS ─── */
const allowedOrigins = (process.env.CLIENT_ORIGINS || "http://localhost:5174")
  .split(",").map((o) => o.trim());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "20kb" }));

/* ════════════════════════════════════════════
   ROUTES
════════════════════════════════════════════ */
app.use("/api/auth",       authRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/employees",  employeeRoutes);

/* ─── Health ─── */
app.get("/api/health", (_, res) =>
  res.json({ status: "ok", service: "GoBright Admin API" })
);

/* ─── DB Storage Status ─── */
app.get("/api/db-status", async (_, res) => {
  try {
    const stats   = await mongoose.connection.db.command({ dbStats: 1 });
    const usedMB  = ((stats.dataSize + stats.indexSize) / 1024 / 1024).toFixed(2);
    const limitMB = Number(process.env.DB_STORAGE_LIMIT_MB || 512);
    const percent = ((usedMB / limitMB) * 100).toFixed(1);
    const status  = percent >= 90 ? "critical" : percent >= 80 ? "warning" : "ok";
    res.json({ usedMB: Number(usedMB), limitMB, percent: Number(percent), status });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/* ════════════════════════════════════════════
   EMPLOYEE SEED
════════════════════════════════════════════ */
const EMPLOYEES = [
  { employeeId: "GB2026001", name: "Mr. Thanga Durai",    position: "Managing Director (MD)",             password: "Thanga@GB2026001" },
  { employeeId: "GB2026002", name: "Mr. Sridhar",         position: "Executive Director (ED)",            password: "Sridhar@GB2026002" },
  { employeeId: "GB2026003", name: "Mr. Dhayala Prakash", position: "Chief Administrative Officer (CAO)", password: "Dhayal@GB2026003" },
  { employeeId: "GB2026004", name: "Mrs. Akila",          position: "Administrative Officer (AO)",        password: "Akila@GB2026004" },
  { employeeId: "GB2026005", name: "Mr. Vignesh",         position: "Senior IT Executive",                password: "Vignesh@GB2026005" },
  { employeeId: "GB2026006", name: "Mr. Praveen",         position: "Content Creator",                    password: "Praveen@GB2026006" },
  { employeeId: "GB2026007", name: "Mr. Bala Ganesan",    position: "Content Creator",                    password: "Bala@GB2026007" },
  { employeeId: "GB2026008", name: "Mr. Fradrick",        position: "Full Stack Developer",               password: "Fradrick@GB2026008" },
  { employeeId: "GB2026009", name: "Mr. Anbarasan",       position: "Full Stack Developer",               password: "Anbu@GB2026009" },
];

async function autoSeed() {
  const oldEmployees = await Employee.find({ employeeId: /^GB\d{3}$/ });
  if (oldEmployees.length > 0) {
    await Employee.deleteMany({ employeeId: /^GB\d{3}$/ });
    console.log(`[Seed] Removed ${oldEmployees.length} old-format employees.`);
  }

  console.log("[Seed] Seeding employees…");
  for (const emp of EMPLOYEES) {
    const hashed = await bcrypt.hash(emp.password, 10);
    await Employee.findOneAndUpdate(
      { employeeId: emp.employeeId },
      { employeeId: emp.employeeId, name: emp.name, position: emp.position, password: hashed },
      { upsert: true, new: true }
    );
  }
  console.log("[Seed] ✓ Employees seeded.");
}

/* ════════════════════════════════════════════
   CRON JOBS
════════════════════════════════════════════ */
function startCronJobs() {
  /* Absent check — 6:00 PM IST (12:30 UTC), Mon–Sat */
  cron.schedule("30 12 * * 1-6", async () => {
    console.log("[Cron] 6PM IST — absent check");
    try { await markAbsentToday(); }
    catch (e) { console.error("[Cron] Absent error:", e.message); }
  }, { timezone: "UTC" });

  /* Sunday leave — 12:00 AM IST Sunday (6:30 PM Sat UTC) */
  cron.schedule("30 18 * * 6", async () => {
    console.log("[Cron] Sunday IST — marking Leave");
    try { await markAbsentToday(); }
    catch (e) { console.error("[Cron] Leave error:", e.message); }
  }, { timezone: "UTC" });

  console.log("[Cron] ✓ All jobs scheduled.");
}

/* ════════════════════════════════════════════
   STARTUP
════════════════════════════════════════════ */
mongoose
  .connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log("✓ MongoDB connected — gobright (Admin)");
    await autoSeed();
    startCronJobs();
    const server = app.listen(PORT, () =>
      console.log(`✓ GoBright Admin API running on port ${PORT}`)
    );
    server.on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        console.error(`✗ Port ${PORT} already in use. Run: npx kill-port ${PORT}`);
      } else {
        console.error("Server error:", err.message);
      }
      process.exit(1);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
    if (err.message.includes("authentication failed")) {
      console.error(
        "Check the MongoDB Atlas database user's username/password in MONGODB_URI."
      );
    }
    process.exit(1);
  });
