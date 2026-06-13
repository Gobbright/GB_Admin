import { useEffect, useState, useMemo } from "react";
import Avatar3D from "../../../Shared/UI/Avatar3D";
import { showErrorToast, showSuccessToast } from "../../../Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";
const DEFAULT_SALES_EMPLOYEES = [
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

function dateKey(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-CA");
}

function startOfWeek(date = new Date()) {
  const copy = new Date(date);
  const day = copy.getDay() || 7;
  copy.setHours(0, 0, 0, 0);
  copy.setDate(copy.getDate() - day + 1);
  return copy;
}

function reportDateValue(lead) {
  return lead.lastFollowUpAt || lead.completedAt || lead.assignedAt || lead.updatedAt || lead.createdAt || lead.leadDate;
}

function isCurrentWeek(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  const start = startOfWeek();
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  return date >= start && date < end;
}

function isCurrentMonth(value) {
  const date = new Date(value);
  const now = new Date();
  return !Number.isNaN(date.getTime()) && date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
}

function uniqueLeads(leads) {
  return [...new Map(leads.map((lead) => [lead._id, lead])).values()];
}

function SalesReportBlock({ title, description, leads }) {
  return (
    <section className="animate-fade-up rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="font-black text-gray-950">{title}</h3>
          <p className="mt-1 text-sm font-semibold text-gray-600">{description}</p>
        </div>
        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-black text-gray-700">{leads.length} records</span>
      </div>
      {leads.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-8 text-center text-sm font-semibold text-gray-500">No {title.toLowerCase()} data found.</div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {leads.map((lead) => (
            <article key={`${title}-${lead._id}`} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-black text-gray-950">{lead.leadName || "-"}</p>
                  <p className="mt-1 text-xs font-semibold text-gray-500">{lead.assignedToName || lead.assignedTo || "Unassigned"} | {lead.phone || "-"}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-black ${workStatusColors[lead.workStatus] || "bg-gray-100 text-gray-700"}`}>
                  {lead.workStatus || lead.status || "-"}
                </span>
              </div>
              <p className="mt-2 text-sm font-semibold text-gray-700">{lead.lastFollowUpNote || lead.meetingNotes || lead.requirementDetails || "No note added."}</p>
              <p className="mt-2 text-xs font-bold text-gray-500">Date: {formatDate(reportDateValue(lead))}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

async function exportToExcelAPI(leads, fileName = "leads.xlsx") {
  try {
    const response = await fetch(`${API}/leads/export`, {
      method: "POST",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ ids: leads.map((lead) => lead._id), filename: fileName }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || "Excel export failed.");
    }
    const blob = await response.blob();
    if (blob.size === 0) throw new Error("Generated file is empty");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName.replace(/\.csv$/i, ".xlsx");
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

async function exportToPdfAPI(leads, title = "Sales Leads") {
  try {
    const response = await fetch(`${API}/leads/export-pdf`, {
      method: "GET",
      headers: authHeaders(),
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || "PDF export failed");
    }
    const contentType = response.headers.get("content-type");
    if (!contentType || !contentType.includes("application/pdf")) {
      throw new Error("Invalid response format - expected PDF file");
    }
    const blob = await response.blob();
    if (blob.size === 0) throw new Error("Generated PDF is empty");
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

const workStatusColors = {
  assigned: "bg-blue-100 text-blue-700",
  in_process: "bg-purple-100 text-purple-700",
  follow_up: "bg-violet-100 text-violet-700",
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
  const [exporting, setExporting] = useState(false);
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);
  const [salesEmployees, setSalesEmployees] = useState(DEFAULT_SALES_EMPLOYEES);
  const [activeReportView, setActiveReportView] = useState("daily");

  useEffect(() => {
    fetchLeads();
  }, []);

  async function fetchLeads() {
    try {
      setLoading(true);
      const [res, employeesRes] = await Promise.all([
        fetch(`${API}/leads`, { headers: authHeaders() }),
        fetch(`${API}/leads/assignees/list`, { headers: authHeaders() }),
      ]);
      const [data, employeesData] = await Promise.all([res.json(), employeesRes.json()]);
      setLeads(data.leads || []);
      if (employeesData.success && employeesData.employees?.length) setSalesEmployees(employeesData.employees);
    } catch (e) {
      console.error("Failed to fetch leads:", e);
      showErrorToast("Failed to load leads");
    } finally {
      setLoading(false);
    }
  }

  async function handleExportToExcel() {
    try {
      setExporting(true);
      const response = await fetch(`${API}/leads/export`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ ids: leads.map((lead) => lead._id), filename: "leads.xlsx" }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Excel export failed");
      }
      const blob = await response.blob();
      if (blob.size === 0) throw new Error("Generated file is empty");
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

  async function handleExportToPDF() {
    try {
      setExporting(true);
      const response = await fetch(`${API}/leads/export-pdf`, { headers: authHeaders() });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "PDF export failed");
      }
      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/pdf")) {
        throw new Error("Invalid response format");
      }
      const blob = await response.blob();
      if (blob.size === 0) throw new Error("Generated PDF is empty");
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

  const assignableLeads = useMemo(
    () => leads.filter((lead) => !lead.assignedTo && lead.workStatus !== "assigned"),
    [leads]
  );

  const assignedWork = useMemo(
    () => leads.filter((lead) => lead.workStatus === "assigned"),
    [leads]
  );
  const todayKey = dateKey(new Date());
  const pendingReportWork = useMemo(
    () => leads.filter((lead) => lead.workStatus === "pending" && lead.status !== "lost" && lead.status !== "closed"),
    [leads]
  );
  const todayUpdatedWork = useMemo(
    () => leads.filter((lead) => dateKey(lead.lastFollowUpAt || lead.completedAt || lead.updatedAt) === todayKey && lead.workStatus !== "assigned"),
    [leads, todayKey]
  );
  const dailyReportLeads = useMemo(
    () => uniqueLeads([...todayUpdatedWork, ...assignedWork, ...pendingReportWork]),
    [todayUpdatedWork, assignedWork, pendingReportWork]
  );
  const weeklyReportLeads = useMemo(
    () => uniqueLeads([...leads.filter((lead) => isCurrentWeek(reportDateValue(lead))), ...assignedWork, ...pendingReportWork]),
    [leads, assignedWork, pendingReportWork]
  );
  const monthlyReportLeads = useMemo(
    () => uniqueLeads([...leads.filter((lead) => isCurrentMonth(reportDateValue(lead))), ...assignedWork, ...pendingReportWork]),
    [leads, assignedWork, pendingReportWork]
  );
  const reportViews = useMemo(() => [
    {
      key: "daily",
      label: "Daily Report",
      description: "Today's employee updates, assigned leads and pending work.",
      leads: dailyReportLeads,
    },
    {
      key: "weekly",
      label: "Weekly Report",
      description: "This week's employee updates, assigned leads and pending work.",
      leads: weeklyReportLeads,
    },
    {
      key: "monthly",
      label: "Monthly Report",
      description: "This month's employee updates, assigned leads and pending work.",
      leads: monthlyReportLeads,
    },
  ], [dailyReportLeads, weeklyReportLeads, monthlyReportLeads]);
  const activeReport = reportViews.find((item) => item.key === activeReportView) || reportViews[0];

  async function handleAssignWork() {
    const assignableIds = new Set(assignableLeads.map((lead) => lead._id));
    const leadIds = Array.from(selectedLeads).filter((id) => assignableIds.has(id));

    if (leadIds.length === 0 || !assignToEmployee) {
      showErrorToast("Select leads and employee");
      return;
    }

    try {
      setAssigning(true);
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

        // Create notifications for each assigned lead
        const assignedLeads = leadIds.map(id => data.leads?.find(l => l._id === id)).filter(Boolean);
        const assignedEmployee = salesEmployees.find(e => e.id === assignToEmployee);

        assignedLeads.forEach(lead => {
          fetch(`${API}/notifications`, {
            method: "POST",
            headers: authHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify({
              executive: assignedEmployee?.name || "Employee",
              title: "New Work Assigned 🎯",
              message: `${lead.leadName || "New client"} assigned to you`,
              clientName: lead.leadName || "",
              areaLocality: lead.city || lead.areaLocality || "",
              visitId: lead._id || "",
              type: "work_assigned",
            }),
          }).catch(err => console.error("Failed to create notification:", err));
        });

        setSelectedLeads(new Set());
        setAssignToEmployee("");
        window.dispatchEvent(new Event("gb-sales-work-updated"));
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
    "assigned-work": { title: "Assigned Work", desc: "View work assigned to sales employees" },
    "process-work": { title: "Progress", desc: "View leads currently in progress" },
    "follow-up": { title: "Follow-up", desc: "View Follow-up 1 to Follow-up 3 history" },
    "pending-work": { title: "Pending Work", desc: "View pending work items" },
    "completed-work": { title: "Completed Work", desc: "View completed and closed work" },
    reports: { title: "Sales Reports", desc: "Daily, weekly and monthly sales work reports" },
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
            <div className="relative">
              <button
                type="button"
                onClick={() => setExportDropdownOpen(!exportDropdownOpen)}
                disabled={exporting || leads.length === 0}
                className="rounded-lg bg-[#19864a] px-4 py-2 text-sm font-bold text-white hover:bg-[#12693a] disabled:opacity-50 flex items-center gap-2"
              >
                {exporting ? "Exporting..." : "📊 Export"}
                <span className="text-xs">▼</span>
              </button>
              {exportDropdownOpen && !exporting && leads.length > 0 && (
                <div className="absolute right-0 mt-1 w-48 rounded-md border border-[#ddd] bg-white shadow-lg z-10">
                  <button
                    type="button"
                    onClick={handleExportToExcel}
                    className="w-full px-4 py-3 text-left text-sm font-bold text-[#171717] hover:bg-[#f2f2f2] border-b border-[#eee] flex items-center gap-2"
                  >
                    📑 Export to Excel
                  </button>
                  <button
                    type="button"
                    onClick={handleExportToPDF}
                    className="w-full px-4 py-3 text-left text-sm font-bold text-[#171717] hover:bg-[#f2f2f2] flex items-center gap-2"
                  >
                    📄 Export to PDF
                  </button>
                </div>
              )}
            </div>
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
          {/* Employee Workload Distribution */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {salesEmployees.map((emp) => {
              const empWorkCount = leads.filter(l => l.assignedTo === emp.id && l.workStatus === "assigned").length;
              const empTotalCount = leads.filter(l => l.assignedTo === emp.id).length;
              return (
                <div key={emp.id} className="bg-white border border-gray-200 rounded-lg p-4">
                  <p className="text-sm font-bold text-gray-900">{emp.name}</p>
                  <div className="mt-2 space-y-1">
                    <p className="text-xs text-gray-600">Work Assigned: <span className="font-bold text-blue-700">{empWorkCount}</span></p>
                    <p className="text-xs text-gray-600">Total Leads: <span className="font-bold text-gray-900">{empTotalCount}</span></p>
                    <div className="mt-2 w-full bg-gray-200 rounded-full h-1.5">
                      <div
                        className="bg-blue-600 h-1.5 rounded-full"
                        style={{ width: empTotalCount > 0 ? `${(empWorkCount / empTotalCount) * 100}%` : "0%" }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              <select
                value={assignToEmployee}
                onChange={(e) => setAssignToEmployee(e.target.value)}
                className="rounded-lg border border-blue-300 px-3 py-2 text-sm"
              >
                <option value="">Select Employee</option>
                {salesEmployees.map((emp) => {
                  const workCount = leads.filter(l => l.assignedTo === emp.id && l.workStatus === "assigned").length;
                  return (
                    <option key={emp.id} value={emp.id}>{emp.name} ({workCount} assigned)</option>
                  );
                })}
              </select>
              <button
                onClick={handleAssignWork}
                disabled={selectedLeads.size === 0 || !assignToEmployee || assigning}
                className="rounded-lg bg-blue-600 text-white px-4 py-2 font-semibold text-sm hover:bg-blue-700 disabled:opacity-50"
              >
                {assigning ? "Assigning..." : `Assign (${selectedLeads.size})`}
              </button>
              <button
                onClick={() => exportToExcel(assignableLeads, "assign-work-leads.xlsx")}
                className="rounded-lg bg-indigo-600 text-white px-4 py-2 font-semibold text-sm hover:bg-indigo-700 transition-colors"
              >
                Excel Download
              </button>
              <button
                onClick={() => exportToPdf(assignableLeads, "Assign Work Leads")}
                className="rounded-lg bg-red-600 text-white px-4 py-2 font-semibold text-sm hover:bg-red-700 transition-colors"
              >
                PDF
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
                        checked={assignableLeads.length > 0 && selectedLeads.size === assignableLeads.length}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedLeads(new Set(assignableLeads.map(l => l._id)));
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
                  {assignableLeads.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-gray-600">
                        No unassigned leads found.
                      </td>
                    </tr>
                  ) : (
                    assignableLeads.map((lead) => (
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
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-4 py-3">
              <div>
                <h3 className="font-semibold text-gray-900">Assigned Work</h3>
                <p className="mt-1 text-sm text-gray-600">Assigned leads will show here after assigning work.</p>
              </div>
              <button
                onClick={() => exportToExcel(assignedWork, "assigned-work-leads.xlsx")}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
              >
                Excel Download
              </button>
              <button
                onClick={() => exportToPdf(assignedWork, "Assigned Work")}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700"
              >
                PDF
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Lead</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Employee</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Company</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Contact</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Assigned Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {assignedWork.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-gray-600">No assigned work found.</td>
                    </tr>
                  ) : assignedWork.map((lead) => (
                    <tr key={lead._id} className="hover:bg-gray-50">
                      <td className="px-4 py-4">
                        <p className="font-semibold text-gray-900">{lead.leadName}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-sm text-gray-700">{lead.assignedToName || lead.employeeName || lead.assignedTo || "-"}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-sm text-gray-700">{lead.companyName || "-"}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-sm text-gray-700">{lead.phone || lead.contactPerson || "-"}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-sm text-gray-700">{formatDate(lead.assignedAt || lead.updatedAt || lead.createdAt)}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Assigned Work Tab */}
      {view === "assigned-work" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-100 bg-blue-50 p-4">
            <div>
              <h3 className="font-semibold text-gray-900">Assigned Leads</h3>
              <p className="mt-1 text-sm text-gray-600">These leads are assigned and waiting for employee action.</p>
            </div>
            <button
              onClick={() => exportToExcel(leads.filter(l => l.workStatus === "assigned"), "assigned-work-leads.xlsx")}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              Excel Download
            </button>
            <button
              onClick={() => exportToPdf(leads.filter(l => l.workStatus === "assigned"), "Assigned Work")}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700"
            >
              PDF
            </button>
          </div>

          <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Lead</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Employee</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Company</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Contact</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Assigned Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {leads.filter(l => l.workStatus === "assigned").length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-gray-600">No assigned work found.</td>
                    </tr>
                  ) : leads.filter(l => l.workStatus === "assigned").map((lead) => (
                    <tr key={lead._id} className="hover:bg-gray-50">
                      <td className="px-4 py-4">
                        <p className="font-semibold text-gray-900">{lead.leadName}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-sm text-gray-700">{lead.assignedToName || lead.employeeName || lead.assignedTo || "-"}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-sm text-gray-700">{lead.companyName || "-"}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-sm text-gray-700">{lead.phone || lead.contactPerson || "-"}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-sm text-gray-700">{formatDate(lead.assignedAt || lead.updatedAt || lead.createdAt)}</p>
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
          <div className="flex justify-end gap-2">
            <button
              onClick={() => exportToExcel(leads.filter(l => l.workStatus === "in_process"), "process-work-leads.xlsx")}
              className="rounded-lg bg-indigo-600 text-white px-4 py-2 font-semibold text-sm hover:bg-indigo-700 transition-colors"
            >
              Excel Download
            </button>
            <button
              onClick={() => exportToPdf(leads.filter(l => l.workStatus === "in_process"), "Process Work")}
              className="rounded-lg bg-red-600 text-white px-4 py-2 font-semibold text-sm hover:bg-red-700 transition-colors"
            >
              PDF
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

      {view === "follow-up" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-lg border border-violet-100 bg-violet-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-semibold text-gray-900">Follow-up Work</h3>
              <p className="mt-1 text-sm text-gray-600">Employee follow-up stages 1 to 5 are stored with note, date and user history.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => exportToExcel(leads.filter((lead) => lead.workStatus === "follow_up"), "follow-up-work.xlsx")} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">
                Excel Download
              </button>
              <button onClick={() => exportToPdf(leads.filter((lead) => lead.workStatus === "follow_up"), "Follow-up Work")} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white">
                PDF
              </button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {leads.filter((lead) => lead.workStatus === "follow_up").map((lead) => (
              <article key={lead._id} className="animate-scale-in rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-gray-950">{lead.leadName}</p>
                    <p className="mt-1 text-xs text-gray-500">{lead.leadId || "-"} | {lead.assignedToName || lead.assignedTo || "Unassigned"}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-violet-100 px-3 py-1 text-xs font-black text-violet-700">
                    Follow-up {lead.followUpStage || 1}/5
                  </span>
                </div>
                <p className="mt-3 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">{lead.lastFollowUpNote || "No follow-up note"}</p>
                <p className="mt-2 text-xs font-semibold text-gray-500">Next: {formatDate(lead.nextMeetingDate)} | Updated: {formatDate(lead.lastFollowUpAt || lead.updatedAt)}</p>
                {lead.followUps?.length ? (
                  <div className="mt-4 space-y-2">
                    <p className="text-xs font-black uppercase tracking-wide text-gray-500">Follow-up History</p>
                    {lead.followUps.map((entry, index) => (
                      <div key={`${entry.stage}-${entry.updatedAt || index}`} className="rounded-lg border border-violet-100 bg-violet-50 px-3 py-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded bg-white px-2 py-1 text-xs font-black text-violet-700">Follow Up {entry.stage}</span>
                          <span className="text-xs font-semibold text-gray-500">{formatDate(entry.nextDate || entry.updatedAt)}</span>
                        </div>
                        <p className="mt-2 text-sm font-semibold text-gray-700">{entry.note || "No note added."}</p>
                      </div>
                    ))}
                  </div>
                ) : null}
              </article>
            ))}
          </div>
          {leads.every((lead) => lead.workStatus !== "follow_up") ? (
            <div className="rounded-lg border border-dashed border-gray-300 bg-white p-10 text-center text-sm font-semibold text-gray-500">No follow-up work found.</div>
          ) : null}
        </div>
      )}

      {/* Pending Work Tab */}
      {view === "pending-work" && (
        <div className="space-y-4">
          <div className="flex justify-end gap-2">
            <button
              onClick={() => exportToExcel(leads.filter(l => l.workStatus === "pending"), "pending-work-leads.xlsx")}
              className="rounded-lg bg-indigo-600 text-white px-4 py-2 font-semibold text-sm hover:bg-indigo-700 transition-colors"
            >
              Excel Download
            </button>
            <button
              onClick={() => exportToPdf(leads.filter(l => l.workStatus === "pending"), "Pending Work")}
              className="rounded-lg bg-red-600 text-white px-4 py-2 font-semibold text-sm hover:bg-red-700 transition-colors"
            >
              PDF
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
          <div className="flex justify-end gap-2">
            <button
              onClick={() => exportToExcel(leads.filter(l => l.workStatus === "completed" || l.status === "closed"), "completed-work-leads.xlsx")}
              className="rounded-lg bg-indigo-600 text-white px-4 py-2 font-semibold text-sm hover:bg-indigo-700 transition-colors"
            >
              Excel Download
            </button>
            <button
              onClick={() => exportToPdf(leads.filter(l => l.workStatus === "completed" || l.status === "closed"), "Completed Work")}
              className="rounded-lg bg-red-600 text-white px-4 py-2 font-semibold text-sm hover:bg-red-700 transition-colors"
            >
              PDF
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

      {view === "reports" && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <p className="text-xs font-black uppercase text-gray-600">Daily Report</p>
              <p className="mt-1 text-2xl font-black text-gray-950">{dailyReportLeads.length}</p>
            </div>
            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <p className="text-xs font-black uppercase text-gray-600">Weekly Report</p>
              <p className="mt-1 text-2xl font-black text-gray-950">{weeklyReportLeads.length}</p>
            </div>
            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <p className="text-xs font-black uppercase text-gray-600">Monthly Report</p>
              <p className="mt-1 text-2xl font-black text-gray-950">{monthlyReportLeads.length}</p>
            </div>
            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <p className="text-xs font-black uppercase text-gray-600">Pending</p>
              <p className="mt-1 text-2xl font-black text-amber-700">{pendingReportWork.length}</p>
            </div>
          </div>
          <div className="flex gap-2 overflow-x-auto rounded-lg border border-gray-200 bg-white p-2">
            {reportViews.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveReportView(item.key)}
                className={`whitespace-nowrap rounded-md px-4 py-2 text-sm font-black transition ${
                  activeReport.key === item.key
                    ? "bg-gray-950 text-white shadow-sm"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <SalesReportBlock
            title={activeReport.label}
            description={activeReport.description}
            leads={activeReport.leads}
          />
        </div>
      )}
    </div>
  );
}
