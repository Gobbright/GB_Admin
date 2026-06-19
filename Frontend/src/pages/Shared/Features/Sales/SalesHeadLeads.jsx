import { useEffect, useState, useMemo } from "react";
import Avatar3D from "../../../../components/Shared/UI/Avatar3D";
import FileUploader from "../../../../components/Shared/UI/FileUploader";
import { showSuccessToast, showErrorToast } from "../../../../components/Shared/UI/Toast";
import { downloadAssetUrl } from "../../../../components/Shared/Data/assetUrl";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

function FileIcon({ type }) {
  if (type === "pdf") return <span className="text-red-600">📄</span>;
  if (type === "excel") return <span className="text-green-600">📊</span>;
  return <span>📎</span>;
}

function formatDate(date) {
  if (!date) return "--";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatSize(bytes) {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i];
}

export default function SalesHeadLeads() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLead, setSelectedLead] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  useEffect(() => {
    fetchLeads();
  }, []);

  async function fetchLeads() {
    try {
      setLoading(true);
      const res = await fetch(`${API}/leads`, {
        headers: {
          "x-user-id": localStorage.getItem("employeeId"),
          "x-user-role": localStorage.getItem("role"),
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

  // Filter leads based on search and status
  const filteredLeads = useMemo(() => {
    let result = leads;

    // Filter by status
    if (filterStatus !== "all") {
      result = result.filter(l => l.status === filterStatus);
    }

    // Filter by search query (name, company, contact person)
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(l =>
        l.leadName.toLowerCase().includes(query) ||
        l.companyName?.toLowerCase().includes(query) ||
        l.contactPerson?.toLowerCase().includes(query) ||
        l.email?.toLowerCase().includes(query)
      );
    }

    return result;
  }, [leads, searchQuery, filterStatus]);

  // Refresh selected lead when leads change
  useEffect(() => {
    if (selectedLead) {
      const updated = leads.find(l => l._id === selectedLead._id);
      if (updated) setSelectedLead(updated);
    }
  }, [leads, selectedLead]);

  const statusColors = {
    new: "bg-blue-100 text-blue-700",
    contacted: "bg-purple-100 text-purple-700",
    qualified: "bg-amber-100 text-amber-700",
    negotiation: "bg-orange-100 text-orange-700",
    closed: "bg-green-100 text-green-700",
    lost: "bg-red-100 text-red-700",
  };

  const stats = useMemo(() => ({
    total: leads.length,
    new: leads.filter(l => l.status === "new").length,
    contacted: leads.filter(l => l.status === "contacted").length,
    qualified: leads.filter(l => l.status === "qualified").length,
    closed: leads.filter(l => l.status === "closed").length,
  }), [leads]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f7f7f7]">
        <div className="rounded-lg bg-white p-8 shadow-lg">
          <p className="text-center text-lg font-bold text-[#666]">Loading leads...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f7f7] p-6">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-black text-[#171717]">💼 All Sales Leads</h1>
          <p className="mt-1 text-sm font-semibold text-[#666]">Manage all customer leads and track their progress</p>
        </div>

        {/* Stats */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: "Total", value: stats.total, color: "text-[#171717]" },
            { label: "New", value: stats.new, color: "text-blue-600" },
            { label: "Contacted", value: stats.contacted, color: "text-purple-600" },
            { label: "Qualified", value: stats.qualified, color: "text-amber-600" },
            { label: "Closed", value: stats.closed, color: "text-green-600" },
          ].map(stat => (
            <div key={stat.label} className="rounded-lg border border-[#e8e8e8] bg-white p-4 shadow-sm">
              <p className="text-xs font-black uppercase text-[#777]">{stat.label}</p>
              <p className={`mt-1 text-2xl font-black ${stat.color}`}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Search and Filter */}
        <div className="mb-6 rounded-lg bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="text"
              placeholder="🔍 Search by lead name, company, contact, email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 rounded-lg border border-[#ddd] px-4 py-2 text-sm focus:border-[#e32028] focus:outline-none"
            />
            <div className="flex gap-2">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="rounded-lg border border-[#ddd] px-3 py-2 text-sm focus:border-[#e32028] focus:outline-none"
              >
                <option value="all">All Status</option>
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="qualified">Qualified</option>
                <option value="negotiation">Negotiation</option>
                <option value="closed">Closed</option>
                <option value="lost">Lost</option>
              </select>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex gap-6">
          {/* Leads List */}
          <div className="flex-1 rounded-lg bg-white shadow-sm">
            <div className="border-b border-[#e8e8e8] p-4">
              <p className="font-bold text-[#171717]">📋 Leads ({filteredLeads.length})</p>
            </div>

            {filteredLeads.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-semibold text-[#666]">
                  {searchQuery || filterStatus !== "all" ? "No leads found matching your search" : "No leads yet"}
                </p>
              </div>
            ) : (
              <div className="max-h-[600px] overflow-y-auto divide-y divide-[#e8e8e8]">
                {filteredLeads.map(lead => (
                  <button
                    key={lead._id}
                    onClick={() => setSelectedLead(lead)}
                    className={`w-full p-4 text-left transition hover:bg-[#f9f9f9] ${
                      selectedLead?._id === lead._id ? "bg-blue-50" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Avatar3D name={lead.leadName} size="sm" />
                          <div className="min-w-0 flex-1">
                            <h3 className="truncate font-bold text-[#171717]">{lead.leadName}</h3>
                            <p className="text-xs text-[#777]">{lead.companyName || "N/A"}</p>
                          </div>
                        </div>
                        <p className="mt-2 text-xs text-[#999]">
                          {lead.contactPerson || "N/A"} • {lead.phone || "N/A"}
                        </p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-bold ${
                        statusColors[lead.status] || statusColors.new
                      }`}>
                        {lead.status}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Lead Details */}
          {selectedLead && (
            <div className="w-96 rounded-lg bg-white shadow-sm p-5 border-l-4 border-[#e32028]">
              <h2 className="text-lg font-black text-[#171717]">{selectedLead.leadName}</h2>
              <p className="mt-1 text-xs text-[#999]">ID: {selectedLead.leadId}</p>

              {/* Status Badge */}
              <div className="mt-4">
                <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
                  statusColors[selectedLead.status] || statusColors.new
                }`}>
                  {selectedLead.status.toUpperCase()}
                </span>
              </div>

              {/* Details */}
              <div className="mt-4 space-y-3 border-t pt-4 text-sm">
                <div>
                  <label className="font-bold text-[#666]">Company</label>
                  <p className="text-[#333]">{selectedLead.companyName || "N/A"}</p>
                </div>
                <div>
                  <label className="font-bold text-[#666]">Contact Person</label>
                  <p className="text-[#333]">{selectedLead.contactPerson || "N/A"}</p>
                </div>
                <div>
                  <label className="font-bold text-[#666]">Email</label>
                  <p className="text-[#333]">{selectedLead.email || "N/A"}</p>
                </div>
                <div>
                  <label className="font-bold text-[#666]">Phone</label>
                  <p className="text-[#333]">{selectedLead.phone || "N/A"}</p>
                </div>
                <div>
                  <label className="font-bold text-[#666]">Value</label>
                  <p className="text-[#333]">₹{selectedLead.value || "0"}</p>
                </div>
                <div>
                  <label className="font-bold text-[#666]">Created</label>
                  <p className="text-[#333]">{formatDate(selectedLead.createdAt)}</p>
                </div>
              </div>

              {/* File Upload */}
              <div className="mt-4 border-t pt-4">
                <label className="block font-bold text-[#666] mb-2">📤 Upload Files</label>
                <FileUploader
                  leadId={selectedLead._id}
                  category="lead"
                  onFileUploaded={async () => {
                    const res = await fetch(`${API}/leads/${selectedLead._id}`, {
                      headers: {
                        "x-user-id": localStorage.getItem("employeeId"),
                      },
                    });
                    const data = await res.json();
                    if (data.success) {
                      setSelectedLead(data.lead);
                      setLeads(leads.map(l => l._id === data.lead._id ? data.lead : l));
                    }
                  }}
                />
              </div>

              {/* Files */}
              {selectedLead.files && selectedLead.files.length > 0 && (
                <div className="mt-4 border-t pt-4">
                  <label className="block font-bold text-[#666] mb-2">📁 Files ({selectedLead.files.length})</label>
                  <div className="space-y-2">
                    {selectedLead.files.map((file) => (
                      <div
                        key={file._id}
                        className="flex items-center justify-between rounded-lg bg-[#f9f9f9] p-3 text-xs border border-[#e8e8e8]"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <FileIcon type={file.fileType} />
                          <span className="truncate text-[#333] font-semibold">{file.fileName}</span>
                          <span className="shrink-0 text-[#999]">({formatSize(file.fileSize)})</span>
                        </div>
                        <div className="flex gap-1 ml-2 shrink-0">
                          <a
                            href={downloadAssetUrl(file.fileUrl)}
                            download
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 font-bold"
                            title="Download"
                          >
                            📥
                          </a>
                          <button
                            onClick={async () => {
                              if (!confirm("Delete this file?")) return;
                              try {
                                const res = await fetch(`${API}/uploads/${file._id}`, {
                                  method: "DELETE",
                                  headers: { Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}` },
                                });
                                const data = await res.json();
                                if (data.success) {
                                  showSuccessToast("✓ File deleted!");
                                  setSelectedLead({
                                    ...selectedLead,
                                    files: selectedLead.files.filter(f => f._id !== file._id)
                                  });
                                }
                              } catch (e) {
                                showErrorToast("✕ Failed to delete file");
                              }
                            }}
                            className="text-red-600 hover:text-red-800 font-bold"
                            title="Delete"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
