const SalesNotification = require("../models/SalesNotification");
const UserAccount = require("../models/UserAccount");

function accountId(account = {}) {
  if (!account) return "";
  return String(account.employeeId || account.userId || "").trim().toUpperCase();
}

async function createNotification({
  recipientId = "",
  recipientRole = "",
  senderId = "",
  type = "general",
  title,
  message = "",
  clientName = "",
  areaLocality = "",
  visitId = "",
  link = "",
  executive = "",
}) {
  if (!title || (!recipientId && !recipientRole && !executive)) return null;
  const payload = {
    recipientId: String(recipientId).trim().toUpperCase(),
    recipientRole,
    senderId: String(senderId).trim().toUpperCase(),
    type,
    title,
    message,
    clientName,
    areaLocality,
    visitId,
    link,
    executive,
    date: new Date().toISOString().slice(0, 10),
    read: false,
  };
  if (payload.visitId && payload.recipientId && ["work_assigned", "lead_assigned", "follow_up_due"].includes(payload.type)) {
    return SalesNotification.findOneAndUpdate(
      {
        recipientId: payload.recipientId,
        type: payload.type,
        visitId: payload.visitId,
      },
      { $set: payload },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
  return SalesNotification.create(payload);
}

async function notifyRole(role, notification) {
  const accounts = await UserAccount.find({ role, status: "active" })
    .select("employeeId userId")
    .lean();
  const recipients = accounts.length || role !== "super_admin"
    ? accounts
    : [{ employeeId: "GB-SA-001", userId: "GB-SA-001" }];
  return Promise.all(recipients.map((account) => createNotification({
    ...notification,
    recipientId: accountId(account),
    recipientRole: role,
  })));
}

async function findReportingManager(employeeId) {
  const employee = await UserAccount.findOne({
    $or: [{ employeeId }, { userId: employeeId }],
  }).select("reportsTo department").lean();
  if (employee?.reportsTo) return String(employee.reportsTo).toUpperCase();
  if (!employee?.department) return "";
  const manager = await UserAccount.findOne({
    role: "admin",
    adminType: "manager",
    department: employee.department,
    status: "active",
  }).select("employeeId userId").lean();
  return accountId(manager);
}

module.exports = {
  accountId,
  createNotification,
  findReportingManager,
  notifyRole,
};
