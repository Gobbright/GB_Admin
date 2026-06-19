/**
 * Lead Follow-up Report Job
 * Runs daily at 6 PM IST to send sales managers a report of leads due for follow-up
 */

const Lead = require("../models/Lead");
const UserAccount = require("../models/UserAccount");
const Employee = require("../models/Employee");
const { sendSalesDailyReportEmail } = require("../utils/emailService");
const { createNotification } = require("../utils/notifications");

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

async function getManagerInfo(managerId) {
  if (!managerId) return null;
  const normalizedId = String(managerId || "").trim().toUpperCase();
  const [account, employee] = await Promise.all([
    UserAccount.findOne({
      $or: [{ employeeId: normalizedId }, { userId: normalizedId }],
    }).select("employeeId userId name email role adminType").lean(),
    Employee.findOne({ employeeId: normalizedId }).select("employeeId name email").lean(),
  ]);

  if (!account && !employee) return null;
  return {
    employeeId: account?.employeeId || employee?.employeeId || normalizedId,
    name: account?.name || employee?.name || normalizedId,
    email: account?.email || employee?.email || "",
    role: account?.role || "admin",
  };
}

async function getTeamManagers() {
  // Get all Level 3 managers and Level 2 HR Admins with manager role
  const managers = await UserAccount.find({
    $or: [
      { adminType: "level3_manager" },
      { role: "manager", department: "sales" },
    ],
    emailVerified: true,
  }).select("employeeId userId name email department").lean();

  return managers;
}

async function getEmployeesUnderManager(managerId) {
  // Get all employees reporting to this manager
  const normalizedManagerId = String(managerId || "").trim().toUpperCase();

  const employees = await UserAccount.find({
    $or: [
      { reportingManager: normalizedManagerId },
      { "hierarchy.reportingManager": normalizedManagerId },
    ],
  }).select("employeeId userId name").lean();

  return employees.map((emp) => emp.employeeId || emp.userId).filter(Boolean);
}

async function sendTodayLeadFollowUpReport() {
  const { start, end } = dayRange();
  const reportDate = new Date().toLocaleDateString("en-IN");

  console.log(`[LeadFollowUpReport] Starting daily report generation for ${reportDate}...`);

  try {
    // Get all leads due for follow-up today
    const leadsWithoutUpdates = await Lead.find({
      nextMeetingDate: { $gte: start, $lt: end },
      workStatus: { $in: ["follow_up", "assigned", "in_process", "pending"] },
      assignedTo: { $exists: true, $ne: "" },
      lastFollowUpDate: { $lt: start }, // No updates since midnight
    }).select("leadId leadName companyName phone city assignedTo assignedToName nextMeetingDate lastFollowUpNote meetingNotes").lean();

    if (!leadsWithoutUpdates.length) {
      console.log("[LeadFollowUpReport] No leads due for follow-up today.");
      return { leads: 0, managers: 0 };
    }

    // Get all managers
    const managers = await getTeamManagers();
    let reportsSent = 0;

    for (const manager of managers) {
      try {
        const managerId = manager.employeeId || manager.userId;
        const teamEmployeeIds = await getEmployeesUnderManager(managerId);

        // Filter leads assigned to this manager's team
        const managerLeads = leadsWithoutUpdates.filter((lead) => {
          const leadAssigneeId = String(lead.assignedTo || "").trim().toUpperCase();
          return (
            leadAssigneeId === managerId.toUpperCase() || // Manager's own leads
            teamEmployeeIds.some(
              (empId) => String(empId || "").trim().toUpperCase() === leadAssigneeId
            )
          );
        });

        if (!managerLeads.length) continue;

        // Send email to manager with today's leads
        if (manager.email) {
          const emailSent = await sendSalesDailyReportEmail({
            to: manager.email,
            managerName: manager.name || "Sales Manager",
            employeeLeads: managerLeads,
            reportDate: new Date(),
          });

          if (emailSent) {
            reportsSent++;
            console.log(
              `[LeadFollowUpReport] Report sent to ${manager.name} (${manager.email}) with ${managerLeads.length} lead(s).`
            );
          }
        }

        // Create notification for manager
        await createNotification({
          recipientId: managerId,
          recipientRole: manager.role || "admin",
          senderId: "SYSTEM",
          type: "follow_up_report",
          title: `${managerLeads.length} Leads Due for Follow-up Today`,
          message: `Your team has ${managerLeads.length} lead(s) scheduled for follow-up today.`,
          visitId: `follow-up-report:${new Date().toISOString().slice(0, 10)}`,
          link: "/manager/workspace/my-leads/assigned-leads",
        }).catch(() => null);
      } catch (error) {
        console.error(
          `[LeadFollowUpReport] Error processing manager ${manager.name}:`,
          error.message
        );
      }
    }

    console.log(
      `[LeadFollowUpReport] Successfully sent ${reportsSent} report(s) for ${leadsWithoutUpdates.length} lead(s).`
    );
    return { leads: leadsWithoutUpdates.length, managers: reportsSent };
  } catch (error) {
    console.error("[LeadFollowUpReport] Error:", error.message);
    return { error: error.message };
  }
}

module.exports = {
  sendTodayLeadFollowUpReport,
};
