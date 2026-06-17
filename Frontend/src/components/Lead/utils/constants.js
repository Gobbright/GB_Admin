// Constants for Lead Assignment
export const API_BASE = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

export const SALES_EMPLOYEES = [
  { id: "GB2026001", name: "Thanga Durai" },
  { id: "GB2026002", name: "Vignesh" },
];

export const LEAD_STATUS = {
  UNASSIGNED: "Unassigned",
  ASSIGNED: "⏳ Assigned",
  COMPLETED: "✅ Completed",
};

export const LEAD_STAGES = {
  0: "Lead",
  1: "Schedule",
  2: "Meeting",
  3: "Negotiation",
  4: "Proposal",
};
