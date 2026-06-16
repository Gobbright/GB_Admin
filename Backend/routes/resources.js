const router = require("express").Router();
const ExcelJS = require("exceljs");
const ActivityLog = require("../models/ActivityLog");
const LeaveRequest = require("../models/LeaveRequest");
const Payroll = require("../models/Payroll");
const Report = require("../models/Report");
const WorkItem = require("../models/WorkItem");
const Attendance = require("../models/Attendance");
const Employee = require("../models/Employee");
const UserAccount = require("../models/UserAccount");
const { readAuthToken } = require("../utils/authToken");
const { createNotification, findReportingManager, notifyRole } = require("../utils/notifications");
const { sendLeaveApprovalEmail, sendPermissionApprovalEmail } = require("../utils/emailService");

const resources = {
  activities: { model: ActivityLog, sort: { createdAt: -1 } },
  leaves: { model: LeaveRequest, sort: { createdAt: -1 } },
  payrolls: { model: Payroll, sort: { month: -1, employeeId: 1 } },
  reports: { model: Report, sort: { createdAt: -1 } },
  work: { model: WorkItem, sort: { createdAt: -1 } },
};

function getResource(req, res) {
  const resource = resources[req.params.resource];
  if (!resource) {
    res.status(404).json({ success: false, message: "Unknown resource." });
    return null;
  }
  return resource;
}

function actorId(actor = {}) {
  return String(actor.employeeId || actor.userId || "").toUpperCase();
}

function departmentKey(value = "") {
  const normalized = String(value).trim().toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (normalized.includes("creative")) return "creative";
  if (normalized.includes("digital") && normalized.includes("market")) return "digital-marketing";
  if (normalized === "it" || normalized.includes("information technology") || normalized.includes("it team")) return "it";
  if (normalized.includes("sales")) return "sales";
  if (normalized.includes("crm")) return "crm";
  return normalized.replace(/\s+/g, "-");
}

function canViewAllWork(actor = {}) {
  return actor.role === "super_admin"
    || (actor.role === "admin" && ["admin", "hr", "administrative"].includes(actor.adminType || ""));
}

function canAssignAllWork(actor = {}) {
  return actor.role === "super_admin";
}

function isManager(actor = {}) {
  return actor.role === "admin" && actor.adminType === "manager";
}

function workMutationActor(req, res) {
  const actor = readAuthToken(req);
  if (!actor) {
    res.status(401).json({ success: false, message: "Please sign in again." });
    return null;
  }
  return actor;
}

function resourceActor(req, res) {
  const actor = readAuthToken(req);
  if (!actor) {
    res.status(401).json({ success: false, message: "Please sign in again." });
    return null;
  }
  return actor;
}

function canManagePeopleData(actor = {}) {
  return actor.role === "super_admin"
    || (actor.role === "admin" && ["admin", "hr", "administrative"].includes(actor.adminType || ""));
}

async function departmentEmployeeIds(actor = {}) {
  if (!actor.department) return [];
  const [accounts, employees] = await Promise.all([
    UserAccount.find({
      department: actor.department,
      status: "active",
    }).select("employeeId userId").lean(),
    Employee.find({
      department: actor.department,
      status: { $ne: "inactive" },
    }).select("employeeId").lean(),
  ]);
  return [...new Set([
    ...accounts.map((account) => actorId(account)),
    ...employees.map((employee) => actorId(employee)),
  ].filter(Boolean))];
}

async function scopePeopleResource(resourceName, actor, filter) {
  if (canManagePeopleData(actor)) return;
  if (actor.role === "employee") {
    filter.employeeId = actorId(actor);
    return;
  }
  if (isManager(actor) && ["leaves", "reports"].includes(resourceName)) {
    if (String(filter.employeeId || "").toUpperCase() === actorId(actor)) {
      filter.employeeId = actorId(actor);
      return;
    }
    const ids = await departmentEmployeeIds(actor);
    filter.$or = [
      { employeeId: { $in: ids } },
      { department: actor.department },
    ];
    return;
  }
  filter.employeeId = "__NO_ACCESS__";
}

async function findWorkTarget(value) {
  const id = String(value || "").trim().toUpperCase();
  if (!id) return null;
  return UserAccount.findOne({
    $or: [{ userId: id }, { employeeId: id }],
    status: "active",
  }).lean();
}

function assignmentFields(body = {}) {
  return {
    title: body.title,
    description: body.description,
    clientName: body.clientName,
    clientId: body.clientId,
    assignedTo: body.assignedTo,
    priority: body.priority,
    dueDate: body.dueDate,
    assignmentType: body.assignmentType,
    targetDetails: body.targetDetails,
  };
}

function dateValues(fromDate, toDate) {
  const values = [];
  const cursor = new Date(fromDate);
  const end = new Date(toDate);
  cursor.setUTCHours(0, 0, 0, 0);
  end.setUTCHours(0, 0, 0, 0);
  while (cursor <= end) {
    values.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return values;
}

async function syncApprovedLeaveAttendance(record) {
  if (record.type !== "leave" || record.status !== "approved") return;
  const employee = await Employee.findOne({ employeeId: record.employeeId }).lean();
  if (!employee) return;
  await Promise.all(dateValues(record.fromDate, record.toDate).map(async (date) => {
    const existing = await Attendance.findOne({ employeeId: record.employeeId, date });
    if (existing?.inTime) return;
    await Attendance.findOneAndUpdate(
      { employeeId: record.employeeId, date },
      {
        $set: {
          employeeName: employee.name,
          position: employee.position,
          isAbsent: false,
          isLeave: true,
        },
      },
      { upsert: true, new: true },
    );
  }));
}

router.get("/work/export", async (req, res) => {
  try {
    const actor = workMutationActor(req, res);
    if (!actor) return;
    const filter = {};
    if (req.query.assignmentType && req.query.assignmentType !== "all") {
      filter.assignmentType = req.query.assignmentType;
    }
    if (req.query.status === "active") {
      filter.status = { $ne: "completed" };
    } else if (["assigned", "pending", "in_progress", "completed"].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    if (actor.role === "employee") {
      filter.assignedTo = actorId(actor);
    } else if (isManager(actor)) {
      const managerDepartmentKey = departmentKey(actor.department);
      filter.$or = managerDepartmentKey
        ? [
            { departmentKey: managerDepartmentKey },
            { departmentKey: "", assignedBy: actorId(actor) },
            { departmentKey: { $exists: false }, assignedBy: actorId(actor) },
          ]
        : [{ assignedBy: actorId(actor) }];
    } else if (!canViewAllWork(actor)) {
      return res.status(403).json({ success: false, message: "You do not have permission to export work." });
    }

    const records = await WorkItem.find(filter).sort({ createdAt: -1 }).limit(500).lean();
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Work");
    worksheet.columns = [
      { header: "Title", key: "title", width: 28 },
      { header: "Client", key: "clientName", width: 24 },
      { header: "Employee", key: "assignedTo", width: 16 },
      { header: "Assigned By", key: "assignedBy", width: 16 },
      { header: "Department", key: "department", width: 22 },
      { header: "Priority", key: "priority", width: 12 },
      { header: "Status", key: "status", width: 14 },
      { header: "Type", key: "assignmentType", width: 12 },
      { header: "Due Date", key: "dueDate", width: 16 },
      { header: "Description", key: "description", width: 40 },
      { header: "Target", key: "targetDetails", width: 30 },
      { header: "Completion Summary", key: "completionSummary", width: 40 },
    ];
    records.forEach((record) => worksheet.addRow({
      ...record,
      status: String(record.status || "").replace("_", " "),
      dueDate: record.dueDate ? new Date(record.dueDate).toLocaleDateString("en-IN") : "",
    }));
    worksheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    worksheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE32028" } };
    worksheet.views = [{ state: "frozen", ySplit: 1 }];
    worksheet.autoFilter = { from: "A1", to: "L1" };

    const buffer = await workbook.xlsx.writeBuffer();
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", 'attachment; filename="work-export.xlsx"');
    return res.send(Buffer.from(buffer));
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/:resource", async (req, res) => {
  try {
    const resource = getResource(req, res);
    if (!resource) return;

    const allowedFilters = ["employeeId", "assignedTo", "assignedBy", "department", "departmentKey", "status", "type", "month", "period", "assignmentType"];
    const filter = {};
    allowedFilters.forEach((key) => {
      if (req.query[key]) filter[key] = req.query[key];
    });

    if (req.params.resource === "work") {
      const actor = workMutationActor(req, res);
      if (!actor) return;
      if (actor.role === "employee") {
        filter.assignedTo = actorId(actor);
      } else if (isManager(actor)) {
        const managerDepartmentKey = departmentKey(actor.department);
        filter.$or = managerDepartmentKey
          ? [
              { departmentKey: managerDepartmentKey },
              { departmentKey: "", assignedBy: actorId(actor) },
              { departmentKey: { $exists: false }, assignedBy: actorId(actor) },
            ]
          : [{ assignedBy: actorId(actor) }];
      } else if (!canViewAllWork(actor)) {
        return res.status(403).json({ success: false, message: "You do not have permission to view work." });
      }
    } else {
      const actor = resourceActor(req, res);
      if (!actor) return;
      if (req.params.resource === "activities" && !canManagePeopleData(actor)) {
        return res.status(403).json({ success: false, message: "You do not have permission to view activity logs." });
      }
      await scopePeopleResource(req.params.resource, actor, filter);
    }

    const records = await resource.model.find(filter).sort(resource.sort).limit(500);
    return res.json({ success: true, records });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.post("/:resource", async (req, res) => {
  try {
    const resource = getResource(req, res);
    if (!resource) return;
    let actor;
    let target;
    if (req.params.resource === "work") {
      actor = workMutationActor(req, res);
      if (!actor) return;
      if (!canAssignAllWork(actor) && !isManager(actor)) {
        return res.status(403).json({ success: false, message: "Only managers can assign work." });
      }
      target = await findWorkTarget(req.body.assignedTo);
      if (!target || !(target.role === "employee" || target.adminType === "manager")) {
        return res.status(400).json({ success: false, message: "Select an active manager or employee." });
      }
      if (isManager(actor) && (
        target.role !== "employee"
        || (departmentKey(actor.department) && departmentKey(target.department) !== departmentKey(actor.department))
      )) {
        return res.status(403).json({ success: false, message: "Managers can assign work only to their department employees." });
      }
      req.body.assignedBy = actorId(actor);
      req.body.assignedTo = actorId(target);
      req.body.department = target.department || "";
      req.body.departmentKey = departmentKey(target.department);
    } else {
      actor = resourceActor(req, res);
      if (!actor) return;
      if (["payrolls", "activities"].includes(req.params.resource) && !canManagePeopleData(actor)) {
        return res.status(403).json({ success: false, message: "You do not have permission to create this record." });
      }
      if (["leaves", "reports"].includes(req.params.resource) && !canManagePeopleData(actor)) {
        const [account, employee] = await Promise.all([
          UserAccount.findOne({
            $or: [{ employeeId: actorId(actor) }, { userId: actorId(actor) }],
          }).select("name role adminType department").lean(),
          Employee.findOne({ employeeId: actorId(actor) }).select("name department").lean(),
        ]);
        req.body.employeeId = actorId(actor);
        req.body.employeeName = account?.name || employee?.name || req.body.employeeName || actorId(actor);
        req.body.department = account?.department || employee?.department || actor.department || req.body.department || "";
        if (req.params.resource === "leaves") {
          req.body.requesterRole = actor.role === "admin" ? "admin" : "employee";
          req.body.requesterAdminType = actor.adminType || account?.adminType || "";
        }
      }
    }
    if (req.params.resource === "leaves" && req.body.type === "permission") {
      const permissionDate = new Date(req.body.fromDate || Date.now());
      const monthStart = new Date(permissionDate.getFullYear(), permissionDate.getMonth(), 1);
      const nextMonthStart = new Date(permissionDate.getFullYear(), permissionDate.getMonth() + 1, 1);
      const monthlyPermissionCount = await resource.model.countDocuments({
        employeeId: String(req.body.employeeId || "").toUpperCase(),
        type: "permission",
        status: { $ne: "rejected" },
        fromDate: { $gte: monthStart, $lt: nextMonthStart },
      });
      if (monthlyPermissionCount >= 4) {
        return res.status(400).json({ success: false, message: "Monthly permission limit reached. Only 4 permission requests allowed." });
      }
    }
    const record = await resource.model.create(req.body);
    if (req.params.resource === "leaves") {
      const leaveNotification = {
        senderId: record.employeeId,
        type: "leave_submitted",
        title: `${record.employeeName} submitted ${record.type} request`,
        message: `${record.leaveType || record.type}${record.permissionTime ? ` at ${record.permissionTime}` : ""}: ${record.reason}`,
        clientName: record.employeeName,
        visitId: String(record._id),
      };
      if (record.requesterRole === "admin") {
        await notifyRole("super_admin", {
          ...leaveNotification,
          link: "/super-admin/workspace/leave/leave-requests",
        }).catch(() => null);
      } else {
        const managerId = await findReportingManager(record.employeeId);
        if (managerId) {
          await createNotification({
            ...leaveNotification,
            recipientId: managerId,
            recipientRole: "admin",
            link: "/manager/workspace/leave/employee-leave-requests",
          }).catch(() => null);
        }
      }
    }
    if (req.params.resource === "work") {
      await createNotification({
        recipientId: record.assignedTo,
        recipientRole: target?.role || "",
        senderId: record.assignedBy,
        type: "work_assigned",
        title: record.assignmentType === "target" ? "New target assigned" : "New work assigned",
        message: record.description || record.targetDetails || "A new item was assigned to you.",
        clientName: record.clientName || record.title,
        visitId: String(record._id),
        link: target?.role === "employee" ? "/employee/workspace/work/my-all-work" : "",
      }).catch(() => null);
    }
    if (req.params.resource === "reports") {
      const employeeId = String(record.employeeId || "").toUpperCase();
      const recipientId = actor.role === "admin"
        ? ""
        : await findReportingManager(employeeId);
      const notification = {
        senderId: employeeId,
        type: "report_submitted",
        title: `${record.employeeName} submitted a ${record.type} report`,
        message: record.title,
        visitId: String(record._id),
        link: actor.role === "admin"
          ? "/super-admin/workspace/reports"
          : "/manager/workspace/reports/create-report",
      };
      if (actor.role === "admin") {
        await notifyRole("super_admin", notification).catch(() => null);
      } else if (recipientId) {
        await createNotification({ ...notification, recipientId, recipientRole: "admin" }).catch(() => null);
      }
    }
    return res.status(201).json({ success: true, record });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.put("/:resource/:id", async (req, res) => {
  try {
    const resource = getResource(req, res);
    if (!resource) return;
    let actor;
    let current;
    if (req.params.resource === "work") {
      actor = workMutationActor(req, res);
      if (!actor) return;
      current = await WorkItem.findById(req.params.id);
      if (!current) return res.status(404).json({ success: false, message: "Record not found." });

      if (actor.role === "employee") {
        if (current.assignedTo !== actorId(actor)) {
          return res.status(403).json({ success: false, message: "You can update only your assigned tasks." });
        }
        if (!["in_progress", "pending", "completed"].includes(req.body.status)) {
          return res.status(400).json({ success: false, message: "Invalid task status." });
        }
        if (req.body.status === "completed" && !String(req.body.completionSummary || "").trim()) {
          return res.status(400).json({ success: false, message: "Completion summary is required." });
        }
        req.body = req.body.status === "completed"
          ? {
              status: "completed",
              completedAt: req.body.completedAt || new Date(),
              completionSummary: String(req.body.completionSummary).trim(),
            }
          : req.body.status === "pending"
            ? {
                status: "pending",
                startedAt: current.startedAt || new Date(),
                completedAt: null,
                completionSummary: "",
              }
          : {
              status: "in_progress",
              startedAt: current.startedAt || new Date(),
              completedAt: null,
              completionSummary: "",
            };
      } else {
        if (isManager(actor)) {
          const currentDepartmentKey = current.departmentKey || departmentKey(current.department);
          const managerDepartmentKey = departmentKey(actor.department);
          const ownsLegacyRecord = !currentDepartmentKey && current.assignedBy === actorId(actor);
          if (!ownsLegacyRecord && (!managerDepartmentKey || currentDepartmentKey !== managerDepartmentKey)) {
            return res.status(403).json({ success: false, message: "You can edit only your department work." });
          }
        } else if (!canAssignAllWork(actor)) {
          return res.status(403).json({ success: false, message: "You do not have permission to edit tasks." });
        }

        const target = await findWorkTarget(req.body.assignedTo || current.assignedTo);
        if (!target || !(target.role === "employee" || target.adminType === "manager")) {
          return res.status(400).json({ success: false, message: "Select an active manager or employee." });
        }
        if (isManager(actor) && (
          target.role !== "employee"
          || (departmentKey(actor.department) && departmentKey(target.department) !== departmentKey(actor.department))
        )) {
          return res.status(403).json({ success: false, message: "Managers can assign work only to their department employees." });
        }
        req.body = {
          ...assignmentFields(req.body),
          assignedTo: actorId(target),
          department: target.department || "",
          departmentKey: departmentKey(target.department),
        };
      }
    } else {
      actor = resourceActor(req, res);
      if (!actor) return;
      current = await resource.model.findById(req.params.id).lean();
      if (!current) return res.status(404).json({ success: false, message: "Record not found." });
      const ownsRecord = String(current.employeeId || "").toUpperCase() === actorId(actor);
      if (req.params.resource === "leaves") {
        const departmentIds = isManager(actor) ? await departmentEmployeeIds(actor) : [];
        const canReview = canManagePeopleData(actor)
          || (isManager(actor) && departmentIds.includes(String(current.employeeId).toUpperCase()));
        if (!canReview) return res.status(403).json({ success: false, message: "You cannot review this request." });
        const requestedStatus = req.body.status === "approved" ? "approved" : "rejected";
        const managerReview = isManager(actor) && !canManagePeopleData(actor);
        if (managerReview && current.status !== "pending") {
          return res.status(400).json({ success: false, message: "Only pending requests can be reviewed by manager." });
        }
        if (!managerReview && (current.requesterRole || "employee") === "employee" && current.status !== "manager_approved") {
          return res.status(400).json({ success: false, message: "Employee request must be manager approved before final review." });
        }
        if (!managerReview && (current.requesterRole === "admin" || current.requesterRole === "director") && current.status !== "manager_approved") {
          return res.status(400).json({ success: false, message: "Admin/Director request must be manager approved before final review." });
        }
        const finalStatus = managerReview && requestedStatus === "approved"
          ? "manager_approved"
          : requestedStatus;
        req.body = {
          status: finalStatus,
          reviewedBy: actorId(actor),
          reviewedAt: new Date(),
          reviewNote: req.body.reviewNote || "",
        };
      } else if (!canManagePeopleData(actor) && !(req.params.resource === "reports" && ownsRecord)) {
        return res.status(403).json({ success: false, message: "You cannot update this record." });
      }
    }
    const record = await resource.model.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!record) return res.status(404).json({ success: false, message: "Record not found." });
    if (
      req.params.resource === "work"
      && actor.role === "employee"
      && record.status === "completed"
      && current.status !== "completed"
    ) {
      await createNotification({
        recipientId: current.assignedBy,
        recipientRole: "admin",
        senderId: actorId(actor),
        type: "work_completed",
        title: "Assigned work completed",
        message: record.completionSummary || `${record.title} was completed.`,
        clientName: record.clientName || record.title,
        visitId: String(record._id),
        link: "/manager/workspace/work/completed-work",
      }).catch(() => null);
    }
    if (req.params.resource === "leaves") {
      await syncApprovedLeaveAttendance(record);
      if (record.status === "manager_approved") {
        await notifyRole("super_admin", {
          senderId: actorId(actor),
          type: "leave_manager_approved",
          title: "Leave waiting for Super Admin approval",
          message: `${record.employeeName} ${record.type} request was approved by manager.`,
          clientName: record.employeeName,
          visitId: String(record._id),
          link: "/super-admin/workspace/leave/leave-requests",
        }).catch(() => null);
        const employee = await Employee.findOne({ employeeId: record.employeeId }).select("name email").lean();
        const approver = await UserAccount.findOne({
          $or: [{ employeeId: actorId(actor) }, { userId: actorId(actor) }]
        }).select("name").lean();
        if (employee) {
          const approverName = approver?.name || "Your Manager";
          if (record.type === "permission") {
            await sendPermissionApprovalEmail(employee, "approved", approverName);
          } else {
            await sendLeaveApprovalEmail(employee, "approved", approverName);
          }
        }
      }
      if (record.status === "approved") {
        await createNotification({
          recipientId: record.employeeId,
          recipientRole: "employee",
          senderId: actorId(actor),
          type: "leave_approved",
          title: `${record.type === "permission" ? "Permission" : "Leave"} approved`,
          message: `Your ${record.leaveType || record.type} request has been approved by Super Admin.`,
          clientName: record.employeeName,
          visitId: String(record._id),
          link: "/employee/workspace/leave/leave-permission-history",
        }).catch(() => null);
        const employee = await Employee.findOne({ employeeId: record.employeeId }).select("name email").lean();
        if (employee) {
          if (record.type === "permission") {
            await sendPermissionApprovalEmail(employee, "approved", "Super Admin");
          } else {
            await sendLeaveApprovalEmail(employee, "approved", "Super Admin");
          }
        }
      }
      if (record.status === "rejected") {
        await createNotification({
          recipientId: record.employeeId,
          recipientRole: "employee",
          senderId: actorId(actor),
          type: "leave_rejected",
          title: `${record.type === "permission" ? "Permission" : "Leave"} rejected`,
          message: record.reviewNote || `Your ${record.leaveType || record.type} request was rejected.`,
          clientName: record.employeeName,
          visitId: String(record._id),
          link: "/employee/workspace/leave/leave-permission-history",
        }).catch(() => null);
        const employee = await Employee.findOne({ employeeId: record.employeeId }).select("name email").lean();
        if (employee) {
          if (record.type === "permission") {
            await sendPermissionApprovalEmail(employee, "rejected", "Super Admin");
          } else {
            await sendLeaveApprovalEmail(employee, "rejected", "Super Admin");
          }
        }
      }
    }
    return res.json({ success: true, record });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.delete("/:resource/:id", async (req, res) => {
  try {
    const resource = getResource(req, res);
    if (!resource) return;
    if (req.params.resource === "work") {
      const actor = workMutationActor(req, res);
      if (!actor) return;
      const current = await WorkItem.findById(req.params.id);
      if (!current) return res.status(404).json({ success: false, message: "Record not found." });
      if (isManager(actor)) {
        const currentDepartmentKey = current.departmentKey || departmentKey(current.department);
        const managerDepartmentKey = departmentKey(actor.department);
        const ownsLegacyRecord = !currentDepartmentKey && current.assignedBy === actorId(actor);
        if (!ownsLegacyRecord && (!managerDepartmentKey || currentDepartmentKey !== managerDepartmentKey)) {
          return res.status(403).json({ success: false, message: "You can delete only your department work." });
        }
      }
      if (!isManager(actor) && !canAssignAllWork(actor)) {
        return res.status(403).json({ success: false, message: "You do not have permission to delete tasks." });
      }
    } else {
      const actor = resourceActor(req, res);
      if (!actor) return;
      const current = await resource.model.findById(req.params.id).lean();
      if (!current) return res.status(404).json({ success: false, message: "Record not found." });
      const ownsReport = req.params.resource === "reports"
        && String(current.employeeId || "").toUpperCase() === actorId(actor);
      if (!canManagePeopleData(actor) && !ownsReport) {
        return res.status(403).json({ success: false, message: "You cannot delete this record." });
      }
    }
    const record = await resource.model.findByIdAndDelete(req.params.id);
    if (!record) return res.status(404).json({ success: false, message: "Record not found." });
    return res.json({ success: true });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
