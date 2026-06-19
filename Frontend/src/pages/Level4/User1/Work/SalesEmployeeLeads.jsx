import { Fragment, useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Avatar3D from "../../../../components/Shared/UI/Avatar3D";
import { showSuccessToast, showErrorToast } from "../../../../components/Shared/UI/Toast";
import LeadEntryForm, { normalizeLeadEntryPayload } from "../../../../pages/Shared/Features/Sales/LeadEntryForm";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";
const CRM_CATEGORIES = new Set(["digital", "website", "google_ads", "other_employee", "add_more"]);

const EMPTY_FORM = {
  leadDate: new Date().toISOString().slice(0, 10),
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

function authHeaders(extra = {}) {
  let user = {};
  try {
    user = JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    user = {};
  }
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

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

function StatusBadge({ status, statusColors }) {
  return (
    <span className={`inline-flex w-fit rounded px-2 py-1 text-xs font-bold capitalize ${statusColors[status] || statusColors.new}`}>
      {status || "new"}
    </span>
  );
}

function dateKey(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-CA");
}

function LeadActions({ lead, onView, onEdit }) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => onView(lead)}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-slate-100 px-3 text-xs font-black text-slate-700 hover:bg-slate-200"
      >
        <EyeIcon />
        View
      </button>
      <button
        type="button"
        onClick={() => onEdit(lead)}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-blue-100 px-3 text-xs font-black text-blue-700 hover:bg-blue-200"
      >
        <EditIcon />
        Edit
      </button>
    </div>
  );
}

export default function SalesEmployeeLeads() {
  const navigate = useNavigate();
  const location = useLocation();
  const workBasePath = location.pathname.includes("/work/")
    ? location.pathname.split("/work/")[0] + "/work"
    : location.pathname.replace(/\/$/, "");
  const [userInfo] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });
  const [leads, setLeads] = useState([]);
  const [activeLeadTab, setActiveLeadTab] = useState("all");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [viewingLead, setViewingLead] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);
  const todayKey = dateKey(new Date());

  const visibleLeads = useMemo(() => {
    const userId = String(userInfo.employeeId || userInfo.userId || "").toUpperCase();
    if (activeLeadTab === "employee") {
      return leads.filter((lead) => {
        const createdBy = String(lead.createdBy || "").toUpperCase();
        const assignedTo = String(lead.assignedTo || "").toUpperCase();
        return createdBy === userId || assignedTo === userId;
      });
    }
    if (activeLeadTab === "crm") {
      return leads.filter((lead) => {
        const leadCategory = String(lead.leadCategory || "").toLowerCase();
        const createdBy = String(lead.createdBy || "").toUpperCase();
        const assignedBy = String(lead.assignedBy || "").toUpperCase();
        const source = `${lead.createdByName || ""} ${lead.assignedByName || ""} ${lead.importSource || ""}`.toLowerCase();
        return CRM_CATEGORIES.has(leadCategory) || createdBy === "CRM001" || assignedBy === "CRM001" || source.includes("crm");
      });
    }
    return leads;
  }, [activeLeadTab, leads, userInfo.employeeId, userInfo.userId]);

  const employeeLeadCount = useMemo(() => {
    const userId = String(userInfo.employeeId || userInfo.userId || "").toUpperCase();
    return leads.filter((lead) => String(lead.createdBy || "").toUpperCase() === userId || String(lead.assignedTo || "").toUpperCase() === userId).length;
  }, [leads, userInfo.employeeId, userInfo.userId]);

  const crmLeadCount = useMemo(() => leads.filter((lead) => {
    const leadCategory = String(lead.leadCategory || "").toLowerCase();
    const createdBy = String(lead.createdBy || "").toUpperCase();
    const assignedBy = String(lead.assignedBy || "").toUpperCase();
    const source = `${lead.createdByName || ""} ${lead.assignedByName || ""} ${lead.importSource || ""}`.toLowerCase();
    return CRM_CATEGORIES.has(leadCategory) || createdBy === "CRM001" || assignedBy === "CRM001" || source.includes("crm");
  }).length, [leads]);

  const leadSections = useMemo(() => {
    const nextMeetingLeads = [];
    const newLeads = [];
    const oldLeads = [];

    visibleLeads.forEach((lead) => {
      if (lead.nextMeetingDate) {
        nextMeetingLeads.push(lead);
      } else if (lead.status === "new" || dateKey(lead.createdAt || lead.leadDate) === todayKey) {
        newLeads.push(lead);
      } else {
        oldLeads.push(lead);
      }
    });

    nextMeetingLeads.sort((a, b) => new Date(a.nextMeetingDate) - new Date(b.nextMeetingDate));
    newLeads.sort((a, b) => new Date(b.createdAt || b.leadDate || 0) - new Date(a.createdAt || a.leadDate || 0));
    oldLeads.sort((a, b) => new Date(b.createdAt || b.leadDate || 0) - new Date(a.createdAt || a.leadDate || 0));

    return [
      { key: "next-meeting", label: "Next Meeting Date", leads: nextMeetingLeads },
      { key: "new-leads", label: "New Leads", leads: newLeads },
      { key: "old-leads", label: "Old Leads", leads: oldLeads },
    ];
  }, [visibleLeads, todayKey]);

  useEffect(() => {
    fetchLeads();
  }, [userInfo]);

  async function fetchLeads() {
    try {
      setLoading(true);
      const response = await fetch(`${API}/leads`, { headers: authHeaders() });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Failed to load leads");
      setLeads(data.leads || []);
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setEditingLead(null);
    setFormData({ ...EMPTY_FORM });
    setShowForm(false);
  }

  function openCreateForm() {
    if (showForm && !editingLead) {
      resetForm();
      return;
    }
    setEditingLead(null);
    setFormData({ ...EMPTY_FORM });
    setShowForm(true);
  }

  function openEditForm(lead) {
    setEditingLead(lead);
    setFormData({
      ...EMPTY_FORM,
      leadDate: lead.leadDate ? String(lead.leadDate).slice(0, 10) : EMPTY_FORM.leadDate,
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
      statusAction: lead.status === "closed" ? "close_won" : lead.status === "lost" ? "close_lost" : `follow_up_${Math.min(10, Math.max(1, Number(lead.followUpStage || 1)))}`,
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
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!formData.leadName.trim()) {
      showErrorToast("Lead name is required");
      return;
    }
    try {
      setSaving(true);
      const userId = userInfo.employeeId || userInfo.userId || "";
      const payload = normalizeLeadEntryPayload(formData, {
        assignedTo: userId,
        assignedToName: userInfo.name || "",
      });
      const response = await fetch(editingLead ? `${API}/leads/${editingLead._id}` : `${API}/leads`, {
        method: editingLead ? "PUT" : "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Failed to save lead");
      showSuccessToast(editingLead ? "Lead updated successfully." : "Lead created successfully.");
      resetForm();
      fetchLeads();
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function exportToExcel() {
    try {
      setExporting(true);
      const userId = userInfo.employeeId || userInfo.userId || "";
      const response = await fetch(`${API}/leads/export?employeeId=${userId}&ownOnly=true`, { headers: authHeaders() });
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
      const userId = userInfo.employeeId || userInfo.userId || "";
      const response = await fetch(`${API}/leads/export-pdf?employeeId=${userId}&ownOnly=true`, { headers: authHeaders() });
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

  const statusColors = {
    new: "bg-blue-100 text-blue-700",
    contacted: "bg-purple-100 text-purple-700",
    qualified: "bg-amber-100 text-amber-700",
    negotiation: "bg-orange-100 text-orange-700",
    closed: "bg-green-100 text-green-700",
    lost: "bg-red-100 text-red-700",
  };

  const detailRows = viewingLead ? [
    ["Lead ID", viewingLead.leadId],
    ["Current Date", viewingLead.leadDate ? String(viewingLead.leadDate).slice(0, 10) : ""],
    ["Company Name", viewingLead.companyName],
    ["Client Name", viewingLead.clientName || viewingLead.leadName],
    ["Client Number", viewingLead.clientNumber || viewingLead.phone],
    ["Business Type", viewingLead.businessType],
    ["Lead Source", viewingLead.leadSource || viewingLead.sourceBy],
    ["Lead Type", viewingLead.leadType],
    ["Contact Persons", (viewingLead.contacts || []).map((contact) => [
      contact.contactPersonName,
      contact.designation,
      contact.mobileNumber,
      contact.emailAddress,
    ].filter(Boolean).join(" - ")).filter(Boolean).join(" | ") || viewingLead.contactPerson],
    ["City", viewingLead.city],
    ["Area / Locality", viewingLead.areaLocality],
    ["Full Address", viewingLead.fullAddress || viewingLead.address],
    ["Google Map Location Link", viewingLead.googleMapLocationLink || viewingLead.googleMapUrl],
    ["Requirements", viewingLead.requirementDetails],
    ["Feedback / Discussion Notes", viewingLead.feedbackNotes || viewingLead.meetingNotes],
    ["Estimated Budget", viewingLead.estimatedBudget || viewingLead.value],
    ["Lead Status", viewingLead.leadStatusLabel || viewingLead.status],
    ["Next Meeting Date", viewingLead.nextMeetingDate ? String(viewingLead.nextMeetingDate).slice(0, 10) : ""],
    ["Follow-up Notes", viewingLead.followUpNotes || viewingLead.lastFollowUpNote],
    ["Created By", viewingLead.systemInfo?.createdByName || viewingLead.createdBy],
    ["BDE", viewingLead.systemInfo?.bdeName || viewingLead.assignedToName],
    ["Head of Sales", viewingLead.systemInfo?.headOfSalesName],
    ["CRM Executive", viewingLead.systemInfo?.crmExecutiveName],
    ["Chairman", viewingLead.systemInfo?.chairmanName],
    ["Photo 1", viewingLead.profilePhoto],
    ["Photo 2", viewingLead.profilePhoto2],
  ] : [];

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f7f7]">
        <p className="font-bold text-[#666]">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f7f7] px-4 py-6 text-[#171717] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black sm:text-3xl">My Sales Leads</h1>
            <p className="mt-1 text-sm text-[#666]">{visibleLeads.length} leads visible in this view</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={openCreateForm} className="rounded-md bg-[#e50914] px-4 py-2 text-sm font-bold text-white hover:bg-[#c80811]">
              New Lead
            </button>
            <button type="button" disabled className="cursor-not-allowed rounded-md border border-gray-300 bg-gray-100 px-4 py-2 text-sm font-bold text-gray-500 opacity-70">
              Import Disabled
            </button>
          </div>
        </div>

        <div className="flex w-fit flex-wrap gap-1 rounded-lg border border-gray-200 bg-white p-1 shadow-sm">
          {[
            { key: "all", label: "All Leads", count: leads.length },
            { key: "employee", label: "Employee Leads", count: employeeLeadCount },
            { key: "crm", label: "CRM Leads", count: crmLeadCount },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveLeadTab(tab.key)}
              className={`rounded-md px-4 py-2 text-sm font-black transition-all ${
                activeLeadTab === tab.key
                  ? "bg-[#e50914] text-white shadow-sm"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-950"
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>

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
                onSubmit={handleSubmit}
                onClose={resetForm}
                saving={saving}
                editingLead={editingLead}
                submitLabel={editingLead ? "Update" : "Submit"}
              />
            </section>
          </div>
        ) : null}

        {viewingLead ? (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center">
            <section className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-lg border border-[#e8e8e8] bg-white p-4 shadow-2xl">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-black text-[#171717]">Lead Details</h2>
                  <p className="mt-1 text-xs font-semibold text-[#777]">New Lead format view</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      openEditForm(viewingLead);
                      setViewingLead(null);
                    }}
                    className="rounded bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-700"
                  >
                    Edit
                  </button>
                  <button type="button" onClick={() => setViewingLead(null)} className="rounded bg-[#f2f2f2] px-3 py-1.5 text-xs font-bold text-[#555]">Close</button>
                </div>
              </div>
              <div className="grid gap-2">
                {detailRows.map(([label, value], index) => (
                  <div key={`${label}-${index}`} className="grid gap-2 rounded-lg border border-gray-200 bg-gray-50 p-3 sm:grid-cols-[220px_minmax(0,1fr)]">
                    <p className="text-xs font-black uppercase tracking-wide text-gray-500">{label}</p>
                    {String(label).startsWith("Photo") && value ? (
                      <img src={value} alt={label} className="h-20 w-20 rounded-lg border border-gray-200 object-cover" />
                    ) : String(label).includes("Google Map") && value ? (
                      <a href={value} target="_blank" rel="noreferrer" className="break-all text-sm font-bold text-blue-700 underline">{value}</a>
                    ) : (
                      <p className="break-words text-sm font-bold text-gray-900">{value || "-"}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : null}

        <section className="overflow-hidden rounded-lg border border-[#e8e8e8] bg-white shadow-sm">
          {visibleLeads.length === 0 ? (
            <div className="p-10 text-center text-[#666]">No leads yet.</div>
          ) : (
            <>
              <div className="grid gap-3 p-3 md:hidden">
                {leadSections.map((section) => (
                  section.leads.length > 0 && (
                    <Fragment key={section.key}>
                      <div className="rounded-md bg-[#171717] px-3 py-2 text-xs font-black uppercase tracking-wide text-white">
                        {section.label} ({section.leads.length})
                      </div>
                      {section.leads.map((lead, index) => (
                        <article key={lead._id} className="rounded-lg border border-[#e8e8e8] bg-white p-4 shadow-sm">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-xs font-black uppercase text-[#e50914]">#{index + 1}</p>
                              <h3 className="mt-1 truncate text-base font-black text-[#171717]">{lead.leadName || "-"}</h3>
                              <p className="mt-1 text-xs font-semibold text-[#777]">{lead.leadDate ? String(lead.leadDate).slice(0, 10) : "-"}</p>
                            </div>
                            <StatusBadge status={lead.status} statusColors={statusColors} />
                          </div>
                          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                            <div className="rounded-md bg-[#f7f7f7] p-2">
                              <p className="font-black uppercase text-[#888]">Contact</p>
                              <p className="mt-1 break-words font-bold text-[#222]">{lead.contactPerson || "-"}</p>
                            </div>
                            <div className="rounded-md bg-[#f7f7f7] p-2">
                              <p className="font-black uppercase text-[#888]">Number</p>
                              <p className="mt-1 break-words font-bold text-[#222]">{lead.phone || "-"}</p>
                            </div>
                            <div className="rounded-md bg-[#f7f7f7] p-2">
                              <p className="font-black uppercase text-[#888]">City</p>
                              <p className="mt-1 break-words font-bold text-[#222]">{lead.city || "-"}</p>
                            </div>
                            <div className="rounded-md bg-[#f7f7f7] p-2">
                              <p className="font-black uppercase text-[#888]">Source</p>
                              <p className="mt-1 break-words font-bold text-[#222]">{lead.sourceBy || "-"}</p>
                            </div>
                          </div>
                          <div className="mt-3 rounded-md bg-[#fafafa] p-2 text-xs">
                            <p className="font-black uppercase text-[#888]">Requirement</p>
                            <p className="mt-1 line-clamp-2 font-semibold text-[#333]">{lead.requirementDetails || "-"}</p>
                          </div>
                          <div className="mt-3">
                            <LeadActions lead={lead} onView={setViewingLead} onEdit={openEditForm} />
                          </div>
                        </article>
                      ))}
                    </Fragment>
                  )
                ))}
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[1200px] text-left text-sm">
                <thead className="bg-[#171717] text-white">
                  <tr>
                    <th className="px-4 py-3">S.No</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Client Name</th>
                    <th className="px-4 py-3">Contact Person</th>
                    <th className="px-4 py-3">Contact Number</th>
                    <th className="px-4 py-3">Business Type</th>
                    <th className="px-4 py-3">City</th>
                    <th className="px-4 py-3">Address</th>
                    <th className="px-4 py-3">Requirement</th>
                    <th className="px-4 py-3">Meeting Date</th>
                    <th className="px-4 py-3">Meeting Notes</th>
                    <th className="px-4 py-3">Next Meeting Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Source By</th>
                    <th className="px-4 py-3">Mail</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8e8e8]">
                  {leadSections.map((section) => (
                    section.leads.length > 0 && (
                      <Fragment key={section.key}>
                        <tr className="bg-[#f2f2f2]">
                          <td colSpan={16} className="px-4 py-2 text-xs font-black uppercase tracking-wide text-[#333]">
                            {section.label} ({section.leads.length})
                          </td>
                        </tr>
                        {section.leads.map((lead, index) => (
                          <tr key={lead._id} className="hover:bg-[#fafafa]">
                            <td className="px-4 py-3">{index + 1}</td>
                            <td className="px-4 py-3 text-xs">{lead.leadDate ? String(lead.leadDate).slice(0, 10) : "-"}</td>
                            <td className="px-4 py-3 font-bold">{lead.leadName}</td>
                            <td className="px-4 py-3 text-xs">{lead.contactPerson || "-"}</td>
                            <td className="px-4 py-3 text-xs">{lead.phone || "-"}</td>
                            <td className="px-4 py-3 text-xs">{lead.businessType || "-"}</td>
                            <td className="px-4 py-3 text-xs">{lead.city || "-"}</td>
                            <td className="px-4 py-3 max-w-48 truncate text-xs">{lead.address || "-"}</td>
                            <td className="px-4 py-3 max-w-48 truncate text-xs">{lead.requirementDetails || "-"}</td>
                            <td className="px-4 py-3 text-xs">{lead.nextMeetingDate ? String(lead.nextMeetingDate).slice(0, 10) : "-"}</td>
                            <td className="px-4 py-3 max-w-48 truncate text-xs">{lead.meetingNotes || "-"}</td>
                            <td className="px-4 py-3 text-xs">{lead.lastFollowUpNote || "-"}</td>
                            <td className="px-4 py-3"><StatusBadge status={lead.status} statusColors={statusColors} /></td>
                            <td className="px-4 py-3 text-xs">{lead.sourceBy || "-"}</td>
                            <td className="px-4 py-3 text-xs truncate">{lead.email || "-"}</td>
                            <td className="px-4 py-3">
                              <LeadActions lead={lead} onView={setViewingLead} onEdit={openEditForm} />
                            </td>
                          </tr>
                        ))}
                      </Fragment>
                    )
                  ))}
                </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
