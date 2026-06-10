import { useEffect, useState, useRef } from "react";
import Avatar3D from "../../Shared/UI/Avatar3D";
import { showSuccessToast, showErrorToast } from "../../Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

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
      const res = await fetch(`${API}/leads?employeeId=${userId}`, {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
        },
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
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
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
    <div className="min-h-screen bg-[#f7f7f7] p-6">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-black text-[#171717]">💼 My Sales Leads</h1>
          <p className="mt-1 text-sm text-[#666]">Create, manage, and track your sales leads</p>
        </div>

        {/* Tabs */}
        <div className="mb-6 flex gap-3">
          <button
            onClick={() => setActiveTab("leads")}
            className={`px-4 py-2 rounded-lg font-bold transition ${
              activeTab === "leads"
                ? "bg-[#e32028] text-white"
                : "bg-white text-[#666] border border-[#e8e8e8]"
            }`}
          >
            📋 My Leads ({leads.length})
          </button>
          <button
            onClick={() => setActiveTab("upload")}
            className={`px-4 py-2 rounded-lg font-bold transition ${
              activeTab === "upload"
                ? "bg-[#e32028] text-white"
                : "bg-white text-[#666] border border-[#e8e8e8]"
            }`}
          >
            📤 Upload Leads
          </button>
          <button
            onClick={() => setActiveTab("export")}
            className={`px-4 py-2 rounded-lg font-bold transition ${
              activeTab === "export"
                ? "bg-[#e32028] text-white"
                : "bg-white text-[#666] border border-[#e8e8e8]"
            }`}
          >
            📥 Export Leads
          </button>
        </div>

        {/* My Leads Tab */}
        {activeTab === "leads" && (
          <div className="grid gap-6 lg:grid-cols-[350px_1fr]">
            {/* Lead Form */}
            <div className="rounded-lg bg-white p-6 shadow-sm h-fit">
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
                className="w-full rounded-lg bg-[#e32028] px-4 py-2 font-bold text-white hover:bg-[#c80811]"
              >
                {showForm ? "✕ Cancel" : "+ New Lead"}
              </button>

              {showForm && (
                <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-[#666] mb-2">Lead Name *</label>
                    <input
                      type="text"
                      value={formData.leadName}
                      onChange={(e) => setFormData({ ...formData, leadName: e.target.value })}
                      placeholder="e.g., John Doe"
                      className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm focus:border-[#e32028] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#666] mb-2">Company</label>
                    <input
                      type="text"
                      value={formData.companyName}
                      onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                      placeholder="Company name"
                      className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm focus:border-[#e32028] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#666] mb-2">Contact Person</label>
                    <input
                      type="text"
                      value={formData.contactPerson}
                      onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                      placeholder="Contact name"
                      className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm focus:border-[#e32028] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#666] mb-2">Email</label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="email@example.com"
                      className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm focus:border-[#e32028] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#666] mb-2">Phone</label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm focus:border-[#e32028] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#666] mb-2">Value</label>
                    <input
                      type="number"
                      value={formData.value}
                      onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                      placeholder="0"
                      className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm focus:border-[#e32028] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#666] mb-2">Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm"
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
                    className="w-full rounded-lg bg-green-600 px-4 py-2 font-bold text-white hover:bg-green-700"
                  >
                    {editingLead ? "Update Lead" : "Create Lead"}
                  </button>
                </form>
              )}
            </div>

            {/* Leads List */}
            <div className="rounded-lg bg-white shadow-sm">
              <div className="border-b border-[#e8e8e8] p-4">
                <h2 className="font-bold text-[#171717]">Your Leads</h2>
              </div>

              {leads.length === 0 ? (
                <div className="p-8 text-center text-[#666]">
                  <p className="font-semibold">No leads yet</p>
                  <p className="text-sm">Create your first lead or upload from Excel</p>
                </div>
              ) : (
                <div className="divide-y divide-[#e8e8e8]">
                  {leads.map((lead) => (
                    <div key={lead._id} className="p-4 hover:bg-[#f9f9f9]">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <Avatar3D name={lead.leadName} size="sm" />
                            <div>
                              <h3 className="font-bold text-[#171717]">{lead.leadName}</h3>
                              <p className="text-xs text-[#999]">{lead.companyName || "N/A"}</p>
                            </div>
                          </div>
                          <p className="mt-2 text-xs text-[#999]">
                            {lead.contactPerson || "N/A"} • {lead.email || "N/A"}
                          </p>
                          <p className="mt-1 text-xs text-[#999]">Value: ₹{lead.value || "0"}</p>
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
                              className="rounded-lg bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700 hover:bg-blue-200"
                            >
                              ✏️ Edit
                            </button>
                            <button
                              onClick={() => deleteLead(lead._id)}
                              className="rounded-lg bg-red-100 px-3 py-1 text-xs font-bold text-red-700 hover:bg-red-200"
                            >
                              🗑️ Delete
                            </button>
                          </div>
                        </div>
                        <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-bold ${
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
          <div className="rounded-lg bg-white p-6 shadow-sm">
            <h2 className="mb-4 font-bold text-[#171717]">📤 Upload Leads from Excel</h2>
            <div className="rounded-lg border-2 border-dashed border-[#ddd] p-8 text-center">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleUploadExcel}
                disabled={uploading}
                className="hidden"
              />
              <div>
                <p className="text-5xl mb-3">📊</p>
                <p className="font-bold text-[#171717]">
                  {uploading ? "Uploading..." : "Upload Excel or CSV file"}
                </p>
                <p className="mt-1 text-xs text-[#666]">Max 5MB • .xlsx, .xls, or .csv</p>
                <p className="mt-3 text-xs text-[#999]">
                  Excel format: Lead Name, Company, Contact Person, Email, Phone, Value, Status
                </p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="mt-4 rounded-lg bg-[#e32028] px-6 py-2 font-bold text-white hover:bg-[#c80811] disabled:opacity-50"
                >
                  {uploading ? "Uploading..." : "Select File"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Export Leads Tab */}
        {activeTab === "export" && (
          <div className="rounded-lg bg-white p-6 shadow-sm">
            <h2 className="mb-4 font-bold text-[#171717]">📥 Export Leads to Excel</h2>
            <div className="rounded-lg border border-[#e8e8e8] p-6 text-center">
              <p className="text-4xl mb-3">📥</p>
              <p className="font-bold text-[#171717]">Export your leads to Excel</p>
              <p className="mt-2 text-sm text-[#666]">
                Download all your leads in Excel format for backup or sharing
              </p>
              <p className="mt-3 text-xs text-[#999]">Total Leads: {leads.length}</p>
              <button
                onClick={exportLeads}
                disabled={exporting || leads.length === 0}
                className="mt-4 rounded-lg bg-green-600 px-6 py-2 font-bold text-white hover:bg-green-700 disabled:opacity-50"
              >
                {exporting ? "Exporting..." : "Export to Excel"}
              </button>
              {leads.length === 0 && (
                <p className="mt-3 text-xs text-[#e32028]">No leads to export</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
