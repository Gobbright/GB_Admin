import { useEffect, useMemo, useRef, useState } from "react";
import { showSuccessToast, showErrorToast } from "../../../../components/Shared/UI/Toast";
import { remainingLeadImportRows, validateLeadImportRows } from "../Sales/leadImportValidation";
import LeadEntryForm, { normalizeLeadEntryPayload } from "../Sales/LeadEntryForm";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";
const DEFAULT_SALES_EMPLOYEES = [
  { id: "GB2026001", name: "Thanga Durai" },
  { id: "GB2026002", name: "Vignesh" },
];
const CATEGORIES = [
  { value: "digital", label: "Digital Lead" },
  { value: "website", label: "Website Lead" },
  { value: "google_ads", label: "Google Ads Lead" },
  { value: "other_employee", label: "Other Employee Lead" },
  { value: "add_more", label: "Add More Leads" },
];
const EMPTY_FORM = {
  leadDate: new Date().toISOString().slice(0, 10),
  companyName: "",
  clientName: "",
  clientNumber: "",
  leadName: "",
  businessType: "",
  leadSource: "ALL",
  leadType: "Warm Lead",
  contacts: [{ contactPersonName: "", designation: "", mobileNumber: "", emailAddress: "" }],
  city: "",
  areaLocality: "",
  fullAddress: "",
  googleMapLocationLink: "",
  requirementDetails: "",
  feedbackNotes: "",
  estimatedBudget: "",
  leadStatusValue: "contacted_interested",
  nextMeetingDate: "",
  followUpNotes: "",
  mediaPhotos: [""],
  leadCategory: "digital",
  assignedTo: "",
  assignedToName: "",
  headOfSalesName: "Head of Sales",
  crmExecutiveName: "CRM Head",
  chairmanName: "Chairman / Super Admin",
};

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
    "x-user-role": sessionStorage.getItem("gb_role") || user.role || "",
    "x-admin-type": user.adminType || "",
    "x-department": user.department || "",
    "x-user-name": user.name || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

async function readJson(response) {
  const data = await response.json();
  if (!response.ok || !data.success) {
    const error = new Error(data.message || "Request failed");
    error.data = data;
    throw error;
  }
  return data;
}

export default function CrmAllLeads() {
  const fileInputRef = useRef(null);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [category, setCategory] = useState("all");
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [assignedTo, setAssignedTo] = useState("");
  const [working, setWorking] = useState(false);
  const [importRows, setImportRows] = useState([]);
  const [importFileName, setImportFileName] = useState("");
  const [importCategory, setImportCategory] = useState("digital");
  const [importAssignedTo, setImportAssignedTo] = useState("");
  const [importWorkStatus, setImportWorkStatus] = useState("assigned");
  const [salesEmployees, setSalesEmployees] = useState(DEFAULT_SALES_EMPLOYEES);
  const [importProgress, setImportProgress] = useState(null);
  const [activeUser] = useState(getUser);
  const canExport = activeUser.role === "super_admin";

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
      const params = new URLSearchParams();
      if (canExport) {
        params.set("crmOnly", "true");
      } else {
        params.set("employeeId", activeUser.employeeId || activeUser.userId || "");
        params.set("ownOnly", "true");
        params.set("days", "30");
      }
      const data = await readJson(await fetch(`${API}/leads?${params}`, { headers: authHeaders() }));
      setLeads(data.leads || []);
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function saveLead(event) {
    event.preventDefault();
    const payload = {
      ...normalizeLeadEntryPayload(form),
      leadCategory: form.leadCategory || "digital",
    };
    if (!payload.leadName.trim()) {
      showErrorToast("Client name or company name is required.");
      return;
    }
    try {
      setWorking(true);
      const data = await readJson(await fetch(`${API}/leads`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload),
      }));
      setLeads((current) => [data.lead, ...current]);
      setForm(EMPTY_FORM);
      setShowForm(false);
      showSuccessToast("CRM lead added.");
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setWorking(false);
    }
  }

  async function previewExcel(file) {
    if (!file) return;
    try {
      setWorking(true);
      const body = new FormData();
      body.append("file", file);
      const data = await readJson(await fetch(`${API}/leads/import/preview`, {
        method: "POST",
        headers: authHeaders(),
        body,
      }));
      setImportRows(data.rows || []);
      setImportFileName(data.fileName || file.name);
      showSuccessToast(`${data.readyCount} new row(s) ready. ${data.duplicateCount} duplicate(s) found.`);
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setWorking(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function saveExcelLeads() {
    if (!importRows.length) return;
    try {
      setWorking(true);
      setImportProgress({ stage: "Checking", current: 0, total: importRows.length });
      const localErrors = await validateLeadImportRows(importRows, (current, total) => {
        setImportProgress({ stage: "Checking", current, total });
      });
      if (localErrors.length) {
        showErrorToast(`${localErrors.length} row(s) have invalid or duplicate phone numbers; valid rows will continue.`);
      }
      setImportProgress({ stage: "Saving", current: importRows.length, total: importRows.length });
      const data = await readJson(await fetch(`${API}/leads/import`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          fileName: importFileName,
          leadCategory: importCategory,
          assignedTo: importAssignedTo,
          assignedToName: salesEmployees.find((employee) => employee.id === importAssignedTo)?.name || "",
          workStatus: importWorkStatus,
          rows: importRows,
        }),
      }));
      setLeads((current) => [...(data.imported || []), ...current]);
      setImportRows(remainingLeadImportRows(importRows, data));
      if (!(data.failed?.length || data.duplicates?.length)) setImportFileName("");
      setImportAssignedTo("");
      setImportWorkStatus("assigned");
      showSuccessToast(data.message || "Excel leads saved.");
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setWorking(false);
      setImportProgress(null);
    }
  }

  async function assignSelected() {
    if (!selectedIds.size || !assignedTo) return;
    try {
      setWorking(true);
      const data = await readJson(await fetch(`${API}/leads/assign`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ leadIds: [...selectedIds], assignedTo }),
      }));
      const updated = new Map((data.leads || []).map((lead) => [lead._id, lead]));
      setLeads((current) => current.map((lead) => updated.get(lead._id) || lead));
      setSelectedIds(new Set());
      setAssignedTo("");
      window.dispatchEvent(new Event("gb-sales-work-updated"));
      showSuccessToast(data.message || "Assigned.");
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setWorking(false);
    }
  }

  async function exportLeads() {
    try {
      setWorking(true);
      const response = await fetch(`${API}/leads/export?crmOnly=true`, { headers: authHeaders() });
      if (!response.ok) throw new Error("Export failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `crm-leads-${new Date().toISOString().slice(0, 10)}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
      showSuccessToast("CRM leads exported.");
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setWorking(false);
    }
  }

  async function exportLeadsPdf() {
    try {
      setWorking(true);
      const response = await fetch(`${API}/leads/export-pdf`, { headers: authHeaders() });
      if (!response.ok) throw new Error("PDF export failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `crm-leads-${new Date().toISOString().slice(0, 10)}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
      showSuccessToast("CRM leads PDF exported.");
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setWorking(false);
    }
  }

  const filteredLeads = useMemo(() => (
    category === "all" ? leads : leads.filter((lead) => lead.leadCategory === category)
  ), [category, leads]);

  const counts = useMemo(() => CATEGORIES.map((item) => ({
    ...item,
    count: leads.filter((lead) => lead.leadCategory === item.value).length,
  })), [leads]);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setShowForm((value) => !value)} className="rounded-md bg-[#e32028] px-4 py-2 text-sm font-black text-white">
            {showForm ? "Close Add Lead" : "Add Lead"}
          </button>
          {canExport ? (
            <>
              <button type="button" onClick={exportLeads} disabled={working || leads.length === 0} className="rounded-md bg-[#19864a] px-4 py-2 text-sm font-black text-white disabled:opacity-50">
                Export Excel
              </button>
              <button type="button" onClick={exportLeadsPdf} disabled={working || leads.length === 0} className="rounded-md bg-[#e32028] px-4 py-2 text-sm font-black text-white disabled:opacity-50">
                Export PDF
              </button>
            </>
          ) : null}
        </div>
      </header>

      <input ref={fileInputRef} type="file" accept=".xlsx" onChange={(event) => previewExcel(event.target.files?.[0])} className="hidden" />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {counts.map((item) => (
          <button key={item.value} type="button" onClick={() => setCategory(item.value)} className={`rounded-xl border p-4 text-left ${category === item.value ? "border-[#e32028] bg-red-50" : "border-[#e8e8e8] bg-white"}`}>
            <p className="text-xs font-black text-[#777]">{item.label}</p>
            <p className="mt-2 text-2xl font-black text-[#171717]">{item.count}</p>
          </button>
        ))}
      </div>

      {showForm ? (
        <section className="rounded-xl border border-[#e8e8e8] bg-white p-3 shadow-sm sm:p-4">
          <label className="mb-3 block max-w-sm text-xs font-black uppercase tracking-wide text-gray-600">
            Lead Category
            <select value={form.leadCategory} onChange={(event) => setForm((current) => ({ ...current, leadCategory: event.target.value }))} className="mt-1.5 w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm font-semibold">
              {CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <LeadEntryForm
            formData={form}
            setFormData={setForm}
            onSubmit={saveLead}
            onClose={() => setShowForm(false)}
            saving={working}
            salesEmployees={salesEmployees}
            showAssign
            submitLabel="Save CRM Lead"
          />
        </section>
      ) : null}

      {importRows.length ? (
        <div className="grid gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(220px,1fr)_180px_200px_180px_auto] lg:items-end">
          <div>
            <p className="font-black text-amber-900">{importRows.length} rows ready from {importFileName}</p>
            <p className="text-xs font-bold text-amber-800">
              {importRows.filter((row) => row.duplicateMessages?.length).length} duplicate(s),{" "}
              {importRows.filter((row) => row.validationErrors?.length).length} invalid phone row(s).
              Duplicate numbers stay visible and will not be stored.
            </p>
          </div>
          <label className="text-xs font-black text-amber-900">Category
            <select value={importCategory} onChange={(event) => setImportCategory(event.target.value)} className="mt-1 w-full rounded border border-amber-200 bg-white px-3 py-2 text-sm font-bold">
              {CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <label className="text-xs font-black text-amber-900">Assign Person
            <select value={importAssignedTo} onChange={(event) => setImportAssignedTo(event.target.value)} className="mt-1 w-full rounded border border-amber-200 bg-white px-3 py-2 text-sm font-bold">
              <option value="">Keep Unassigned</option>
              {salesEmployees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
            </select>
          </label>
          <label className="text-xs font-black text-amber-900">Initial Status
            <select value={importWorkStatus} onChange={(event) => setImportWorkStatus(event.target.value)} className="mt-1 w-full rounded border border-amber-200 bg-white px-3 py-2 text-sm font-bold">
              <option value="assigned">Assigned</option>
              <option value="in_process">Progress</option>
              <option value="follow_up">Follow-up</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
            </select>
          </label>
          <div className="flex gap-2">
            <button type="button" onClick={() => { setImportRows([]); setImportFileName(""); }} disabled={working} className="rounded border border-red-500 bg-white px-4 py-2 text-sm font-black text-red-600 disabled:opacity-50">
              Delete All
            </button>
            <button type="button" onClick={saveExcelLeads} disabled={working} className="rounded bg-amber-600 px-4 py-2 text-sm font-black text-white disabled:opacity-50">
              {importProgress ? `${importProgress.stage} ${importProgress.current}/${importProgress.total}` : "Save Excel Leads"}
            </button>
          </div>
          {importProgress ? (
            <div className="sm:col-span-2 lg:col-span-5">
              <div className="mb-1 flex justify-between text-xs font-black text-amber-900">
                <span>{importProgress.stage} all leads</span>
                <span>{importProgress.current}/{importProgress.total}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-amber-200">
                <div className="h-full bg-amber-600 transition-all" style={{ width: `${Math.round((importProgress.current / Math.max(importProgress.total, 1)) * 100)}%` }} />
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 p-3">
        <button
          type="button"
          onClick={() => {
            const ids = filteredLeads.filter((lead) => !lead.assignedTo).map((lead) => lead._id);
            const allSelected = ids.length > 0 && ids.every((id) => selectedIds.has(id));
            setSelectedIds(allSelected ? new Set() : new Set(ids));
          }}
          className="rounded bg-white px-3 py-2 text-xs font-black text-blue-800"
        >
          Select Unassigned
        </button>
        <span className="text-xs font-black text-blue-900">{selectedIds.size} selected</span>
        <select value={assignedTo} onChange={(event) => setAssignedTo(event.target.value)} className="rounded border border-blue-200 bg-white px-3 py-2 text-sm font-bold">
          <option value="">Select employee</option>
          {salesEmployees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
        </select>
        <button type="button" onClick={assignSelected} disabled={!selectedIds.size || !assignedTo || working} className="rounded bg-blue-700 px-4 py-2 text-xs font-black text-white disabled:opacity-50">
          {working ? "Assigning..." : "Assign Work"}
        </button>
        <button type="button" onClick={() => setCategory("all")} className="ml-auto rounded bg-white px-3 py-2 text-xs font-black text-[#555]">All Leads</button>
      </div>

      <section className="overflow-hidden rounded-xl border border-[#e8e8e8] bg-white shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-sm font-bold text-[#666]">Loading CRM leads...</div>
        ) : filteredLeads.length === 0 ? (
          <div className="p-10 text-center text-sm font-bold text-[#666]">No CRM leads found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-[#171717] text-white">
                <tr>
                  <th className="px-4 py-3">Select</th>
                  <th className="px-4 py-3">Lead</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Requirement</th>
                  <th className="px-4 py-3">Assigned</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eeeeee]">
                {filteredLeads.map((lead) => (
                  <tr key={lead._id} className="hover:bg-[#fafafa]">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        disabled={Boolean(lead.assignedTo)}
                        checked={selectedIds.has(lead._id)}
                        onChange={() => setSelectedIds((current) => {
                          const next = new Set(current);
                          if (next.has(lead._id)) next.delete(lead._id);
                          else next.add(lead._id);
                          return next;
                        })}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-black">{lead.clientName || lead.leadName}</p>
                      <p className="text-xs text-[#777]">{lead.companyName || "-"} | {lead.leadId || "-"}</p>
                      <p className="mt-1 text-[0.68rem] font-bold text-[#e32028]">{lead.leadSource || lead.sourceBy || "ALL"} | {lead.leadType || "Warm Lead"}</p>
                    </td>
                    <td className="px-4 py-3 text-xs font-black">{CATEGORIES.find((item) => item.value === lead.leadCategory)?.label || "General"}</td>
                    <td className="px-4 py-3 text-xs text-[#666]">{lead.clientNumber || lead.phone || "-"}<br />{lead.email || "-"}</td>
                    <td className="px-4 py-3 text-xs text-[#666]">{lead.requirementDetails || "-"}<br />{lead.followUpNotes || lead.lastFollowUpNote || ""}</td>
                    <td className="px-4 py-3 text-xs font-bold text-blue-800">{lead.assignedToName || "Unassigned"}</td>
                    <td className="px-4 py-3 text-xs font-black">{lead.leadStatusLabel || lead.workStatus || "ready"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
