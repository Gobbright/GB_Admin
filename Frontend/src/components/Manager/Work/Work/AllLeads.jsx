import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { showErrorToast, showSuccessToast } from "../../../Shared/UI/Toast";
import { remainingLeadImportRows, validateLeadImportRows } from "../../../Shared/Features/Sales/leadImportValidation";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";
const EMPTY_FORM = {
  leadDate: new Date().toISOString().slice(0, 10),
  assignedToName: "",
  leadName: "",
  contactPerson: "",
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
  googleMapUrl: "",
  profilePhoto: "",
  state: "",
  contactNumber2: "",
  googleMapUrl2: "",
  areaLocality: "",
  value: "",
  customFields: [],
  meetings: [],
};
const STATUS_OPTIONS = ["new", "contacted", "qualified", "negotiation", "closed", "lost"];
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
      leadName: lead.leadName || "",
      contactPerson: lead.contactPerson || "",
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
      googleMapUrl: lead.googleMapUrl || "",
      profilePhoto: lead.profilePhoto || "",
      state: lead.state || "",
      contactNumber2: lead.contactNumber2 || "",
      googleMapUrl2: lead.googleMapUrl2 || "",
      areaLocality: lead.areaLocality || "",
      assignedTo: lead.assignedTo || "",
      value: lead.value || "",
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
      const data = await readResponse(await fetch(editingLead ? `${API}/leads/${editingLead._id}` : `${API}/leads`, {
        method: editingLead ? "PATCH" : "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(formData),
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
              onClick={() => navigate(`${workBasePath}/import-lead`)}
              className="rounded-md border border-[#19864a] bg-white px-4 py-2 text-sm font-bold text-[#12693a] hover:bg-emerald-50"
            >
              Import Excel
            </button>
            <button
              type="button"
              onClick={() => navigate(`${workBasePath}/new-lead`)}
              className="rounded-md bg-[#e50914] px-4 py-2 text-sm font-bold text-white hover:bg-[#c80811]"
            >
              New Lead
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setExportDropdownOpen(!exportDropdownOpen)}
                disabled={exporting || leads.length === 0}
                className="rounded-md bg-[#19864a] px-4 py-2 text-sm font-bold text-white hover:bg-[#12693a] disabled:opacity-50 flex items-center gap-2"
              >
                {exporting ? "Exporting..." : "📊 Export"}
                <span className="text-xs">▼</span>
              </button>
              {exportDropdownOpen && !exporting && leads.length > 0 && (
                <div className="absolute right-0 mt-1 w-48 rounded-md border border-[#ddd] bg-white shadow-lg z-10">
                  <button
                    type="button"
                    onClick={exportToExcel}
                    className="w-full px-4 py-3 text-left text-sm font-bold text-[#171717] hover:bg-[#f2f2f2] border-b border-[#eee] flex items-center gap-2"
                  >
                    📑 Export to Excel
                  </button>
                  <button
                    type="button"
                    onClick={exportToPDF}
                    className="w-full px-4 py-3 text-left text-sm font-bold text-[#171717] hover:bg-[#f2f2f2] flex items-center gap-2"
                  >
                    📄 Export to PDF
                  </button>
                </div>
              )}
            </div>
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
                                  value={row[field] || "new"}
                                  onChange={(event) => updateImportRow(index, field, event.target.value)}
                                  className="w-full min-w-28 border border-[#ddd] bg-white px-2 py-2"
                                >
                                  {STATUS_OPTIONS.map((status) => <option key={status}>{status}</option>)}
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

        {showForm && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center">
          <section className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-lg border border-[#e8e8e8] bg-white p-4 shadow-2xl">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <h2 className="font-bold">{editingLead ? "Edit Lead" : "Add Lead"}</h2>
                <p className="mt-1 text-xs text-[#777]">{editingLead ? `Lead ID: ${editingLead.leadId || "-"}` : "Lead ID will be generated automatically after save."}</p>
              </div>
              <button type="button" onClick={resetForm} className="rounded bg-[#f2f2f2] px-3 py-1.5 text-xs font-bold text-[#555]">Close</button>
            </div>
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-[#171717]">Lead Information (20 Fields)</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {[
                  ["leadDate", "Date", "date"],
                  ["assignedToName", "Sales Executive", "text"],
                  ["leadName", "Client Name", "text"],
                  ["contactPerson", "Contact Person", "text"],
                  ["phone", "Contact Number", "tel"],
                  ["businessType", "Business Type", "text"],
                  ["companyName", "Business Name", "text"],
                  ["city", "City", "text"],
                  ["address", "Address", "text"],
                  ["requirementDetails", "Requirement", "text"],
                  ["nextMeetingDate", "Meeting Date", "date"],
                  ["meetingNotes", "Meeting Notes", "text"],
                  ["nextMeetingDate", "Next Meeting Date", "date"],
                  ["lastFollowUpNote", "Next Meeting Notes", "text"],
                  ["status", "Lead Status", "select"],
                  ["sourceBy", "Source By", "text"],
                  ["email", "Mail", "email"],
                  ["googleMapUrl", "Google Map", "url"],
                  ["profilePhoto", "Photo", "url"],
                ].map(([field, placeholder, type]) => (
                  type === "select" ? (
                    <select
                      key={field}
                      value={formData[field] || "new"}
                      onChange={(event) => setFormData((current) => ({ ...current, [field]: event.target.value }))}
                      className="rounded border border-[#ddd] px-3 py-2.5 text-sm"
                    >
                      <option value="">-- {placeholder} --</option>
                      {STATUS_OPTIONS.map((status) => <option key={status}>{status}</option>)}
                    </select>
                  ) : (
                    <input
                      key={field}
                      type={type}
                      placeholder={placeholder}
                      value={formData[field] || ""}
                      onChange={(event) => setFormData((current) => ({ ...current, [field]: event.target.value }))}
                      className="rounded border border-[#ddd] px-3 py-2.5 text-sm"
                    />
                  )
                ))}
              </div>

              <h3 className="mt-4 text-sm font-bold text-[#171717]">Additional Fields (Optional)</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ["state", "State", "text"],
                  ["areaLocality", "Area/Locality", "text"],
                  ["contactNumber2", "Contact Number 2", "tel"],
                  ["googleMapUrl2", "Google Map URL 2", "url"],
                  ["value", "Lead Value", "number"],
                ].map(([field, placeholder, type]) => (
                  <input
                    key={field}
                    type={type}
                    placeholder={placeholder}
                    value={formData[field] || ""}
                    onChange={(event) => setFormData((current) => ({ ...current, [field]: event.target.value }))}
                    className="rounded border border-[#ddd] px-3 py-2.5 text-sm"
                  />
                ))}
                <select
                  value={formData.assignedTo || ""}
                  onChange={(event) => setFormData((current) => ({ ...current, assignedTo: event.target.value }))}
                  className="rounded border border-[#ddd] px-3 py-2.5 text-sm"
                >
                  <option value="">-- Assign Employee --</option>
                  {SALES_EMPLOYEES.map((employee) => (
                    <option key={employee.id} value={employee.id}>{employee.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-4 rounded-lg border border-[#e8e8e8] bg-[#fafafa] p-3">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#171717]">Custom Input</h3>
                  <p className="text-xs text-[#777]">Title and value you need will be saved with this lead.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setFormData((current) => ({
                    ...current,
                    customFields: [...current.customFields, { title: "", value: "" }],
                  }))}
                  className="rounded border border-[#19864a] bg-white px-3 py-1.5 text-xs font-bold text-[#12693a]"
                >
                  Add Input
                </button>
              </div>
              {formData.customFields.length === 0 ? (
                <p className="text-xs text-[#777]">No custom input added.</p>
              ) : (
                <div className="grid gap-2">
                  {formData.customFields.map((field, index) => (
                    <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                      <input
                        value={field.title || ""}
                        onChange={(event) => updateCustomField(index, "title", event.target.value)}
                        placeholder="Input title"
                        className="rounded border border-[#ddd] px-3 py-2 text-sm"
                      />
                      <input
                        value={field.value || ""}
                        onChange={(event) => updateCustomField(index, "value", event.target.value)}
                        placeholder="Input value"
                        className="rounded border border-[#ddd] px-3 py-2 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setFormData((current) => ({
                          ...current,
                          customFields: current.customFields.filter((_field, fieldIndex) => fieldIndex !== index),
                        }))}
                        className="rounded bg-red-100 px-3 py-2 text-xs font-bold text-red-700"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-4 rounded-lg border border-[#e8e8e8] bg-white p-3">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#171717]">Meetings</h3>
                  <p className="text-xs text-[#777]">Click Add Meeting. Maximum 5 meetings can be stored.</p>
                </div>
                <button
                  type="button"
                  disabled={formData.meetings.length >= 5}
                  onClick={() => setFormData((current) => ({
                    ...current,
                    meetings: [...current.meetings, { title: `Meeting ${current.meetings.length + 1}`, date: "", notes: "" }],
                  }))}
                  className="rounded bg-[#171717] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                >
                  Add Meeting
                </button>
              </div>
              {formData.meetings.length === 0 ? (
                <p className="text-xs text-[#777]">No meeting added.</p>
              ) : (
                <div className="grid gap-3">
                  {formData.meetings.map((meeting, index) => (
                    <div key={index} className="grid gap-2 rounded border border-[#eee] p-2 sm:grid-cols-[1fr_160px_2fr_auto]">
                      <input
                        value={meeting.title || ""}
                        onChange={(event) => updateMeeting(index, "title", event.target.value)}
                        placeholder={`Meeting ${index + 1}`}
                        className="rounded border border-[#ddd] px-3 py-2 text-sm"
                      />
                      <input
                        type="date"
                        value={meeting.date || ""}
                        onChange={(event) => updateMeeting(index, "date", event.target.value)}
                        className="rounded border border-[#ddd] px-3 py-2 text-sm"
                      />
                      <input
                        value={meeting.notes || ""}
                        onChange={(event) => updateMeeting(index, "notes", event.target.value)}
                        placeholder="Meeting notes"
                        className="rounded border border-[#ddd] px-3 py-2 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setFormData((current) => ({
                          ...current,
                          meetings: current.meetings.filter((_meeting, meetingIndex) => meetingIndex !== index),
                        }))}
                        className="rounded bg-red-100 px-3 py-2 text-xs font-bold text-red-700"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={saveLead} disabled={!formData.leadName.trim() || savingLead} className="rounded bg-[#19864a] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                {savingLead ? "Submitting..." : editingLead ? "Update" : "Create"}
              </button>
              <button type="button" onClick={resetForm} disabled={savingLead} className="rounded border border-[#ddd] px-4 py-2 text-sm disabled:opacity-50">Cancel</button>
            </div>
          </section>
          </div>
        )}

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
                          <p className="mt-1 text-xs text-[#777]">{lead.phone || "-"} | {lead.email || "-"}</p>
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
    </div>
  );
}
