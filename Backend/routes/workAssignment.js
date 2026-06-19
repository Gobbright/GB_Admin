const router = require("express").Router();
const WorkItem = require("../models/WorkItem");
const Report = require("../models/Report");
const SalesTarget = require("../models/SalesTarget");
const UserAccount = require("../models/UserAccount");
const { createNotification, notifyRole } = require("../utils/notifications");
const { sendWorkAssignedEmail } = require("../utils/emailService");

function getToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getYesterday() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function verifiedEmailRecipients(account = {}) {
  return [...new Set([
    account.emailVerified ? account.email : "",
    account.personalEmailVerified ? account.personalEmail : "",
    account.officeEmailVerified ? account.officeEmail : "",
  ].map((email) => String(email || "").trim().toLowerCase()).filter(Boolean))];
}

function todayKey() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

async function saveWorkCompletionReport(workItem, assignee = {}, manager = {}) {
  const employeeId = String(workItem.assignedTo || "").toUpperCase();
  const employeeName = workItem.assignedToName || assignee.name || employeeId;
  const period = `${todayKey()}:work:${workItem._id}`;
  const content = [
    `Work: ${workItem.title}`,
    `Employee: ${employeeName} (${employeeId})`,
    `Assigned By: ${workItem.assignedByName || manager.name || workItem.assignedBy || "-"}`,
    "Status: Completed",
    `Completed At: ${workItem.completedAt ? new Date(workItem.completedAt).toLocaleString("en-IN") : new Date().toLocaleString("en-IN")}`,
    "",
    "Completion Notes:",
    workItem.completionSummary || "-",
  ].join("\n");
  await Report.findOneAndUpdate(
    { employeeId, type: "work_completion", period },
    {
      $set: {
        employeeId,
        employeeName,
        type: "work_completion",
        period,
        title: `Work Completed - ${workItem.title}`,
        content,
        status: "submitted",
        reviewedBy: String(workItem.assignedBy || "").toUpperCase(),
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
}

// Manager assigns work to employee
router.post("/assign", async (req, res) => {
  try {
    const { title, description, assignedTo, targetAmount, dueDate, priority = "medium" } = req.body;
    const assignedBy = String(req.headers["x-user-id"] || req.body.assignedBy || "").toUpperCase();
    const assigneeId = String(assignedTo || "").toUpperCase();

    if (!title || !assignedTo) {
      return res.status(400).json({ success: false, message: "Title and assignedTo are required" });
    }

    const assignee = await UserAccount.findOne({
      $or: [{ employeeId: assigneeId }, { userId: assigneeId }],
      status: "active",
    }).select("employeeId userId name email emailVerified personalEmail personalEmailVerified officeEmail officeEmailVerified role adminType").lean();

    const workItem = new WorkItem({
      title: title.trim(),
      description: (description || "").trim(),
      assignedTo: assigneeId,
      assignedToName: assignee?.name || assigneeId,
      assignedBy,
      assignedByName: String(req.headers["x-user-name"] || req.body.assignedByName || assignedBy),
      status: "assigned",
      priority,
      dueDate: dueDate ? new Date(dueDate) : new Date(),
      targetDetails: targetAmount ? JSON.stringify({ amount: targetAmount }) : "",
    });

    await workItem.save();
    await createNotification({
      recipientId: workItem.assignedTo,
      recipientRole: assignee?.role || "employee",
      senderId: assignedBy,
      type: "work_assigned",
      title: "New work assigned",
      message: workItem.description || "A new item was assigned to you.",
      clientName: workItem.title,
      visitId: String(workItem._id),
      link: assignee?.role === "admin"
        ? "/manager/workspace/work/assigned-work"
        : "/employee/workspace/work/my-all-work",
    }).catch(() => null);
    await notifyRole("super_admin", {
      senderId: assignedBy,
      type: "work_assigned",
      title: "New work assigned",
      message: `${assignedBy || "Manager"} assigned ${workItem.title} to ${assignee?.name || workItem.assignedTo}.`,
      clientName: workItem.title,
      visitId: String(workItem._id),
      link: "/super-admin/workspace/work/assigned-work",
    }).catch(() => null);
    const recipients = verifiedEmailRecipients(assignee);
    if (recipients.length) {
      await sendWorkAssignedEmail({
        to: recipients,
        assigneeName: assignee.name,
        assignerName: assignedBy,
        work: workItem,
      }).catch(() => null);
    }
    console.log(`[WORK] Assigned to ${assignedTo}: ${title}`);

    res.json({
      success: true,
      message: "Work assigned successfully",
      workItem: {
        id: workItem._id,
        title: workItem.title,
        assignedTo: workItem.assignedTo,
        status: workItem.status,
        dueDate: workItem.dueDate,
      },
    });
  } catch (error) {
    console.error("[WORK ASSIGN ERROR]", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Employee view assigned work for today
router.get("/assigned/today/:employeeId", async (req, res) => {
  try {
    const employeeId = String(req.params.employeeId || "").toUpperCase();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const workItems = await WorkItem.find({
      assignedTo: employeeId,
      $or: [
        { createdAt: { $gte: today, $lt: tomorrow } },
        { dueDate: { $gte: today, $lt: tomorrow } },
      ],
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      date: getToday(),
      workItems: workItems.map((w) => ({
        id: w._id,
        title: w.title,
        description: w.description,
        status: w.status,
        priority: w.priority,
        dueDate: w.dueDate,
        targetDetails: w.targetDetails ? JSON.parse(w.targetDetails) : null,
        createdAt: w.createdAt,
      })),
    });
  } catch (error) {
    console.error("[WORK FETCH ERROR]", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Employee view pending work from yesterday
router.get("/pending/:employeeId", async (req, res) => {
  try {
    const employeeId = String(req.params.employeeId || "").toUpperCase();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);

    const pendingWork = await WorkItem.find({
      assignedTo: employeeId,
      status: { $in: ["assigned", "pending", "in_progress"] },
      createdAt: { $lt: yesterday },
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      pendingCount: pendingWork.length,
      pendingWork: pendingWork.map((w) => ({
        id: w._id,
        title: w.title,
        status: w.status,
        daysOverdue: Math.floor((new Date() - w.createdAt) / (1000 * 60 * 60 * 24)),
        createdAt: w.createdAt,
      })),
    });
  } catch (error) {
    console.error("[PENDING WORK ERROR]", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get or create daily report (empty initially)
router.get("/report/daily/:employeeId", async (req, res) => {
  try {
    const employeeId = String(req.params.employeeId || "").toUpperCase();
    const today = getToday();

    let report = await Report.findOne({
      employeeId,
      type: "daily",
      period: today,
    });

    if (!report) {
      // Return empty report structure (not created in DB yet)
      return res.json({
        success: true,
        report: {
          employeeId,
          type: "daily",
          period: today,
          title: `Daily Report - ${today}`,
          content: "", // Empty initially
          workItems: [],
          targetAmount: 0,
          completed: 0,
        },
      });
    }

    // Get work items and targets for this date
    const dateStart = new Date(today);
    dateStart.setHours(0, 0, 0, 0);
    const dateEnd = new Date(today);
    dateEnd.setHours(23, 59, 59, 999);

    const assignedWork = await WorkItem.find({
      assignedTo: employeeId,
      createdAt: { $gte: dateStart, $lte: dateEnd },
    });

    const target = await SalesTarget.findOne({
      employeeId,
      period: today,
    });

    res.json({
      success: true,
      report: {
        id: report._id,
        employeeId: report.employeeId,
        type: report.type,
        period: report.period,
        title: report.title,
        content: report.content,
        status: report.status,
        workItems: assignedWork.map((w) => ({
          id: w._id,
          title: w.title,
          status: w.status,
        })),
        targetAmount: target?.targetAmount || 0,
        completed: target?.completed || 0,
        createdAt: report.createdAt,
        updatedAt: report.updatedAt,
      },
    });
  } catch (error) {
    console.error("[REPORT FETCH ERROR]", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Submit/save daily report with work data
router.post("/report/daily/:employeeId", async (req, res) => {
  try {
    const employeeId = String(req.params.employeeId || "").toUpperCase();
    const { title, content } = req.body;
    const today = getToday();

    let report = await Report.findOne({
      employeeId,
      type: "daily",
      period: today,
    });

    if (!report) {
      report = new Report({
        employeeId,
        employeeName: req.headers["x-user-name"] || "Employee",
        type: "daily",
        period: today,
        title: title || `Daily Report - ${today}`,
        content: content || "",
        status: "submitted",
      });
    } else {
      report.title = title || report.title;
      report.content = content || report.content;
      report.status = "submitted";
    }

    await report.save();
    console.log(`[REPORT] Daily report saved for ${employeeId}`);

    res.json({
      success: true,
      message: "Report saved successfully",
      report: {
        id: report._id,
        period: report.period,
        status: report.status,
      },
    });
  } catch (error) {
    console.error("[REPORT SAVE ERROR]", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Complete work and add points
router.patch("/complete/:workId", async (req, res) => {
  try {
    const { workId } = req.params;
    const { completionSummary, completionPoints } = req.body;

    const workItem = await WorkItem.findById(workId);
    if (!workItem) {
      return res.status(404).json({ success: false, message: "Work item not found" });
    }

    workItem.status = "completed";
    workItem.completedAt = new Date();
    workItem.completionSummary = completionSummary || "";
    workItem.completionPoints = parseInt(completionPoints) || 0;

    await workItem.save();
    const [assignee, manager] = await Promise.all([
      UserAccount.findOne({ $or: [{ employeeId: workItem.assignedTo }, { userId: workItem.assignedTo }] }).lean(),
      UserAccount.findOne({ $or: [{ employeeId: workItem.assignedBy }, { userId: workItem.assignedBy }] }).lean(),
    ]);
    await saveWorkCompletionReport(workItem, assignee, manager).catch(() => null);
    const recipients = verifiedEmailRecipients(manager);
    if (recipients.length) {
      await sendWorkAssignedEmail({
        to: recipients,
        assigneeName: manager?.name || workItem.assignedBy,
        assignerName: assignee?.name || workItem.assignedTo,
        work: {
          ...workItem.toObject(),
          title: `Completed: ${workItem.title}`,
          description: workItem.completionSummary || workItem.description,
        },
      }).catch(() => null);
    }
    console.log(`[WORK] Completed: ${workItem.title} with ${completionPoints} points`);

    res.json({
      success: true,
      message: "Work completed successfully",
      workItem: {
        id: workItem._id,
        title: workItem.title,
        status: workItem.status,
        completionPoints: workItem.completionPoints,
      },
    });
  } catch (error) {
    console.error("[WORK COMPLETE ERROR]", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get manager's assigned work with employee status
router.get("/manager/assigned", async (req, res) => {
  try {
    const managerId = String(req.headers["x-user-id"] || "").toUpperCase();

    const workItems = await WorkItem.find({ assignedBy: managerId }).sort({ createdAt: -1 });

    const response = workItems.map(work => ({
      id: work._id,
      title: work.title,
      description: work.description,
      assignedTo: work.assignedTo,
      assignedToName: work.assignedToName || work.assignedTo,
      status: work.status,
      priority: work.priority,
      dueDate: work.dueDate,
      completionPoints: work.completionPoints || 0,
      completionSummary: work.completionSummary || "",
      completedAt: work.completedAt,
      createdAt: work.createdAt,
      updatedAt: work.updatedAt,
    }));

    res.json({
      success: true,
      totalAssigned: response.length,
      completed: response.filter(w => w.status === "completed").length,
      pending: response.filter(w => w.status !== "completed").length,
      workItems: response,
    });
  } catch (error) {
    console.error("[MANAGER WORK VIEW ERROR]", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get target amount for employee today
router.get("/target/:employeeId/:date", async (req, res) => {
  try {
    const employeeId = String(req.params.employeeId || "").toUpperCase();
    const date = req.params.date || getToday();

    const target = await SalesTarget.findOne({
      employeeId,
      period: date,
    });

    if (!target) {
      return res.json({
        success: true,
        target: {
          employeeId,
          period: date,
          targetAmount: 0,
          completed: 0,
          pending: 0,
        },
      });
    }

    res.json({
      success: true,
      target: {
        id: target._id,
        employeeId: target.employeeId,
        period: target.period,
        targetAmount: target.targetAmount || 0,
        completed: target.completed || 0,
        pending: (target.targetAmount || 0) - (target.completed || 0),
        createdAt: target.createdAt,
      },
    });
  } catch (error) {
    console.error("[TARGET FETCH ERROR]", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update work item status
router.patch("/work/:workId/status", async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ["assigned", "pending", "in_progress", "completed"];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }

    const workItem = await WorkItem.findByIdAndUpdate(
      req.params.workId,
      {
        status,
        completedAt: status === "completed" ? new Date() : null,
      },
      { new: true }
    );

    if (!workItem) {
      return res.status(404).json({ success: false, message: "Work item not found" });
    }

    console.log(`[WORK] Status updated: ${workItem.title} -> ${status}`);

    res.json({
      success: true,
      workItem: {
        id: workItem._id,
        title: workItem.title,
        status: workItem.status,
      },
    });
  } catch (error) {
    console.error("[WORK UPDATE ERROR]", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
