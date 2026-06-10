const router = require("express").Router();
const ActivityLog = require("../models/ActivityLog");
const LeaveRequest = require("../models/LeaveRequest");
const Payroll = require("../models/Payroll");
const Report = require("../models/Report");
const WorkItem = require("../models/WorkItem");
const Attendance = require("../models/Attendance");
const Employee = require("../models/Employee");
const UserAccount = require("../models/UserAccount");
const { readAuthToken } = require("../utils/authToken");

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

router.get("/:resource", async (req, res) => {
  try {
    const resource = getResource(req, res);
    if (!resource) return;

    const allowedFilters = ["employeeId", "assignedTo", "assignedBy", "department", "status", "type", "month", "period", "assignmentType"];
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
        filter.assignedBy = actorId(actor);
      } else if (!canViewAllWork(actor)) {
        return res.status(403).json({ success: false, message: "You do not have permission to view work." });
      }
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
    if (req.params.resource === "work") {
      const actor = workMutationActor(req, res);
      if (!actor) return;
      if (!canAssignAllWork(actor) && !isManager(actor)) {
        return res.status(403).json({ success: false, message: "Only managers can assign work." });
      }
      const target = await findWorkTarget(req.body.assignedTo);
      if (!target || !(target.role === "employee" || target.adminType === "manager")) {
        return res.status(400).json({ success: false, message: "Select an active manager or employee." });
      }
      if (isManager(actor) && (target.role !== "employee" || (actor.department && target.department !== actor.department))) {
        return res.status(403).json({ success: false, message: "Managers can assign work only to their department employees." });
      }
      req.body.assignedBy = actorId(actor);
      req.body.assignedTo = actorId(target);
      req.body.department = target.department || "";
    }
    const record = await resource.model.create(req.body);
    return res.status(201).json({ success: true, record });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.put("/:resource/:id", async (req, res) => {
  try {
    const resource = getResource(req, res);
    if (!resource) return;
    if (req.params.resource === "work") {
      const actor = workMutationActor(req, res);
      if (!actor) return;
      const current = await WorkItem.findById(req.params.id);
      if (!current) return res.status(404).json({ success: false, message: "Record not found." });

      if (actor.role === "employee") {
        if (current.assignedTo !== actorId(actor)) {
          return res.status(403).json({ success: false, message: "You can update only your assigned tasks." });
        }
        if (!["in_progress", "completed"].includes(req.body.status)) {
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
          : {
              status: "in_progress",
              startedAt: current.startedAt || new Date(),
              completedAt: null,
              completionSummary: "",
            };
      } else if (isManager(actor) && current.assignedBy !== actorId(actor)) {
        return res.status(403).json({ success: false, message: "You can edit only tasks assigned by you." });
      } else if (!isManager(actor) && !canAssignAllWork(actor)) {
        return res.status(403).json({ success: false, message: "You do not have permission to edit tasks." });
      } else {
        const target = await findWorkTarget(req.body.assignedTo || current.assignedTo);
        if (!target || !(target.role === "employee" || target.adminType === "manager")) {
          return res.status(400).json({ success: false, message: "Select an active manager or employee." });
        }
        if (isManager(actor) && (target.role !== "employee" || (actor.department && target.department !== actor.department))) {
          return res.status(403).json({ success: false, message: "Managers can assign work only to their department employees." });
        }
        req.body = {
          ...assignmentFields(req.body),
          assignedTo: actorId(target),
          department: target.department || "",
        };
      }
    }
    const record = await resource.model.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!record) return res.status(404).json({ success: false, message: "Record not found." });
    if (req.params.resource === "leaves") await syncApprovedLeaveAttendance(record);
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
      if (isManager(actor) && current.assignedBy !== actorId(actor)) {
        return res.status(403).json({ success: false, message: "You can delete only tasks assigned by you." });
      }
      if (!isManager(actor) && !canAssignAllWork(actor)) {
        return res.status(403).json({ success: false, message: "You do not have permission to delete tasks." });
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
