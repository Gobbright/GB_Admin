import { useEffect, useMemo, useRef, useState } from "react";
import { showErrorToast, showSuccessToast } from "../../../Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";
const EMPTY_FORM = {
  leadName: "",
  companyName: "",
  contactPerson: "",
  email: "",
  phone: "",
  contactNumber2: "",
  businessType: "",
  address: "",
  city: "",
  state: "",
  leadDate: new Date().toISOString().slice(0, 10),
  googleMapUrl: "",
  requirementDetails: "",
  sourceBy: "",
  assignedTo: "",
  status: "new",
  value: "",
};
const STATUS_OPTIONS = ["new", "contacted", "qualified", "negotiation", "closed", "lost"];
const WORK_STATUS_LABELS = {
  ready: "Ready",
  assigned: "Assigned",
  in_process: "Start Process",
  pending: "Pending",
  report: "Report",
  completed: "Completed",
};
const SALES_EMPLOYEES = [
  { id: "GB2026001", name: "Thanga Durai" },
  { id: "GB2026002", name: "Vignesh" },
];
const IMPORT_COLUMNS = [
  ["leadName", "Client Name"],
  ["companyName", "Company"],
  ["contactPerson", "Contact Person"],
  ["phone", "Phone"],
  ["email", "Mail ID"],
  ["address", "Address"],
  ["city", "City"],
  ["googleMapUrl", "Google Map URL"],
  ["status", "Status"],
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
  };
}

async function readResponse(response) {
  const data = await response.json();
  if (!response.ok || !data.success) throw new Error(data.message || "Request failed.");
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
  const fileInputRef = useRef(null);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [showImport, setShowImport] = useState(false);
  const [importFileName, setImportFileName] = useState("");
  const [importRows, setImportRows] = useState([]);
  const [savedRows, setSavedRows] = useState(() => new Set());
  const [importing, setImporting] = useState(false);
  const [query, setQuery] = useState("");
  const [assignmentMode, setAssignmentMode] = useState(false);
  const [selectedLeadIds, setSelectedLeadIds] = useState(() => new Set());
  const [assignedTo, setAssignedTo] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [savingLead, setSavingLead] = useState(false);
  const [deletingLeadId, setDeletingLeadId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  useEffect(() => {
    fetchLeads();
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
      leadName: lead.leadName || "",
      companyName: lead.companyName || "",
      contactPerson: lead.contactPerson || "",
      email: lead.email || "",
      phone: lead.phone || "",
      contactNumber2: lead.contactNumber2 || "",
      businessType: lead.businessType || "",
      address: lead.address || "",
      city: lead.city || "",
      state: lead.state || "",
      leadDate: lead.leadDate ? String(lead.leadDate).slice(0, 10) : new Date().toISOString().slice(0, 10),
      googleMapUrl: lead.googleMapUrl || "",
      requirementDetails: lead.requirementDetails || "",
      sourceBy: lead.sourceBy || "",
      assignedTo: lead.assignedTo || "",
      status: lead.status || "new",
      value: lead.value || "",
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
      setSavedRows(new Set());
      showSuccessToast(`${data.rows.length} Excel rows ready to review.`);
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function updateImportRow(index, field, value) {
    setImportRows((current) => current.map((row, rowIndex) => (
      rowIndex === index ? { ...row, [field]: value } : row
    )));
  }

  async function saveImportRows(indexes) {
    const pendingIndexes = indexes.filter((index) => !savedRows.has(index));
    if (!pendingIndexes.length) return;
    try {
      setImporting(true);
      const data = await readResponse(await fetch(`${API}/leads/import`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          fileName: importFileName,
          rows: pendingIndexes.map((index) => importRows[index]),
        }),
      }));
      const failedRowNumbers = new Set((data.failed || []).map((item) => item.rowNumber));
      const successfulIndexes = pendingIndexes.filter(
        (index) => !failedRowNumbers.has(importRows[index].importRowNumber),
      );
      setSavedRows((current) => new Set([...current, ...successfulIndexes]));
      setLeads((current) => [...data.imported, ...current]);
      showSuccessToast(data.message);
      if (data.failed?.length) showErrorToast(`${data.failed.length} row(s) could not be saved.`);
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setImporting(false);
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
              {pageDescription || `${leads.length} leads stored in the database`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowImport((value) => !value)}
              className="rounded-md border border-[#19864a] bg-white px-4 py-2 text-sm font-bold text-[#12693a] hover:bg-emerald-50"
            >
              Import Excel
            </button>
            <button
              type="button"
              onClick={() => {
                if (showForm) resetForm();
                else setShowForm(true);
              }}
              className="rounded-md bg-[#e50914] px-4 py-2 text-sm font-bold text-white hover:bg-[#c80811]"
            >
              {showForm ? "Close Form" : "New Lead"}
            </button>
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
                <p className="mt-1 text-xs text-[#666]">Upload an .xlsx file, review the mapped client data, then save rows individually or all together.</p>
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
                  <button
                    type="button"
                    onClick={() => saveImportRows(importRows.map((_row, index) => index))}
                    disabled={importing || savedRows.size === importRows.length}
                    className="rounded-md bg-[#171717] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                  >
                    Save All
                  </button>
                )}
              </div>
            </div>

            {importRows.length > 0 && (
              <div className="mt-4 overflow-x-auto border border-[#e8e8e8]">
                <table className="w-full min-w-[1450px] text-left text-xs">
                  <thead className="bg-[#f1f5f2] text-[#31523a]">
                    <tr>
                      <th className="px-3 py-3">Excel Row</th>
                      {IMPORT_COLUMNS.map(([, label]) => <th key={label} className="px-3 py-3">{label}</th>)}
                      <th className="px-3 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ececec]">
                    {importRows.map((row, index) => {
                      const saved = savedRows.has(index);
                      return (
                        <tr key={`${row.importRowNumber}-${index}`} className={saved ? "bg-emerald-50" : "bg-white"}>
                          <td className="px-3 py-2 font-mono">{row.importRowNumber}</td>
                          {IMPORT_COLUMNS.map(([field]) => (
                            <td key={field} className="px-2 py-2">
                              {field === "status" ? (
                                <select
                                  value={row[field] || "new"}
                                  onChange={(event) => updateImportRow(index, field, event.target.value)}
                                  disabled={saved}
                                  className="w-full min-w-28 border border-[#ddd] bg-white px-2 py-2"
                                >
                                  {STATUS_OPTIONS.map((status) => <option key={status}>{status}</option>)}
                                </select>
                              ) : (
                                <input
                                  value={row[field] || ""}
                                  onChange={(event) => updateImportRow(index, field, event.target.value)}
                                  disabled={saved}
                                  className="w-full min-w-32 border border-[#ddd] px-2 py-2 disabled:border-transparent disabled:bg-transparent"
                                />
                              )}
                            </td>
                          ))}
                          <td className="px-3 py-2">
                            <button
                              type="button"
                              onClick={() => saveImportRows([index])}
                              disabled={saved || importing || !row.leadName}
                              className="rounded bg-[#19864a] px-3 py-2 font-bold text-white disabled:bg-[#aaa]"
                            >
                              {saved ? "Saved" : "Save"}
                            </button>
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
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["companyName", "Client Company Name", "text"],
                ["leadName", "Client Name", "text"],
                ["phone", "Client Phone Number 1", "tel"],
                ["contactNumber2", "Client Phone Number 2", "tel"],
                ["businessType", "Business Type", "text"],
                ["email", "Mail ID", "email"],
                ["address", "Full Address", "text"],
                ["city", "City", "text"],
                ["state", "State", "text"],
                ["leadDate", "Date", "date"],
                ["requirementDetails", "Requirements", "text"],
                ["sourceBy", "Source By", "text"],
                ["googleMapUrl", "Google Map URL", "url"],
                ["value", "Lead Value", "number"],
              ].map(([field, placeholder, type]) => (
                <input
                  key={field}
                  type={type}
                  placeholder={placeholder}
                  value={formData[field]}
                  onChange={(event) => setFormData((current) => ({ ...current, [field]: event.target.value }))}
                  className="rounded border border-[#ddd] px-3 py-2.5 text-sm"
                />
              ))}
              <select
                value={formData.status}
                onChange={(event) => setFormData((current) => ({ ...current, status: event.target.value }))}
                className="rounded border border-[#ddd] px-3 py-2.5 text-sm"
              >
                {STATUS_OPTIONS.map((status) => <option key={status}>{status}</option>)}
              </select>
              <select
                value={formData.assignedTo}
                onChange={(event) => setFormData((current) => ({ ...current, assignedTo: event.target.value }))}
                className="rounded border border-[#ddd] px-3 py-2.5 text-sm"
              >
                <option value="">Assign Employee</option>
                {SALES_EMPLOYEES.map((employee) => (
                  <option key={employee.id} value={employee.id}>{employee.name}</option>
                ))}
              </select>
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
                {SALES_EMPLOYEES.map((employee) => (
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
                        <td className="px-4 py-4 text-xs text-[#777]">{lead.importSource || "Manual entry"}</td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => startEditLead(lead)}
                              disabled={deletingLeadId === lead._id}
                              className="rounded bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-200"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteLead(lead._id)}
                              disabled={deletingLeadId === lead._id}
                              className="rounded bg-red-100 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-200 disabled:opacity-50"
                            >
                              {deletingLeadId === lead._id ? "Deleting..." : "Delete"}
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
