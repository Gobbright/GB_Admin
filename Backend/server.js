require("dotenv").config();
const express  = require("express");
const cors     = require("cors");
const mongoose = require("mongoose");
const cron     = require("node-cron");

const authRoutes          = require("./routes/auth");
const attendanceRoutes    = require("./routes/attendance");
const employeeRoutes      = require("./routes/employees");
const portalRoutes        = require("./routes/portal");
const resourceRoutes      = require("./routes/resources");
const crmDataRoutes       = require("./routes/crmData");
const crmLeadsRoutes      = require("./routes/crmLeads");
const salesWorkRoutes     = require("./routes/salesWork");
const uploadsRoutes       = require("./routes/uploads");
const leadsRoutes         = require("./routes/leads");
const salesTargetsRoutes  = require("./routes/salesTargets");
const { markAbsentIfDue, markAbsentToday } = require("./jobs/markAbsent");
const { seedRequiredAccounts } = require("./seed");

const app  = express();
const PORT = process.env.PORT || 5001;
const IS_PRODUCTION = process.env.NODE_ENV === "production";

if (!process.env.MONGODB_URI) {
  throw new Error("MONGODB_URI is required.");
}
if (IS_PRODUCTION && !process.env.OWNER_PASSWORD) {
  throw new Error("OWNER_PASSWORD is required in production.");
}

/* ─── CORS ─── */
const allowedOrigins = (process.env.CLIENT_ORIGINS || "http://localhost:5174")
  .split(",").map((o) => o.trim());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "5mb" }));
app.use(express.static("uploads"));
app.disable("x-powered-by");

/* ════════════════════════════════════════════
   ROUTES
════════════════════════════════════════════ */
app.use("/api/auth",       authRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/employees",  employeeRoutes);
app.use("/api/portal",     portalRoutes);
app.use("/api/resources",  resourceRoutes);
app.use("/api/crm-data",       crmDataRoutes);
app.use("/api/crm-data/leads", crmLeadsRoutes);
app.use("/api/sales-work",     salesWorkRoutes);
app.use("/api/uploads",        uploadsRoutes);
app.use("/api/leads",          leadsRoutes);
app.use("/api/sales-targets",  salesTargetsRoutes);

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
   CRON JOBS
════════════════════════════════════════════ */
function startCronJobs() {
  /* Absent check — 6:00 PM IST (12:30 UTC), Mon–Sat */
  cron.schedule("*/5 18-23 * * 1-6", async () => {
    console.log("[Cron] 6PM IST — absent check");
    try { await markAbsentIfDue(); }
    catch (e) { console.error("[Cron] Absent error:", e.message); }
  }, { timezone: "Asia/Kolkata" });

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
    const shouldSeedAccounts = process.env.SEED_DEFAULT_ACCOUNTS === "true"
      || (!IS_PRODUCTION && process.env.SEED_DEFAULT_ACCOUNTS !== "false");
    if (shouldSeedAccounts) {
      await seedRequiredAccounts({ connect: false, disconnect: false });
    }
    await markAbsentIfDue();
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
