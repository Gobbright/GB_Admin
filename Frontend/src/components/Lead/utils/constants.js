export const API_BASE = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

export const SALES_EMPLOYEES = [
  { id: "GB2026001", name: "Thanga Durai" },
  { id: "GB2026002", name: "Vignesh" },
];

export const LEAD_STATUS = {
  UNASSIGNED: "Unassigned",
  ASSIGNED: "Assigned",
  COMPLETED: "Completed",
  MEETING_SCHEDULED: "Meeting Scheduled",
  FOLLOWUP_PENDING: "Follow-up Pending",
  PROPOSAL_SENT: "Proposal / Quotation Sent",
  NEGOTIATION: "Negotiation",
  CONVERTED: "Converted / Won",
  LOST: "Not Interested / Lost / Future Opportunity",
};

export const LEAD_STAGES = {
  0: "Lead",
  1: "Schedule",
  2: "Meeting",
  3: "Negotiation",
};

export const LEAD_STATUS_OPTIONS = [
  "meeting_scheduled",
  "followup_pending",
  "proposal_sent",
  "negotiation",
  "converted",
  "lost",
];

export const LEAD_STATUS_MAPPING = {
  meeting_scheduled: "Meeting Scheduled",
  followup_pending: "Follow-up Pending",
  proposal_sent: "Proposal / Quotation Sent",
  negotiation: "Negotiation",
  converted: "Converted / Won",
  lost: "Not Interested / Lost / Future Opportunity",
};
