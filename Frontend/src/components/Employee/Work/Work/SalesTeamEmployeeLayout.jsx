import { useEffect, useMemo, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { showErrorToast, showSuccessToast } from "../../../Shared/UI/Toast";
import { downloadAssetUrl } from "../../../Shared/Data/assetUrl";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";
const WORK_LABELS = {
  assigned: "Assigned",
  in_process: "Progress",
  follow_up: "Follow-up",
  pending: "Pending",
  completed: "Completed",
  ready: "Ready",
};
const TABS = [
  { to: "notifications", path: "my-all-work", label: "Assigned", icon: "list" },
  { to: "progress", path: "progress", label: "Progress", icon: "progress" },
  { to: "follow-up", path: "follow-up", label: "Follow-up", icon: "follow" },
  { to: "pending", path: "pending", label: "Pending", icon: "clock" },
  { to: "my-visits", path: "report", label: "Completed", icon: "report" },
  { to: "target", path: "target", label: "Target", icon: "target" },
];
const ICONS = {
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  progress: "M4 12a8 8 0 0114.9-4M20 4v6h-6M20 12a8 8 0 01-14.9 4M4 20v-6h6",
  follow: "M7 8h10M7 12h7M7 16h4M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z",
  clock: "M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z",
  report: "M4 19.5V4.5A2.5 2.5 0 016.5 2H20v20H6.5A2.5 2.5 0 014 19.5zm4-12h8M8 11h8M8 14.5h5",
  target: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 17a5 5 0 100-10 5 5 0 000 10zM12 13a1 1 0 100-2 1 1 0 000 2z",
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

function workDateKey(lead) {
  return dateKey(lead.assignedAt || lead.leadDate || lead.createdAt || lead.updatedAt);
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

function exportLeadsPdf(leads, title) {
  const rows = leads.map((lead) => `
    <tr>
      <td>${lead.leadName || "-"}</td>
      <td>${lead.phone || "-"}</td>
      <td>${lead.contactNumber2 || "-"}</td>
      <td>${lead.address || "-"}</td>
      <td>${lead.requirementDetails || "-"}</td>
      <td>${lead.status || "-"}</td>
      <td>${WORK_LABELS[lead.workStatus] || lead.workStatus || "-"}</td>
    </tr>
  `).join("");
  const win = window.open("", "_blank", "width=1200,height=800");
  if (!win) return;
  win.document.write(`
    <html><head><title>${title}</title><style>
    @page{size:A4 landscape;margin:10mm}
    *{box-sizing:border-box}
    body{font-family:Arial,sans-serif;color:#171717;margin:0;padding:12px}
    h1{font-size:18px;margin:0 0 12px}
    table{border-collapse:collapse;width:100%;table-layout:fixed;font-size:10px}
    th,td{border:1px solid #ddd;padding:6px;text-align:left;vertical-align:top;word-break:break-word;overflow-wrap:anywhere}
    th{background:#f5f5f5}
    @media(max-width:700px){body{padding:8px}table{font-size:9px}th,td{padding:4px}}
    </style></head><body><h1>${title}</h1><table><thead><tr>
    <th>Lead</th><th>Phone</th><th>Contact 2</th><th>Address</th><th>Requirement</th><th>Lead Status</th><th>Client Status</th>
    </tr></thead><tbody>${rows || "<tr><td colspan='7'>No data</td></tr>"}</tbody></table></body></html>
  `);
  win.document.close();
  win.focus();
  win.print();
}

function statusClass(status) {
  if (status === "completed" || status === "closed") return "bg-emerald-100 text-emerald-700";
  if (status === "pending" || status === "negotiation") return "bg-amber-100 text-amber-800";
  if (status === "in_process" || status === "contacted" || status === "qualified") return "bg-blue-100 text-blue-700";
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

function LeadRows({ leads, emptyText, onEdit, onMove, onFollowUp, movingLeadAction }) {
  if (!leads.length) {
    return <div className="rounded-md border border-gray-200 bg-white p-10 text-center text-sm font-semibold text-gray-500">{emptyText}</div>;
  }
  return (
    <div className="border border-gray-200 bg-white shadow-sm">
      <div className="grid gap-3 p-3 md:hidden">
        {leads.map((lead) => (
          <article key={`mobile-${lead._id}`} className="rounded-lg border border-gray-200 p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-bold text-gray-950">{lead.leadName}</p>
                <p className="mt-1 text-xs text-gray-500">{lead.leadId || "-"} | {lead.phone || "-"}</p>
              </div>
              <span className={`shrink-0 rounded px-2 py-1 text-[10px] font-bold ${statusClass(lead.workStatus)}`}>
                {WORK_LABELS[lead.workStatus] || "Assigned"}
              </span>
            </div>
            <p className="mt-2 text-xs text-gray-600">{lead.requirementDetails || lead.address || "No requirement added"}</p>
            {lead.workStatus === "follow_up" ? (
              <p className="mt-2 rounded bg-violet-50 px-2 py-1 text-xs font-bold text-violet-700">
                Follow-up {lead.followUpStage || 1}/5: {lead.lastFollowUpNote || "No note"}
              </p>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => onEdit(lead)} className="rounded bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">Edit</button>
              {lead.workStatus !== "in_process" && lead.workStatus !== "completed" ? (
                <button type="button" onClick={() => onMove(lead, "in_process")} className="rounded bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-700">Progress</button>
              ) : null}
              {lead.workStatus !== "completed" ? (
                <button type="button" onClick={() => onFollowUp(lead, Math.min(5, Math.max(1, Number(lead.followUpStage || 0) + 1)))} className="rounded bg-violet-100 px-3 py-1.5 text-xs font-bold text-violet-700">
                  Follow-up {Math.min(5, Math.max(1, Number(lead.followUpStage || 0) + 1))}
                </button>
              ) : null}
              {lead.workStatus !== "pending" && lead.workStatus !== "completed" ? (
                <button type="button" onClick={() => onMove(lead, "pending")} className="rounded bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-800">Pending</button>
              ) : null}
              {lead.workStatus !== "completed" ? (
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
            <th className="px-4 py-3">Client Status</th>
            <th className="px-4 py-3">Follow-up</th>
            <th className="px-4 py-3">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {leads.map((lead) => (
            <tr key={lead._id} className={movingLeadAction?.startsWith(`${lead._id}:`) ? "opacity-70" : ""}>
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
              <td className="px-4 py-3"><span className={`rounded px-2 py-1 text-xs font-bold ${statusClass(lead.status)}`}>{lead.status || "new"}</span></td>
              <td className="px-4 py-3"><span className={`rounded px-2 py-1 text-xs font-bold ${statusClass(lead.workStatus)}`}>{WORK_LABELS[lead.workStatus] || "Assigned"}</span></td>
              <td className="max-w-xs px-4 py-3">
                <p className="font-bold text-violet-700">{lead.followUpStage ? `${lead.followUpStage}/5` : "-"}</p>
                <p className="truncate text-xs text-gray-500">{lead.lastFollowUpNote || "-"}</p>
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => onEdit(lead)} className="rounded bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">Edit</button>
                  {lead.workStatus !== "in_process" && lead.workStatus !== "completed" && (
                    <button
                      type="button"
                      onClick={() => onMove(lead, "in_process")}
                      disabled={Boolean(movingLeadAction)}
                      className="rounded bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-700 disabled:opacity-50"
                    >
                      {movingLeadAction === `${lead._id}:in_process` ? "Submitting..." : "Start"}
                    </button>
                  )}
                  {lead.workStatus !== "pending" && lead.workStatus !== "completed" && (
                    <button
                      type="button"
                      onClick={() => onMove(lead, "pending")}
                      disabled={Boolean(movingLeadAction)}
                      className="rounded bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-800 disabled:opacity-50"
                    >
                      {movingLeadAction === `${lead._id}:pending` ? "Submitting..." : "Pending"}
                    </button>
                  )}
                  {lead.workStatus !== "completed" ? [1, 2, 3, 4, 5].map((stage) => (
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
                  {lead.workStatus !== "completed" && (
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

function WorkSection({ title, description, leads, emptyText, onEdit, onMove, onFollowUp, movingLeadAction }) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-black text-[#171717]">{title}</h2>
          <p className="mt-1 text-xs font-bold text-[#777]">{description}</p>
        </div>
        <span className="rounded-full bg-[#f2f2f2] px-3 py-1 text-xs font-black text-[#555]">{leads.length} work</span>
      </div>
      <LeadRows leads={leads} emptyText={emptyText} onEdit={onEdit} onMove={onMove} onFollowUp={onFollowUp} movingLeadAction={movingLeadAction} />
    </section>
  );
}

export default function SalesTeamEmployeeLayout({ activePage = "notifications" }) {
  const location = useLocation();
  const user = getUser();
  const [leads, setLeads] = useState([]);
  const [targets, setTargets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingLead, setEditingLead] = useState(null);
  const [editForm, setEditForm] = useState({
    phone: "",
    contactNumber2: "",
    address: "",
    requirementDetails: "",
    googleMapUrl: "",
    googleMapUrl2: "",
    leadDate: "",
    nextMeetingDate: "",
    meetingNotes: "",
    lastFollowUpNote: "",
    status: "new",
    workStatus: "assigned",
    followUpStage: 0,
  });
  const [movingLeadAction, setMovingLeadAction] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const workBasePath = location.pathname.includes("/work/")
    ? location.pathname.split("/work/")[0] + "/work"
    : location.pathname.replace(/\/$/, "");
  const employeeId = user.employeeId || user.userId || "";
  const executive = employeeName(user);

  async function loadData() {
    try {
      setLoading(true);
      const leadData = await readResponse(await fetch(`${API}/leads?employeeId=${employeeId}`, { headers: authHeaders() }));
      setLeads(leadData.leads || []);
      const targetData = await readResponse(await fetch(`${API}/sales-work/targets`, { headers: authHeaders() }));
      setTargets(targetData.records || []);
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
      status: workStatus === "completed" ? "closed" : lead.status === "new" && workStatus === "in_process" ? "contacted" : lead.status,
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
          status: lead.status === "new" ? "contacted" : lead.status,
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
    setEditForm({
      phone: lead.phone || "",
      contactNumber2: lead.contactNumber2 || "",
      address: lead.address || "",
      requirementDetails: lead.requirementDetails || "",
      googleMapUrl: lead.googleMapUrl || "",
      googleMapUrl2: lead.googleMapUrl2 || "",
      leadDate: lead.leadDate ? String(lead.leadDate).slice(0, 10) : "",
      nextMeetingDate: lead.nextMeetingDate ? String(lead.nextMeetingDate).slice(0, 10) : "",
      meetingNotes: lead.meetingNotes || "",
      lastFollowUpNote: lead.lastFollowUpNote || "",
      status: lead.status || "new",
      workStatus: lead.workStatus || "assigned",
      followUpStage: lead.followUpStage || 0,
    });
  }

  async function saveEdit(event) {
    event.preventDefault();
    if (!editingLead) return;
    if (savingEdit) return;
    try {
      setSavingEdit(true);
      const data = await readResponse(await fetch(`${API}/leads/${editingLead._id}`, {
        method: "PATCH",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(editForm),
      }));
      setLeads((current) => current.map((item) => item._id === data.lead._id ? data.lead : item));
      setEditingLead(null);
      showSuccessToast("Lead details updated.");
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

  const allWork = leads.filter((lead) => lead.workStatus === "assigned");
  const todayKey = offsetDateKey(0);
  const yesterdayKey = offsetDateKey(-1);
  const todayWork = allWork.filter((lead) => workDateKey(lead) === todayKey);
  const yesterdayWork = allWork.filter((lead) => workDateKey(lead) === yesterdayKey);
  const balanceWork = allWork.filter((lead) => {
    const key = workDateKey(lead);
    return key !== todayKey && key !== yesterdayKey;
  });
  const progressWork = leads.filter((lead) => lead.workStatus === "in_process");
  const followUpWork = leads.filter((lead) => lead.workStatus === "follow_up");
  const pendingWork = leads.filter((lead) => lead.workStatus === "pending");
  const completedWork = leads.filter((lead) => lead.workStatus === "completed");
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
      : activePage === "my-visits"
        ? "Completed"
        : activePage === "target"
          ? "Target"
          : activePage === "my-leads"
            ? "My Leads"
            : "Assigned Work";
  const visibleExportLeads = activePage === "my-visits"
    ? completedWork
    : activePage === "pending"
      ? pendingWork
      : activePage === "progress"
        ? progressWork
        : activePage === "follow-up"
          ? followUpWork
        : allWork;

  return (
    <div className="min-h-full bg-[#f7f7f7]">
      <section className="border-b border-[#eeeeee] bg-white px-4 py-4 md:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Sales Work</p>
              <h1 className="mt-1 text-2xl font-black text-[#171717]">{pageTitle}</h1>
              <p className="mt-1 text-sm font-semibold text-[#666]">Manager assigned work will show here for {executive || "sales employee"}.</p>
            </div>
            <div className="mt-1">
            </div>
          </div>
        </div>
      </section>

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
            {tab.to === "progress" && progressWork.length > 0 ? <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] text-white">{progressWork.length}</span> : null}
            {tab.to === "follow-up" && followUpWork.length > 0 ? <span className="rounded-full bg-violet-600 px-2 py-0.5 text-[10px] text-white">{followUpWork.length}</span> : null}
            {tab.to === "pending" && pendingWork.length > 0 ? <span className="rounded-full bg-amber-600 px-2 py-0.5 text-[10px] text-white">{pendingWork.length}</span> : null}
            {tab.to === "my-visits" && completedWork.length > 0 ? <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] text-white">{completedWork.length}</span> : null}
          </NavLink>
        ))}
      </div>

      <main className="mx-auto max-w-7xl space-y-5 p-4 md:p-6">
        {activePage !== "target" && activePage !== "my-leads" ? (
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => exportLeadsExcel(visibleExportLeads, `${pageTitle.toLowerCase().replace(/\s+/g, "-")}.xlsx`)} className="rounded bg-emerald-600 px-4 py-2 text-xs font-bold text-white">
              Excel
            </button>
            <button type="button" onClick={() => exportLeadsPdf(visibleExportLeads, pageTitle)} className="rounded bg-red-600 px-4 py-2 text-xs font-bold text-white">
              PDF
            </button>
          </div>
        ) : null}
        {loading ? <div className="p-10 text-center text-sm font-bold text-gray-500">Loading work...</div> : null}
        {!loading && activePage === "notifications" ? (
          <div className="space-y-8">
            <WorkSection
              title="Today Work"
              description="Today assigned or created active work."
              leads={todayWork}
              emptyText="No work assigned for today."
              onEdit={openEdit}
              onMove={moveLead}
              onFollowUp={moveToFollowUp}
              movingLeadAction={movingLeadAction}
            />
            <WorkSection
              title="Yesterday Work"
              description="Yesterday assigned or created active work."
              leads={yesterdayWork}
              emptyText="No work assigned yesterday."
              onEdit={openEdit}
              onMove={moveLead}
              onFollowUp={moveToFollowUp}
              movingLeadAction={movingLeadAction}
            />
            <WorkSection
              title="Balance Work"
              description="Remaining active work from older dates."
              leads={balanceWork}
              emptyText="No balance work pending."
              onEdit={openEdit}
              onMove={moveLead}
              onFollowUp={moveToFollowUp}
              movingLeadAction={movingLeadAction}
            />
          </div>
        ) : null}
        {!loading && activePage === "progress" ? (
          <LeadRows leads={progressWork} emptyText="No work in progress." onEdit={openEdit} onMove={moveLead} onFollowUp={moveToFollowUp} movingLeadAction={movingLeadAction} />
        ) : null}
        {!loading && activePage === "follow-up" ? (
          <LeadRows leads={followUpWork} emptyText="No follow-up work." onEdit={openEdit} onMove={moveLead} onFollowUp={moveToFollowUp} movingLeadAction={movingLeadAction} />
        ) : null}
        {!loading && activePage === "pending" ? (
          <LeadRows leads={pendingWork} emptyText="No pending work." onEdit={openEdit} onMove={moveLead} onFollowUp={moveToFollowUp} movingLeadAction={movingLeadAction} />
        ) : null}
        {!loading && activePage === "my-visits" ? (
          <LeadRows leads={completedWork} emptyText="No completed work report yet." onEdit={openEdit} onMove={moveLead} onFollowUp={moveToFollowUp} movingLeadAction={movingLeadAction} />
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
      </main>

      {editingLead ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center">
          <form onSubmit={saveEdit} className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-lg bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-gray-950">Edit Lead Details</h2>
                <p className="mt-1 text-sm text-gray-500">{editingLead.leadName}</p>
              </div>
              <button type="button" onClick={() => setEditingLead(null)} className="rounded bg-gray-100 px-3 py-1.5 text-xs font-bold text-gray-700">Close</button>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <input value={editForm.phone} onChange={(event) => setEditForm({ ...editForm, phone: event.target.value })} placeholder="Contact Number 1" className="rounded border border-gray-300 px-3 py-2 text-sm" />
              <input value={editForm.contactNumber2} onChange={(event) => setEditForm({ ...editForm, contactNumber2: event.target.value })} placeholder="Contact Number 2" className="rounded border border-gray-300 px-3 py-2 text-sm" />
              <div className="grid gap-2 md:col-span-2 md:grid-cols-[minmax(0,1fr)_170px]">
                <input value={editForm.googleMapUrl} onChange={(event) => setEditForm({ ...editForm, googleMapUrl: event.target.value })} placeholder="Live Location / Google Map 1" className="rounded border border-gray-300 px-3 py-2 text-sm" />
                <button type="button" onClick={() => useLiveLocation("googleMapUrl")} className="rounded bg-blue-100 px-3 py-2 text-sm font-bold text-blue-700 hover:bg-blue-200">
                  Live Location 1
                </button>
              </div>
              <div className="grid gap-2 md:col-span-2 md:grid-cols-[minmax(0,1fr)_170px]">
                <input value={editForm.googleMapUrl2} onChange={(event) => setEditForm({ ...editForm, googleMapUrl2: event.target.value })} placeholder="Live Location / Google Map 2" className="rounded border border-gray-300 px-3 py-2 text-sm" />
                <button type="button" onClick={() => useLiveLocation("googleMapUrl2")} className="rounded bg-blue-100 px-3 py-2 text-sm font-bold text-blue-700 hover:bg-blue-200">
                  Live Location 2
                </button>
              </div>
              <input type="date" value={editForm.leadDate} onChange={(event) => setEditForm({ ...editForm, leadDate: event.target.value })} className="rounded border border-gray-300 px-3 py-2 text-sm" />
              <input type="date" value={editForm.nextMeetingDate} onChange={(event) => setEditForm({ ...editForm, nextMeetingDate: event.target.value })} className="rounded border border-gray-300 px-3 py-2 text-sm" />
              <textarea value={editForm.address} onChange={(event) => setEditForm({ ...editForm, address: event.target.value })} placeholder="Address" className="min-h-20 rounded border border-gray-300 px-3 py-2 text-sm" />
              <textarea value={editForm.requirementDetails} onChange={(event) => setEditForm({ ...editForm, requirementDetails: event.target.value })} placeholder="Requirement" className="min-h-20 rounded border border-gray-300 px-3 py-2 text-sm" />
              <textarea value={editForm.meetingNotes} onChange={(event) => setEditForm({ ...editForm, meetingNotes: event.target.value })} placeholder="Meeting Notes" className="min-h-20 rounded border border-gray-300 px-3 py-2 text-sm md:col-span-2" />
              <textarea value={editForm.lastFollowUpNote} onChange={(event) => setEditForm({ ...editForm, lastFollowUpNote: event.target.value })} placeholder="Follow-up Note" className="min-h-20 rounded border border-gray-300 px-3 py-2 text-sm md:col-span-2" />
              <select value={editForm.status} onChange={(event) => setEditForm({ ...editForm, status: event.target.value })} className="rounded border border-gray-300 px-3 py-2 text-sm">
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="qualified">Qualified</option>
                <option value="negotiation">Negotiation</option>
                <option value="closed">Closed</option>
                <option value="lost">Lost</option>
              </select>
              <select value={editForm.workStatus} onChange={(event) => setEditForm({ ...editForm, workStatus: event.target.value })} className="rounded border border-gray-300 px-3 py-2 text-sm">
                <option value="assigned">Assigned</option>
                <option value="in_process">Progress</option>
                <option value="follow_up">Follow-up</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
              </select>
              <select value={editForm.followUpStage} onChange={(event) => setEditForm({ ...editForm, followUpStage: Number(event.target.value) })} className="rounded border border-gray-300 px-3 py-2 text-sm">
                <option value={0}>No Follow-up</option>
                {[1, 2, 3, 4, 5].map((stage) => <option key={stage} value={stage}>Follow-up {stage}</option>)}
              </select>
            </div>

            <div className="mt-4 rounded border border-gray-200 bg-gray-50 p-3">
              <p className="mb-2 text-sm font-bold text-gray-800">Photo Upload</p>
              <input type="file" accept="image/*" capture="environment" disabled={uploadingPhoto} onChange={(event) => uploadLeadPhoto(event.target.files?.[0])} className="text-sm" />
              <div className="mt-3 flex flex-wrap gap-2">
                {editingLead.files?.filter((file) => file.fileType === "image").map((file) => (
                  <a key={file._id} href={downloadAssetUrl(file.fileUrl)} target="_blank" rel="noreferrer" className="rounded bg-white px-3 py-1.5 text-xs font-bold text-blue-700 underline">
                    {file.fileName}
                  </a>
                ))}
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setEditingLead(null)} disabled={savingEdit} className="rounded border border-gray-300 px-4 py-2 text-sm font-bold text-gray-700 disabled:opacity-50">Cancel</button>
              <button type="submit" disabled={savingEdit} className="rounded bg-blue-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                {savingEdit ? "Submitting..." : "Update"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
