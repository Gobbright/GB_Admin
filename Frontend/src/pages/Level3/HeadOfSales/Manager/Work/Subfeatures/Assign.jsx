import LeadAssignmentPage from "../../../../../Lead/LeadAssignment/LeadAssignmentPage";

export default function Assign({ view = "assign-work" }) {
  const statusFilters = {
    "assign-work": "assignable",
    "today-followup": "today_followup",
    "schedule-meeting": "meeting_scheduled",
    "negotiation": "negotiation",
    "proposal": "proposal_sent",
    "won-lost": "won_lost",
    "assigned-work": "assigned",
    "process-work": "in_process",
    "follow-up": "followup_pending",
    "pending-work": "pending",
    "completed-work": "completed",
    reports: "report",
  };
  const statusFilter = statusFilters[view || "assign-work"] || "assignable";

  return <LeadAssignmentPage statusFilter={statusFilter} />;
}
