/**
 * Lead Access Control Module
 * Manages role-based visibility and permissions for leads
 */

const UserAccount = require("../models/UserAccount");
const Lead = require("../models/Lead");

/**
 * Get visibility filter based on user role
 * Returns MongoDB query filter for filtering leads by role
 */
async function getLeadVisibilityFilter(userId, userRole, userAdminType) {
  if (!userId) return { assignedTo: null }; // No access

  const normalizedUserId = String(userId || "").trim().toUpperCase();

  // Super Admin - See all leads
  if (userRole === "super_admin") {
    return {}; // No filter = all leads
  }

  // Manager - See own leads and team's leads
  if (userRole === "admin" || userAdminType === "level3_manager") {
    // Get employees under this manager
    const teamEmployees = await UserAccount.find({
      $or: [
        { reportingManager: normalizedUserId },
        { "hierarchy.reportingManager": normalizedUserId },
      ],
    }).select("employeeId userId").lean();

    const teamIds = teamEmployees.map((emp) => String(emp.employeeId || emp.userId).toUpperCase());
    teamIds.push(normalizedUserId); // Include manager's own leads

    return {
      assignedTo: { $in: teamIds },
    };
  }

  // Employee - See only their own leads
  if (userRole === "employee") {
    return {
      assignedTo: normalizedUserId,
    };
  }

  return { assignedTo: null }; // Default: no access
}

/**
 * Check if user can view a specific lead
 */
async function canViewLead(userId, userRole, userAdminType, leadAssignedTo) {
  if (!userId) return false;

  const normalizedUserId = String(userId || "").trim().toUpperCase();
  const normalizedLeadAssignee = String(leadAssignedTo || "").trim().toUpperCase();

  // Super Admin can see all leads
  if (userRole === "super_admin") return true;

  // Employee can only see their own leads
  if (userRole === "employee") {
    return normalizedUserId === normalizedLeadAssignee;
  }

  // Manager can see own leads and team's leads
  if (userRole === "admin" || userAdminType === "level3_manager") {
    // Check if it's their own lead
    if (normalizedUserId === normalizedLeadAssignee) return true;

    // Check if it's a team member's lead
    const teamEmployees = await UserAccount.find({
      $or: [
        { reportingManager: normalizedUserId },
        { "hierarchy.reportingManager": normalizedUserId },
      ],
    }).select("employeeId userId").lean();

    const teamIds = teamEmployees.map((emp) =>
      String(emp.employeeId || emp.userId).toUpperCase()
    );

    return teamIds.includes(normalizedLeadAssignee);
  }

  return false;
}

/**
 * Check if user can update a specific lead
 */
async function canUpdateLead(userId, userRole, userAdminType, leadAssignedTo, leadAssignedBy) {
  if (!userId) return false;

  const normalizedUserId = String(userId || "").trim().toUpperCase();
  const normalizedLeadAssignee = String(leadAssignedTo || "").trim().toUpperCase();
  const normalizedAssignedBy = String(leadAssignedBy || "").trim().toUpperCase();

  // Super Admin can update any lead
  if (userRole === "super_admin") return true;

  // Employee can update only their own leads
  if (userRole === "employee") {
    return normalizedUserId === normalizedLeadAssignee;
  }

  // Manager can update own leads and team's leads
  if (userRole === "admin" || userAdminType === "level3_manager") {
    // Can update their own leads
    if (normalizedUserId === normalizedLeadAssignee) return true;

    // Can update team member's leads
    const teamEmployees = await UserAccount.find({
      $or: [
        { reportingManager: normalizedUserId },
        { "hierarchy.reportingManager": normalizedUserId },
      ],
    }).select("employeeId userId").lean();

    const teamIds = teamEmployees.map((emp) =>
      String(emp.employeeId || emp.userId).toUpperCase()
    );

    return teamIds.includes(normalizedLeadAssignee);
  }

  return false;
}

/**
 * Check if user can reassign a lead
 */
async function canReassignLead(userId, userRole, userAdminType) {
  if (!userId) return false;

  // Super Admin can reassign any lead
  if (userRole === "super_admin") return true;

  // Manager can reassign leads within their team
  if (userRole === "admin" || userAdminType === "level3_manager") {
    return true;
  }

  // Employees cannot reassign
  return false;
}

/**
 * Check if user can set next meeting date
 */
async function canSetNextMeetingDate(userId, userRole, userAdminType, leadAssignedTo) {
  if (!userId) return false;

  const normalizedUserId = String(userId || "").trim().toUpperCase();
  const normalizedLeadAssignee = String(leadAssignedTo || "").trim().toUpperCase();

  // Super Admin can set for any lead
  if (userRole === "super_admin") return true;

  // Employee can set for their own leads
  if (userRole === "employee") {
    return normalizedUserId === normalizedLeadAssignee;
  }

  // Manager can set for own leads and team's leads
  if (userRole === "admin" || userAdminType === "level3_manager") {
    if (normalizedUserId === normalizedLeadAssignee) return true;

    const teamEmployees = await UserAccount.find({
      $or: [
        { reportingManager: normalizedUserId },
        { "hierarchy.reportingManager": normalizedUserId },
      ],
    }).select("employeeId userId").lean();

    const teamIds = teamEmployees.map((emp) =>
      String(emp.employeeId || emp.userId).toUpperCase()
    );

    return teamIds.includes(normalizedLeadAssignee);
  }

  return false;
}

/**
 * Get leads due for follow-up today for a specific manager
 */
async function getLeadsDueForFollowUp(managerId) {
  const normalizedManagerId = String(managerId || "").trim().toUpperCase();
  if (!normalizedManagerId) return [];

  // Get today's date range in IST
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date()).reduce((acc, part) => ({ ...acc, [part.type]: part.value }), {});

  const key = `${parts.year}-${parts.month}-${parts.day}`;
  const start = new Date(`${key}T00:00:00.000+05:30`);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);

  // Get manager's team
  const teamEmployees = await UserAccount.find({
    $or: [
      { reportingManager: normalizedManagerId },
      { "hierarchy.reportingManager": normalizedManagerId },
    ],
  }).select("employeeId userId").lean();

  const teamIds = [
    normalizedManagerId,
    ...teamEmployees.map((emp) => String(emp.employeeId || emp.userId).toUpperCase()),
  ];

  // Get leads due for follow-up
  const leads = await Lead.find({
    nextMeetingDate: { $gte: start, $lt: end },
    assignedTo: { $in: teamIds },
    workStatus: { $in: ["follow_up", "assigned", "in_process", "pending"] },
  })
    .select(
      "leadId leadName companyName phone city assignedTo assignedToName nextMeetingDate lastFollowUpNote meetingNotes workStatus"
    )
    .lean();

  return leads;
}

module.exports = {
  getLeadVisibilityFilter,
  canViewLead,
  canUpdateLead,
  canReassignLead,
  canSetNextMeetingDate,
  getLeadsDueForFollowUp,
};
