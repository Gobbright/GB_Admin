import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { showErrorToast, showSuccessToast } from "../../../../../Shared/UI/Toast";
import { LEAD_STATUS_OPTIONS, remainingLeadImportRows, validateLeadImportRows } from "../../../../../Shared/Features/Sales/leadImportValidation";
import LeadEntryForm, { normalizeLeadEntryPayload } from "../../../../../Shared/Features/Sales/LeadEntryForm";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";
const EMPTY_FORM = {
  leadDate: new Date().toISOString().slice(0, 10),
  assignedToName: "",
  assignedTo: "",
  leadName: "",
  contactPerson: "",
  additionalContactName: "",
  phone: "",
  businessType: "",
  companyName: "",
  city: "",
  address: "",
  requirementDetails: "",
  nextMeetingDate: "",
  meetingNotes: "",
  lastFollowUpNote: "",
  status: "new",
  sourceBy: "",
  email: "",
  email2: "",
  googleMapUrl: "",
  profilePhoto: "",
  profilePhoto2: "",
  state: "",
  contactNumber2: "",
  googleMapUrl2: "",
  areaLocality: "",
  value: "",
  statusAction: "follow_up_1",
  statusReason: "",
  workStatus: "follow_up",
  followUpStage: 1,
  customFields: [],
  meetings: [],
};
const WORK_STATUS_LABELS = {
  ready: "Ready",
  assigned: "Assigned",
  in_process: "Start Process",
  follow_up: "Follow-up",
  pending: "Pending",
  report: "Report",
  completed: "Completed",
};
const DEFAULT_SALES_EMPLOYEES = [
  { id: "GB2026001", name: "Thanga Durai" },
  { id: "GB2026002", name: "Vignesh" },
];
const IMPORT_COLUMNS = [
  ["rowNumber", "S.No"],
  ["leadDate", "Date"],
  ["assignedToName", "Sales Executive"],
  ["leadName", "Client Name"],
  ["contactPerson", "Contact Person"],
  ["phone", "Contact Number"],
  ["businessType", "Business Type"],
  ["companyName", "Business Name"],
  ["city", "City"],
  ["address", "Address"],
  ["requirementDetails", "Requirement"],
  ["nextMeetingDate", "Meeting Date"],
  ["meetingNotes", "Meeting Notes"],
  ["nextMeetingDate", "Next Meeting Date"],
  ["lastFollowUpNote", "Next Meeting Notes"],
  ["status", "Lead Status"],
  ["sourceBy", "Source By"],
  ["email", "Mail"],
  ["googleMapUrl", "Google Map"],
  ["profilePhoto", "Photo"],
];

function getActorId() {
  try {
    const user = JSON.parse(sessionStorage.getItem("gb_user")) || {};
    return user.employeeId || user.userId || sessionStorage.getItem("gb_employee_id") || "";
  } catch {
    return sessionStorage.getItem("gb_employee_id") || "";
  }
}

function authHeaders(extra = {}) {
  return {
    ...extra,
    "x-user-id": getActorId(),
    "x-user-role": sessionStorage.getItem("gb_role") || "",
    "x-admin-type": (() => {
      try { return JSON.parse(sessionStorage.getItem("gb_user"))?.adminType || ""; } catch { return ""; }
    })(),
    "x-department": (() => {
      try { return JSON.parse(sessionStorage.getItem("gb_user"))?.department || ""; } catch { return ""; }
    })(),
    "x-user-name": (() => {
      try { return JSON.parse(sessionStorage.getItem("gb_user"))?.name || ""; } catch { return ""; }
    })(),
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

async function readResponse(response) {
  const data = await response.json();
  if (!response.ok || !data.success) {
    const error = new Error(data.message || "Request failed.");
    error.data = data;
    throw error;
  }
  return data;
}

function statusClass(status) {
  if (status === "closed") return "bg-emerald-100 text-emerald-700";
  if (status === "lost") return "bg-red-100 text-red-700";
  if (status === "negotiation") return "bg-amber-100 text-amber-800";
  return "bg-blue-100 text-blue-700";
}

function CallIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.9.33 1.77.63 2.61a2 2 0 0 1-.45 2.11L8.09 9.64a16 16 0 0 0 6.27 6.27l1.2-1.2a2 2 0 0 1 2.11-.45c.84.3 1.71.51 2.61.63A2 2 0 0 1 22 16.92Z" />
    </svg>
  );
}

function ViewIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export default function AllLeads({
  pageTitle = "Leads & Clients",
  pageDescription,
} = {}) {
  const navigate = useNavigate();
  const location = useLocation();
  const fileInputRef = useRef(null);
  const workBasePath = location.pathname.includes("/work/")
    ? location.pathname.split("/work/")[0] + "/work"
    : location.pathname.replace(/\/$/, "");
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [viewingLead, setViewingLead] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [showImport, setShowImport] = useState(false);
  const [importFileName, setImportFileName] = useState("");
  const [importRows, setImportRows] = useState([]);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(null);
  const [query, setQuery] = useState("");
  const [assignmentMode, setAssignmentMode] = useState(false);
  const [selectedLeadIds, setSelectedLeadIds] = useState(() => new Set());
  const [assignedTo, setAssignedTo] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [savingLead, setSavingLead] = useState(false);
  const [deletingLeadId, setDeletingLeadId] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [salesEmployees, setSalesEmployees] = useState(DEFAULT_SALES_EMPLOYEES);

  useEffect(() => {
    Promise.all([
      fetchLeads(),
      fetch(`${API}/leads/assignees/list`, { headers: authHeaders() })
        .then((response) => response.json())
        .then((data) => {
          if (data.success && data.employees?.length) setSalesEmployees(data.employees);
        })
        .catch(() => {}),
    ]);
  }, []);

  async function fetchLeads() {
    try {
      setLoading(true);
      const data = await readResponse(await fetch(`${API}/leads`, { headers: authHeaders() }));
      setLeads(data.leads || []);
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setEditingLead(null);
    setFormData(EMPTY_FORM);
    setShowForm(false);
  }

  function startEditLead(lead) {
    setEditingLead(lead);
    setFormData({
      leadDate: lead.leadDate ? String(lead.leadDate).slice(0, 10) : new Date().toISOString().slice(0, 10),
      assignedToName: lead.assignedToName || "",
      assignedTo: lead.assignedTo || "",
      leadName: lead.leadName || "",
      contactPerson: lead.contactPerson || "",
      additionalContactName: lead.additionalContactName || "",
      phone: lead.phone || "",
      businessType: lead.businessType || "",
      companyName: lead.companyName || "",
      city: lead.city || "",
      address: lead.address || "",
      requirementDetails: lead.requirementDetails || "",
      nextMeetingDate: lead.nextMeetingDate ? String(lead.nextMeetingDate).slice(0, 10) : "",
      meetingNotes: lead.meetingNotes || "",
      lastFollowUpNote: lead.lastFollowUpNote || "",
      status: lead.status || "new",
      sourceBy: lead.sourceBy || "",
      email: lead.email || "",
      email2: lead.email2 || "",
      googleMapUrl: lead.googleMapUrl || "",
      profilePhoto: lead.profilePhoto || "",
      profilePhoto2: lead.profilePhoto2 || "",
      state: lead.state || "",
      contactNumber2: lead.contactNumber2 || "",
      googleMapUrl2: lead.googleMapUrl2 || "",
      areaLocality: lead.areaLocality || "",
      value: lead.value || "",
      statusAction: lead.status === "closed" ? "close_won" : lead.status === "lost" ? "close_lost" : `follow_up_${Math.min(3, Math.max(1, Number(lead.followUpStage || 1)))}`,
      statusReason: lead.statusReason || "",
      workStatus: lead.workStatus || "follow_up",
      followUpStage: lead.followUpStage || 1,
      customFields: Array.isArray(lead.customFields) ? lead.customFields : [],
      meetings: Array.isArray(lead.meetings)
        ? lead.meetings.map((meeting, index) => ({
          title: meeting.title || `Meeting ${index + 1}`,
          date: meeting.date ? String(meeting.date).slice(0, 10) : "",
          notes: meeting.notes || "",
        }))
        : [],
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveLead() {
    if (savingLead) return;
    try {
      setSavingLead(true);
      const payload = normalizeLeadEntryPayload(formData);
      const data = await readResponse(await fetch(editingLead ? `${API}/leads/${editingLead._id}` : `${API}/leads`, {
        method: editingLead ? "PATCH" : "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload),
      }));
      setLeads((current) => (
        editingLead
          ? current.map((lead) => lead._id === data.lead._id ? data.lead : lead)
          : [data.lead, ...current]
      ));
      if (formData.assignedTo && data.lead?._id) {
        const assignData = await readResponse(await fetch(`${API}/leads/assign`, {
          method: "POST",
          headers: authHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({ leadIds: [data.lead._id], assignedTo: formData.assignedTo }),
        }));
        const assignedLead = assignData.leads?.[0];
        if (assignedLead) {
          setLeads((current) => current.map((lead) => lead._id === assignedLead._id ? assignedLead : lead));
        }
      }
      resetForm();
      showSuccessToast(editingLead ? "Lead updated successfully." : "Lead created successfully.");
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setSavingLead(false);
    }
  }

  async function previewExcel(file) {
    if (!file) return;
    const body = new FormData();
    body.append("file", file);
    try {
      setImporting(true);
      const data = await readResponse(await fetch(`${API}/leads/import/preview`, {
        method: "POST",
        headers: authHeaders(),
        body,
      }));
      setImportFileName(data.fileName);
      setImportRows(data.rows || []);
      showSuccessToast(`${data.readyCount} new row(s) ready. ${data.duplicateCount} duplicate(s) found.`);
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function updateImportRow(index, field, value) {
    setImportRows((current) => current.map((row, rowIndex) => (
      rowIndex === index ? { ...row, [field]: value, validationErrors: [], duplicateMessages: [], importStatus: "ready" } : row
    )));
  }

  function deleteAllImportRows() {
    setImportRows([]);
    setImportFileName("");
  }

  async function saveImportRows() {
    if (!importRows.length) return;
    try {
      setImporting(true);
      setImportProgress({ stage: "Checking", current: 0, total: importRows.length });
      const localErrors = await validateLeadImportRows(importRows, (current, total) => {
        setImportProgress({ stage: "Checking", current, total });
      });
      if (localErrors.length) {
        const errorsByRow = new Map(localErrors.map((item) => [item.rowNumber, item.messages]));
        setImportRows((current) => current.map((row) => ({
          ...row,
          validationErrors: errorsByRow.get(row.importRowNumber) || [],
        })));
        showErrorToast(`${localErrors.length} row(s) have invalid or duplicate phone numbers; valid rows will continue.`);
      }
      setImportProgress({ stage: "Saving", current: importRows.length, total: importRows.length });
      const data = await readResponse(await fetch(`${API}/leads/import`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          fileName: importFileName,
          rows: importRows,
        }),
      }));
      setLeads((current) => [...data.imported, ...current]);
      setImportRows(remainingLeadImportRows(importRows, data));
      if (!(data.failed?.length || data.duplicates?.length)) setImportFileName("");
      showSuccessToast(data.message);
    } catch (error) {
      const errorsByRow = new Map((error.data?.failed || []).map((item) => [item.rowNumber, item.messages || [item.message]]));
      if (errorsByRow.size) {
        setImportRows((current) => current.map((row) => ({
          ...row,
          validationErrors: errorsByRow.get(row.importRowNumber) || [],
        })));
      }
      showErrorToast(error.message);
    } finally {
      setImporting(false);
      setImportProgress(null);
    }
  }

  async function deleteLead(id) {
    if (!window.confirm("Delete this lead?")) return;
    if (deletingLeadId) return;
    try {
      setDeletingLeadId(id);
      await readResponse(await fetch(`${API}/leads/${id}`, { method: "DELETE", headers: authHeaders() }));
      setLeads((current) => current.filter((lead) => lead._id !== id));
      setSelectedLeadIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
      showSuccessToast("Lead deleted successfully.");
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setDeletingLeadId("");
    }
  }

  async function exportToExcel() {
    try {
      setExporting(true);
      const response = await fetch(`${API}/leads/export`, { headers: authHeaders() });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Excel export failed with status ${response.status}`);
      }
      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("spreadsheet")) {
        throw new Error("Invalid response format - expected Excel file");
      }
      const blob = await response.blob();
      if (blob.size === 0) {
        throw new Error("Generated Excel file is empty");
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `leads-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showSuccessToast("Leads exported to Excel successfully.");
      setExportDropdownOpen(false);
    } catch (error) {
      showErrorToast(error.message || "Excel export failed");
    } finally {
      setExporting(false);
    }
  }

  async function exportToPDF() {
    try {
      setExporting(true);
      const response = await fetch(`${API}/leads/export-pdf`, { headers: authHeaders() });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `PDF export failed with status ${response.status}`);
      }
      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/pdf")) {
        throw new Error("Invalid response format - expected PDF file");
      }
      const blob = await response.blob();
      if (blob.size === 0) {
        throw new Error("Generated PDF is empty");
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `leads-report-${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showSuccessToast("Leads exported to PDF successfully.");
      setExportDropdownOpen(false);
    } catch (error) {
      showErrorToast(error.message || "PDF export failed");
    } finally {
      setExporting(false);
    }
  }

  async function deleteLead(id) {
    if (!window.confirm("Delete this lead?")) return;
    try {
      const response = await fetch(`${API}/leads/${id}`, { method: "DELETE", headers: authHeaders() });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Failed to delete lead");
      setLeads((current) => current.filter((lead) => lead._id !== id));
      showSuccessToast("Lead deleted successfully.");
      window.dispatchEvent(new Event("gb-sales-work-updated"));
    } catch (error) {
      showErrorToast(error.message);
    }
  }

  function toggleAssignmentMode() {
    setAssignmentMode((current) => {
      if (current) {
        setSelectedLeadIds(new Set());
        setAssignedTo("");
      }
      return !current;
    });
  }

  function toggleLeadSelection(id) {
    setSelectedLeadIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function assignSelectedLeads() {
    if (!selectedLeadIds.size || !assignedTo) return;
    try {
      setAssigning(true);
      const data = await readResponse(await fetch(`${API}/leads/assign`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ leadIds: [...selectedLeadIds], assignedTo }),
      }));
      const updatedMap = new Map(data.leads.map((lead) => [lead._id, lead]));
      setLeads((current) => current.map((lead) => updatedMap.get(lead._id) || lead));
      setSelectedLeadIds(new Set());
      setAssignedTo("");
      setAssignmentMode(false);
      showSuccessToast(data.message);
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setAssigning(false);
    }
  }

  function updateCustomField(index, key, value) {
    setFormData((current) => ({
      ...current,
      customFields: current.customFields.map((field, fieldIndex) => (
        fieldIndex === index ? { ...field, [key]: value } : field
      )),
    }));
  }

  function updateMeeting(index, key, value) {
    setFormData((current) => ({
      ...current,
      meetings: current.meetings.map((meeting, meetingIndex) => (
        meetingIndex === index ? { ...meeting, [key]: value } : meeting
      )),
    }));
  }

  const filteredLeads = useMemo(() => {
    const term = query.trim().toLowerCase();
    return leads.filter((lead) => {
      const haystack = [
        lead.leadName,
        lead.companyName,
        lead.contactPerson,
        lead.phone,
        lead.email,
        lead.city,
      ].join(" ").toLowerCase();
      const leadDate = String(lead.leadDate || lead.createdAt || "").slice(0, 10);
      const matchesSearch = !term || haystack.includes(term);
      const matchesFrom = !fromDate || (leadDate && leadDate >= fromDate);
      const matchesTo = !toDate || (leadDate && leadDate <= toDate);
      return matchesSearch && matchesFrom && matchesTo;
    });
  }, [fromDate, leads, query, toDate]);

  return (
    <div className="min-h-full bg-[#f7f7f7] p-4 text-[#171717] md:p-6">
      <div className="mx-auto max-w-[1500px] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{pageTitle}</h1>
            <p className="mt-1 text-sm text-[#666]">
              {pageDescription || `${leads.length} total leads (CRM + Employee + Manager created)`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={toggleAssignmentMode}
              className={`rounded-md px-4 py-2 text-sm font-bold ${
                assignmentMode
                  ? "bg-[#171717] text-white"
                  : "border border-blue-600 bg-white text-blue-700 hover:bg-blue-50"
              }`}
            >
              {assignmentMode ? "Cancel Assign" : "Assign Leads"}
            </button>
          </div>
        </div>

        {showImport && (
          <section className="border border-[#d9e7dd] bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-[#12693a]">Import leads from Excel</h2>
                <p className="mt-1 text-xs text-[#666]">Only a valid 10-digit phone number is required. New numbers import; duplicate numbers stay visible and are skipped.</p>
              </div>
              <div className="flex gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx"
                  className="hidden"
                  onChange={(event) => previewExcel(event.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={importing}
                  className="rounded-md bg-[#19864a] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                >
                  {importing && !importRows.length ? "Reading..." : "Choose Excel"}
                </button>
                {importRows.length > 0 && (
                  <>
                    <button type="button" onClick={deleteAllImportRows} disabled={importing} className="rounded-md border border-[#e32028] bg-white px-4 py-2 text-sm font-bold text-[#e32028] disabled:opacity-50">
                      Delete All
                    </button>
                    <button type="button" onClick={saveImportRows} disabled={importing} className="rounded-md bg-[#171717] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                      {importProgress ? `${importProgress.stage} ${importProgress.current}/${importProgress.total}` : "Save All"}
                    </button>
                  </>
                )}
              </div>
            </div>

            {importProgress && (
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-xs font-bold text-[#555]">
                  <span>{importProgress.stage} all leads</span>
                  <span>{importProgress.current}/{importProgress.total}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#e5e5e5]">
                  <div className="h-full bg-[#19864a] transition-all" style={{ width: `${Math.round((importProgress.current / Math.max(importProgress.total, 1)) * 100)}%` }} />
                </div>
              </div>
            )}

            {importRows.length > 0 && (
              <div className="mt-4 overflow-x-auto border border-[#e8e8e8]">
                <table className="w-full min-w-[1450px] text-left text-xs">
                  <thead className="bg-[#f1f5f2] text-[#31523a]">
                    <tr>
                      <th className="px-3 py-3">Excel Row</th>
                      {IMPORT_COLUMNS.map(([, label]) => <th key={label} className="px-3 py-3">{label}</th>)}
                      <th className="px-3 py-3">Validation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ececec]">
                    {importRows.map((row, index) => {
                      const hasErrors = row.validationErrors?.length > 0;
                      const isDuplicate = row.duplicateMessages?.length > 0;
                      return (
                        <tr key={`${row.importRowNumber}-${index}`} className={hasErrors ? "bg-red-50" : isDuplicate ? "bg-amber-50" : "bg-white"}>
                          <td className="px-3 py-2 font-mono">{row.importRowNumber}</td>
                          {IMPORT_COLUMNS.map(([field]) => (
                            <td key={field} className="px-2 py-2">
                              {field === "status" ? (
                                <select
                                  value={row[field] || "follow_up_1"}
                                  onChange={(event) => updateImportRow(index, field, event.target.value)}
                                  className="w-full min-w-28 border border-[#ddd] bg-white px-2 py-2"
                                >
                                  {LEAD_STATUS_OPTIONS.map(([status, label]) => (
                                    <option key={status} value={status}>{label}</option>
                                  ))}
                                </select>
                              ) : field === "assignedTo" ? (
                                <select
                                  value={row.assignedTo || ""}
                                  onChange={(event) => {
                                    const employee = salesEmployees.find((item) => item.id === event.target.value);
                                    updateImportRow(index, "assignedTo", event.target.value);
                                    updateImportRow(index, "assignedToName", employee?.name || "");
                                  }}
                                  className="w-full min-w-40 border border-[#ddd] bg-white px-2 py-2"
                                >
                                  <option value="">Unassigned</option>
                                  {salesEmployees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
                                </select>
                              ) : field === "workStatus" ? (
                                <select
                                  value={row.workStatus || (row.assignedTo ? "assigned" : "ready")}
                                  onChange={(event) => updateImportRow(index, "workStatus", event.target.value)}
                                  className="w-full min-w-32 border border-[#ddd] bg-white px-2 py-2"
                                >
                                  <option value="ready">Ready</option>
                                  <option value="assigned">Assigned</option>
                                  <option value="in_process">Progress</option>
                                  <option value="follow_up">Follow-up</option>
                                  <option value="pending">Pending</option>
                                  <option value="completed">Completed</option>
                                </select>
                              ) : (
                                <input
                                  value={row[field] || ""}
                                  onChange={(event) => updateImportRow(index, field, event.target.value)}
                                  className="w-full min-w-32 border border-[#ddd] px-2 py-2"
                                />
                              )}
                            </td>
                          ))}
                          <td className="px-3 py-2">
                            {hasErrors
                              ? <span className="font-bold text-red-600">{row.validationErrors.join(" ")}</span>
                              : isDuplicate
                                ? <span className="font-bold text-amber-700">{row.duplicateMessages.join(" ")}</span>
                              : <span className="font-bold text-emerald-700">Ready</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {showForm ? (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center">
            <section className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-lg border border-[#e8e8e8] bg-white p-4 shadow-2xl">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-bold">{editingLead ? "Edit Lead" : "Add Lead"}</h2>
                  <p className="mt-1 text-xs text-[#777]">{editingLead ? `Lead ID: ${editingLead.leadId || "-"}` : "Lead ID will be generated automatically."}</p>
                </div>
                <button type="button" onClick={resetForm} className="rounded bg-[#f2f2f2] px-3 py-1.5 text-xs font-bold text-[#555]">Close</button>
              </div>
              <LeadEntryForm
                formData={formData}
                setFormData={setFormData}
                onSubmit={(event) => {
                  event.preventDefault();
                  saveLead();
                }}
                onClose={resetForm}
                saving={savingLead}
                editingLead={editingLead}
                salesEmployees={salesEmployees}
                showAssign
                submitLabel={editingLead ? "Update" : "Submit"}
              />
            </section>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, company, phone, email or city"
            className="w-full max-w-xl rounded-md border border-[#ddd] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#e50914]"
          />
          <input
            type="date"
            value={fromDate}
            onChange={(event) => setFromDate(event.target.value)}
            className="rounded-md border border-[#ddd] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#e50914]"
            aria-label="From date"
          />
          <input
            type="date"
            value={toDate}
            onChange={(event) => setToDate(event.target.value)}
            className="rounded-md border border-[#ddd] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#e50914]"
            aria-label="To date"
          />
          <button
            type="button"
            onClick={() => {
              setFromDate("");
              setToDate("");
            }}
            className="rounded-md border border-[#ddd] bg-white px-4 py-2.5 text-sm font-bold text-[#555] hover:bg-[#f2f2f2]"
          >
            All Dates
          </button>
          {assignmentMode && (
            <div className="flex flex-1 flex-wrap items-center gap-2 border border-blue-100 bg-blue-50 p-2">
              <button
                type="button"
                onClick={() => {
                  const visibleIds = filteredLeads.map((lead) => lead._id);
                  const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedLeadIds.has(id));
                  setSelectedLeadIds(allSelected ? new Set() : new Set(visibleIds));
                }}
                className="rounded border border-blue-200 bg-white px-3 py-2 text-xs font-bold text-blue-700"
              >
                {filteredLeads.length > 0 && filteredLeads.every((lead) => selectedLeadIds.has(lead._id))
                  ? "Clear Selection"
                  : "Select All"}
              </button>
              <span className="text-xs font-bold text-blue-900">{selectedLeadIds.size} selected</span>
              <select
                value={assignedTo}
                onChange={(event) => setAssignedTo(event.target.value)}
                className="min-h-9 rounded border border-blue-200 bg-white px-3 text-sm font-semibold"
              >
                <option value="">Select employee</option>
                {salesEmployees.map((employee) => (
                  <option key={employee.id} value={employee.id}>{employee.name}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={assignSelectedLeads}
                disabled={!selectedLeadIds.size || !assignedTo || assigning}
                className="rounded bg-blue-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {assigning ? "Assigning..." : "Assign Selected"}
              </button>
            </div>
          )}
        </div>

        <div className="grid min-h-[520px] gap-4">
          <section className="overflow-hidden bg-white shadow-sm">
            {loading ? (
              <div className="p-10 text-center text-[#666]">Loading leads...</div>
            ) : filteredLeads.length === 0 ? (
              <div className="p-10 text-center text-[#666]">No leads found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="bg-[#171717] text-white">
                    <tr>
                      {assignmentMode && <th className="w-12 px-4 py-3">Select</th>}
                      <th className="px-4 py-3">Client</th>
                      <th className="px-4 py-3">Contact</th>
                      <th className="px-4 py-3">City / Address</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Work Status</th>
                      <th className="px-4 py-3">Assigned To</th>
                      <th className="px-4 py-3">Created By</th>
                      <th className="px-4 py-3">Source</th>
                      <th className="px-4 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e8e8e8]">
                    {filteredLeads.map((lead) => (
                      <tr key={lead._id} className="hover:bg-[#fafafa]">
                        {assignmentMode && (
                          <td className="px-4 py-4">
                            <input
                              type="checkbox"
                              checked={selectedLeadIds.has(lead._id)}
                              onChange={() => toggleLeadSelection(lead._id)}
                              onClick={(event) => event.stopPropagation()}
                              aria-label={`Select ${lead.leadName}`}
                              className="h-4 w-4 accent-blue-700"
                            />
                          </td>
                        )}
                        <td className="px-4 py-4">
                          <p className="font-bold">{lead.leadName}</p>
                          <p className="mt-1 text-xs text-[#777]">{lead.companyName || "-"}</p>
                          <span className="mt-2 inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            Added by {lead.createdByName || lead.createdBy || "Unknown"}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <p>{lead.contactPerson || "-"}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#777]">
                            {lead.phone ? (
                              <a href={`tel:${lead.phone}`} className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-1 font-bold text-emerald-700 hover:bg-emerald-100">
                                <CallIcon />
                                {lead.phone}
                              </a>
                            ) : (
                              <span>-</span>
                            )}
                            <span>{lead.email || "-"}</span>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <p>{lead.city || lead.areaLocality || "-"}</p>
                          <p className="mt-1 max-w-72 truncate text-xs text-[#777]">{lead.address || "-"}</p>
                        </td>
                        <td className="px-4 py-4"><span className={`rounded px-2 py-1 text-xs font-bold ${statusClass(lead.status)}`}>{lead.status}</span></td>
                        <td className="px-4 py-4">
                          <span className="rounded bg-violet-50 px-2 py-1 text-xs font-bold text-violet-700">
                            {WORK_STATUS_LABELS[lead.workStatus] || "Ready"}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          {lead.assignedToName ? (
                            <div>
                              <p className="font-bold text-blue-800">{lead.assignedToName}</p>
                              <p className="mt-1 font-mono text-[10px] text-[#777]">{lead.assignedTo}</p>
                            </div>
                          ) : <span className="text-xs text-[#999]">Unassigned</span>}
                        </td>
                        <td className="px-4 py-4">
                          <div>
                            <p className="text-xs font-bold text-[#333]">{lead.createdByName || lead.createdBy || "-"}</p>
                            <p className="font-mono text-[10px] text-[#777]">{lead.createdBy || "-"}</p>
                            <p className="text-[10px] text-[#999]">{lead.createdAt ? String(lead.createdAt).slice(0, 10) : "-"}</p>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-xs text-[#777]">{lead.importSource || "Manual entry"}</td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedLeadIds(new Set([lead._id]));
                                setAssignmentMode(true);
                                setAssignedTo("");
                              }}
                              className="rounded bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-200"
                            >
                              Assign
                            </button>
                            <button
                              type="button"
                              onClick={() => setViewingLead(lead)}
                              className="inline-flex items-center gap-1 rounded bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
                            >
                              <ViewIcon />
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditLead(lead)}
                              className="rounded bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-200"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteLead(lead._id)}
                              className="rounded bg-red-100 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-200"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

        </div>
      </div>

      {viewingLead ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4">
          <section className="animate-scale-in max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-lg bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-gray-200 px-5 py-4">
              <div>
                <h2 className="text-xl font-black text-[#171717]">{viewingLead.leadName || "Lead Details"}</h2>
                <p className="mt-1 text-sm font-semibold text-gray-500">{viewingLead.companyName || "-"}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingLead(null)}
                className="rounded-lg bg-gray-100 px-3 py-2 text-xs font-black text-gray-700 hover:bg-gray-200"
              >
                Close
              </button>
            </div>
            <div className="grid gap-3 p-5 sm:grid-cols-2">
              {[
                ["Contact Person", viewingLead.contactPerson],
                ["Phone", viewingLead.phone],
                ["Email", viewingLead.email],
                ["City", viewingLead.city || viewingLead.areaLocality],
                ["Address", viewingLead.address],
                ["Status", viewingLead.status],
                ["Work Status", WORK_STATUS_LABELS[viewingLead.workStatus] || viewingLead.workStatus],
                ["Assigned To", viewingLead.assignedToName || viewingLead.assignedTo],
                ["Created By", viewingLead.createdByName || viewingLead.createdBy],
                ["Next Meeting Date", viewingLead.nextMeetingDate ? String(viewingLead.nextMeetingDate).slice(0, 10) : ""],
                ["Source", viewingLead.sourceBy || viewingLead.importSource],
                ["Requirement", viewingLead.requirementDetails],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                  <p className="text-xs font-black uppercase text-gray-500">{label}</p>
                  <p className="mt-1 break-words text-sm font-bold text-gray-900">{value || "-"}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
