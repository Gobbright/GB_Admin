const leadStatus = (lead) => String(lead?.status || "").trim().toLowerCase();
const workStatus = (lead) => String(lead?.workStatus || "").trim().toLowerCase();
const isLegacyMeeting = (lead) => ["contacted", "qualified", "new", ""].includes(leadStatus(lead));
const isConverted = (lead) => ["converted", "closed"].includes(leadStatus(lead)) || workStatus(lead) === "completed";
const isLost = (lead) => lead.status === "lost";
const isAssigned = (lead) => Boolean(lead.assignedTo);
const isOpen = (lead) => !isConverted(lead) && !isLost(lead);
const hasEmployeeReport = (lead) => (
  workStatus(lead) === "report"
  || (Array.isArray(lead.statusHistory) && lead.statusHistory.length > 0)
  || (Array.isArray(lead.followUps) && lead.followUps.length > 0)
  || Boolean(String(lead.lastFollowUpNote || "").trim())
);

function dateKey(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-CA");
}

function isTodayFollowUp(lead) {
  const today = new Date().toLocaleDateString("en-CA");
  const hasFollowStatus = leadStatus(lead) === "followup_pending" || workStatus(lead) === "follow_up";
  const followDate = dateKey(lead.nextMeetingDate || lead.followUpDate || lead.updatedAt);
  return hasFollowStatus && followDate === today;
}

export function filterLeads(leads, statusFilter) {
  return leads.filter((lead) => {
    if (statusFilter === "assignable") return isOpen(lead);
    if (statusFilter === "all") return isOpen(lead);
    if (statusFilter === "assigned") return isOpen(lead) && isAssigned(lead);
    if (statusFilter === "unassigned") return isOpen(lead) && !isAssigned(lead);
    if (statusFilter === "meeting_scheduled") return leadStatus(lead) === "meeting_scheduled" || isLegacyMeeting(lead);
    if (statusFilter === "followup_pending") return leadStatus(lead) === "followup_pending" || workStatus(lead) === "follow_up";
    if (statusFilter === "today_followup") return isTodayFollowUp(lead);
    if (statusFilter === "proposal_sent") return leadStatus(lead) === "proposal_sent";
    if (statusFilter === "negotiation") return leadStatus(lead) === "negotiation";
    if (statusFilter === "in_process") return workStatus(lead) === "in_process";
    if (statusFilter === "pending") return workStatus(lead) === "pending" && !isLost(lead);
    if (statusFilter === "report") return isAssigned(lead) && hasEmployeeReport(lead);
    if (statusFilter === "completed" || statusFilter === "won" || statusFilter === "converted") return isConverted(lead);
    if (statusFilter === "lost") return isLost(lead);
    if (statusFilter === "won_lost") return isConverted(lead) || isLost(lead);
    return true;
  });
}

export function getLeadCounts(leads) {
  return {
    all: filterLeads(leads, "all").length,
    assigned: filterLeads(leads, "assigned").length,
    unassigned: filterLeads(leads, "unassigned").length,
    meeting_scheduled: filterLeads(leads, "meeting_scheduled").length,
    followup_pending: filterLeads(leads, "followup_pending").length,
    today_followup: filterLeads(leads, "today_followup").length,
    proposal_sent: filterLeads(leads, "proposal_sent").length,
    negotiation: filterLeads(leads, "negotiation").length,
    converted: filterLeads(leads, "converted").length,
    lost: filterLeads(leads, "lost").length,
  };
}

export function getAssignmentStatus(lead) {
  const assignedTo = lead?.assignedToName || lead?.assignedTo || "-";
  if (!lead?.assignedTo) return { status: "Unassigned", assignedTo: "-" };
  if (lead.status === "lost") return { status: "Lost", assignedTo };
  if (lead.status === "converted" || lead.status === "closed" || lead.workStatus === "completed") return { status: "Converted", assignedTo };
  if (lead.status === "proposal_sent") return { status: "Proposal Sent", assignedTo };
  if (lead.status === "negotiation") return { status: "Negotiation", assignedTo };
  if (lead.status === "followup_pending" || lead.workStatus === "follow_up") return { status: "Follow-up", assignedTo };
  if (lead.status === "meeting_scheduled" || isLegacyMeeting(lead)) return { status: "Meeting Scheduled", assignedTo };
  return { status: "Assigned", assignedTo };
}
