import { useEffect, useState, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Avatar3D from "../../Shared/UI/Avatar3D";
import { showSuccessToast, showErrorToast } from "../../Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

const EMPTY_FORM = {
  leadDate: new Date().toISOString().slice(0, 10),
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
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);

  useEffect(() => {
    fetchLeads();
  }, [userInfo]);

  async function fetchLeads() {
    try {
      setLoading(true);
      const userId = userInfo.employeeId || userInfo.userId || "";
      const response = await fetch(`${API}/leads?employeeId=${userId}&ownOnly=true`, { headers: authHeaders() });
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
    setFormData(EMPTY_FORM);
    setShowForm(false);
  }

  function openCreateForm() {
    if (showForm && !editingLead) {
      resetForm();
      return;
    }
    setEditingLead(null);
    setFormData(EMPTY_FORM);
    setShowForm(true);
  }

  function openEditForm(lead) {
    setEditingLead(lead);
    setFormData({
      ...EMPTY_FORM,
      leadDate: lead.leadDate ? String(lead.leadDate).slice(0, 10) : EMPTY_FORM.leadDate,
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
      const response = await fetch(editingLead ? `${API}/leads/${editingLead._id}` : `${API}/leads`, {
        method: editingLead ? "PUT" : "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ ...formData, assignedTo: userId }),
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

  async function deleteLead(id) {
    if (!confirm("Delete this lead?")) return;
    try {
      const response = await fetch(`${API}/leads/${id}`, { method: "DELETE", headers: authHeaders() });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Failed to delete lead");
      setLeads((current) => current.filter((lead) => lead._id !== id));
      showSuccessToast("Lead deleted successfully.");
    } catch (error) {
      showErrorToast(error.message);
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

  const statusColors = {
    new: "bg-blue-100 text-blue-700",
    contacted: "bg-purple-100 text-purple-700",
    qualified: "bg-amber-100 text-amber-700",
    negotiation: "bg-orange-100 text-orange-700",
    closed: "bg-green-100 text-green-700",
    lost: "bg-red-100 text-red-700",
  };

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
            <p className="mt-1 text-sm text-[#666]">{leads.length} leads stored in your account</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => navigate("/employee/workspace/work/new-lead")} className="rounded-md bg-[#e50914] px-4 py-2 text-sm font-bold text-white hover:bg-[#c80811]">
              New Lead
            </button>
            <button type="button" onClick={() => navigate("/employee/workspace/work/import-lead")} className="rounded-md border border-[#19864a] bg-white px-4 py-2 text-sm font-bold text-[#12693a] hover:bg-emerald-50">
              Import Lead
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
          </div>
        </div>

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

              <form onSubmit={handleSubmit} className="space-y-4">
                <h3 className="text-sm font-bold text-[#171717]">Lead Information</h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {[
                    ["leadDate", "Date", "date"],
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
                    ["lastFollowUpNote", "Next Meeting Notes", "text"],
                    ["sourceBy", "Source By", "text"],
                    ["email", "Mail", "email"],
                    ["googleMapUrl", "Google Map", "url"],
                    ["profilePhoto", "Photo", "url"],
                    ["state", "State", "text"],
                    ["areaLocality", "Area/Locality", "text"],
                    ["contactNumber2", "Contact Number 2", "tel"],
                    ["googleMapUrl2", "Google Map URL 2", "url"],
                  ].map(([field, label, type]) => (
                    <input
                      key={field}
                      type={type}
                      placeholder={label}
                      value={formData[field] || ""}
                      onChange={(event) => setFormData((current) => ({ ...current, [field]: event.target.value }))}
                      className="rounded border border-[#ddd] px-3 py-2.5 text-sm"
                    />
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <select
                    value={formData.status}
                    onChange={(event) => setFormData((current) => ({ ...current, status: event.target.value }))}
                    className="rounded border border-[#ddd] px-3 py-2.5 text-sm"
                  >
                    <option value="">-- Lead Status --</option>
                    {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                  <input
                    type="number"
                    placeholder="Lead Value"
                    value={formData.value || ""}
                    onChange={(event) => setFormData((current) => ({ ...current, value: event.target.value }))}
                    className="rounded border border-[#ddd] px-3 py-2.5 text-sm"
                  />
                </div>

                <div className="flex gap-2">
                  <button type="submit" disabled={saving || !formData.leadName.trim()} className="rounded bg-[#19864a] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                    {saving ? "Submitting..." : editingLead ? "Update" : "Create"}
                  </button>
                  <button type="button" onClick={resetForm} disabled={saving} className="rounded border border-[#ddd] px-4 py-2 text-sm font-bold text-[#555] disabled:opacity-50">Cancel</button>
                </div>
              </form>
            </section>
          </div>
        )}

        <section className="overflow-hidden rounded-lg border border-[#e8e8e8] bg-white shadow-sm">
          <div className="overflow-x-auto">
            {leads.length === 0 ? (
              <div className="p-10 text-center text-[#666]">No leads yet.</div>
            ) : (
              <table className="w-full min-w-[1200px] text-left text-sm">
                <thead className="bg-[#171717] text-white">
                  <tr>
                    <th className="px-4 py-3">S.No</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Client Name</th>
                    <th className="px-4 py-3">Contact Person</th>
                    <th className="px-4 py-3">Contact Number</th>
                    <th className="px-4 py-3">Business Type</th>
                    <th className="px-4 py-3">Business Name</th>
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
                  {leads.map((lead, index) => (
                    <tr key={lead._id} className="hover:bg-[#fafafa]">
                      <td className="px-4 py-3">{index + 1}</td>
                      <td className="px-4 py-3 text-xs">{lead.leadDate ? String(lead.leadDate).slice(0, 10) : "-"}</td>
                      <td className="px-4 py-3 font-bold">{lead.leadName}</td>
                      <td className="px-4 py-3 text-xs">{lead.contactPerson || "-"}</td>
                      <td className="px-4 py-3 text-xs">{lead.phone || "-"}</td>
                      <td className="px-4 py-3 text-xs">{lead.businessType || "-"}</td>
                      <td className="px-4 py-3 text-xs">{lead.companyName || "-"}</td>
                      <td className="px-4 py-3 text-xs">{lead.city || "-"}</td>
                      <td className="px-4 py-3 max-w-48 truncate text-xs">{lead.address || "-"}</td>
                      <td className="px-4 py-3 max-w-48 truncate text-xs">{lead.requirementDetails || "-"}</td>
                      <td className="px-4 py-3 text-xs">{lead.nextMeetingDate ? String(lead.nextMeetingDate).slice(0, 10) : "-"}</td>
                      <td className="px-4 py-3 max-w-48 truncate text-xs">{lead.meetingNotes || "-"}</td>
                      <td className="px-4 py-3 text-xs">{lead.lastFollowUpNote || "-"}</td>
                      <td className="px-4 py-3"><span className={`rounded px-2 py-1 text-xs font-bold ${statusColors[lead.status] || statusColors.new}`}>{lead.status}</span></td>
                      <td className="px-4 py-3 text-xs">{lead.sourceBy || "-"}</td>
                      <td className="px-4 py-3 text-xs truncate">{lead.email || "-"}</td>
                      <td className="px-4 py-3 space-x-1">
                        <button type="button" onClick={() => openEditForm(lead)} className="rounded bg-blue-100 px-2 py-1 text-xs font-bold text-blue-700">Edit</button>
                        <button type="button" onClick={() => deleteLead(lead._id)} className="rounded bg-red-100 px-2 py-1 text-xs font-bold text-red-700">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
