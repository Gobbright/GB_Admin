import LeadAssignmentPage from "../../../../../Lead/LeadAssignment/LeadAssignmentPage";

export default function Assign({ view }) {
  const statusFilters = {
    "assign-work": "assignable",
    "schedule-meeting": "meeting_scheduled",
    "negotiation": "negotiation",
    "proposal": "proposal_sent",
    "won-lost": "won_lost",
  };
  const statusFilter = statusFilters[view] || "assignable";

  return <LeadAssignmentPage statusFilter={statusFilter} />;
}
