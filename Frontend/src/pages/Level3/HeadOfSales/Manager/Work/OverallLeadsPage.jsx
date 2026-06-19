import { useEffect, useState, useMemo } from "react";
import Avatar3D from "../../../../../components/Shared/UI/Avatar3D";
import { showErrorToast } from "../../../../../components/Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

function formatDate(date) {
  if (!date) return "--";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const statusColors = {
  new: "bg-blue-100 text-blue-700",
  contacted: "bg-purple-100 text-purple-700",
  qualified: "bg-amber-100 text-amber-700",
  negotiation: "bg-orange-100 text-orange-700",
  closed: "bg-green-100 text-green-700",
  lost: "bg-red-100 text-red-700",
};

export default function OverallLeadsPage() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterEmployee, setFilterEmployee] = useState("all");

  useEffect(() => {
    fetchLeads();
  }, []);

  async function fetchLeads() {
    try {
      setLoading(true);
      const res = await fetch(`${API}/leads/overall`, {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
        },
      });
      const data = await res.json();
      setLeads(data.leads || []);
    } catch (e) {
      console.error("Failed to fetch leads:", e);
      showErrorToast("Failed to load leads");
    } finally {
      setLoading(false);
    }
  }

  const employees = useMemo(() => {
    const unique = new Map();
    leads.forEach(lead => {
      if (lead.assignedTo && !unique.has(lead.assignedTo)) {
        unique.set(lead.assignedTo, lead.assignedToName || lead.employeeName || lead.assignedTo);
      }
    });
    return Array.from(unique.entries());
  }, [leads]);

  const filteredLeads = useMemo(() => {
    let result = leads;

    if (filterStatus !== "all") {
      result = result.filter(l => l.status === filterStatus);
    }

    if (filterEmployee !== "all") {
      result = result.filter(l => l.assignedTo === filterEmployee);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(l =>
        l.leadName?.toLowerCase().includes(query) ||
        l.companyName?.toLowerCase().includes(query) ||
        l.contactPerson?.toLowerCase().includes(query) ||
        l.email?.toLowerCase().includes(query)
      );
    }

    return result;
  }, [leads, searchQuery, filterStatus, filterEmployee]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-100">
        <p className="font-semibold text-gray-700">Loading leads...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">All Sales Leads</h1>
          <p className="mt-2 text-sm sm:text-base text-gray-600">
            View and manage all sales leads from your team members
          </p>
        </div>

        {/* Stats */}
        <div className="mb-6 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-lg bg-white p-4 shadow-sm border border-gray-200">
            <p className="text-xs font-semibold text-gray-600 uppercase">Total Leads</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{leads.length}</p>
          </div>
          <div className="rounded-lg bg-white p-4 shadow-sm border border-gray-200">
            <p className="text-xs font-semibold text-gray-600 uppercase">New</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">
              {leads.filter(l => l.status === "new").length}
            </p>
          </div>
          <div className="rounded-lg bg-white p-4 shadow-sm border border-gray-200">
            <p className="text-xs font-semibold text-gray-600 uppercase">Qualified</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">
              {leads.filter(l => l.status === "qualified").length}
            </p>
          </div>
          <div className="rounded-lg bg-white p-4 shadow-sm border border-gray-200">
            <p className="text-xs font-semibold text-gray-600 uppercase">Closed</p>
            <p className="text-2xl font-bold text-green-600 mt-1">
              {leads.filter(l => l.status === "closed").length}
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6 rounded-xl bg-white p-4 sm:p-6 shadow-md border border-gray-200">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Search</label>
              <input
                type="text"
                placeholder="Search by name, company..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-200 focus:outline-none transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Status</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-200 focus:outline-none transition-colors"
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
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Employee</label>
              <select
                value={filterEmployee}
                onChange={(e) => setFilterEmployee(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-200 focus:outline-none transition-colors"
              >
                <option value="all">All Employees</option>
                {employees.map(([empId, empName]) => (
                  <option key={empId} value={empId}>
                    {empName}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Leads Table */}
        <div className="rounded-xl bg-white shadow-md border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-700">Lead Info</th>
                  <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-700">Company</th>
                  <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-700">Contact</th>
                  <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-700">Employee</th>
                  <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-700">Value</th>
                  <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-700">Status</th>
                  <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-700">Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 sm:px-6 py-8 text-center text-gray-600">
                      No leads found
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((lead) => (
                    <tr
                      key={lead._id}
                      className={`hover:bg-gray-50 transition-colors ${
                        lead.isNew ? "bg-yellow-50" : ""
                      }`}
                    >
                      <td className="px-4 sm:px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar3D name={lead.leadName} size="sm" />
                          <div>
                            <p className="font-semibold text-gray-900">{lead.leadName}</p>
                            <p className="text-xs text-gray-600">{formatDate(lead.createdAt)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 sm:px-6 py-4">
                        <p className="text-sm text-gray-700">{lead.companyName || "-"}</p>
                      </td>
                      <td className="px-4 sm:px-6 py-4">
                        <div className="text-sm text-gray-700">
                          <p>{lead.contactPerson || "-"}</p>
                          <p className="text-xs text-gray-600">{lead.email || "-"}</p>
                        </div>
                      </td>
                      <td className="px-4 sm:px-6 py-4">
                        <p className="text-sm text-gray-700">{lead.assignedToName || lead.employeeName || lead.assignedTo || "Unassigned"}</p>
                      </td>
                      <td className="px-4 sm:px-6 py-4">
                        <p className="text-sm font-semibold text-gray-900">₹{lead.value || "0"}</p>
                      </td>
                      <td className="px-4 sm:px-6 py-4">
                        <span
                          className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                            statusColors[lead.status] || statusColors.new
                          }`}
                        >
                          {lead.status}
                        </span>
                      </td>
                      <td className="px-4 sm:px-6 py-4">
                        {lead.targetAmount ? (
                          <div className="text-sm">
                            <p className="font-semibold text-gray-900">₹{Number(lead.targetAmount).toLocaleString("en-IN")}</p>
                            <p className="text-xs text-gray-600">{lead.month || "Current"}</p>
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500">-</p>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer Info */}
        <div className="mt-4 text-sm text-gray-600 text-center">
          Showing {filteredLeads.length} of {leads.length} leads
          {filterEmployee !== "all" && " | Filtered by employee"}
          {filterStatus !== "all" && " | Filtered by status"}
        </div>
      </div>
    </div>
  );
}
