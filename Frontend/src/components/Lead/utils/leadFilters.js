const isConverted = (lead) => lead.status === "converted" || lead.workStatus === "completed";
const isLost = (lead) => lead.status === "lost";
const isAssigned = (lead) => Boolean(lead.assignedTo);
const isOpen = (lead) => !isConverted(lead) && !isLost(lead);

export function filterLeads(leads, statusFilter) {
  return leads.filter((lead) => {
    if (statusFilter === "assignable") return isOpen(lead) && isAssigned(lead);
    if (statusFilter === "all") return isOpen(lead);
    if (statusFilter === "assigned") return isOpen(lead) && isAssigned(lead);
    if (statusFilter === "unassigned") return isOpen(lead) && !isAssigned(lead);
    if (statusFilter === "meeting_scheduled") return lead.status === "meeting_scheduled";
    if (statusFilter === "followup_pending") return lead.status === "followup_pending";
    if (statusFilter === "proposal_sent") return lead.status === "proposal_sent";
    if (statusFilter === "negotiation") return lead.status === "negotiation";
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
  if (lead.status === "converted" || lead.workStatus === "completed") return { status: "Converted", assignedTo };
  if (lead.status === "proposal_sent") return { status: "Proposal Sent", assignedTo };
  if (lead.status === "negotiation") return { status: "Negotiation", assignedTo };
  if (lead.status === "followup_pending") return { status: "Follow-up", assignedTo };
  if (lead.status === "meeting_scheduled") return { status: "Meeting Scheduled", assignedTo };
  return { status: "Assigned", assignedTo };
}
