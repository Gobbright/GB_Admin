const router   = require("express").Router();
const bcrypt   = require("bcryptjs");
const Employee = require("../models/Employee");
const UserAccount = require("../models/UserAccount");
const ActivityLog = require("../models/ActivityLog");
const { notifyRole } = require("../utils/notifications");
const { allHierarchyUsers } = require("../utils/roleHierarchy");

const APPROVAL_ADMIN_TYPES = ["hr", "administrative"];
const DIRECT_ADMIN_TYPES = ["admin", "hr", "administrative"];
const hierarchyByUserId = new Map(allHierarchyUsers().map((user) => [user.userId, user]));

function topManagementProfile(employeeId) {
  const hierarchyUser = hierarchyByUserId.get(normalizeEmployeeId(employeeId));
  if (!hierarchyUser || hierarchyUser.category > 2) return null;
  return {
    employeeId: hierarchyUser.userId,
    userId: hierarchyUser.userId,
    name: process.env.OWNER_NAME || hierarchyUser.name,
    position: hierarchyUser.roleTitle,
    designation: hierarchyUser.roleTitle,
    role: hierarchyUser.userId === "GB-SA-001" ? "super_admin" : "admin",
    adminType: "",
    category: hierarchyUser.category,
    department: hierarchyUser.department,
    team: hierarchyUser.department,
    status: "active",
  };
}

function derivedAccountFields(employee) {
  const employeeId = (employee.employeeId || "").toUpperCase();
  const managerIds = ["SALES001", "IT001", "CRE001", "DM001", "CRM001"];
  const adminType = employeeId === "HR001"
    ? "hr"
    : employeeId === "ADMIN-AKILA"
      ? "administrative"
      : managerIds.includes(employeeId)
        ? "manager"
        : "";
  const role = adminType ? "admin" : "employee";

  return {
    userId: employee.employeeId,
    role,
    adminType,
    category: role === "admin" ? (adminType === "manager" ? 3 : 2) : 4,
    team: employee.department || "",
    profileImage: "",
  };
}

function normalizeEmployeeId(value) {
  return String(value || "").trim().toUpperCase();
}

function managerDepartment(account = {}) {
  if (String(account.department || "").trim()) return String(account.department).trim();
  const identity = [
    account.employeeId,
    account.userId,
    account.name,
    account.position,
    account.team,
  ].join(" ").toLowerCase();
  if (identity.includes("dm001") || (identity.includes("digital") && identity.includes("market"))) {
    return "Digital Marketing Team";
  }
  if (identity.includes("it001") || /(^|\s)it(\s|$)/.test(identity) || identity.includes("information technology")) {
    return "IT Team";
  }
  if (identity.includes("cre001") || identity.includes("creative")) return "Creative Team";
  if (identity.includes("sales001") || identity.includes("sales")) return "Sales Team";
  if (identity.includes("crm001") || identity.includes("crm")) return "CRM Team";
  return "";
}

function normalizeProfileImage(value) {
  const image = String(value || "").trim();
  if (!image || image.startsWith("data:")) return "";
  return image.slice(0, 1000);
}

function categoryFor(role, adminType) {
  if (role === "super_admin") return 1;
  if (role === "admin" && DIRECT_ADMIN_TYPES.includes(adminType || "")) return 2;
  if (role === "admin") return 3;
  return 4;
}

function roleFieldsFromBody(body, employee) {
  const derived = derivedAccountFields(employee);
  const role = ["admin", "employee"].includes(body.role) ? body.role : derived.role;
  const adminType = role === "admin" && ["manager", "hr", "administrative", "admin"].includes(body.adminType)
    ? body.adminType
    : role === "admin"
      ? derived.adminType || "manager"
      : "";
  return { role, adminType, category: categoryFor(role, adminType) };
}

function employeePayload(body, existing = {}) {
  const payload = {};
  const fields = ["name", "mobile", "phone", "email", "personalEmail", "officeEmail", "department", "joiningDate", "salary", "address", "status", "bde"];
  fields.forEach((field) => {
    if (body[field] !== undefined) payload[field] = body[field];
  });
  if (body.position !== undefined || body.designation !== undefined) {
    payload.position = body.designation || body.position || existing.position || "Employee";
    payload.designation = body.designation || body.position || existing.designation || "";
  }
  if (payload.salary !== undefined) payload.salary = Number(payload.salary) || 0;
  return payload;
}

async function syncUserAccount(employee, body, passwordHash, existingPasswordHash = "") {
  const roleFields = roleFieldsFromBody(body, employee);
  const existing = await UserAccount.findOne({ employeeId: employee.employeeId }).select("+password email emailVerified personalEmail personalEmailVerified officeEmail officeEmailVerified");
  const update = {
    userId: employee.employeeId,
    employeeId: employee.employeeId,
    name: employee.name,
    email: employee.email || "",
    emailVerified: Boolean(employee.emailVerified),
    personalEmail: employee.personalEmail || "",
    personalEmailVerified: Boolean(employee.personalEmailVerified),
    officeEmail: employee.officeEmail || "",
    officeEmailVerified: Boolean(employee.officeEmailVerified),
    department: employee.department || "",
    team: body.team || employee.department || "",
    status: employee.status || "active",
    folder: hierarchyByUserId.get(employee.employeeId)?.componentFolder || "",
    ...roleFields,
  };
  if (passwordHash) update.password = passwordHash;
  if (body.profileImage !== undefined) update.profileImage = normalizeProfileImage(body.profileImage);
  if (body.email !== undefined) {
    const existingEmail = String(existing?.email || "").trim().toLowerCase();
    const nextEmail = String(employee.email || "").trim().toLowerCase();
    update.emailVerified = Boolean(existing?.emailVerified && existingEmail && existingEmail === nextEmail);
  }
  if (body.personalEmail !== undefined) {
    const existingEmail = String(existing?.personalEmail || "").trim().toLowerCase();
    const nextEmail = String(employee.personalEmail || "").trim().toLowerCase();
    update.personalEmailVerified = Boolean(existing?.personalEmailVerified && existingEmail && existingEmail === nextEmail);
  }
  if (body.officeEmail !== undefined) {
    const existingEmail = String(existing?.officeEmail || "").trim().toLowerCase();
    const nextEmail = String(employee.officeEmail || "").trim().toLowerCase();
    update.officeEmailVerified = Boolean(existing?.officeEmailVerified && existingEmail && existingEmail === nextEmail);
  }

  if (!existing && !passwordHash && existingPasswordHash) update.password = existingPasswordHash;
  if (!existing && !update.password) return null;
  return UserAccount.findOneAndUpdate(
    { employeeId: employee.employeeId },
    { $set: update },
    { upsert: true, new: true, setDefaultsOnInsert: true, projection: "-password" },
  );
}

async function saveApprovalRequest(action, req, payload, currentData = {}) {
  const actorId = normalizeEmployeeId(req.body.actorId);
  const actorRole = req.body.actorRole || "admin";
  if (!actorId || !actorRole) {
    throw new Error("Approval actor details are required.");
  }
  const log = await ActivityLog.create({
    actorId,
    actorRole,
    action,
    entityType: "employee",
    entityId: normalizeEmployeeId(payload.employeeId || req.params.employeeId),
    details: { payload, currentData, actorAdminType: req.body.actorAdminType || "" },
    status: "pending",
  });
  await notifyRole("super_admin", {
    senderId: actorId,
    type: "approval_requested",
    title: "Administrative approval requested",
    message: `${action.replace("employee_", "Employee ")} request for ${log.entityId}.`,
    visitId: String(log._id),
    link: "/super-admin/workspace/hr-administrative-approval",
  }).catch(() => null);
  return log;
}

async function createEmployeeFromPayload(payload) {
  const employeeId = normalizeEmployeeId(payload.employeeId);
  if (!employeeId || !payload.name || !payload.password) {
    const error = new Error("employeeId, name and password are required.");
    error.statusCode = 400;
    throw error;
  }
  const exists = await Employee.findOne({ employeeId });
  if (exists) {
    const error = new Error("Employee ID already exists.");
    error.statusCode = 409;
    throw error;
  }
  const hashed = await bcrypt.hash(payload.password, 10);
  const emp = await Employee.create({
    employeeId,
    password: hashed,
    position: payload.designation || payload.position || "Employee",
    ...employeePayload(payload),
  });
  await syncUserAccount(emp.toObject(), payload, hashed);
  return Employee.findOne({ employeeId }, "-password").lean();
}

async function updateEmployeeFromPayload(employeeId, payload) {
  const normalizedId = normalizeEmployeeId(employeeId);
  const current = await Employee.findOne({ employeeId: normalizedId }).select("+password").lean();
  if (!current) {
    const error = new Error("Employee not found.");
    error.statusCode = 404;
    throw error;
  }
  const update = employeePayload(payload, current);
  if (payload.email !== undefined) {
    const existingEmail = String(current.email || "").trim().toLowerCase();
    const nextEmail = String(payload.email || "").trim().toLowerCase();
    update.emailVerified = Boolean(current.emailVerified && existingEmail && existingEmail === nextEmail);
  }
  if (payload.personalEmail !== undefined) {
    const existingEmail = String(current.personalEmail || "").trim().toLowerCase();
    const nextEmail = String(payload.personalEmail || "").trim().toLowerCase();
    update.personalEmailVerified = Boolean(current.personalEmailVerified && existingEmail && existingEmail === nextEmail);
  }
  if (payload.officeEmail !== undefined) {
    const existingEmail = String(current.officeEmail || "").trim().toLowerCase();
    const nextEmail = String(payload.officeEmail || "").trim().toLowerCase();
    update.officeEmailVerified = Boolean(current.officeEmailVerified && existingEmail && existingEmail === nextEmail);
  }
  let passwordHash = "";
  if (payload.password) {
    passwordHash = await bcrypt.hash(payload.password, 10);
    update.password = passwordHash;
  }
  const emp = await Employee.findOneAndUpdate(
    { employeeId: normalizedId },
    update,
    { new: true, projection: "-password" },
  );
  await syncUserAccount(emp.toObject(), payload, passwordHash, current.password);
  return emp;
}

/* GET /api/employees — list all employees */
router.get("/", async (req, res) => {
  try {
    const employees = await Employee.find({}, "-password").sort("employeeId");
    return res.json({ success: true, employees });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

/* GET /api/employees/users/all — employees with login role metadata */
router.get("/users/all", async (req, res) => {
  try {
    const viewerId = normalizeEmployeeId(req.query.viewerId);
    let viewer = viewerId
      ? await UserAccount.findOne({
          $or: [{ employeeId: viewerId }, { userId: viewerId }],
          status: "active",
        }).select("employeeId userId name role adminType department team position").lean()
      : null;
    if (!viewer && viewerId) {
      const employeeViewer = await Employee.findOne({
        employeeId: viewerId,
        status: "active",
      }, "-password").lean();
      if (employeeViewer) {
        viewer = {
          ...employeeViewer,
          ...derivedAccountFields(employeeViewer),
          userId: employeeViewer.employeeId,
          team: employeeViewer.department || "",
        };
      }
    }
    const knownManagerIds = new Set(["SALES001", "IT001", "CRE001", "DM001", "CRM001"]);
    const managerScoped = Boolean(viewer) && (
      viewer.adminType === "manager"
      || knownManagerIds.has(viewerId)
    );
    let accounts;
    let employees;

    if (managerScoped) {
      const scopedDepartment = managerDepartment(viewer);
      accounts = await UserAccount.find({
        role: "employee",
        status: "active",
        $or: [
          ...(scopedDepartment ? [{ department: scopedDepartment }, { team: scopedDepartment }] : []),
          { reportsTo: viewerId },
        ],
      }, "-password -profileImage").lean();
      const employeeIds = accounts
        .map((account) => account.employeeId || account.userId)
        .filter(Boolean);
      employees = await Employee.find({
        $or: [
          ...(employeeIds.length ? [{ employeeId: { $in: employeeIds } }] : []),
          ...(scopedDepartment ? [{ department: scopedDepartment }] : []),
        ],
      }, "-password").lean();
    } else {
      [employees, accounts] = await Promise.all([
        Employee.find({}, "-password").lean(),
        UserAccount.find({}, "-password -profileImage").lean(),
      ]);
    }

    const accountByEmployeeId = new Map(
      accounts
        .filter((account) => account.employeeId || account.userId)
        .map((account) => [account.employeeId || account.userId, account]),
    );

    const owner = {
      employeeId: "GB-SA-001",
      userId: "GB-SA-001",
      name: process.env.OWNER_NAME || "Super Admin",
      position: "Owner",
      role: "super_admin",
      adminType: "",
      category: 1,
      department: "Management",
      team: "Management",
      status: "active",
    };

    const users = employees.map((employee) => {
      const account = accountByEmployeeId.get(employee.employeeId) || {};
      return {
        ...derivedAccountFields(employee),
        ...employee,
        ...account,
        employeeId: employee.employeeId,
        userId: account.userId || employee.employeeId,
        name: account.name || employee.name,
        position: employee.position || account.position || "",
        department: employee.department || account.department || "",
        status: account.status || employee.status || "active",
      };
    });

    return res.json({
      success: true,
      users: (managerScoped ? users : [owner, ...users])
        .sort((a, b) => a.employeeId.localeCompare(b.employeeId)),
    });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

/* GET /api/employees/:employeeId — single employee */
router.get("/approvals/pending", async (_req, res) => {
  try {
    const requests = await ActivityLog.find({
      entityType: "employee",
      action: { $in: ["employee_create", "employee_update", "employee_delete"] },
      status: "pending",
    }).sort({ createdAt: -1 });
    return res.json({ success: true, requests });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

router.get("/approvals/mine", async (req, res) => {
  try {
    const actorId = normalizeEmployeeId(req.query.actorId || req.headers["x-user-id"]);
    const filter = {
      entityType: "employee",
      action: { $in: ["employee_create", "employee_update", "employee_delete"] },
    };
    if (actorId) filter.actorId = actorId;
    const requests = await ActivityLog.find(filter).sort({ createdAt: -1 }).limit(100);
    return res.json({ success: true, requests });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

router.put("/approvals/:id", async (req, res) => {
  try {
    const request = await ActivityLog.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: "Approval request not found." });
    if (request.status !== "pending") return res.status(400).json({ success: false, message: "Request already reviewed." });

    const status = req.body.status === "approved" ? "approved" : "rejected";
    let result = null;
    if (status === "approved") {
      const payload = request.details?.payload || {};
      if (request.action === "employee_create") result = await createEmployeeFromPayload(payload);
      if (request.action === "employee_update") result = await updateEmployeeFromPayload(request.entityId, payload);
      if (request.action === "employee_delete") {
        result = await Employee.findOneAndDelete({ employeeId: request.entityId });
        await UserAccount.findOneAndDelete({ employeeId: request.entityId });
      }
    }

    request.status = status;
    request.reviewedBy = normalizeEmployeeId(req.body.actorId);
    request.reviewedAt = new Date();
    request.reviewNote = req.body.reviewNote || "";
    await request.save();

    return res.json({ success: true, request, result });
  } catch (e) { return res.status(e.statusCode || 500).json({ success: false, message: e.message }); }
});

router.get("/:employeeId", async (req, res) => {
  try {
    const emp = await Employee.findOne({ employeeId: req.params.employeeId }, "-password");
    if (emp) return res.json({ success: true, employee: emp });
    const account = await UserAccount.findOne({
      $or: [{ employeeId: normalizeEmployeeId(req.params.employeeId) }, { userId: normalizeEmployeeId(req.params.employeeId) }],
    }, "-password -profileImage").lean();
    const fallback = topManagementProfile(req.params.employeeId);
    if (account || fallback) {
      return res.json({ success: true, employee: { ...(fallback || {}), ...(account || {}) } });
    }
    return res.status(404).json({ success: false, message: "Employee not found." });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

/* POST /api/employees — create employee */
router.post("/", async (req, res) => {
  try {
    const payload = { ...req.body, employeeId: normalizeEmployeeId(req.body.employeeId) };
    if (req.body.requestApproval && APPROVAL_ADMIN_TYPES.includes(req.body.actorAdminType || "")) {
      const request = await saveApprovalRequest("employee_create", req, payload);
      return res.status(202).json({ success: true, pendingApproval: true, request });
    }
    const employee = await createEmployeeFromPayload(payload);
    return res.status(201).json({ success: true, employee });
  } catch (e) { return res.status(e.statusCode || 500).json({ success: false, message: e.message }); }
});

/* PUT /api/employees/:employeeId — update employee */
router.put("/:employeeId", async (req, res) => {
  try {
    const employeeId = normalizeEmployeeId(req.params.employeeId);
    const current = await Employee.findOne({ employeeId }, "-password").lean();
    if (!current) return res.status(404).json({ success: false, message: "Employee not found." });
    const payload = { ...req.body, employeeId };
    if (req.body.requestApproval && APPROVAL_ADMIN_TYPES.includes(req.body.actorAdminType || "")) {
      const request = await saveApprovalRequest("employee_update", req, payload, current);
      return res.status(202).json({ success: true, pendingApproval: true, request });
    }
    const employee = await updateEmployeeFromPayload(employeeId, payload);
    return res.json({ success: true, employee });
  } catch (e) { return res.status(e.statusCode || 500).json({ success: false, message: e.message }); }
});

/* DELETE /api/employees/:employeeId — delete employee */
router.delete("/cleanup/old-format", async (req, res) => {
  try {
    const result = await Employee.deleteMany({ employeeId: /^GB\d{3}$/ });
    return res.json({ success: true, deleted: result.deletedCount });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

router.delete("/:employeeId", async (req, res) => {
  try {
    const employeeId = normalizeEmployeeId(req.params.employeeId);
    if (req.body?.requestApproval && APPROVAL_ADMIN_TYPES.includes(req.body.actorAdminType || "")) {
      const current = await Employee.findOne({ employeeId }, "-password").lean();
      if (!current) return res.status(404).json({ success: false, message: "Employee not found." });
      const request = await saveApprovalRequest("employee_delete", req, { employeeId }, current);
      return res.status(202).json({ success: true, pendingApproval: true, request });
    }
    const emp = await Employee.findOneAndDelete({ employeeId });
    if (!emp) return res.status(404).json({ success: false, message: "Employee not found." });
    await UserAccount.findOneAndDelete({ employeeId });
    return res.json({ success: true });
  } catch (e) { return res.status(e.statusCode || 500).json({ success: false, message: e.message }); }
});

module.exports = router;
