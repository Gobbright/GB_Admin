require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const cron = require("node-cron");
const path = require("path");

const authRoutes = require("./routes/auth");
const attendanceRoutes = require("./routes/attendance");
const employeeRoutes = require("./routes/employees");
const portalRoutes = require("./routes/portal");
const resourceRoutes = require("./routes/resources");
const crmDataRoutes = require("./routes/crmData");
const crmLeadsRoutes = require("./routes/crmLeads");
const salesWorkRoutes = require("./routes/salesWork");
const uploadsRoutes = require("./routes/uploads");
const leadsRoutes = require("./routes/leads");
const salesTargetsRoutes = require("./routes/salesTargets");
const notificationsRoutes = require("./routes/notifications");
const personDetailsRoutes = require("./routes/personDetails");
const workAssignmentRoutes = require("./routes/workAssignment");
const targetManagementRoutes = require("./routes/targetManagement");
const employeeHierarchyRoutes = require("./routes/employeeHierarchy");
const userFolderRoutes = require("./routes/userFolder");
const level2HRAdminRoutes = require("./routes/level2HRAdmin");
const level3ManagerRoutes = require("./routes/level3Manager");
const leaveStatusRoutes = require("./routes/leaveStatus");
const folderManagementRoutes = require("./routes/folderManagement");
const leadAutoAssignmentRoutes = require("./routes/leadAutoAssignment");
const { markAbsentIfDue, markAbsentToday } = require("./jobs/markAbsent");
const { sendTodayFollowUpReminders } = require("./jobs/followUpReminders");
const { sendTodayLeadFollowUpReport } = require("./jobs/leadFollowUpReport");
const { seedRequiredAccounts } = require("./seed");
const { requestLogger } = require("./utils/logger");

const app = express();
const PORT = process.env.PORT || 5001;
const IS_PRODUCTION = process.env.NODE_ENV === "production";
const DISABLE_MAINTENANCE_JOBS = process.env.DISABLE_MAINTENANCE_JOBS === "true";

if (!process.env.MONGODB_URI) {
  throw new Error("MONGODB_URI is required.");
}
if (IS_PRODUCTION && !process.env.OWNER_PASSWORD) {
  throw new Error("OWNER_PASSWORD is required in production.");
}

const defaultClientOrigins = IS_PRODUCTION
  ? "https://goadmin.gobrightglobal.com"
  : "http://localhost:5173,http://127.0.0.1:5173";
const allowedOrigins = (process.env.CLIENT_ORIGINS || defaultClientOrigins)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors((req, callback) => {
  const origin = req.get("origin");
  let allowOrigin = false;

  if (!origin || allowedOrigins.includes(origin)) {
    allowOrigin = true;
  } else {
    try {
      allowOrigin = new URL(origin).host === req.get("host");
    } catch {
      allowOrigin = false;
    }
  }

  callback(null, {
    origin: allowOrigin,
  });
}));
app.use(express.json({ limit: "5mb" }));
app.use(express.static("uploads", {
  maxAge: IS_PRODUCTION ? "7d" : 0,
  etag: true,
}));
app.use(requestLogger);
app.disable("x-powered-by");

app.use("/api/auth", authRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/portal", portalRoutes);
app.use("/api/resources", resourceRoutes);
app.use("/api/crm-data", crmDataRoutes);
app.use("/api/crm-data/leads", crmLeadsRoutes);
app.use("/api/sales-work", salesWorkRoutes);
app.use("/api/uploads", uploadsRoutes);
app.use("/api/leads", leadsRoutes);
app.use("/api/sales-targets", salesTargetsRoutes);
app.use("/api/notifications", notificationsRoutes);
app.use("/api/person-details", personDetailsRoutes);
app.use("/api/work", workAssignmentRoutes);
app.use("/api/target", targetManagementRoutes);
app.use("/api/employeeHierarchy", employeeHierarchyRoutes);
app.use("/api/userFolder", userFolderRoutes);
app.use("/api/level2HRAdmin", level2HRAdminRoutes);
app.use("/api/level3Manager", level3ManagerRoutes);
app.use("/api/leaveStatus", leaveStatusRoutes);
app.use("/api/folders", folderManagementRoutes);
app.use("/api/leadAutoAssignment", leadAutoAssignmentRoutes);

app.get("/api/health", (_, res) =>
  res.json({ status: "ok", service: "GoBright Admin API" })
);

app.get("/api/db-status", async (_, res) => {
  try {
    const stats = await mongoose.connection.db.command({ dbStats: 1 });
    const usedMB = ((stats.dataSize + stats.indexSize) / 1024 / 1024).toFixed(2);
    const limitMB = Number(process.env.DB_STORAGE_LIMIT_MB || 512);
    const percent = ((usedMB / limitMB) * 100).toFixed(1);
    const status = percent >= 90 ? "critical" : percent >= 80 ? "warning" : "ok";
    res.json({ usedMB: Number(usedMB), limitMB, percent: Number(percent), status });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

const frontendDistPath = path.resolve(__dirname, "../Frontend/dist");
app.use(express.static(frontendDistPath, {
  etag: true,
  immutable: IS_PRODUCTION,
  maxAge: IS_PRODUCTION ? "1y" : 0,
  setHeaders(res, filePath) {
    if (filePath.endsWith("index.html")) {
      res.setHeader("Cache-Control", "no-cache");
    }
  },
}));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/")) return next();
  return res.sendFile(path.join(frontendDistPath, "index.html"), (error) => {
    if (error) next();
  });
});

// Global error handler middleware
app.use((err, req, res, next) => {
  console.error("[Error Handler]", err.message);
  const status = err.status || 500;
  const message = IS_PRODUCTION ? "Internal Server Error" : err.message;
  res.status(status).json({ success: false, error: message });
});

function startCronJobs() {
  cron.schedule("*/5 18-23 * * 1-6", async () => {
    console.log("[Cron] 6PM IST - absent check");
    try {
      await markAbsentIfDue();
    } catch (e) {
      console.error("[Cron] Absent error:", e.message);
    }
  }, { timezone: "Asia/Kolkata" });

  cron.schedule("30 18 * * 6", async () => {
    console.log("[Cron] Sunday IST - marking Leave");
    try {
      await markAbsentToday();
    } catch (e) {
      console.error("[Cron] Leave error:", e.message);
    }
  }, { timezone: "UTC" });

  cron.schedule("0 6 * * *", async () => {
    console.log("[Cron] 6AM IST - follow-up lead reminders");
    try {
      await sendTodayFollowUpReminders();
    } catch (e) {
      console.error("[Cron] Follow-up reminder error:", e.message);
    }
  }, { timezone: "Asia/Kolkata" });

  cron.schedule("0 18 * * *", async () => {
    console.log("[Cron] 6PM IST - daily lead follow-up report for managers");
    try {
      await sendTodayLeadFollowUpReport();
    } catch (e) {
      console.error("[Cron] Lead follow-up report error:", e.message);
    }
  }, { timezone: "Asia/Kolkata" });

  console.log("[Cron] All jobs scheduled.");
}

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("MongoDB connected - gobright (Admin)");
    const primaryServer = app.listen(PORT, () =>
      console.log(`GoBright Admin API running on port ${PORT}`)
    );

    primaryServer.on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        console.error(`Port ${PORT} already in use. Run: npx kill-port ${PORT}`);
      } else {
        console.error("Server error:", err.message);
      }
      process.exit(1);
    });

    const shouldSeedAccounts = process.env.SEED_DEFAULT_ACCOUNTS === "true"
      || (!IS_PRODUCTION && process.env.SEED_DEFAULT_ACCOUNTS !== "false");

    if (DISABLE_MAINTENANCE_JOBS) {
      console.log("[Maintenance] Startup maintenance and cron jobs disabled.");
    } else {
      Promise.resolve()
        .then(() => shouldSeedAccounts
          ? seedRequiredAccounts({ connect: false, disconnect: false })
          : null)
        .then(() => markAbsentIfDue())
        .then(() => startCronJobs())
        .catch((error) => console.error("Startup maintenance error:", error.message));
    }

    return primaryServer;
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
