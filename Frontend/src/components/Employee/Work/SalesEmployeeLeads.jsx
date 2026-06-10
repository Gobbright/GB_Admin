import { useEffect, useState, useRef } from "react";
import Avatar3D from "../../Shared/UI/Avatar3D";
import { showSuccessToast, showErrorToast } from "../../Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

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
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

function formatDate(date) {
  if (!date) return "--";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTime(date) {
  if (!date) return "--";
  return new Date(date).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export default function SalesEmployeeLeads() {
  const [userInfo] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("leads");
  const [showForm, setShowForm] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [formData, setFormData] = useState({
    leadName: "",
    companyName: "",
    contactPerson: "",
    email: "",
    phone: "",
    value: "",
    status: "new",
  });
  const [uploading, setUploading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchLeads();
  }, [userInfo]);

  async function fetchLeads() {
    try {
      setLoading(true);
      const userId = userInfo.employeeId || userInfo.userId;
      const res = await fetch(`${API}/leads?employeeId=${userId}&ownOnly=true`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      setLeads(data.leads || []);
    } catch (e) {
      console.error("Failed to fetch leads:", e);
      showErrorToast("✕ Failed to load leads");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!formData.leadName.trim()) {
      showErrorToast("✕ Please enter lead name");
      return;
    }

    try {
      const method = editingLead ? "PUT" : "POST";
      const url = editingLead
        ? `${API}/leads/${editingLead._id}`
        : `${API}/leads`;

      const res = await fetch(url, {
        method,
        headers: {
          ...authHeaders({ "Content-Type": "application/json" }),
        },
        body: JSON.stringify({
          ...formData,
          assignedTo: userInfo.employeeId || userInfo.userId,
          leadId: editingLead?.leadId || `LEAD-${Date.now()}`,
        }),
      });

      const data = await res.json();
      if (data.success || data._id) {
        showSuccessToast(editingLead ? "✓ Lead updated!" : "✓ Lead created!");
        setFormData({
          leadName: "",
          companyName: "",
          contactPerson: "",
          email: "",
          phone: "",
          value: "",
          status: "new",
        });
        setEditingLead(null);
        setShowForm(false);
        fetchLeads();
      } else {
        showErrorToast("✕ Failed to save lead");
      }
    } catch (e) {
      console.error("Error:", e);
      showErrorToast("✕ Error saving lead");
    }
  }

  async function deleteLead(id) {
    if (!confirm("Delete this lead?")) return;
    try {
      const res = await fetch(`${API}/leads/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}` },
      });
      const data = await res.json();
      if (data.success) {
        showSuccessToast("✓ Lead deleted!");
        fetchLeads();
      }
    } catch (e) {
      showErrorToast("✕ Failed to delete lead");
    }
  }

  async function handleUploadExcel(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showErrorToast("✕ File size must be less than 5MB");
      return;
    }

    const validTypes = [
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "text/csv",
    ];

    if (!validTypes.includes(file.type)) {
      showErrorToast("✕ Only Excel and CSV files allowed");
      return;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`${API}/leads/import`, {
        method: "POST",
        headers: { Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}` },
        body: formData,
      });

      const data = await res.json();
      if (data.success) {
        showSuccessToast(`✓ ${data.count || 0} leads imported!`);
        fileInputRef.current.value = "";
        fetchLeads();
      } else {
        showErrorToast("✕ Import failed: " + data.message);
      }
    } catch (e) {
      console.error("Upload error:", e);
      showErrorToast("✕ Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function exportLeads() {
    try {
      setExporting(true);
      const userId = userInfo.employeeId || userInfo.userId;
      const res = await fetch(`${API}/leads/export?employeeId=${userId}`, {
        headers: { Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}` },
      });

      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `leads-${new Date().toISOString().split("T")[0]}.xlsx`;
        a.click();
        URL.revokeObjectURL(url);
        showSuccessToast("✓ Leads exported!");
      }
    } catch (e) {
      console.error("Export error:", e);
      showErrorToast("✕ Export failed");
    } finally {
      setExporting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f7f7f7]">
        <p className="font-bold text-[#666]">Loading...</p>
      </div>
    );
  }

  const statusColors = {
    new: "bg-blue-100 text-blue-700",
    contacted: "bg-purple-100 text-purple-700",
    qualified: "bg-amber-100 text-amber-700",
    negotiation: "bg-orange-100 text-orange-700",
    closed: "bg-green-100 text-green-700",
    lost: "bg-red-100 text-red-700",
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">My Sales Leads</h1>
          <p className="mt-2 text-sm sm:text-base text-gray-600">Create, manage, and track your sales leads with ease</p>
        </div>

        {/* Tabs */}
        <div className="mb-6 grid grid-cols-3 sm:grid-cols-3 gap-2 sm:gap-3">
          <button
            onClick={() => setActiveTab("leads")}
            className={`px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg font-semibold text-sm sm:text-base transition-all duration-200 ${
              activeTab === "leads"
                ? "bg-blue-600 text-white shadow-lg"
                : "bg-white text-gray-700 border border-gray-300 hover:border-gray-400"
            }`}
          >
            <span className="block sm:hidden">Leads</span>
            <span className="hidden sm:block">My Leads ({leads.length})</span>
          </button>
          <button
            onClick={() => setActiveTab("upload")}
            className={`px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg font-semibold text-sm sm:text-base transition-all duration-200 ${
              activeTab === "upload"
                ? "bg-blue-600 text-white shadow-lg"
                : "bg-white text-gray-700 border border-gray-300 hover:border-gray-400"
            }`}
          >
            <span className="block sm:hidden">Upload</span>
            <span className="hidden sm:block">Upload Leads</span>
          </button>
          <button
            onClick={() => setActiveTab("export")}
            className={`px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg font-semibold text-sm sm:text-base transition-all duration-200 ${
              activeTab === "export"
                ? "bg-blue-600 text-white shadow-lg"
                : "bg-white text-gray-700 border border-gray-300 hover:border-gray-400"
            }`}
          >
            <span className="block sm:hidden">Export</span>
            <span className="hidden sm:block">Export Leads</span>
          </button>
        </div>

        {/* My Leads Tab */}
        {activeTab === "leads" && (
          <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
            {/* Lead Form */}
            <div className="rounded-xl bg-white p-6 shadow-md h-fit border border-gray-200">
              <button
                onClick={() => {
                  setShowForm(!showForm);
                  setEditingLead(null);
                  setFormData({
                    leadName: "",
                    companyName: "",
                    contactPerson: "",
                    email: "",
                    phone: "",
                    value: "",
                    status: "new",
                  });
                }}
                className="w-full rounded-lg bg-green-600 px-4 py-2.5 font-semibold text-white hover:bg-green-700 transition-colors duration-200"
              >
                {showForm ? "Close Form" : "Add New Lead"}
              </button>

              {showForm && (
                <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Lead Name *</label>
                    <input
                      type="text"
                      value={formData.leadName}
                      onChange={(e) => setFormData({ ...formData, leadName: e.target.value })}
                      placeholder="Enter lead name"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-200 focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Company</label>
                    <input
                      type="text"
                      value={formData.companyName}
                      onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                      placeholder="Company name"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-200 focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Contact Person</label>
                    <input
                      type="text"
                      value={formData.contactPerson}
                      onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                      placeholder="Contact name"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-200 focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="email@example.com"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-200 focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Phone</label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-200 focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Value</label>
                    <input
                      type="number"
                      value={formData.value}
                      onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                      placeholder="0"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-200 focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-200 focus:outline-none transition-colors"
                    >
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="qualified">Qualified</option>
                      <option value="negotiation">Negotiation</option>
                      <option value="closed">Closed</option>
                      <option value="lost">Lost</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white hover:bg-blue-700 transition-colors duration-200"
                  >
                    {editingLead ? "Update Lead" : "Create Lead"}
                  </button>
                </form>
              )}
            </div>

            {/* Leads List */}
            <div className="rounded-xl bg-white shadow-md border border-gray-200 overflow-hidden">
              <div className="border-b border-gray-200 p-4 sm:p-6 bg-gray-50">
                <h2 className="font-semibold text-gray-900">Your Leads</h2>
              </div>

              {leads.length === 0 ? (
                <div className="p-8 sm:p-12 text-center">
                  <p className="font-semibold text-gray-900">No leads yet</p>
                  <p className="text-sm text-gray-600 mt-1">Create your first lead or upload from Excel</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-200 max-h-96 sm:max-h-full overflow-y-auto">
                  {leads.map((lead) => (
                    <div key={lead._id} className="p-4 sm:p-6 hover:bg-gray-50 transition-colors">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <Avatar3D name={lead.leadName} size="sm" />
                            <div className="min-w-0 flex-1">
                              <h3 className="font-semibold text-gray-900 truncate">{lead.leadName}</h3>
                              <p className="text-xs text-gray-600 truncate">{lead.companyName || "N/A"}</p>
                            </div>
                          </div>
                          <p className="mt-2 text-xs text-gray-600">
                            {lead.contactPerson || "N/A"} • {lead.email || "N/A"}
                          </p>
                          <p className="mt-1 text-xs text-gray-600">Value: ₹{lead.value || "0"}</p>
                          <div className="mt-3 flex gap-2">
                            <button
                              onClick={() => {
                                setEditingLead(lead);
                                setFormData({
                                  leadName: lead.leadName,
                                  companyName: lead.companyName || "",
                                  contactPerson: lead.contactPerson || "",
                                  email: lead.email || "",
                                  phone: lead.phone || "",
                                  value: lead.value || "",
                                  status: lead.status || "new",
                                });
                                setShowForm(true);
                              }}
                              className="rounded-lg bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-200 transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => deleteLead(lead._id)}
                              className="rounded-lg bg-red-100 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-200 transition-colors"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                          statusColors[lead.status] || statusColors.new
                        }`}>
                          {lead.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Upload Leads Tab */}
        {activeTab === "upload" && (
          <div className="rounded-xl bg-white p-6 sm:p-8 shadow-md border border-gray-200">
            <h2 className="mb-6 font-semibold text-gray-900 text-lg">Upload Leads from Excel</h2>
            <div className="rounded-lg border-2 border-dashed border-gray-300 p-8 sm:p-12 text-center hover:border-blue-400 transition-colors">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleUploadExcel}
                disabled={uploading}
                className="hidden"
              />
              <div>
                <div className="text-5xl mb-4 text-blue-600">▲</div>
                <p className="font-semibold text-gray-900 text-lg">
                  {uploading ? "Uploading..." : "Upload Excel or CSV file"}
                </p>
                <p className="mt-2 text-sm text-gray-600">Max 5MB • .xlsx, .xls, or .csv</p>
                <p className="mt-3 text-sm text-gray-500">
                  Format: Lead Name, Company, Contact Person, Email, Phone, Value, Status
                </p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="mt-6 rounded-lg bg-blue-600 px-6 py-2.5 font-semibold text-white hover:bg-blue-700 transition-colors duration-200 disabled:opacity-50"
                >
                  {uploading ? "Uploading..." : "Select File"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Export Leads Tab */}
        {activeTab === "export" && (
          <div className="rounded-xl bg-white p-6 sm:p-8 shadow-md border border-gray-200">
            <h2 className="mb-6 font-semibold text-gray-900 text-lg">Export Leads to Excel</h2>
            <div className="rounded-lg border border-gray-300 p-8 sm:p-12 text-center bg-gray-50">
              <div className="text-5xl mb-4 text-green-600">▼</div>
              <p className="font-semibold text-gray-900 text-lg">Export your leads to Excel</p>
              <p className="mt-2 text-sm text-gray-600">
                Download all your leads in Excel format for backup or sharing
              </p>
              <p className="mt-4 text-sm text-gray-700 font-semibold">Total Leads: <span className="text-blue-600">{leads.length}</span></p>
              <button
                onClick={exportLeads}
                disabled={exporting || leads.length === 0}
                className="mt-6 rounded-lg bg-green-600 px-6 py-2.5 font-semibold text-white hover:bg-green-700 transition-colors duration-200 disabled:opacity-50"
              >
                {exporting ? "Exporting..." : "Export to Excel"}
              </button>
              {leads.length === 0 && (
                <p className="mt-4 text-sm text-red-600 font-semibold">No leads to export</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
