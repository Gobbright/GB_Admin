export const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

export const SALES_EMPLOYEES = [
  { id: "GB2026001", name: "Thanga Durai" },
  { id: "GB2026002", name: "Vignesh" },
];

export const LEAD_STATUS_LABELS = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  negotiation: "Negotiation",
  closed: "Closed",
  lost: "Lost",
};

export const WORK_STATUS_LABELS = {
  ready: "Ready to assign",
  assigned: "Assigned",
  in_process: "In process",
  pending: "Pending",
  completed: "Completed",
};

export function getActorId() {
  try {
    const user = JSON.parse(sessionStorage.getItem("gb_user")) || {};
    return user.employeeId || user.userId || sessionStorage.getItem("gb_employee_id") || "";
  } catch {
    return sessionStorage.getItem("gb_employee_id") || "";
  }
}

export function authHeaders(extra = {}) {
  return {
    ...extra,
    "x-user-id": getActorId(),
    "x-user-role": sessionStorage.getItem("gb_role") || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

export async function readResponse(response) {
  const data = await response.json();
  if (!response.ok || !data.success) throw new Error(data.message || "Request failed.");
  return data;
}

export async function fetchLeads() {
  const data = await readResponse(await fetch(`${API}/leads`, { headers: authHeaders() }));
  return data.leads || [];
}

export async function assignLeads(leadIds, assignedTo) {
  return readResponse(await fetch(`${API}/leads/assign`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ leadIds, assignedTo }),
  }));
}

export function normalizeWorkStatus(lead) {
  if (lead.workStatus === "report") return "completed";
  if (lead.workStatus) return lead.workStatus;
  return lead.assignedTo ? "assigned" : "ready";
}

export function statusClass(status) {
  if (status === "closed" || status === "completed") return "bg-emerald-100 text-emerald-700";
  if (status === "lost") return "bg-red-100 text-red-700";
  if (status === "pending" || status === "negotiation") return "bg-amber-100 text-amber-800";
  if (status === "report") return "bg-violet-100 text-violet-700";
  if (status === "in_process" || status === "contacted" || status === "qualified") return "bg-blue-100 text-blue-700";
  return "bg-zinc-100 text-zinc-700";
}

export function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function exportLeadsCsv(leads, filename) {
  const columns = [
    ["leadId", "Lead ID"],
    ["leadName", "Lead Name"],
    ["companyName", "Company"],
    ["contactPerson", "Contact Person"],
    ["phone", "Phone"],
    ["email", "Email"],
    ["city", "City"],
    ["status", "Lead Status"],
    ["workStatus", "Work Status"],
    ["assignedToName", "Assigned To"],
    ["value", "Value"],
    ["lastFollowUpNote", "Follow Up Note"],
  ];
  const escape = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const rows = [
    columns.map(([, label]) => escape(label)).join(","),
    ...leads.map((lead) => columns.map(([key]) => escape(
      key === "workStatus" ? WORK_STATUS_LABELS[normalizeWorkStatus(lead)] : lead[key],
    )).join(",")),
  ];
  const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
