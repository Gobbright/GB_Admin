import { useEffect, useState, useMemo } from "react";
import { showErrorToast, showSuccessToast } from "../../../../components/Shared/UI/Toast";
import AssignLeadModal from "../../../../pages/Lead/LeadAssignment/AssignLeadModal";
import { assignLead } from "../../../../pages/Lead/utils/leadApi";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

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
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

const statusColors = {
  meeting_scheduled: "bg-cyan-100 text-cyan-700",
  followup_pending: "bg-purple-100 text-purple-700",
  proposal_sent: "bg-orange-100 text-orange-700",
  negotiation: "bg-amber-100 text-amber-700",
  converted: "bg-green-100 text-green-700",
  lost: "bg-red-100 text-red-700",
};

export default function AllLeadsView() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [exporting, setExporting] = useState(false);
  const [assigningLead, setAssigningLead] = useState(null);

  useEffect(() => {
    fetchLeads();
  }, []);

  async function fetchLeads() {
    try {
      setLoading(true);
      const res = await fetch(`${API}/leads`, { headers: authHeaders() });
      const data = await res.json();
      setLeads(data.leads || []);
    } catch (error) {
      console.error("Error loading leads:", error);
      showErrorToast("Failed to load leads");
    } finally {
      setLoading(false);
    }
  }

  async function exportToExcel() {
    try {
      setExporting(true);
      const response = await fetch(`${API}/leads/export`, { headers: authHeaders() });
      if (!response.ok) throw new Error("Export failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `all-leads-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showSuccessToast("Leads exported successfully");
    } catch (error) {
      console.error("Export error:", error);
      showErrorToast("Failed to export leads");
    } finally {
      setExporting(false);
    }
  }

  async function handleAssignLead(lead, employeeId, notes) {
    try {
      const result = await assignLead(lead, employeeId, notes);
      if (!result.success) throw new Error(result.message || "Failed to assign lead.");
      showSuccessToast(result.message || "Lead assigned successfully.");
      setAssigningLead(null);
      await fetchLeads();
      return true;
    } catch (error) {
      console.error("Assign lead error:", error);
      showErrorToast(error.message || "Failed to assign lead");
      return false;
    }
  }

  const uniqueStatuses = useMemo(() => {
    const statuses = new Set(leads.map(l => l.status).filter(Boolean));
    return Array.from(statuses).sort();
  }, [leads]);

  const filteredLeads = useMemo(() => {
    let result = leads;

    if (filterStatus !== "all") {
      result = result.filter(l => l.status === filterStatus);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(l =>
        l.leadName?.toLowerCase().includes(q) ||
        l.companyName?.toLowerCase().includes(q) ||
        l.phone?.includes(q)
      );
    }

    return result;
  }, [leads, filterStatus, searchQuery]);

  const employeeLeadCounts = useMemo(() => leads.reduce((counts, lead) => {
    const employeeId = String(lead.assignedTo || "").trim();
    if (!employeeId) return counts;
    return { ...counts, [employeeId]: (counts[employeeId] || 0) + 1 };
  }, {}), [leads]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-100">
        <p className="font-semibold text-gray-700">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 pb-20 md:pb-6">
      <div className="space-y-4 md:space-y-6 p-3 md:p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">All Leads</h1>
          <p className="text-sm md:text-base mt-1 md:mt-2 text-gray-600">Total leads: <span className="font-bold">{leads.length}</span></p>
        </div>

        {/* Filter & Export Bar */}
        <div className="bg-white rounded-lg border border-gray-200 p-3 md:p-4 space-y-3 md:space-y-0 md:flex md:items-center md:justify-between md:gap-4">
          <div className="flex-1 min-w-0 space-y-3 md:space-y-0 md:flex md:gap-3">
            {/* Search */}
            <div className="flex-1">
              <input
                type="text"
                placeholder="Search by name, company, phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-3 md:px-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Status Filter */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 md:px-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Status</option>
              {uniqueStatuses.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          {/* Export Button */}
          <button
            onClick={exportToExcel}
            disabled={exporting || leads.length === 0}
            className="w-full md:w-auto px-4 py-2 text-sm font-semibold bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {exporting ? "Exporting..." : "📊 Export Excel"}
          </button>
        </div>

        {/* Leads Table */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          {filteredLeads.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <p className="text-lg font-medium">No leads found</p>
              <p className="text-sm mt-1">Try adjusting your filters</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-950 text-white">
                  <tr>
                    <th className="px-3 md:px-4 py-3 text-left">Lead Name</th>
                    <th className="px-3 md:px-4 py-3 text-left">Phone</th>
                    <th className="hidden sm:table-cell px-3 md:px-4 py-3 text-left">Company</th>
                    <th className="hidden md:table-cell px-3 md:px-4 py-3 text-left">Assigned To</th>
                    <th className="hidden lg:table-cell px-3 md:px-4 py-3 text-left">Date</th>
                    <th className="px-3 md:px-4 py-3 text-left">Status</th>
                    <th className="px-3 md:px-4 py-3 text-left">Assign Work</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredLeads.map((lead) => (
                    <tr key={lead._id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-3 md:px-4 py-3 font-semibold text-gray-900">{lead.leadName}</td>
                      <td className="px-3 md:px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="text-gray-800">{lead.phone || "-"}</span>
                          {lead.phone && (
                            <a
                              href={`tel:${lead.phone}`}
                              className="flex h-6 w-6 items-center justify-center rounded-full bg-green-100 text-green-700 hover:bg-green-200 transition flex-shrink-0"
                              title="Call"
                            >
                              <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                              </svg>
                            </a>
                          )}
                          {(lead.googleMapUrl || lead.googleMapUrl2) && (
                            <button
                              type="button"
                              onClick={() => window.open(lead.googleMapUrl || lead.googleMapUrl2, "_blank")}
                              className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-blue-700 hover:bg-blue-200 transition flex-shrink-0"
                              title="View Map"
                            >
                              <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5z" />
                              </svg>
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="hidden sm:table-cell px-3 md:px-4 py-3 text-gray-700">{lead.companyName || "-"}</td>
                      <td className="hidden md:table-cell px-3 md:px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-gray-700">{lead.assignedToName || "Unassigned"}</span>
                          {!lead.assignedTo && (
                            <button
                              type="button"
                              className="px-2 py-1 text-xs font-bold bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition"
                              title="Assign"
                            >
                              Assign
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="hidden lg:table-cell px-3 md:px-4 py-3 text-gray-700">{formatDate(lead.leadDate)}</td>
                      <td className="px-3 md:px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[lead.status] || "bg-gray-100 text-gray-800"}`}>
                          {lead.status}
                        </span>
                      </td>
                      <td className="px-3 md:px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setAssigningLead(lead)}
                          className="rounded-lg bg-[#e32028] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#c91d24]"
                        >
                          Assign
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Results Info */}
        <div className="text-sm text-gray-600 text-center md:text-right">
          Showing <span className="font-semibold">{filteredLeads.length}</span> of <span className="font-semibold">{leads.length}</span> leads
        </div>
      </div>
      <AssignLeadModal
        isOpen={Boolean(assigningLead)}
        onClose={() => setAssigningLead(null)}
        lead={assigningLead}
        onAssign={handleAssignLead}
        employeeLeadCounts={employeeLeadCounts}
      />
    </div>
  );
}
