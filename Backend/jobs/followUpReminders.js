const Lead = require("../models/Lead");
const Employee = require("../models/Employee");
const UserAccount = require("../models/UserAccount");
const { createNotification, findReportingManager, notifyRole } = require("../utils/notifications");
const { sendFollowUpReminderEmail } = require("../utils/emailService");

function actorId(account = {}) {
  return String(account.employeeId || account.userId || "").trim().toUpperCase();
}

function dayRange(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date).reduce((acc, part) => ({ ...acc, [part.type]: part.value }), {});
  const key = `${parts.year}-${parts.month}-${parts.day}`;
  const start = new Date(`${key}T00:00:00.000+05:30`);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start, end };
}

async function accountById(id) {
  const normalizedId = String(id || "").trim().toUpperCase();
  if (!normalizedId) return null;
  const [account, employee] = await Promise.all([
    UserAccount.findOne({
      $or: [{ employeeId: normalizedId }, { userId: normalizedId }],
    }).select("employeeId userId name email emailVerified role adminType department").lean(),
    Employee.findOne({ employeeId: normalizedId }).select("employeeId name email emailVerified department").lean(),
  ]);
  if (!account && !employee) return null;
  return {
    ...employee,
    ...account,
    employeeId: account?.employeeId || employee?.employeeId || normalizedId,
    userId: account?.userId || employee?.employeeId || normalizedId,
    name: account?.name || employee?.name || normalizedId,
    email: account?.email || employee?.email || "",
    emailVerified: Boolean(account?.emailVerified || employee?.emailVerified),
    role: account?.role || "employee",
    adminType: account?.adminType || "",
    department: account?.department || employee?.department || "",
  };
}

function groupByAssignedTo(leads) {
  return leads.reduce((groups, lead) => {
    const id = String(lead.assignedTo || "").trim().toUpperCase();
    if (!id) return groups;
    groups.set(id, [...(groups.get(id) || []), lead]);
    return groups;
  }, new Map());
}

async function markFollowUpNotification({ recipient, senderId, lead, role, link }) {
  return createNotification({
    recipientId: actorId(recipient),
    recipientRole: role || recipient.role || "",
    senderId,
    type: "follow_up_due",
    title: "Today follow-up lead",
    message: `${lead.leadName || lead.companyName || "Lead"} has a follow-up today.`,
    clientName: lead.leadName || lead.companyName || "",
    areaLocality: lead.city || lead.areaLocality || lead.address || "",
    visitId: `${lead._id}:${new Date().toISOString().slice(0, 10)}`,
    link,
  }).catch(() => null);
}

async function sendTodayFollowUpReminders() {
  const { start, end } = dayRange();
  const leads = await Lead.find({
    assignedTo: { $exists: true, $ne: "" },
    nextMeetingDate: { $gte: start, $lt: end },
    workStatus: { $in: ["follow_up", "assigned", "in_process", "pending", "report"] },
  }).select("leadName companyName city areaLocality address nextMeetingDate assignedTo assignedToName assignedBy phone requirementDetails meetingNotes workStatus").lean();

  if (!leads.length) {
    console.log("[FollowUpReminder] No follow-up leads due today.");
    return { leads: 0 };
  }

  const byEmployee = groupByAssignedTo(leads);
  const managerGroups = new Map();

  for (const [employeeId, employeeLeads] of byEmployee.entries()) {
    const employee = await accountById(employeeId);
    const managerId = await findReportingManager(employeeId);
    const manager = await accountById(managerId);

    await Promise.all(employeeLeads.map((lead) => markFollowUpNotification({
      recipient: employee || { employeeId },
      senderId: managerId || lead.assignedBy || "",
      lead,
      role: employee?.role || "employee",
      link: "/employee/workspace/work/follow-up",
    })));

    if (employee?.email && employee.emailVerified) {
      await sendFollowUpReminderEmail({
        to: employee.email,
        name: employee.name,
        managerName: manager?.name || "",
        leads: employeeLeads,
        scope: "employee",
      });
    }

    if (managerId) {
      managerGroups.set(managerId, [...(managerGroups.get(managerId) || []), ...employeeLeads]);
    }
  }

  for (const [managerId, managerLeads] of managerGroups.entries()) {
    const manager = await accountById(managerId);
    if (!manager) continue;
    await Promise.all(managerLeads.map((lead) => markFollowUpNotification({
      recipient: manager,
      senderId: lead.assignedTo || "",
      lead,
      role: "admin",
      link: "/manager/workspace/work/follow-up",
    })));
    if (manager.email && manager.emailVerified) {
      await sendFollowUpReminderEmail({
        to: manager.email,
        name: manager.name,
        managerName: manager.name,
        leads: managerLeads,
        scope: "manager",
      });
    }
  }

  await notifyRole("super_admin", {
    senderId: "SYSTEM",
    type: "follow_up_due",
    title: "Today follow-up leads",
    message: `${leads.length} follow-up lead(s) are due today.`,
    visitId: `follow-up-summary:${new Date().toISOString().slice(0, 10)}`,
    link: "/super-admin/workspace/my-leads/all-leads",
  }).catch(() => null);

  if (process.env.SUPER_ADMIN_EMAIL || process.env.MAIL_USER) {
    await sendFollowUpReminderEmail({
      to: process.env.SUPER_ADMIN_EMAIL || process.env.MAIL_USER,
      name: "Super Admin",
      leads,
      scope: "manager",
    });
  }

  console.log(`[FollowUpReminder] Sent reminders for ${leads.length} lead(s).`);
  return { leads: leads.length };
}

module.exports = {
  sendTodayFollowUpReminders,
};
