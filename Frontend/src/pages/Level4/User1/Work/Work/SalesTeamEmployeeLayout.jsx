import { useEffect, useMemo, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { showErrorToast, showSuccessToast } from "../../../../../components/Shared/UI/Toast";
import { downloadAssetUrl } from "../../../../../components/Shared/Data/assetUrl";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";
const WORK_LABELS = {
  assigned: "Assigned",
  in_process: "Progress",
  follow_up: "Follow-up",
  pending: "Pending",
  completed: "Completed",
  report: "Report",
  ready: "Ready",
};
const TABS = [
  { to: "target", path: "target", label: "Target", icon: "target" },
  { to: "today-work", path: "today-works", label: "Today Work", icon: "list" },
  { to: "reports", path: "reports", label: "Report", icon: "report" },
  { to: "other", path: "other", label: "Other", icon: "leads" },
];
const ICONS = {
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  progress: "M4 12a8 8 0 0114.9-4M20 4v6h-6M20 12a8 8 0 01-14.9 4M4 20v-6h6",
  follow: "M7 8h10M7 12h7M7 16h4M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z",
  clock: "M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z",
  report: "M4 19.5V4.5A2.5 2.5 0 016.5 2H20v20H6.5A2.5 2.5 0 014 19.5zm4-12h8M8 11h8M8 14.5h5",
  target: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 17a5 5 0 100-10 5 5 0 000 10zM12 13a1 1 0 100-2 1 1 0 000 2z",
  won: "M5 13l4 4L19 7",
  lost: "M6 18L18 6M6 6l12 12",
  map: "M12 21s7-4.4 7-11a7 7 0 10-14 0c0 6.6 7 11 7 11zM12 13a3 3 0 100-6 3 3 0 000 6z",
  leads: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
};

function Icon({ name }) {
  return (
    <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path d={ICONS[name] || ICONS.list} strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
    </svg>
  );
}

function getUser() {
  try {
    return JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    return {};
  }
}

function authHeaders(extra = {}) {
  const user = getUser();
  return {
    ...extra,
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-role": sessionStorage.getItem("gb_role") || "",
    "x-admin-type": user.adminType || "",
    "x-department": user.department || "",
    "x-user-name": user.name || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

async function readResponse(response) {
  const data = await response.json();
  if (!response.ok || !data.success) throw new Error(data.message || "Request failed.");
  return data;
}

function employeeName(user) {
  const text = `${user.employeeId || ""} ${user.name || ""}`.toLowerCase();
  if (text.includes("gb2026001") || text.includes("thanga")) return "Thanga Durai";
  if (text.includes("gb2026002") || text.includes("vignesh")) return "Vignesh";
  return user.name || "";
}

function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function dateKey(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-CA");
}

function offsetDateKey(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toLocaleDateString("en-CA");
}

function startOfWeek(date = new Date()) {
  const copy = new Date(date);
  const day = copy.getDay() || 7;
  copy.setHours(0, 0, 0, 0);
  copy.setDate(copy.getDate() - day + 1);
  return copy;
}

function reportDateValue(lead) {
  return lead.lastFollowUpAt || lead.completedAt || lead.assignedAt || lead.updatedAt || lead.createdAt || lead.leadDate;
}

function isCurrentWeek(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  const start = startOfWeek();
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  return date >= start && date < end;
}

function isCurrentMonth(value) {
  const date = new Date(value);
  const now = new Date();
  return !Number.isNaN(date.getTime()) && date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
}

function isSameReportDate(lead, key) {
  return dateKey(reportDateValue(lead)) === key;
}

function reportStatus(lead) {
  const status = String(lead.status || "").toLowerCase();
  const workStatus = String(lead.workStatus || "").toLowerCase();
  if (status === "converted" || status === "closed" || workStatus === "completed") return "completed";
  if (status === "lost") return "lost";
  if (workStatus === "pending") return "pending";
  if (workStatus === "in_process") return "in_process";
  if (workStatus === "follow_up" || status === "followup_pending") return "follow_up";
  if (workStatus === "report") return "pending";
  return workStatus || "assigned";
}

function reportStats(leads) {
  return {
    total: leads.length,
    completed: leads.filter((lead) => reportStatus(lead) === "completed").length,
    pending: leads.filter((lead) => ["pending", "assigned", "report"].includes(reportStatus(lead))).length,
    progress: leads.filter((lead) => ["in_process", "follow_up"].includes(reportStatus(lead))).length,
  };
}

function workDateKey(lead) {
  return dateKey(lead.assignedAt || lead.leadDate || lead.createdAt || lead.updatedAt);
}

function followUpDateKey(lead) {
  return dateKey(lead.nextMeetingDate || lead.followUpDate || lead.updatedAt);
}

function mainDateValue(lead) {
  return lead.nextMeetingDate || lead.assignedAt || lead.leadDate || lead.updatedAt || lead.createdAt;
}

function cityAreaText(lead) {
  const city = String(lead.city || "").trim();
  const area = String(lead.areaLocality || "").trim();
  if (city && area && city.toLowerCase() !== area.toLowerCase()) return `${city} / ${area}`;
  return city || area || "-";
}

function isIncompleteWork(lead) {
  return lead.status !== "converted" && lead.status !== "lost" && lead.workStatus !== "completed";
}

function uniqueLeads(leads) {
  return [...new Map(leads.map((lead) => [lead._id, lead])).values()];
}

function normalizeWorkTask(task = {}) {
  const status = String(task.status || "assigned").toLowerCase();
  const workStatus = status === "in_progress" ? "in_process" : status;
  return {
    ...task,
    _id: `work-${task._id || task.id}`,
    sourceType: "work_item",
    leadName: task.title || "Assigned work",
    companyName: task.clientName || "Manager assigned task",
    phone: "",
    contactNumber2: "",
    city: task.department || "",
    areaLocality: task.priority ? `Priority: ${task.priority}` : "",
    address: "",
    requirementDetails: task.description || task.targetDetails || "",
    meetingNotes: task.description || "",
    notes: task.description || task.targetDetails || "",
    assignedByName: task.assignedBy || "Manager",
    assignedBy: task.assignedBy || "",
    assignedAt: task.createdAt || task.dueDate,
    leadDate: task.dueDate || task.createdAt,
    workStatus,
    status: workStatus === "completed" ? "converted" : "meeting_scheduled",
  };
}

function isAdminOrCrmAssignedLead(lead, employeeId = "") {
  const assignedBy = String(lead.assignedBy || "").trim().toUpperCase();
  const currentEmployee = String(employeeId || "").trim().toUpperCase();
  const source = `${lead.assignedBy || ""} ${lead.createdBy || ""} ${lead.createdByName || ""} ${lead.assignedByName || ""}`.toLowerCase();
  return source.includes("super") || source.includes("crm") || source.includes("manager") || (assignedBy && assignedBy !== currentEmployee);
}

function assignedSourceText(lead) {
  return `${lead.assignedBy || ""} ${lead.createdBy || ""} ${lead.createdByName || ""} ${lead.assignedByName || ""}`.toLowerCase();
}

function isSuperAdminOrCrmAssignedLead(lead, employeeId = "") {
  const assignedBy = String(lead.assignedBy || "").trim().toUpperCase();
  const currentEmployee = String(employeeId || "").trim().toUpperCase();
  const source = assignedSourceText(lead);
  return source.includes("super") || ["SUPER_ADMIN"].includes(assignedBy);
}

function isManagerAssignedLead(lead, employeeId = "") {
  const assignedBy = String(lead.assignedBy || "").trim().toUpperCase();
  const currentEmployee = String(employeeId || "").trim().toUpperCase();
  const source = assignedSourceText(lead);
  const managerIds = new Set(["SALES001", "CRM001", "IT001", "CRE001", "DM001"]);
  return assignedBy
    && assignedBy !== currentEmployee
    && !isSuperAdminOrCrmAssignedLead(lead, employeeId)
    && (managerIds.has(assignedBy) || source.includes("manager") || source.includes("head"));
}

async function exportLeadsExcel(leads, filename) {
  try {
    const response = await fetch(`${API}/leads/export`, {
      method: "POST",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ ids: leads.map((lead) => lead._id), filename }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || "Excel export failed.");
    }
    const url = URL.createObjectURL(await response.blob());
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  } catch (error) {
    showErrorToast(error.message);
  }
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function sectionRowsHtml(leads) {
  return leads.map((lead) => `
    <tr>
      <td><strong>${escapeHtml(lead.leadName || "-")}</strong><small>${escapeHtml(lead.companyName || lead.city || "")}</small></td>
      <td>${escapeHtml(lead.phone || "-")}<small>${escapeHtml(lead.contactNumber2 || "")}</small></td>
      <td>${escapeHtml(cityAreaText(lead))}<small>${escapeHtml(lead.address || lead.googleMapUrl || "")}</small></td>
      <td>${escapeHtml(lead.requirementDetails || "-")}</td>
      <td>${escapeHtml(lead.meetingNotes || lead.lastFollowUpNote || "-")}</td>
      <td>${escapeHtml(formatDate(mainDateValue(lead)))}</td>
      <td>${escapeHtml(lead.workStatus || lead.status || "-")}</td>
    </tr>
  `).join("");
}

function exportLeadSectionsExcel(sections, filename) {
  const html = `
    <html><head><meta charset="UTF-8"></head><body>
      <table border="1">
        <tr><th colspan="7" style="background:#e32028;color:#fff;font-size:18px;">Today Works</th></tr>
        ${sections.map((section) => `
          <tr><th colspan="7" style="background:#171717;color:#fff;">${escapeHtml(section.title)} - ${section.leads.length} work</th></tr>
          <tr style="background:#f2f2f2;font-weight:bold;">
            <th>Lead</th><th>Phone</th><th>City / Address</th><th>Requirement</th><th>Notes</th><th>Date</th><th>Status</th>
          </tr>
          ${section.leads.length ? sectionRowsHtml(section.leads) : "<tr><td colspan='7'>No data</td></tr>"}
        `).join("")}
      </table>
    </body></html>
  `;
  const blob = new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename.replace(/\.xlsx$/i, ".xls");
  anchor.click();
  URL.revokeObjectURL(url);
}

function exportLeadsPdf(leads, title) {
  const statusCounts = leads.reduce((counts, lead) => {
    const key = lead.status || "new";
    counts[key] = (counts[key] || 0) + 1;
    return counts;
  }, {});
  const statusTone = (status) => {
    if (status === "converted") return "won";
    if (status === "lost") return "lost";
    if (status === "negotiation" || status === "proposal_sent") return "warm";
    return "cool";
  };
  const rows = leads.map((lead) => `
    <tr class="${statusTone(lead.status)}">
      <td><strong>${escapeHtml(lead.leadName || "-")}</strong><small>${escapeHtml(lead.companyName || lead.city || "")}</small></td>
      <td>${escapeHtml(lead.phone || "-")}<small>${escapeHtml(lead.contactNumber2 || "")}</small></td>
      <td>${escapeHtml(cityAreaText(lead))}<small>${escapeHtml(lead.address || lead.googleMapUrl || "")}</small></td>
      <td>${escapeHtml(lead.requirementDetails || "-")}</td>
      <td>${escapeHtml(lead.meetingNotes || lead.lastFollowUpNote || "-")}</td>
      <td><span class="pill ${statusTone(lead.status)}">${escapeHtml(lead.status || "-")}</span></td>
    </tr>
  `).join("");
  const summary = Object.entries(statusCounts).map(([status, count]) => `
    <div class="card ${statusTone(status)}">
      <span>${escapeHtml(status)}</span>
      <strong>${count}</strong>
    </div>
  `).join("");
  const win = window.open("", "_blank", "width=1200,height=800");
  if (!win) return;
  win.document.write(`
    <html><head><title>${title}</title><style>
    @page{size:A4 landscape;margin:9mm}
    *{box-sizing:border-box}
    body{font-family:Arial,sans-serif;color:#171717;margin:0;background:#f7f7f7;padding:14px}
    .report{background:#fff;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden}
    header{background:linear-gradient(135deg,#e32028,#171717);color:#fff;padding:18px 20px}
    h1{font-size:22px;margin:0;font-weight:900}
    .meta{margin-top:6px;font-size:11px;opacity:.9}
    .cards{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;padding:14px;background:#fff}
    .card{border-radius:8px;padding:10px;border:1px solid #e5e7eb}
    .card span{display:block;text-transform:uppercase;font-size:9px;font-weight:900;color:#555}
    .card strong{display:block;margin-top:4px;font-size:20px}
    .card.cool{background:#eff6ff}.card.warm{background:#fffbeb}.card.won{background:#ecfdf5}.card.lost{background:#fef2f2}
    .table-wrap{padding:0 14px 14px;overflow-x:auto}
    table{border-collapse:separate;border-spacing:0;width:100%;min-width:980px;table-layout:fixed;font-size:10px}
    th{background:#171717;color:#fff;padding:9px 7px;text-align:left;vertical-align:middle;border-right:1px solid #333}
    td{border-right:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;padding:8px 7px;text-align:left;vertical-align:top;word-break:break-word;overflow-wrap:anywhere;background:#fff}
    tr:nth-child(even) td{background:#fff7ed}
    tr.won td{background:#f0fdf4}
    tr.lost td{background:#fff1f2}
    small{display:block;margin-top:3px;color:#666;font-size:9px;line-height:1.3}
    .pill{display:inline-block;border-radius:999px;padding:4px 8px;font-size:9px;font-weight:900;text-transform:uppercase}
    .pill.cool{background:#dbeafe;color:#1d4ed8}.pill.warm{background:#fef3c7;color:#b45309}.pill.won{background:#d1fae5;color:#047857}.pill.lost{background:#fee2e2;color:#b91c1c}
    .empty{padding:30px;text-align:center;color:#777;font-weight:700}
    @media(max-width:700px){body{padding:8px}.cards{grid-template-columns:repeat(2,minmax(0,1fr));padding:10px}header{padding:14px}h1{font-size:18px}.table-wrap{padding:0 8px 8px}table{font-size:9px;min-width:820px}th,td{padding:6px 5px}}
    @media print{body{background:#fff;padding:0}.report{border:0;border-radius:0}.table-wrap{overflow:visible}.cards{grid-template-columns:repeat(5,minmax(0,1fr))}}
    </style></head><body>
      <section class="report">
        <header>
          <h1>${escapeHtml(title)}</h1>
          <div class="meta">Generated ${new Date().toLocaleString("en-IN")} | Total records: ${leads.length}</div>
        </header>
        <div class="cards">
          <div class="card cool"><span>Total</span><strong>${leads.length}</strong></div>
          ${summary}
        </div>
        <div class="table-wrap">
          <table><thead><tr>
            <th>Lead</th><th>Phone</th><th>City / Address</th><th>Requirement</th><th>Notes</th><th>Status</th>
          </tr></thead><tbody>${rows || "<tr><td colspan='6' class='empty'>No data</td></tr>"}</tbody></table>
        </div>
      </section>
    </body></html>
  `);
  win.document.close();
  win.focus();
  win.print();
}

function exportLeadSectionsPdf(sections, title) {
  const total = sections.reduce((sum, section) => sum + section.leads.length, 0);
  const body = sections.map((section) => `
    <section class="block">
      <h2>${escapeHtml(section.title)} <span>${section.leads.length} work</span></h2>
      <table><thead><tr>
        <th>Lead</th><th>Phone</th><th>City / Address</th><th>Requirement</th><th>Notes</th><th>Date</th><th>Status</th>
      </tr></thead><tbody>${section.leads.length ? sectionRowsHtml(section.leads) : "<tr><td colspan='7' class='empty'>No data</td></tr>"}</tbody></table>
    </section>
  `).join("");
  const win = window.open("", "_blank", "width=1200,height=800");
  if (!win) return;
  win.document.write(`
    <html><head><title>${escapeHtml(title)}</title><style>
    @page{size:A4 landscape;margin:9mm}
    *{box-sizing:border-box}
    body{font-family:Arial,sans-serif;color:#171717;margin:0;background:#f7f7f7;padding:14px}
    header{background:linear-gradient(135deg,#e32028,#171717);color:#fff;padding:18px 20px;border-radius:10px 10px 0 0}
    h1{font-size:22px;margin:0;font-weight:900}.meta{margin-top:6px;font-size:11px;opacity:.9}
    .block{background:#fff;border:1px solid #e5e7eb;margin-top:12px;padding:12px;border-radius:10px;break-inside:avoid}
    h2{margin:0 0 10px;font-size:15px;font-weight:900;color:#171717}h2 span{float:right;border-radius:999px;background:#fee2e2;color:#b91c1c;padding:4px 8px;font-size:10px}
    table{border-collapse:separate;border-spacing:0;width:100%;min-width:980px;table-layout:fixed;font-size:10px}
    th{background:#171717;color:#fff;padding:8px 6px;text-align:left;border-right:1px solid #333}
    td{border-right:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;padding:7px 6px;vertical-align:top;word-break:break-word;overflow-wrap:anywhere;background:#fff}
    tr:nth-child(even) td{background:#fff7ed}small{display:block;margin-top:3px;color:#666;font-size:9px}.empty{text-align:center;color:#777;font-weight:700}
    @media(max-width:700px){body{padding:8px}table{font-size:9px;min-width:820px}th,td{padding:6px 5px}h1{font-size:18px}}
    @media print{body{background:#fff;padding:0}.block{break-inside:avoid}}
    </style></head><body>
      <header><h1>${escapeHtml(title)}</h1><div class="meta">Generated ${new Date().toLocaleString("en-IN")} | Total records: ${total}</div></header>
      ${body}
    </body></html>
  `);
  win.document.close();
  win.focus();
  win.print();
}

function statusClass(status) {
  if (status === "completed" || status === "converted") return "bg-emerald-100 text-emerald-700";
  if (status === "pending" || status === "negotiation") return "bg-amber-100 text-amber-800";
  if (["in_process", "follow_up", "followup_pending", "proposal_sent", "meeting_scheduled"].includes(status)) return "bg-blue-100 text-blue-700";
  if (status === "lost") return "bg-red-100 text-red-700";
  return "bg-zinc-100 text-zinc-700";
}

function targetCompletedLeads(target, leads) {
  const from = String(target.fromDate || "0000-00-00").slice(0, 10);
  const to = String(target.toDate || "9999-99-99").slice(0, 10);
  return leads.filter((lead) => {
    const date = String(lead.completedAt || lead.updatedAt || lead.createdAt || "").slice(0, 10);
    return lead.workStatus === "completed" && date >= from && date <= to;
  });
}

function currentMonthTarget() {
  const now = new Date();
  const fromDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const toDate = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString();
  return {
    _id: "current-month-completed-work",
    fromDate,
    toDate,
    notes: "Current month completed work",
  };
}

function outcomeNoteLabel(lead) {
  if (lead?.status === "converted") return "Close Won Notes";
  if (lead?.status === "lost") return "Close Lost Notes";
  return "Follow-up Notes";
}

function leadWorkLabel(lead) {
  const status = reportStatus(lead);
  if (status === "in_process") return "Progress";
  if (status === "follow_up") return "Follow-up";
  return WORK_LABELS[status] || WORK_LABELS[lead.workStatus] || "Assigned";
}

function LeadRows({ leads, emptyText, onEdit, onView, onMove, onFollowUp, movingLeadAction, readOnlyActions = false }) {
  if (!leads.length) {
    return <div className="rounded-md border border-gray-200 bg-white p-10 text-center text-sm font-semibold text-gray-500">{emptyText}</div>;
  }
  return (
    <div className="border border-gray-200 bg-white shadow-sm">
      <div className="grid gap-3 p-3 md:hidden">
        {leads.map((lead) => (
          <article key={`mobile-${lead._id}`} className="animate-scale-in rounded-lg border border-gray-200 p-3 transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-bold text-gray-950">{lead.leadName}</p>
                <p className="mt-1 text-xs text-gray-500">{lead.leadId || "-"} | {lead.phone || "-"}</p>
              </div>
              <span className={`shrink-0 rounded px-2 py-1 text-[10px] font-bold ${statusClass(reportStatus(lead))}`}>
                {leadWorkLabel(lead)}
              </span>
            </div>
            <p className="mt-2 text-xs text-gray-600">{lead.requirementDetails || lead.address || "No requirement added"}</p>
            {lead.workStatus === "follow_up" ? (
              <p className="mt-2 rounded bg-violet-50 px-2 py-1 text-xs font-bold text-violet-700">
                Follow-up {lead.followUpStage || 1}/10: {lead.lastFollowUpNote || "No note"}
              </p>
            ) : null}
            {(lead.status === "converted" || lead.status === "lost") ? (
              <div className={`mt-2 rounded px-2 py-2 text-xs font-bold ${lead.status === "converted" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                <p>{outcomeNoteLabel(lead)}</p>
                <p className="mt-1 font-semibold text-gray-700">{lead.lastFollowUpNote || lead.meetingNotes || "No notes added."}</p>
              </div>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              {onView ? <button type="button" onClick={() => onView(lead)} className="rounded bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">View</button> : null}
              {!readOnlyActions ? <button type="button" onClick={() => onEdit(lead)} className="rounded bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-700">Update</button> : null}
              {!readOnlyActions && lead.workStatus !== "in_process" && lead.workStatus !== "completed" ? (
                <button type="button" onClick={() => onMove(lead, "in_process")} className="rounded bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-700">Progress</button>
              ) : null}
              {!readOnlyActions && lead.workStatus !== "completed" ? (
                <button type="button" onClick={() => onFollowUp(lead, Math.min(10, Math.max(1, Number(lead.followUpStage || 0) + 1)))} className="rounded bg-violet-100 px-3 py-1.5 text-xs font-bold text-violet-700">
                  Follow-up {Math.min(10, Math.max(1, Number(lead.followUpStage || 0) + 1))}
                </button>
              ) : null}
              {!readOnlyActions && lead.workStatus !== "pending" && lead.workStatus !== "completed" ? (
                <button type="button" onClick={() => onMove(lead, "pending")} className="rounded bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-800">Pending</button>
              ) : null}
              {!readOnlyActions && lead.workStatus !== "completed" ? (
                <button type="button" onClick={() => onMove(lead, "completed")} className="rounded bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-700">Complete</button>
              ) : null}
            </div>
          </article>
        ))}
      </div>
      <div className="hidden overflow-x-auto md:block">
      <table className="w-full min-w-[980px] text-left text-sm">
        <thead className="bg-gray-950 text-white">
          <tr>
            <th className="px-4 py-3">Client</th>
            <th className="px-4 py-3">Contact</th>
            <th className="px-4 py-3">Address / Requirement</th>
            <th className="px-4 py-3">Lead Status</th>
              <th className="px-4 py-3">Notes</th>
            <th className="px-4 py-3">{readOnlyActions ? "View" : "Action"}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {leads.map((lead) => (
            <tr key={lead._id} className={`transition hover:bg-gray-50 ${movingLeadAction?.startsWith(`${lead._id}:`) ? "opacity-70" : ""}`}>
              <td className="px-4 py-3">
                <p className="font-bold text-gray-950">{lead.leadName}</p>
                <p className="text-xs text-gray-500">{lead.companyName || lead.city || "-"}</p>
              </td>
              <td className="px-4 py-3">
                <p>{lead.phone || "-"}</p>
                <p className="text-xs text-gray-500">{lead.contactNumber2 || lead.email || "-"}</p>
              </td>
              <td className="px-4 py-3">
                <p className="max-w-xs truncate">{lead.address || "-"}</p>
                <p className="max-w-xs truncate text-xs text-gray-500">{lead.requirementDetails || "-"}</p>
                {lead.googleMapUrl ? <a className="text-xs font-bold text-blue-700 underline" href={lead.googleMapUrl} target="_blank" rel="noreferrer">Google Map</a> : null}
              </td>
              <td className="px-4 py-3">
                <span className={`rounded px-2 py-1 text-xs font-bold ${statusClass(reportStatus(lead))}`}>{leadWorkLabel(lead)}</span>
                <p className="mt-2 text-xs font-semibold text-gray-500">{lead.status || "new"}</p>
              </td>
              <td className="max-w-xs px-4 py-3">
                <p className={`font-bold ${lead.status === "converted" ? "text-emerald-700" : lead.status === "lost" ? "text-red-700" : "text-violet-700"}`}>
                  {lead.status === "converted" || lead.status === "lost" ? outcomeNoteLabel(lead) : lead.followUpStage ? `${lead.followUpStage}/10` : "-"}
                </p>
                <p className="truncate text-xs text-gray-500">{lead.lastFollowUpNote || "-"}</p>
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-2">
                  {onView ? <button type="button" onClick={() => onView(lead)} className="rounded bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">View</button> : null}
                  {!readOnlyActions ? <button type="button" onClick={() => onEdit(lead)} className="rounded bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-700">Update</button> : null}
                  {!readOnlyActions && lead.workStatus !== "in_process" && lead.workStatus !== "completed" && (
                    <button
                      type="button"
                      onClick={() => onMove(lead, "in_process")}
                      disabled={Boolean(movingLeadAction)}
                      className="rounded bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-700 disabled:opacity-50"
                    >
                      {movingLeadAction === `${lead._id}:in_process` ? "Submitting..." : "Start"}
                    </button>
                  )}
                  {!readOnlyActions && lead.workStatus !== "pending" && lead.workStatus !== "completed" && (
                    <button
                      type="button"
                      onClick={() => onMove(lead, "pending")}
                      disabled={Boolean(movingLeadAction)}
                      className="rounded bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-800 disabled:opacity-50"
                    >
                      {movingLeadAction === `${lead._id}:pending` ? "Submitting..." : "Pending"}
                    </button>
                  )}
                  {!readOnlyActions && lead.workStatus !== "completed" ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((stage) => (
                    <button
                      key={stage}
                      type="button"
                      onClick={() => onFollowUp(lead, stage)}
                      disabled={Boolean(movingLeadAction)}
                      className={`rounded px-2 py-1.5 text-xs font-bold disabled:opacity-50 ${
                        lead.followUpStage === stage ? "bg-violet-700 text-white" : "bg-violet-100 text-violet-700"
                      }`}
                    >
                      F{stage}
                    </button>
                  )) : null}
                  {!readOnlyActions && lead.workStatus !== "completed" && (
                    <button
                      type="button"
                      onClick={() => onMove(lead, "completed")}
                      disabled={Boolean(movingLeadAction)}
                      className="rounded bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-700 disabled:opacity-50"
                    >
                      {movingLeadAction === `${lead._id}:completed` ? "Submitting..." : "Complete"}
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}

function TodayLeadRows({ leads, emptyText, onView, onEdit, tone = "default", showActions = true }) {
  if (!leads.length) {
    return <div className={`border p-10 text-center text-sm font-semibold ${tone === "danger" ? "border-red-200 bg-red-50 text-red-700" : "border-gray-200 bg-white text-gray-500"}`}>{emptyText}</div>;
  }
  return (
    <div className={`overflow-hidden border bg-white shadow-sm ${tone === "danger" ? "border-red-200" : "border-gray-200"}`}>
      <div className="grid gap-3 p-3 md:hidden">
        {leads.map((lead) => (
          <article key={`today-mobile-${lead._id}`} className={`animate-scale-in border p-3 transition hover:-translate-y-0.5 hover:shadow-md ${tone === "danger" ? "border-red-200 bg-red-50" : "border-gray-200 bg-white"}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-black text-gray-950">{lead.leadName || "-"}</p>
                <div className="mt-1 flex items-center gap-2">
                  <p className="truncate text-xs font-bold text-gray-700">{lead.phone || lead.contactNumber2 || "-"}</p>
                  {(lead.phone || lead.contactNumber2) && (
                    <a
                      href={`tel:${lead.phone || lead.contactNumber2}`}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700 hover:bg-green-200 transition"
                      title="Call"
                    >
                      <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                    </a>
                  )}
                </div>
                <p className="mt-1 truncate text-xs font-semibold text-gray-600">{lead.companyName || "-"}</p>
                <p className="mt-1 truncate text-xs text-gray-500">{cityAreaText(lead)}</p>
                {lead.assignedByName && (
                  <p className="mt-1 text-xs font-semibold text-blue-600">Assigned by: {lead.assignedByName}</p>
                )}
                {lead.notes && (
                  <div className="mt-2 rounded-lg bg-yellow-50 border border-yellow-200 p-2">
                    <p className="text-xs font-semibold text-yellow-800">📝 Notes:</p>
                    <p className="text-xs text-yellow-700 mt-1">{lead.notes}</p>
                  </div>
                )}
                <p className="mt-1 text-xs font-black text-gray-500">Date: {formatDate(mainDateValue(lead))}</p>
              </div>
              {lead.googleMapUrl || lead.googleMapUrl2 ? (
                <button
                  type="button"
                  aria-label="Open map"
                  onClick={() => window.open(lead.googleMapUrl || lead.googleMapUrl2, "_blank", "noopener,noreferrer")}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-700 ring-1 ring-blue-100"
                >
                  <Icon name="map" />
                </button>
              ) : null}
            </div>
            {showActions ? (
              <div className="mt-3 flex justify-end gap-2">
                <button type="button" onClick={() => onView(lead)} className="rounded bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">View</button>
                <button type="button" onClick={() => onEdit(lead)} className="rounded bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-700">Update</button>
              </div>
            ) : null}
          </article>
        ))}
      </div>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[1100px] text-left text-sm">
          <thead className={tone === "danger" ? "bg-red-700 text-white" : "bg-gray-950 text-white"}>
            <tr>
              <th className="px-4 py-3">Client Name</th>
              <th className="px-4 py-3">Number</th>
              <th className="px-4 py-3">Company</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Assigned By</th>
              <th className="px-4 py-3">Notes</th>
              <th className="px-4 py-3">Date</th>
              {showActions ? <th className="px-4 py-3 text-right">Action</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {leads.map((lead, idx) => (
              <tr key={`today-${lead._id}`} className={`transition hover:bg-gray-50 animate-fade-up ${tone === "danger" ? "bg-red-50/60" : ""}`} style={{ animationDelay: `${idx * 30}ms` }}>
                <td className="px-4 py-3 font-black text-gray-950">{lead.leadName || "-"}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-800">{lead.phone || lead.contactNumber2 || "-"}</span>
                    {(lead.phone || lead.contactNumber2) && (
                      <a
                        href={`tel:${lead.phone || lead.contactNumber2}`}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-green-100 text-green-700 hover:bg-green-200 transition"
                        title="Call"
                      >
                        <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                        </svg>
                      </a>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 font-semibold text-gray-700">{lead.companyName || "-"}</td>
                <td className="px-4 py-3 text-gray-700">{cityAreaText(lead)}</td>
                <td className="px-4 py-3">
                  <span className="inline-block rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                    {lead.assignedByName || "-"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {lead.notes ? (
                    <span className="inline-block rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-semibold text-yellow-700 truncate max-w-xs" title={lead.notes}>
                      📝 {lead.notes}
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400">-</span>
                  )}
                </td>
                <td className="px-4 py-3 font-semibold text-gray-700">{formatDate(mainDateValue(lead))}</td>
                {showActions ? (
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => onView(lead)} className="rounded bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 transition">View</button>
                      <button type="button" onClick={() => onEdit(lead)} className="rounded bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-200 transition">Update</button>
                    </div>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TodayWorkSection({ title, description, leads, emptyText, onView, onEdit, tone = "default", showActions = true }) {
  return (
    <section className="animate-fade-up space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className={`text-lg font-black ${tone === "danger" ? "text-red-700" : "text-[#171717]"}`}>{title}</h2>
          {description ? <p className="mt-1 text-xs font-bold text-[#777]">{description}</p> : null}
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-black ${tone === "danger" ? "bg-red-100 text-red-700" : "bg-[#f2f2f2] text-[#555]"}`}>{leads.length} work</span>
      </div>
      <TodayLeadRows leads={leads} emptyText={emptyText} onView={onView} onEdit={onEdit} tone={tone} showActions={showActions} />
    </section>
  );
}

function WorkSection({ title, description, leads, emptyText, onEdit, onView, onMove, onFollowUp, movingLeadAction, readOnlyActions = false }) {
  return (
    <section className="animate-fade-up space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-black text-[#171717]">{title}</h2>
          <p className="mt-1 text-xs font-bold text-[#777]">{description}</p>
        </div>
        <span className="rounded-full bg-[#f2f2f2] px-3 py-1 text-xs font-black text-[#555]">{leads.length} work</span>
      </div>
      <LeadRows leads={leads} emptyText={emptyText} onEdit={onEdit} onView={onView} onMove={onMove} onFollowUp={onFollowUp} movingLeadAction={movingLeadAction} readOnlyActions={readOnlyActions} />
    </section>
  );
}

function ReportBlock({ title, description, leads, onView }) {
  return (
    <section className="animate-fade-up space-y-3 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-black text-gray-950">{title}</h2>
          <p className="mt-1 text-xs font-bold text-gray-600">{description}</p>
        </div>
        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-black text-gray-700">{leads.length} records</span>
      </div>
      <LeadRows
        leads={leads}
        emptyText={`No ${title.toLowerCase()} data found.`}
        onView={onView}
        readOnlyActions
      />
    </section>
  );
}

function SummaryCard({ label, value, tone = "slate" }) {
  const tones = {
    slate: "bg-slate-50 text-slate-700 border-slate-200",
    blue: "bg-blue-50 text-blue-700 border-blue-200",
    violet: "bg-violet-50 text-violet-700 border-violet-200",
    amber: "bg-amber-50 text-amber-800 border-amber-200",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
    red: "bg-red-50 text-red-700 border-red-200",
  };
  return (
    <div className={`border p-4 ${tones[tone] || tones.slate}`}>
      <p className="text-xs font-black uppercase">{label}</p>
      <p className="mt-2 text-2xl font-black">{value}</p>
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="border-b border-gray-100 py-2">
      <p className="text-[11px] font-black uppercase text-gray-400">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-gray-800">{value || "-"}</p>
    </div>
  );
}

const editFieldClass = "mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-semibold text-gray-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100 disabled:text-gray-500";
const editTextAreaClass = `${editFieldClass} min-h-24 resize-y`;
const LOCATION_FIELDS = [
  ["googleMapUrl", "Live Location / Google Map 1"],
  ["googleMapUrl2", "Live Location / Google Map 2"],
  ["googleMapUrl3", "Live Location / Google Map 3"],
  ["googleMapUrl4", "Live Location / Google Map 4"],
];

function EditField({ label, children, className = "" }) {
  return (
    <label className={`block text-xs font-black uppercase tracking-wide text-gray-600 ${className}`}>
      {label}
      {children}
    </label>
  );
}

function nextFollowUpStage(lead = {}) {
  if (lead.status === "converted" || lead.status === "lost") return 0;
  return Math.min(10, Math.max(1, Number(lead.followUpStage || 0) + 1));
}

function statusActionFromLead(lead) {
  if (lead.status === "converted") return "close_won";
  if (lead.status === "lost") return "close_lost";
  if (lead.status === "meeting_scheduled") return "meeting_scheduled";
  if (lead.status === "proposal_sent") return "proposal_sent";
  if (lead.status === "negotiation") return "negotiation";
  if (lead.status === "followup_pending") {
    const stage = Math.min(10, Math.max(1, Number(lead.followUpStage || 1)));
    return `follow_up_${stage}`;
  }
  return "meeting_scheduled";
}

function statusActionOptions(lead = {}) {
  return [
    { value: "meeting_scheduled", label: "Meeting Scheduled" },
    { value: "follow_up_1", label: "Follow Up 1" },
    { value: "follow_up_2", label: "Follow Up 2" },
    { value: "follow_up_3", label: "Follow Up 3" },
    { value: "follow_up_4", label: "Follow Up 4" },
    { value: "follow_up_5", label: "Follow Up 5" },
    { value: "follow_up_6", label: "Follow Up 6" },
    { value: "follow_up_7", label: "Follow Up 7" },
    { value: "follow_up_8", label: "Follow Up 8" },
    { value: "follow_up_9", label: "Follow Up 9" },
    { value: "follow_up_10", label: "Follow Up 10" },
    { value: "proposal_sent", label: "Proposal / Quotation Sent" },
    { value: "negotiation", label: "Negotiation" },
    { value: "close_won", label: "Converted / Won" },
    { value: "close_lost", label: "Not Interested / Lost / Future Opportunity" },
  ];
}

function statusActionNoteLabel(action) {
  if (action === "close_won") return "Converted / Won Notes";
  if (action === "close_lost") return "Not Interested / Lost Notes";
  if (action === "meeting_scheduled") return "Meeting Scheduled Notes";
  if (action === "proposal_sent") return "Proposal / Quotation Notes";
  if (action === "negotiation") return "Negotiation Notes";
  const stage = String(action || "").match(/(10|[1-9])/)?.[0] || "1";
  return `Follow-up ${stage} note`;
}

function autoStatusNote(action, lead = {}) {
  if (action === "close_won") {
    return `${lead.leadName || "Lead"} marked Converted / Won.`;
  }
  if (action === "close_lost") {
    return `${lead.leadName || "Lead"} marked Not Interested / Lost.`;
  }
  return "";
}

function statusActionHelp(action) {
  if (action === "close_won") return "This will move the lead to Converted / Won.";
  if (action === "close_lost") return "This will move the lead to Not Interested / Lost.";
  return "Meeting date and notes are required for this action.";
}

export default function SalesTeamEmployeeLayout({ activePage = "notifications" }) {
  const location = useLocation();
  const user = getUser();
  const [leads, setLeads] = useState([]);
  const [workTasks, setWorkTasks] = useState([]);
  const [targets, setTargets] = useState([]);
  const [attendance, setAttendance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewingLead, setViewingLead] = useState(null);
  const [editingLead, setEditingLead] = useState(null);
  const [showAdditionalDetails, setShowAdditionalDetails] = useState(false);
  const [editForm, setEditForm] = useState({
    contactPerson: "",
    phone: "",
    contactNumber2: "",
    additionalContactName: "",
    additionalContactNumber: "",
    address: "",
    requirementDetails: "",
    googleMapUrl: "",
    googleMapUrl2: "",
    googleMapUrl3: "",
    googleMapUrl4: "",
    leadDate: "",
    nextMeetingDate: "",
    meetingNotes: "",
    lastFollowUpNote: "",
    statusAction: "follow_up_1",
    status: "meeting_scheduled",
    workStatus: "assigned",
    followUpStage: 0,
  });
  const [movingLeadAction, setMovingLeadAction] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [activeReportView, setActiveReportView] = useState("today");
  const workBasePath = location.pathname.includes("/work/")
    ? location.pathname.split("/work/")[0] + "/work"
    : location.pathname.replace(/\/$/, "");
  const employeeId = user.employeeId || user.userId || "";
  const executive = employeeName(user);

  async function loadData() {
    try {
      if (!leads.length && !targets.length && !workTasks.length) setLoading(true);
      const [leadData, workData, targetData, attendanceResponse] = await Promise.all([
        fetch(`${API}/leads?employeeId=${employeeId}`, { headers: authHeaders() }).then(readResponse),
        fetch(`${API}/resources/work?assignmentType=work`, { headers: authHeaders() }).then(readResponse),
        fetch(`${API}/sales-work/targets`, { headers: authHeaders() }).then(readResponse),
        fetch(`${API}/attendance/today/${encodeURIComponent(employeeId)}`, { headers: authHeaders() })
          .then((response) => response.json())
          .catch(() => ({ success: false })),
      ]);
      setLeads(leadData.leads || []);
      setWorkTasks((workData.records || []).map(normalizeWorkTask));
      setTargets(targetData.records || []);
      setAttendance(attendanceResponse.record || null);
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [employeeId]);

  async function moveLead(lead, workStatus) {
    if (movingLeadAction) return;
    const payload = {
      status: workStatus === "completed" ? "converted" : lead.status || "meeting_scheduled",
      workStatus,
    };
    try {
      setMovingLeadAction(`${lead._id}:${workStatus}`);
      const data = await readResponse(await fetch(`${API}/leads/${lead._id}`, {
        method: "PATCH",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload),
      }));
      setLeads((current) => current.map((item) => item._id === data.lead._id ? data.lead : item));
      showSuccessToast("Client status updated.");
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setMovingLeadAction("");
    }
  }

  async function moveToFollowUp(lead, followUpStage) {
    const note = window.prompt(`Follow-up ${followUpStage} note`, lead.lastFollowUpNote || "");
    if (note === null) return;
    if (!note.trim()) {
      showErrorToast("Follow-up note is required.");
      return;
    }
    try {
      setMovingLeadAction(`${lead._id}:follow_up`);
      const data = await readResponse(await fetch(`${API}/leads/${lead._id}`, {
        method: "PATCH",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          workStatus: "follow_up",
          followUpStage,
          lastFollowUpNote: note.trim(),
          status: "followup_pending",
        }),
      }));
      setLeads((current) => current.map((item) => item._id === data.lead._id ? data.lead : item));
      showSuccessToast(`Follow-up ${followUpStage} saved.`);
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setMovingLeadAction("");
    }
  }

  function openEdit(lead) {
    setEditingLead(lead);
    setShowAdditionalDetails(false);
    setEditForm({
      contactPerson: "",
      phone: lead.phone || "",
      contactNumber2: lead.contactNumber2 || "",
      additionalContactName: lead.additionalContactName || "",
      additionalContactNumber: lead.additionalContactNumber || "",
      address: lead.address || "",
      requirementDetails: lead.requirementDetails || "",
      googleMapUrl: lead.googleMapUrl || "",
      googleMapUrl2: lead.googleMapUrl2 || "",
      googleMapUrl3: lead.googleMapUrl3 || "",
      googleMapUrl4: lead.googleMapUrl4 || "",
      leadDate: lead.leadDate ? String(lead.leadDate).slice(0, 10) : "",
      nextMeetingDate: "",
      meetingNotes: lead.meetingNotes || "",
      lastFollowUpNote: "",
      statusAction: statusActionFromLead(lead),
      status: lead.status || "meeting_scheduled",
      workStatus: lead.workStatus || "assigned",
      followUpStage: lead.followUpStage || 0,
    });
  }

  async function saveEdit(event) {
    event.preventDefault();
    if (!editingLead) return;
    if (savingEdit) return;
    const action = editForm.statusAction || "meeting_scheduled";
    const isFollowUpAction = !["close_won", "close_lost"].includes(action);
    const note = String(editForm.lastFollowUpNote || "").trim() || autoStatusNote(action, editingLead);
    if (isFollowUpAction && !note) {
      showErrorToast(`${statusActionNoteLabel(action)} is required.`);
      return;
    }
    if (isFollowUpAction && !editForm.nextMeetingDate) {
      showErrorToast("Next meeting/follow-up date is required.");
      return;
    }
    let followUpStage = 0;
    let actionPayload = {};
    if (action === "close_won") {
      actionPayload = { status: "converted", workStatus: "report", followUpStage: 0 };
    } else if (action === "close_lost") {
      actionPayload = { status: "lost", workStatus: "report", followUpStage: 0 };
    } else if (action === "meeting_scheduled") {
      actionPayload = { status: "meeting_scheduled", workStatus: "report", followUpStage: 0 };
    } else if (action === "proposal_sent") {
      actionPayload = { status: "proposal_sent", workStatus: "report", followUpStage: 0 };
    } else if (action === "negotiation") {
      actionPayload = { status: "negotiation", workStatus: "report", followUpStage: 0 };
    } else if (action.startsWith("follow_up_")) {
      followUpStage = Number(action.match(/(10|[1-9])/)?.[0] || editForm.followUpStage || 1);
      actionPayload = { status: "followup_pending", workStatus: "report", followUpStage };
    }
    try {
      setSavingEdit(true);
      const payload = {
        ...editForm,
        ...actionPayload,
        lastFollowUpNote: note,
        statusAction: action,
      };
      ["contactPerson", "additionalContactName", "additionalContactNumber", "googleMapUrl", "googleMapUrl2", "googleMapUrl3", "googleMapUrl4"].forEach((key) => {
        if (!String(payload[key] || "").trim()) delete payload[key];
      });
      const data = await readResponse(await fetch(`${API}/leads/${editingLead._id}`, {
        method: "PATCH",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload),
      }));
      setLeads((current) => current.map((item) => item._id === data.lead._id ? data.lead : item));
      setEditingLead(null);
      showSuccessToast("Lead details saved and moved to report.");
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setSavingEdit(false);
    }
  }

  async function uploadLeadPhoto(file) {
    if (!file || !editingLead) return;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("category", "lead");
    formData.append("leadId", editingLead._id);
    try {
      setUploadingPhoto(true);
      await readResponse(await fetch(`${API}/uploads`, {
        method: "POST",
        headers: authHeaders(),
        body: formData,
      }));
      const data = await readResponse(await fetch(`${API}/leads/${editingLead._id}`, { headers: authHeaders() }));
      setEditingLead(data.lead);
      setLeads((current) => current.map((item) => item._id === data.lead._id ? data.lead : item));
      showSuccessToast("Photo uploaded.");
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setUploadingPhoto(false);
    }
  }

  function useLiveLocation(field = "googleMapUrl") {
    if (!navigator.geolocation) {
      showErrorToast("Live location is not supported in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setEditForm((current) => ({
          ...current,
          [field]: `https://www.google.com/maps?q=${latitude},${longitude}`,
        }));
        showSuccessToast("Live location added to Google Map URL.");
      },
      () => showErrorToast("Location permission denied or unavailable."),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    );
  }

  const managerAssignedLeads = leads.filter((lead) => isManagerAssignedLead(lead, employeeId));
  const managerAssignedTasks = workTasks.filter((task) => ["assigned", "in_process", "pending"].includes(task.workStatus));
  const allWork = managerAssignedLeads.filter((lead) => lead.workStatus === "assigned");
  const todayKey = offsetDateKey(0);
  const yesterdayKey = offsetDateKey(-1);
  const tomorrowKey = offsetDateKey(1);
  const managerAssignedTodayWork = allWork.filter((lead) => workDateKey(lead) === todayKey);
  const managerAssignedTodayTasks = managerAssignedTasks.filter((task) => workDateKey(task) === todayKey);
  const yesterdayAssignedWork = allWork.filter((lead) => {
    const key = workDateKey(lead);
    return key && key <= yesterdayKey;
  });
  const progressWork = managerAssignedLeads.filter((lead) => lead.workStatus === "in_process");
  const followUpWork = managerAssignedLeads.filter((lead) => lead.workStatus === "follow_up");
  const followUpTomorrowWork = followUpWork.filter((lead) => followUpDateKey(lead) === tomorrowKey);
  const overdueWork = leads.filter((lead) => {
    const key = dateKey(mainDateValue(lead));
    return isIncompleteWork(lead) && key && key < todayKey;
  });
  const pendingWork = uniqueLeads([
    ...managerAssignedLeads.filter((lead) => lead.workStatus === "pending" && lead.status !== "lost" && lead.status !== "converted"),
    ...overdueWork,
  ]).filter((lead) => lead.status !== "lost" && lead.status !== "converted");
  const todayUpdatedWork = managerAssignedLeads.filter((lead) => isSameReportDate(lead, todayKey));
  const yesterdayReportLeads = managerAssignedLeads.filter((lead) => isSameReportDate(lead, yesterdayKey));
  const weeklyReportLeads = managerAssignedLeads.filter((lead) => isCurrentWeek(reportDateValue(lead)));
  const monthlyReportLeads = managerAssignedLeads.filter((lead) => isCurrentMonth(reportDateValue(lead)));
  const reportViews = [
    {
      key: "today",
      label: "Today Report",
      description: "Auto-generated from today's assigned lead updates.",
      leads: todayUpdatedWork,
    },
    {
      key: "yesterday",
      label: "Yesterday Report",
      description: "Auto-generated from yesterday's lead updates.",
      leads: yesterdayReportLeads,
    },
    {
      key: "weekly",
      label: "Weekly Report",
      description: "Auto-generated from this week's lead activity.",
      leads: weeklyReportLeads,
    },
    {
      key: "monthly",
      label: "Monthly Report",
      description: "Auto-generated from this month's lead activity.",
      leads: monthlyReportLeads,
    },
  ];
  const activeReport = reportViews.find((item) => item.key === activeReportView) || reportViews[0];
  const activeReportStats = reportStats(activeReport.leads);
  const todayPageTotal = managerAssignedTodayTasks.length + managerAssignedTodayWork.length + yesterdayAssignedWork.length + followUpTomorrowWork.length;
  const todaySummaryCards = [
    { label: "Manager Tasks", value: managerAssignedTodayTasks.length, tone: "blue" },
    { label: "Manager Leads", value: managerAssignedTodayWork.length, tone: "blue" },
    { label: "Yesterday Work", value: yesterdayAssignedWork.length, tone: "amber" },
    { label: "Tomorrow Follow Up", value: followUpTomorrowWork.length, tone: "violet" },
  ];
  const todayExportSections = [
    { title: "Manager Assigned Tasks", leads: managerAssignedTodayTasks },
    { title: "Manager Assigned", leads: managerAssignedTodayWork },
    { title: "Yesterday Work", leads: yesterdayAssignedWork },
    { title: "Tomorrow Follow Up Work", leads: followUpTomorrowWork },
  ];
  const closeWonWork = managerAssignedLeads.filter((lead) => lead.status === "converted");
  const closeLostWork = managerAssignedLeads.filter((lead) => lead.status === "lost");
  const negotiationWork = managerAssignedLeads.filter((lead) => lead.status === "negotiation" || lead.leadStatusValue === "negotiation");
  const activeTargets = targets.filter((target) => (
    String(target.assigneeId || "").toUpperCase() === String(employeeId || "").toUpperCase()
    || String(target.employeeId || "").toUpperCase() === String(employeeId || "").toUpperCase()
    || (!target.assigneeId && !target.employeeId && target.executive === executive)
  ));
  const hasCurrentMonthTarget = activeTargets.some((target) => (
    String(target.month || "") === new Date().toISOString().slice(0, 7)
  ));
  const targetCards = hasCurrentMonthTarget ? activeTargets : [currentMonthTarget(), ...activeTargets];

  const pageTitle = activePage === "progress"
    ? "Progress"
    : activePage === "follow-up"
      ? "Follow-up"
      : activePage === "pending"
      ? "Pending"
      : activePage === "other"
        ? "Other"
        : activePage === "negotiation"
          ? "Negotiation"
          : activePage === "close-won" || activePage === "my-visits"
            ? "Converted / Won"
            : activePage === "close-lost"
              ? "Not Interested / Lost"
              : activePage === "target"
                ? "Targets"
                : activePage === "reports"
                  ? "Reports"
                  : activePage === "my-leads"
                    ? "My Leads"
                    : "Today Works";
  const visibleExportLeads = activePage === "close-won" || activePage === "my-visits"
    ? closeWonWork
    : activePage === "close-lost"
      ? closeLostWork
    : activePage === "pending"
      ? pendingWork
      : activePage === "progress"
        ? progressWork
        : activePage === "follow-up"
          ? followUpWork
          : activePage === "reports"
            ? activeReport.leads
            : uniqueLeads([...managerAssignedTodayTasks, ...managerAssignedTodayWork, ...followUpTomorrowWork]);
  const isTodayWorkPage = activePage === "today-work" || activePage === "notifications";

  function exportCurrentExcel() {
    const filename = `${pageTitle.toLowerCase().replace(/\s+/g, "-")}.xlsx`;
    if (isTodayWorkPage) {
      exportLeadSectionsExcel(todayExportSections, filename);
      return;
    }
    exportLeadsExcel(visibleExportLeads, filename);
  }

  function exportCurrentPdf() {
    if (isTodayWorkPage) {
      exportLeadSectionsPdf(todayExportSections, pageTitle);
      return;
    }
    exportLeadsPdf(visibleExportLeads, pageTitle);
  }

  return (
    <div className="min-h-full bg-[#f7f7f7]">
      <div className="sticky top-0 z-20 flex items-center gap-3 overflow-x-auto border-b border-[#eeeeee] bg-white px-4 md:px-6">
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={`${workBasePath}/${tab.path}`}
            className={() => `-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 py-3 text-sm font-black transition-colors ${
              activePage === tab.to ? "border-[#e32028] text-[#e32028]" : "border-transparent text-[#666] hover:text-[#171717]"
            }`}
          >
            <span className={`flex h-6 w-6 items-center justify-center rounded-lg text-xs ${
              activePage === tab.to ? "bg-red-50 text-[#e32028]" : "bg-[#f2f2f2] text-[#777]"
            }`}>
              <Icon name={tab.icon} />
            </span>
            {tab.label}
            {tab.to === "today-work" && todayPageTotal > 0 ? <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] text-white">{todayPageTotal}</span> : null}
            {tab.to === "follow-up" && followUpWork.length > 0 ? <span className="rounded-full bg-violet-600 px-2 py-0.5 text-[10px] text-white">{followUpWork.length}</span> : null}
            {tab.to === "pending" && pendingWork.length > 0 ? <span className="rounded-full bg-amber-600 px-2 py-0.5 text-[10px] text-white">{pendingWork.length}</span> : null}
            {tab.to === "other" && (negotiationWork.length + closeWonWork.length + closeLostWork.length) > 0 ? (
              <span className="rounded-full bg-slate-700 px-2 py-0.5 text-[10px] text-white">{negotiationWork.length + closeWonWork.length + closeLostWork.length}</span>
            ) : null}
          </NavLink>
        ))}
      </div>

      <main className="mx-auto max-w-7xl space-y-5 p-4 md:p-6">
        {isTodayWorkPage ? (
          <section className="grid grid-cols-2 gap-3">
            {todaySummaryCards.map((card) => (
              <SummaryCard key={card.label} label={card.label} value={card.value} tone={card.tone} />
            ))}
          </section>
        ) : null}
        {loading ? <div className="p-10 text-center text-sm font-bold text-gray-500">Loading work...</div> : null}
        {!loading && (activePage === "today-work" || activePage === "notifications") ? (
          <div className="space-y-8">
            <TodayWorkSection
              title="Manager Assigned Tasks"
              description="General work assigned by manager or super admin today."
              leads={managerAssignedTodayTasks}
              emptyText="No manager assigned tasks today."
              onView={setViewingLead}
              onEdit={openEdit}
              showActions={false}
            />
            <TodayWorkSection
              title="Manager Assigned Today"
              description=""
              leads={managerAssignedTodayWork}
              emptyText="Today manager assign pannala."
              onView={setViewingLead}
              onEdit={openEdit}
            />
            <TodayWorkSection
              title="Yesterday Work"
              description="Old assigned work not completed yet."
              leads={yesterdayAssignedWork}
              emptyText="No yesterday pending assigned work."
              onView={setViewingLead}
              onEdit={openEdit}
              showActions={false}
            />
            <TodayWorkSection
              title="Tomorrow Follow Up Work"
              description=""
              leads={followUpTomorrowWork}
              emptyText="No tomorrow follow-up work."
              onView={setViewingLead}
              onEdit={openEdit}
            />
          </div>
        ) : null}
        {!loading && activePage === "progress" ? (
          <LeadRows leads={progressWork} emptyText="No work in progress." onView={setViewingLead} onEdit={openEdit} onMove={moveLead} onFollowUp={moveToFollowUp} movingLeadAction={movingLeadAction} readOnlyActions />
        ) : null}
        {!loading && activePage === "follow-up" ? (
          <LeadRows leads={followUpWork} emptyText="No follow-up work." onView={setViewingLead} onEdit={openEdit} onMove={moveLead} onFollowUp={moveToFollowUp} movingLeadAction={movingLeadAction} readOnlyActions />
        ) : null}
        {!loading && activePage === "pending" ? (
          <LeadRows leads={pendingWork} emptyText="No pending work." onView={setViewingLead} onEdit={openEdit} onMove={moveLead} onFollowUp={moveToFollowUp} movingLeadAction={movingLeadAction} readOnlyActions />
        ) : null}
        {!loading && activePage === "other" ? (
          <div className="space-y-8">
            <TodayWorkSection
              title="Negotiation"
              description="Leads currently in negotiation."
              leads={negotiationWork}
              emptyText="No negotiation leads yet."
              onView={setViewingLead}
              onEdit={openEdit}
            />
            <TodayWorkSection
              title="Converted / Won"
              description="Successfully converted leads."
              leads={closeWonWork}
              emptyText="No converted leads yet."
              onView={setViewingLead}
              onEdit={openEdit}
            />
            <TodayWorkSection
              title="Not Interested / Lost"
              description="Lost or not interested leads."
              leads={closeLostWork}
              emptyText="No lost leads yet."
              onView={setViewingLead}
              onEdit={openEdit}
              tone="danger"
            />
          </div>
        ) : null}
        {!loading && activePage === "target" ? (
          <section className="space-y-4">
            {targetCards.map((target) => {
              const targetCompletedWork = targetCompletedLeads(target, leads);
              const progress = targetCompletedWork.length;
              const targetValue = Number(target.targetValue || target.targetAmount || 0);
              const percentage = targetValue > 0 ? Math.round((progress / targetValue) * 100) : 0;
              return (
                <article key={target._id} className="border border-gray-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-bold text-gray-950">Completed Work</h2>
                      <p className="mt-1 text-xs text-gray-500">{formatDate(target.fromDate)} - {formatDate(target.toDate)}</p>
                      {target.notes ? <p className="mt-2 text-sm text-gray-600">{target.notes}</p> : null}
                    </div>
                    <span className="rounded bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-700">{progress} / {targetValue || "-"} ({percentage}%)</span>
                  </div>
                  <div className="mt-4 h-3 overflow-hidden rounded-full bg-gray-200">
                    <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${Math.min(100, percentage)}%` }} />
                  </div>
                  <div className="mt-5">
                    <h3 className="text-sm font-black text-gray-950">Completed Work</h3>
                    {targetCompletedWork.length === 0 ? (
                      <p className="mt-3 rounded border border-gray-200 bg-gray-50 p-4 text-sm font-semibold text-gray-500">No completed work for this target month.</p>
                    ) : (
                      <div className="mt-3 overflow-x-auto border border-gray-200">
                        <table className="w-full min-w-[720px] text-left text-sm">
                          <thead className="bg-gray-950 text-white">
                            <tr>
                              <th className="px-4 py-3">Client</th>
                              <th className="px-4 py-3">Contact</th>
                              <th className="px-4 py-3">Requirement</th>
                              <th className="px-4 py-3">Completed Date</th>
                              <th className="px-4 py-3">Note</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {targetCompletedWork.map((lead) => (
                              <tr key={lead._id}>
                                <td className="px-4 py-3">
                                  <p className="font-bold text-gray-950">{lead.leadName || "-"}</p>
                                  <p className="text-xs text-gray-500">{lead.companyName || lead.city || "-"}</p>
                                </td>
                                <td className="px-4 py-3">{lead.phone || lead.contactNumber2 || "-"}</td>
                                <td className="max-w-xs truncate px-4 py-3">{lead.requirementDetails || "-"}</td>
                                <td className="px-4 py-3">{formatDate(lead.completedAt || lead.updatedAt)}</td>
                                <td className="max-w-xs truncate px-4 py-3">{lead.lastFollowUpNote || lead.meetingNotes || "-"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        ) : null}
        {!loading && activePage === "reports" ? (
          <section className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryCard label="Report Total" value={activeReportStats.total} />
              <SummaryCard label="Completed" value={activeReportStats.completed} tone="emerald" />
              <SummaryCard label="Pending" value={activeReportStats.pending} tone="amber" />
              <SummaryCard label="Progress" value={activeReportStats.progress} tone="blue" />
            </div>
            <div className="flex gap-2 overflow-x-auto rounded-lg border border-gray-200 bg-white p-2">
              {reportViews.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveReportView(item.key)}
                  className={`whitespace-nowrap rounded-md px-4 py-2 text-sm font-black transition ${
                    activeReport.key === item.key
                      ? "bg-gray-950 text-white shadow-sm"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <ReportBlock
              title={activeReport.label}
              description={activeReport.description}
              leads={activeReport.leads}
              onView={setViewingLead}
            />
          </section>
        ) : null}
      </main>

      {viewingLead ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center">
          <section className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-black text-gray-950">{viewingLead.leadName || "Client Details"}</h2>
                <p className="mt-1 text-sm font-semibold text-gray-500">{viewingLead.companyName || "-"}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => { openEdit(viewingLead); setViewingLead(null); }} className="rounded bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-700">Edit</button>
                <button type="button" onClick={() => setViewingLead(null)} className="rounded bg-gray-100 px-3 py-1.5 text-xs font-bold text-gray-700">Close</button>
              </div>
            </div>
            <div className="grid gap-x-5 md:grid-cols-2">
              <DetailRow label="Lead ID" value={viewingLead.leadId} />
              <DetailRow label="Client Name" value={viewingLead.leadName} />
              <DetailRow label="Company Name" value={viewingLead.companyName} />
              <DetailRow label="Contact Person" value={viewingLead.contactPerson} />
              <DetailRow label="Additional Contact Name" value={viewingLead.additionalContactName} />
              <DetailRow label="Contact Number 1" value={viewingLead.phone} />
              <DetailRow label="Contact Number 2" value={viewingLead.contactNumber2} />
              <DetailRow label="Additional Contact Number" value={viewingLead.additionalContactNumber} />
              <DetailRow label="Email" value={viewingLead.email} />
              <DetailRow label="Business Type" value={viewingLead.businessType} />
              <DetailRow label="City / Area" value={cityAreaText(viewingLead)} />
              <DetailRow label="State" value={viewingLead.state} />
              <DetailRow label="Address" value={viewingLead.address} />
              <DetailRow label="Requirement" value={viewingLead.requirementDetails} />
              <DetailRow label="Lead Date" value={formatDate(viewingLead.leadDate)} />
              <DetailRow label="Assigned Date" value={formatDate(viewingLead.assignedAt)} />
              <DetailRow label="Next Follow Up" value={formatDate(viewingLead.nextMeetingDate)} />
              <DetailRow label="Lead Status" value={viewingLead.status} />
              <DetailRow label="Follow-up Stage" value={viewingLead.followUpStage ? `${viewingLead.followUpStage}/10` : "-"} />
              <DetailRow label="Meeting Notes" value={viewingLead.meetingNotes} />
              <DetailRow label={outcomeNoteLabel(viewingLead)} value={viewingLead.lastFollowUpNote || viewingLead.meetingNotes} />
              <DetailRow label="Source By" value={viewingLead.sourceBy} />
              <DetailRow label="Value" value={viewingLead.value ? Number(viewingLead.value).toLocaleString("en-IN") : ""} />
              <DetailRow label="Created By" value={viewingLead.createdByName || viewingLead.createdBy} />
              <DetailRow label="Assigned To" value={viewingLead.assignedToName || viewingLead.assignedTo} />
            </div>
            {Array.isArray(viewingLead.files) && viewingLead.files.length ? (
              <div className="mt-4 rounded border border-gray-200 bg-gray-50 p-3">
                <p className="text-sm font-black text-gray-900">Files</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {viewingLead.files.map((file) => (
                    <a key={file._id} href={downloadAssetUrl(file.fileUrl)} target="_blank" rel="noreferrer" className="rounded bg-white px-3 py-1.5 text-xs font-bold text-blue-700 underline">
                      {file.fileName || "File"}
                    </a>
                  ))}
                </div>
              </div>
            ) : null}
            {Array.isArray(viewingLead.statusHistory) && viewingLead.statusHistory.length ? (
              <div className="mt-4 rounded border border-gray-200 bg-gray-50 p-3">
                <p className="text-sm font-black text-gray-900">Status History</p>
                <div className="mt-2 space-y-2">
                  {viewingLead.statusHistory.slice().reverse().map((entry, index) => (
                  <div key={`${entry.updateDate || index}-${entry.action || index}`} className="animate-fade-up rounded bg-white p-3 text-sm">
                      <p className="font-black text-gray-900">{entry.action || entry.leadStatus || "-"}</p>
                      <p className="mt-1 text-xs font-semibold text-gray-500">
                        Old: {formatDate(entry.oldDate)} | Updated: {formatDate(entry.updateDate)} | Next: {formatDate(entry.nextMeetingDate)}
                      </p>
                      <p className="mt-1 text-gray-700">{entry.note || "-"}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
            {LOCATION_FIELDS.some(([field]) => viewingLead[field]) ? (
              <div className="mt-5 flex flex-wrap gap-2">
                {LOCATION_FIELDS.map(([field, label]) => viewingLead[field] ? (
                  <button
                    key={field}
                    type="button"
                    onClick={() => window.open(viewingLead[field], "_blank", "noopener,noreferrer")}
                    className="rounded bg-blue-700 px-4 py-2 text-sm font-bold text-white"
                  >
                    {label.replace("Live Location / Google Map", "Open Map")}
                  </button>
                ) : null)}
              </div>
            ) : null}
          </section>
        </div>
      ) : null}

      {editingLead ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 sm:items-center">
          <form onSubmit={saveEdit} className="animate-scale-in max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 border-b border-gray-200 bg-white px-4 py-4 sm:px-5">
              <div className="flex items-start justify-between gap-3">
              <div>
                  <p className="text-xs font-black uppercase tracking-[0.16em] text-blue-700">Sales Employee Work</p>
                  <h2 className="mt-1 text-xl font-black text-gray-950">Update Lead Details</h2>
                  <p className="mt-1 text-sm font-semibold text-gray-500">{editingLead.leadName || "Selected lead"}</p>
              </div>
                <button type="button" onClick={() => setEditingLead(null)} className="rounded-lg bg-gray-100 px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-200">Close</button>
              </div>
            </div>

            <div className="space-y-4 p-4 sm:p-5">
              {Array.isArray(editingLead.followUps) && editingLead.followUps.length ? (
                <section className="rounded-lg border border-violet-100 bg-violet-50/70 p-4">
                  <h3 className="text-sm font-black text-gray-950">Previous Follow-up View</h3>
                  <div className="mt-3 grid gap-2 md:grid-cols-2">
                    {editingLead.followUps.map((entry, index) => (
                      <div key={`${entry.stage}-${entry.updatedAt || index}`} className="rounded-lg border border-violet-100 bg-white p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded bg-violet-100 px-2 py-1 text-xs font-black text-violet-700">Follow Up {entry.stage}</span>
                          <span className="text-xs font-semibold text-gray-500">{formatDate(entry.nextDate || entry.updatedAt)}</span>
                        </div>
                        <p className="mt-2 text-sm font-semibold text-gray-700">{entry.note || "No note added."}</p>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              <section className="rounded-lg border border-amber-100 bg-amber-50/70 p-4">
                <div className="mb-3">
                  <h3 className="text-sm font-black text-gray-950">Previous Requirement & Meeting Notes</h3>
                  <p className="mt-1 text-xs font-semibold text-gray-600">Old details are shown here. Update the fields below if anything changed.</p>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-amber-100 bg-white p-3">
                    <p className="text-xs font-black uppercase text-amber-700">Previous Requirement</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm font-semibold text-gray-700">{editingLead.requirementDetails || "No requirement added."}</p>
                  </div>
                  <div className="rounded-lg border border-amber-100 bg-white p-3">
                    <p className="text-xs font-black uppercase text-amber-700">Previous Meeting Notes</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm font-semibold text-gray-700">{editingLead.meetingNotes || "No meeting notes added."}</p>
                  </div>
                  <EditField label="Update Requirement">
                    <textarea
                      value={editForm.requirementDetails}
                      onChange={(event) => setEditForm({ ...editForm, requirementDetails: event.target.value })}
                      placeholder="Update requirement"
                      className={editTextAreaClass}
                    />
                  </EditField>
                  <EditField label="Update Meeting Notes">
                    <textarea
                      value={editForm.meetingNotes}
                      onChange={(event) => setEditForm({ ...editForm, meetingNotes: event.target.value })}
                      placeholder="Update meeting notes"
                      className={editTextAreaClass}
                    />
                  </EditField>
                </div>
              </section>

              <section className="rounded-lg border border-blue-100 bg-blue-50/60 p-4">
                <div className="mb-3">
                  <h3 className="text-sm font-black text-gray-950">Status Update</h3>
                  <p className="mt-1 text-xs font-semibold text-gray-600">{statusActionHelp(editForm.statusAction)}</p>
                </div>
                <div className="grid gap-3 md:grid-cols-[220px_minmax(0,1fr)_190px]">
                  <EditField label="Action">
                  <select
                    value={editForm.statusAction}
                    onChange={(event) => {
                      const action = event.target.value;
                      const stage = Number(action.match(/(10|[1-9])/)?.[0] || 0);
                      let status = "meeting_scheduled";
                      if (action === "close_won") status = "converted";
                      else if (action === "close_lost") status = "lost";
                      else if (action === "proposal_sent") status = "proposal_sent";
                      else if (action === "negotiation") status = "negotiation";
                      else if (action.startsWith("follow_up_")) status = "followup_pending";
                      setEditForm((current) => ({
                        ...current,
                        statusAction: action,
                        followUpStage: stage,
                        status,
                        workStatus: "report",
                      }));
                    }}
                      className={editFieldClass}
                  >
                    {statusActionOptions(editingLead).map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                  </EditField>
                  <EditField label={statusActionNoteLabel(editForm.statusAction)}>
                  <textarea
                    value={editForm.lastFollowUpNote}
                    onChange={(event) => setEditForm({ ...editForm, lastFollowUpNote: event.target.value })}
                      placeholder="Enter your notes"
                      className={editTextAreaClass}
                  />
                  </EditField>
                  <EditField label={!["close_won", "close_lost"].includes(editForm.statusAction) ? "Next Follow-up Date" : "Next Action Date"}>
                  <input
                    type="date"
                    value={editForm.nextMeetingDate}
                    onChange={(event) => setEditForm({ ...editForm, nextMeetingDate: event.target.value })}
                      disabled={["close_won", "close_lost"].includes(editForm.statusAction)}
                      className={editFieldClass}
                  />
                  </EditField>
                </div>
              </section>

              <section className="rounded-lg border border-gray-200 bg-white p-4">
                <button
                  type="button"
                  onClick={() => setShowAdditionalDetails((current) => !current)}
                  className="flex w-full items-center justify-between gap-3 text-left"
                >
                  <span>
                    <span className="block text-sm font-black text-gray-950">Additional Details</span>
                    <span className="mt-1 block text-xs font-semibold text-gray-500">Contact, location and photo fields</span>
                  </span>
                  <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-black text-gray-700">{showAdditionalDetails ? "Hide" : "Open"}</span>
                </button>
                {showAdditionalDetails ? (
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <EditField label="Contact Name">
                    <input value={editForm.contactPerson} onChange={(event) => setEditForm({ ...editForm, contactPerson: event.target.value })} placeholder="Contact person name" className={editFieldClass} />
                  </EditField>
                  <EditField label="Contact Number 1">
                    <input value={editForm.phone} onChange={(event) => setEditForm({ ...editForm, phone: event.target.value })} placeholder="Primary phone number" className={editFieldClass} />
                  </EditField>
                  <EditField label="Contact Number 2">
                    <input value={editForm.contactNumber2} onChange={(event) => setEditForm({ ...editForm, contactNumber2: event.target.value })} placeholder="Alternate phone number" className={editFieldClass} />
                  </EditField>
                  <EditField label="Additional Contact Name">
                    <input value={editForm.additionalContactName} onChange={(event) => setEditForm({ ...editForm, additionalContactName: event.target.value })} placeholder="Extra contact name" className={editFieldClass} />
                  </EditField>
                  <EditField label="Additional Contact Number">
                    <input value={editForm.additionalContactNumber} onChange={(event) => setEditForm({ ...editForm, additionalContactNumber: event.target.value })} placeholder="Extra contact number" className={editFieldClass} />
                  </EditField>
                  {LOCATION_FIELDS.map(([field, label], index) => (
                    <EditField key={field} label={label} className="md:col-span-2">
                    <div className="mt-1.5 grid gap-2 md:grid-cols-[minmax(0,1fr)_170px]">
                        <input value={editForm[field]} onChange={(event) => setEditForm({ ...editForm, [field]: event.target.value })} placeholder="Paste map link or capture location" className={editFieldClass.replace("mt-1.5 ", "")} />
                        <button type="button" onClick={() => useLiveLocation(field)} className="rounded-lg bg-blue-100 px-3 py-2.5 text-sm font-black text-blue-700 hover:bg-blue-200">
                          Use Location {index + 1}
                      </button>
                    </div>
                  </EditField>
                  ))}
                </div>
                ) : null}
              </section>

              {showAdditionalDetails ? (
              <section className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-black text-gray-950">Photo Upload 1 - 4</h3>
                    <p className="mt-1 text-xs font-semibold text-gray-600">Attach site or customer photos for this lead.</p>
                  </div>
                </div>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  {[1, 2, 3, 4].map((slot) => (
                    <label key={slot} className="rounded-lg border border-gray-200 bg-white p-3 text-xs font-black uppercase tracking-wide text-gray-600">
                      Photo {slot}
                      <input type="file" accept="image/*" capture="environment" disabled={uploadingPhoto} onChange={(event) => uploadLeadPhoto(event.target.files?.[0])} className="mt-2 max-w-full text-sm font-semibold text-gray-700 file:mr-3 file:rounded-md file:border-0 file:bg-gray-900 file:px-3 file:py-1.5 file:text-xs file:font-black file:text-white disabled:opacity-50" />
                    </label>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {editingLead.files?.filter((file) => file.fileType === "image").map((file) => (
                    <a key={file._id} href={downloadAssetUrl(file.fileUrl)} target="_blank" rel="noreferrer" className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-blue-700 underline ring-1 ring-gray-200">
                      {file.fileName}
                    </a>
                  ))}
                </div>
              </section>
              ) : null}
            </div>

            <div className="sticky bottom-0 flex justify-end gap-2 border-t border-gray-200 bg-white px-4 py-3 sm:px-5">
              <button type="button" onClick={() => setEditingLead(null)} disabled={savingEdit} className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-black text-gray-700 hover:bg-gray-50 disabled:opacity-50">Cancel</button>
              <button type="submit" disabled={savingEdit} className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-black text-white hover:bg-blue-800 disabled:opacity-50">
                {savingEdit ? "Submitting..." : "Update"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
