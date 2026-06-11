import { useEffect, useState, useMemo } from "react";
import Avatar3D from "../../../Shared/UI/Avatar3D";
import { showErrorToast, showSuccessToast } from "../../../Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";
const SALES_EMPLOYEES = [
  { id: "GB2026001", name: "Thanga Durai" },
  { id: "GB2026002", name: "Vignesh" },
];

function authHeaders(extra = {}) {
  let user = {};
  try {
    user = JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    user = {};
  }
  return {
    ...extra,
    "x-user-id": user.employeeId || user.userId || sessionStorage.getItem("gb_employee_id") || "",
    "x-user-role": sessionStorage.getItem("gb_role") || "",
    "x-admin-type": user.adminType || "",
    "x-department": user.department || "",
    "x-user-name": user.name || "",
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

function exportToExcel(leads, fileName = "leads.xlsx") {
  const headers = ["Lead ID", "Lead Name", "Company", "Contact Person", "Email", "Phone", "Status", "Work Status", "Employee", "Value"];
  const rows = leads.map(lead => [
    lead.leadId || "",
    lead.leadName || "",
    lead.companyName || "",
    lead.contactPerson || "",
    lead.email || "",
    lead.phone || "",
    lead.status || "",
    lead.workStatus || "",
    lead.assignedToName || lead.employeeName || lead.assignedTo || "",
    lead.value || "",
  ]);

  let csvContent = headers.join(",") + "\n";
  rows.forEach(row => {
    csvContent += row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(",") + "\n";
  });

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", fileName);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

const statusColors = {
  new: "bg-blue-100 text-blue-700",
  contacted: "bg-purple-100 text-purple-700",
  qualified: "bg-amber-100 text-amber-700",
  negotiation: "bg-orange-100 text-orange-700",
  closed: "bg-green-100 text-green-700",
  lost: "bg-red-100 text-red-700",
};

const workStatusColors = {
  assigned: "bg-blue-100 text-blue-700",
  in_process: "bg-purple-100 text-purple-700",
  pending: "bg-amber-100 text-amber-700",
  completed: "bg-green-100 text-green-700",
};

export default function Assign({ view = "assign" }) {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterEmployee, setFilterEmployee] = useState("all");
  const [filterWorkStatus, setFilterWorkStatus] = useState("all");
  const [selectedLeads, setSelectedLeads] = useState(new Set());
  const [assignToEmployee, setAssignToEmployee] = useState("");
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    fetchLeads();
  }, []);

  async function fetchLeads() {
    try {
      setLoading(true);
      const res = await fetch(`${API}/leads`, {
        headers: authHeaders(),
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

    if (filterEmployee !== "all") {
      result = result.filter(l => l.assignedTo === filterEmployee);
    }

    if (filterWorkStatus !== "all") {
      result = result.filter(l => l.workStatus === filterWorkStatus);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(l =>
        l.leadName?.toLowerCase().includes(query) ||
        l.companyName?.toLowerCase().includes(query) ||
        l.contactPerson?.toLowerCase().includes(query)
      );
    }

    return result;
  }, [leads, searchQuery, filterEmployee, filterWorkStatus]);

  async function handleAssignWork() {
    if (selectedLeads.size === 0 || !assignToEmployee) {
      showErrorToast("Select leads and employee");
      return;
    }

    try {
      setAssigning(true);
      const leadIds = Array.from(selectedLeads);
      const res = await fetch(`${API}/leads/assign`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ leadIds, assignedTo: assignToEmployee }),
      });
      const data = await res.json();
      if (data.success) {
        showSuccessToast("Leads assigned successfully");
        const updatedMap = new Map((data.leads || []).map((lead) => [lead._id, lead]));
        setLeads((current) => current.map((lead) => updatedMap.get(lead._id) || lead));
        setSelectedLeads(new Set());
        setAssignToEmployee("");
      } else {
        showErrorToast(data.message || "Failed to assign leads");
      }
    } catch (e) {
      showErrorToast("Error assigning leads");
    } finally {
      setAssigning(false);
    }
  }

  const stats = useMemo(() => {
    return {
      total: leads.length,
      assigned: leads.filter(l => l.assignedTo).length,
      unassigned: leads.filter(l => !l.assignedTo).length,
      inProcess: leads.filter(l => l.workStatus === "in_process").length,
      completed: leads.filter(l => l.workStatus === "completed").length,
    };
  }, [leads]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-100">
        <p className="font-semibold text-gray-700">Loading...</p>
      </div>
    );
  }

  // Determine page title and description based on view
  const pageConfig = {
    assign: { title: "Leads & Clients", desc: "View and manage all leads and clients" },
    "assign-work": { title: "Assign Work", desc: "Bulk assign unassigned leads to employees" },
    "process-work": { title: "Process Work", desc: "View leads in process" },
    "pending-work": { title: "Pending Work", desc: "View pending work items" },
    "completed-work": { title: "Completed Work", desc: "View completed and closed work" },
  };

  const config = pageConfig[view] || pageConfig.assign;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-950">{config.title}</h1>
        <p className="mt-1 text-sm text-gray-600">{config.desc}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="rounded-lg bg-white p-4 border border-gray-200">
          <p className="text-xs font-semibold text-gray-600 uppercase">Total Leads</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{stats.total}</p>
        </div>
        <div className="rounded-lg bg-white p-4 border border-gray-200">
          <p className="text-xs font-semibold text-blue-600 uppercase">Assigned</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">{stats.assigned}</p>
        </div>
        <div className="rounded-lg bg-white p-4 border border-gray-200">
          <p className="text-xs font-semibold text-gray-600 uppercase">Unassigned</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{stats.unassigned}</p>
        </div>
        <div className="rounded-lg bg-white p-4 border border-gray-200">
          <p className="text-xs font-semibold text-purple-600 uppercase">In Process</p>
          <p className="text-2xl font-bold text-purple-600 mt-1">{stats.inProcess}</p>
        </div>
        <div className="rounded-lg bg-white p-4 border border-gray-200">
          <p className="text-xs font-semibold text-green-600 uppercase">Completed</p>
          <p className="text-2xl font-bold text-green-600 mt-1">{stats.completed}</p>
        </div>
      </div>

      {/* Leads & Clients Tab */}
      {view === "assign" && (
        <div className="space-y-4">
          {/* Action Buttons */}
          <div className="flex gap-2 flex-wrap">
            <button className="rounded-lg bg-green-600 text-white px-4 py-2 font-semibold text-sm hover:bg-green-700 transition-colors">
              + New Lead
            </button>
            <button className="rounded-lg bg-blue-600 text-white px-4 py-2 font-semibold text-sm hover:bg-blue-700 transition-colors">
              📥 Import
            </button>
            <button
              onClick={() => exportToExcel(filteredLeads || leads, "leads.xlsx")}
              className="rounded-lg bg-indigo-600 text-white px-4 py-2 font-semibold text-sm hover:bg-indigo-700 transition-colors"
            >
              📊 Export
            </button>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              <input
                type="text"
                placeholder="Search by name, company, contact..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-200"
              />
              <select
                value={filterEmployee}
                onChange={(e) => setFilterEmployee(e.target.value)}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500"
              >
                <option value="all">All Employees</option>
                {employees.map(([empId, empName]) => (
                  <option key={empId} value={empId}>{empName}</option>
                ))}
              </select>
              <select
                value={filterWorkStatus}
                onChange={(e) => setFilterWorkStatus(e.target.value)}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500"
              >
                <option value="all">All Work Status</option>
                <option value="assigned">Assigned</option>
                <option value="in_process">In Process</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Lead</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Company</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Contact</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Employee</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Work Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredLeads.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-gray-600">
                        No leads found
                      </td>
                    </tr>
                  ) : (
                    filteredLeads.map((lead) => (
                      <tr key={lead._id} className="hover:bg-gray-50">
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <Avatar3D name={lead.leadName} size="sm" />
                            <p className="font-semibold text-gray-900">{lead.leadName}</p>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-sm text-gray-700">{lead.companyName || "-"}</p>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-sm">
                            <p className="text-gray-700">{lead.contactPerson || "-"}</p>
                            <p className="text-xs text-gray-600">{lead.email || "-"}</p>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-sm text-gray-700">{lead.assignedToName || lead.employeeName || "Unassigned"}</p>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusColors[lead.status] || statusColors.new}`}>
                            {lead.status}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${workStatusColors[lead.workStatus] || "bg-gray-100 text-gray-700"}`}>
                            {lead.workStatus || "unassigned"}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Assign Work Tab */}
      {view === "assign-work" && (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              <select
                value={assignToEmployee}
                onChange={(e) => setAssignToEmployee(e.target.value)}
                className="rounded-lg border border-blue-300 px-3 py-2 text-sm"
              >
                <option value="">Select Employee</option>
                {SALES_EMPLOYEES.map((emp) => (
                  <option key={emp.id} value={emp.id}>{emp.name}</option>
                ))}
              </select>
              <button
                onClick={handleAssignWork}
                disabled={selectedLeads.size === 0 || !assignToEmployee || assigning}
                className="rounded-lg bg-blue-600 text-white px-4 py-2 font-semibold text-sm hover:bg-blue-700 disabled:opacity-50"
              >
                {assigning ? "Assigning..." : `Assign (${selectedLeads.size})`}
              </button>
              <button
                onClick={() => exportToExcel(leads, "assign-work-leads.xlsx")}
                className="rounded-lg bg-indigo-600 text-white px-4 py-2 font-semibold text-sm hover:bg-indigo-700 transition-colors"
              >
                📊 Export
              </button>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="border-b border-gray-200 px-4 py-3">
              <h3 className="font-semibold text-gray-900">Leads for Assignment</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left">
                      <input
                        type="checkbox"
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedLeads(new Set(filteredLeads.map(l => l._id)));
                          } else {
                            setSelectedLeads(new Set());
                          }
                        }}
                        className="h-4 w-4"
                      />
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Lead</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Company</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Contact</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Current Employee</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {leads.map((lead) => (
                    <tr key={lead._id} className={selectedLeads.has(lead._id) ? "bg-blue-50" : "hover:bg-gray-50"}>
                      <td className="px-4 py-4">
                        <input
                          type="checkbox"
                          checked={selectedLeads.has(lead._id)}
                          onChange={() => {
                            const newSet = new Set(selectedLeads);
                            if (newSet.has(lead._id)) {
                              newSet.delete(lead._id);
                            } else {
                              newSet.add(lead._id);
                            }
                            setSelectedLeads(newSet);
                          }}
                          className="h-4 w-4"
                        />
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-semibold text-gray-900">{lead.leadName}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-sm text-gray-700">{lead.companyName || "-"}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-sm text-gray-700">{lead.contactPerson || "-"}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-sm text-gray-700">{lead.assignedToName || lead.employeeName || "Unassigned"}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Process Work Tab */}
      {view === "process-work" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => exportToExcel(leads.filter(l => l.workStatus === "in_process"), "process-work-leads.xlsx")}
              className="rounded-lg bg-indigo-600 text-white px-4 py-2 font-semibold text-sm hover:bg-indigo-700 transition-colors"
            >
              📊 Export
            </button>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="border-b border-gray-200 px-4 py-3">
            <h3 className="font-semibold text-gray-900">In Process Work</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Lead</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Employee</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Work Status</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Lead Status</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {leads.filter(l => l.workStatus === "in_process").map((lead) => (
                  <tr key={lead._id} className="hover:bg-gray-50">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-gray-900">{lead.leadName}</p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-sm text-gray-700">{lead.assignedToName || lead.employeeName || "-"}</p>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${workStatusColors[lead.workStatus]}`}>
                        {lead.workStatus}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusColors[lead.status]}`}>
                        {lead.status}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-sm text-gray-700">{formatDate(lead.updatedAt || lead.createdAt)}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      )}

      {/* Pending Work Tab */}
      {view === "pending-work" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => exportToExcel(leads.filter(l => l.workStatus === "pending"), "pending-work-leads.xlsx")}
              className="rounded-lg bg-indigo-600 text-white px-4 py-2 font-semibold text-sm hover:bg-indigo-700 transition-colors"
            >
              📊 Export
            </button>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="border-b border-gray-200 px-4 py-3">
            <h3 className="font-semibold text-gray-900">Pending Work</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Lead</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Employee</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Work Status</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Lead Status</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {leads.filter(l => l.workStatus === "pending").map((lead) => (
                  <tr key={lead._id} className="hover:bg-gray-50">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-gray-900">{lead.leadName}</p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-sm text-gray-700">{lead.assignedToName || lead.employeeName || "-"}</p>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${workStatusColors[lead.workStatus]}`}>
                        {lead.workStatus}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusColors[lead.status]}`}>
                        {lead.status}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-sm text-gray-700">{formatDate(lead.updatedAt || lead.createdAt)}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      )}

      {/* Completed Work Tab */}
      {view === "completed-work" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => exportToExcel(leads.filter(l => l.workStatus === "completed" || l.status === "closed"), "completed-work-leads.xlsx")}
              className="rounded-lg bg-indigo-600 text-white px-4 py-2 font-semibold text-sm hover:bg-indigo-700 transition-colors"
            >
              📊 Export
            </button>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="border-b border-gray-200 px-4 py-3">
            <h3 className="font-semibold text-gray-900">Completed Work</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Lead</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Employee</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Company</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Completed Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {leads.filter(l => l.workStatus === "completed" || l.status === "closed").map((lead) => (
                  <tr key={lead._id} className="hover:bg-gray-50">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-gray-900">{lead.leadName}</p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-sm text-gray-700">{lead.assignedToName || lead.employeeName || "-"}</p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-sm text-gray-700">{lead.companyName || "-"}</p>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusColors[lead.status]}`}>
                        {lead.status}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-sm text-gray-700">{formatDate(lead.updatedAt || lead.createdAt)}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
