import { useState, useEffect, useCallback } from "react";
import { showErrorToast, showSuccessToast } from "../../../../../components/Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

function authHeaders() {
  let user = {};
  try {
    user = JSON.parse(sessionStorage.getItem("gb_user") || "{}");
  } catch {
    user = {};
  }
  return {
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-role": sessionStorage.getItem("gb_role") || "",
    "x-admin-type": user.adminType || "",
    "x-user-name": user.name || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

// ============================================================================
// SECTION 1: Assign Work to Employee
// ============================================================================
function AssignWorkSection({ onWorkAssigned }) {
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [workType, setWorkType] = useState("lead");
  const [workTitle, setWorkTitle] = useState("");
  const [workDescription, setWorkDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [loading, setLoading] = useState(false);
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    loadEmployees();
  }, []);

  async function loadEmployees() {
    try {
      setLoading(true);
      const res = await fetch(`${API}/employees`, { headers: authHeaders() });
      const data = await res.json();

      const empList = data.employees || data.data || data || [];
      setEmployees(Array.isArray(empList) ? empList : []);
    } catch (error) {
      console.error("Error loading employees:", error);
      showErrorToast("Failed to load employees");
    } finally {
      setLoading(false);
    }
  }

  async function handleAssignWork(e) {
    e.preventDefault();

    if (!selectedEmployee) {
      showErrorToast("Please select an employee");
      return;
    }
    if (!workTitle.trim()) {
      showErrorToast("Please enter work title");
      return;
    }

    setAssigning(true);
    try {
      const res = await fetch(`${API}/work/assign`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({
          title: workTitle,
          description: workDescription,
          workType,
          assignedTo: selectedEmployee.id,
          deadline: deadline || null,
        }),
      });

      const data = await res.json();
      if (data.success) {
        showSuccessToast("Work assigned successfully!");
        setWorkTitle("");
        setWorkDescription("");
        setWorkType("lead");
        setDeadline("");
        setSelectedEmployee(null);
        onWorkAssigned?.();
      } else {
        showErrorToast(data.message || "Failed to assign work");
      }
    } catch (error) {
      console.error("Error assigning work:", error);
      showErrorToast("Failed to assign work");
    } finally {
      setAssigning(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#e8e8e8] bg-white p-6 shadow-sm">
      <div className="mb-6">
        <h3 className="text-lg font-black text-[#171717]">Assign Work to Employee</h3>
        <p className="mt-1 text-sm font-semibold text-[#666]">Create and assign new work tasks</p>
      </div>

      <form onSubmit={handleAssignWork} className="space-y-4">
        {/* Employee Selection */}
        <div>
          <label className="block text-xs font-bold text-[#555] mb-2 uppercase">
            Select Employee *
          </label>
          {loading ? (
            <div className="flex justify-center py-4">
              <div className="animate-spin h-5 w-5 border-2 border-[#e32028] border-t-transparent rounded-full" />
            </div>
          ) : (
            <select
              value={selectedEmployee?.id || ""}
              onChange={(e) => {
                const emp = employees.find(emp => emp.id === e.target.value);
                setSelectedEmployee(emp || null);
              }}
              className="w-full rounded-lg border border-[#ddd] px-4 py-2.5 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
              required
            >
              <option value="">Choose an employee...</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.id}) - {emp.position || emp.designation || "Employee"}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Work Type */}
        <div>
          <label className="block text-xs font-bold text-[#555] mb-2 uppercase">
            Work Type
          </label>
          <select
            value={workType}
            onChange={(e) => setWorkType(e.target.value)}
            className="w-full rounded-lg border border-[#ddd] px-4 py-2.5 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
          >
            <option value="lead">Lead Follow-up</option>
            <option value="task">General Task</option>
            <option value="report">Report</option>
            <option value="meeting">Meeting</option>
          </select>
        </div>

        {/* Work Title */}
        <div>
          <label className="block text-xs font-bold text-[#555] mb-2 uppercase">
            Work Title *
          </label>
          <input
            type="text"
            value={workTitle}
            onChange={(e) => setWorkTitle(e.target.value)}
            placeholder="e.g., Follow up with ABC Corp"
            className="w-full rounded-lg border border-[#ddd] px-4 py-2.5 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
            required
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-bold text-[#555] mb-2 uppercase">
            Description
          </label>
          <textarea
            value={workDescription}
            onChange={(e) => setWorkDescription(e.target.value)}
            placeholder="Additional details about the work..."
            rows="3"
            className="w-full rounded-lg border border-[#ddd] px-4 py-2.5 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
          />
        </div>

        {/* Deadline */}
        <div>
          <label className="block text-xs font-bold text-[#555] mb-2 uppercase">
            Deadline
          </label>
          <input
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="w-full rounded-lg border border-[#ddd] px-4 py-2.5 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={assigning || !selectedEmployee}
          className="w-full rounded-lg bg-[#e32028] px-4 py-2.5 text-sm font-black text-white transition hover:bg-[#c91d24] disabled:opacity-60"
        >
          {assigning ? "Assigning..." : "Assign Work"}
        </button>
      </form>
    </div>
  );
}

// ============================================================================
// SECTION 2: Auto-assign Rules
// ============================================================================
function AutoAssignRulesSection() {
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [autoAssignEnabled, setAutoAssignEnabled] = useState(false);
  const [maxLeads, setMaxLeads] = useState("5");
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadEmployeesAndRules();
  }, []);

  async function loadEmployeesAndRules() {
    try {
      setLoading(true);
      const [empRes, rulesRes] = await Promise.all([
        fetch(`${API}/employees`, { headers: authHeaders() }),
        fetch(`${API}/leadAutoAssignment`, { headers: authHeaders() }),
      ]);

      const empData = await empRes.json();
      const rulesData = await rulesRes.json();

      const empList = empData.employees || empData.data || empData || [];
      setEmployees(Array.isArray(empList) ? empList : []);
      setRules(Array.isArray(rulesData.data) ? rulesData.data : []);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveRule(e) {
    e.preventDefault();
    if (!selectedEmployee) {
      showErrorToast("Please select an employee");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${API}/leadAutoAssignment`, {
        method: autoAssignEnabled ? "POST" : "DELETE",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({
          employeeId: selectedEmployee.id,
          maxLeads: parseInt(maxLeads) || 5,
          enabled: autoAssignEnabled,
        }),
      });

      const data = await res.json();
      if (data.success) {
        showSuccessToast("Auto-assignment rule saved!");
        setSelectedEmployee(null);
        setAutoAssignEnabled(false);
        setMaxLeads("5");
        loadEmployeesAndRules();
      } else {
        showErrorToast(data.message || "Failed to save rule");
      }
    } catch (error) {
      console.error("Error saving rule:", error);
      showErrorToast("Failed to save rule");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#e8e8e8] bg-white p-6 shadow-sm">
      <div className="mb-6">
        <h3 className="text-lg font-black text-[#171717]">Automatic Lead Assignment</h3>
        <p className="mt-1 text-sm font-semibold text-[#666]">Set rules for auto-assigning new leads to employees</p>
      </div>

      <form onSubmit={handleSaveRule} className="space-y-4 mb-8">
        {/* Employee Selection */}
        <div>
          <label className="block text-xs font-bold text-[#555] mb-2 uppercase">
            Select Employee *
          </label>
          {loading ? (
            <div className="flex justify-center py-4">
              <div className="animate-spin h-5 w-5 border-2 border-[#e32028] border-t-transparent rounded-full" />
            </div>
          ) : (
            <select
              value={selectedEmployee?.id || ""}
              onChange={(e) => {
                const emp = employees.find(emp => emp.id === e.target.value);
                setSelectedEmployee(emp || null);
              }}
              className="w-full rounded-lg border border-[#ddd] px-4 py-2.5 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
              required
            >
              <option value="">Choose an employee...</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.id})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Auto-assign Checkbox */}
        <div className="flex items-center">
          <input
            type="checkbox"
            id="autoAssign"
            checked={autoAssignEnabled}
            onChange={(e) => setAutoAssignEnabled(e.target.checked)}
            className="h-4 w-4 rounded border-[#ddd] text-[#e32028] focus:ring-[#e32028]"
          />
          <label htmlFor="autoAssign" className="ml-2 text-sm font-semibold text-[#555]">
            Enable auto-assign new leads to this employee
          </label>
        </div>

        {/* Max Leads */}
        {autoAssignEnabled && (
          <div>
            <label className="block text-xs font-bold text-[#555] mb-2 uppercase">
              Max Leads per Employee
            </label>
            <input
              type="number"
              value={maxLeads}
              onChange={(e) => setMaxLeads(e.target.value)}
              min="1"
              max="50"
              className="w-full rounded-lg border border-[#ddd] px-4 py-2.5 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
            />
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={saving || !selectedEmployee}
          className="w-full rounded-lg bg-[#e32028] px-4 py-2.5 text-sm font-black text-white transition hover:bg-[#c91d24] disabled:opacity-60"
        >
          {saving ? "Saving..." : autoAssignEnabled ? "Enable Auto-assignment" : "Disable Auto-assignment"}
        </button>
      </form>

      {/* Current Rules */}
      {rules.length > 0 && (
        <div className="border-t border-[#e8e8e8] pt-6">
          <h4 className="text-sm font-black text-[#555] mb-4 uppercase">Current Rules</h4>
          <div className="space-y-3">
            {rules.map((rule) => (
              <div key={rule._id} className="rounded-lg border border-[#e8e8e8] p-4 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-[#171717]">{rule.employeeName || rule.employeeId}</p>
                  <p className="text-[11px] text-[#666]">Max {rule.maxLeads} leads • {rule.enabled ? "Active" : "Inactive"}</p>
                </div>
                <div className={`px-3 py-1 rounded-lg text-[11px] font-bold ${
                  rule.enabled ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-600"
                }`}>
                  {rule.enabled ? "Active" : "Inactive"}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SECTION 3: Assigned Leads View
// ============================================================================
function AssignedLeadsSection() {
  const [activeTab, setActiveTab] = useState("all");
  const [leads, setLeads] = useState([]);
  const [filteredLeads, setFilteredLeads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    loadLeads();
  }, [activeTab]);

  async function loadLeads() {
    try {
      setLoading(true);

      let url = `${API}/leads?limit=1000`;
      if (activeTab === "today-followup") {
        url = `${API}/leads/followup/auto-today`;
      }

      const [leadsRes, empRes] = await Promise.all([
        fetch(url, { headers: authHeaders() }),
        fetch(`${API}/employees`, { headers: authHeaders() }),
      ]);

      const leadsData = await leadsRes.json();
      const empData = await empRes.json();

      const leadsList = leadsData.data || leadsData.leads || [];
      const empList = empData.employees || empData.data || [];

      setLeads(Array.isArray(leadsList) ? leadsList : []);
      setEmployees(Array.isArray(empList) ? empList : []);
      applyFilters(Array.isArray(leadsList) ? leadsList : []);
    } catch (error) {
      console.error("Error loading leads:", error);
      showErrorToast("Failed to load leads");
    } finally {
      setLoading(false);
    }
  }

  function applyFilters(leadsToFilter) {
    let filtered = leadsToFilter;

    if (activeTab === "today-followup") {
      const today = new Date().toISOString().split("T")[0];
      filtered = filtered.filter(lead =>
        lead.nextMeetingDate && lead.nextMeetingDate.split("T")[0] === today
      );
    } else if (activeTab === "won-lost") {
      filtered = filtered.filter(lead =>
        ["converted", "lost"].includes(lead.status)
      );
    }

    if (selectedEmployee) {
      filtered = filtered.filter(lead => lead.assignedTo === selectedEmployee.id);
    }

    if (selectedStatus) {
      filtered = filtered.filter(lead => lead.status === selectedStatus);
    }

    setFilteredLeads(filtered);
    setCurrentPage(1);
  }

  useEffect(() => {
    applyFilters(leads);
  }, [selectedEmployee, selectedStatus]);

  const paginatedLeads = filteredLeads.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  const totalPages = Math.ceil(filteredLeads.length / itemsPerPage);

  const statusColors = {
    "converted": "bg-emerald-100 text-emerald-700",
    "lost": "bg-red-100 text-red-700",
    "meeting_scheduled": "bg-blue-100 text-blue-700",
    "followup_pending": "bg-amber-100 text-amber-700",
    "proposal_sent": "bg-purple-100 text-purple-700",
  };

  return (
    <div className="rounded-2xl border border-[#e8e8e8] bg-white p-6 shadow-sm">
      <div className="mb-6">
        <h3 className="text-lg font-black text-[#171717]">Assigned Leads</h3>
        <p className="mt-1 text-sm font-semibold text-[#666]">View and manage assigned leads</p>
      </div>

      {/* Tab Navigation */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-[#e8e8e8] pb-4">
        {[
          { id: "all", label: "All Leads" },
          { id: "today-followup", label: "Today Follow-up" },
          { id: "won-lost", label: "Won/Lost" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition ${
              activeTab === tab.id
                ? "bg-[#e32028] text-white"
                : "bg-[#f2f2f2] text-[#666] hover:bg-[#e8e8e8]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-[#555] mb-2 uppercase">
            Filter by Employee
          </label>
          <select
            value={selectedEmployee?.id || ""}
            onChange={(e) => {
              const emp = employees.find(emp => emp.id === e.target.value);
              setSelectedEmployee(emp || null);
            }}
            className="w-full rounded-lg border border-[#ddd] px-4 py-2.5 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
          >
            <option value="">All Employees</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#555] mb-2 uppercase">
            Filter by Status
          </label>
          <select
            value={selectedStatus || ""}
            onChange={(e) => setSelectedStatus(e.target.value || null)}
            className="w-full rounded-lg border border-[#ddd] px-4 py-2.5 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
          >
            <option value="">All Statuses</option>
            <option value="meeting_scheduled">Meeting Scheduled</option>
            <option value="followup_pending">Follow-up Pending</option>
            <option value="proposal_sent">Proposal Sent</option>
            <option value="converted">Converted</option>
            <option value="lost">Lost</option>
          </select>
        </div>
      </div>

      {/* Leads Table */}
      {loading ? (
        <div className="flex justify-center py-8">
          <div className="animate-spin h-6 w-6 border-4 border-[#e32028] border-t-transparent rounded-full" />
        </div>
      ) : paginatedLeads.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-sm text-[#999]">No leads found</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#e8e8e8] bg-[#f9f9f9]">
                  <th className="text-left px-4 py-3 font-bold text-[#555] text-xs">Lead Name</th>
                  <th className="text-left px-4 py-3 font-bold text-[#555] text-xs">Employee</th>
                  <th className="text-left px-4 py-3 font-bold text-[#555] text-xs">Phone</th>
                  <th className="text-left px-4 py-3 font-bold text-[#555] text-xs">Status</th>
                  <th className="text-left px-4 py-3 font-bold text-[#555] text-xs">Date</th>
                </tr>
              </thead>
              <tbody>
                {paginatedLeads.map((lead) => (
                  <tr key={lead._id} className="border-b border-[#e8e8e8] hover:bg-[#f9f9f9] transition">
                    <td className="px-4 py-3 font-semibold text-[#171717]">{lead.leadName || lead.companyName}</td>
                    <td className="px-4 py-3 text-[#666]">{lead.assignedToName || lead.assignedTo}</td>
                    <td className="px-4 py-3 text-[#666]">{lead.phone || lead.clientNumber || "-"}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-[11px] font-bold ${statusColors[lead.status] || "bg-gray-100 text-gray-600"}`}>
                        {lead.status?.replace(/_/g, " ").toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#666]">
                      {lead.updatedAt ? new Date(lead.updatedAt).toLocaleDateString() : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-4 flex justify-center items-center gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-2 rounded-lg border border-[#ddd] text-[#666] disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-sm font-semibold text-[#666]">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-2 rounded-lg border border-[#ddd] text-[#666] disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ============================================================================
// SECTION 4: Set Target & Price
// ============================================================================
function TargetAndPriceSection() {
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [targetCount, setTargetCount] = useState("10");
  const [pricePerWon, setPricePerWon] = useState("5000");
  const [targets, setTargets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadEmployeesAndTargets();
  }, []);

  async function loadEmployeesAndTargets() {
    try {
      setLoading(true);
      const [empRes, targetsRes] = await Promise.all([
        fetch(`${API}/employees`, { headers: authHeaders() }),
        fetch(`${API}/target`, { headers: authHeaders() }).catch(() => ({ ok: false })),
      ]);

      const empData = await empRes.json();
      const empList = empData.employees || empData.data || [];
      setEmployees(Array.isArray(empList) ? empList : []);

      if (targetsRes.ok) {
        const targetData = await targetsRes.json();
        setTargets(Array.isArray(targetData.data) ? targetData.data : []);
      }
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveTarget(e) {
    e.preventDefault();
    if (!selectedEmployee) {
      showErrorToast("Please select an employee");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${API}/target/set`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({
          employeeId: selectedEmployee.id,
          targetCount: parseInt(targetCount) || 10,
          pricePerWon: parseInt(pricePerWon) || 5000,
        }),
      });

      const data = await res.json();
      if (data.success) {
        showSuccessToast("Target saved successfully!");
        setSelectedEmployee(null);
        setTargetCount("10");
        setPricePerWon("5000");
        loadEmployeesAndTargets();
      } else {
        showErrorToast(data.message || "Failed to save target");
      }
    } catch (error) {
      console.error("Error saving target:", error);
      showErrorToast("Failed to save target");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#e8e8e8] bg-white p-6 shadow-sm">
      <div className="mb-6">
        <h3 className="text-lg font-black text-[#171717]">Set Target & Price</h3>
        <p className="mt-1 text-sm font-semibold text-[#666]">Set lead conversion targets and per-lead prices</p>
      </div>

      <form onSubmit={handleSaveTarget} className="space-y-4 mb-8">
        {/* Employee Selection */}
        <div>
          <label className="block text-xs font-bold text-[#555] mb-2 uppercase">
            Select Employee *
          </label>
          {loading ? (
            <div className="flex justify-center py-4">
              <div className="animate-spin h-5 w-5 border-2 border-[#e32028] border-t-transparent rounded-full" />
            </div>
          ) : (
            <select
              value={selectedEmployee?.id || ""}
              onChange={(e) => {
                const emp = employees.find(emp => emp.id === e.target.value);
                setSelectedEmployee(emp || null);
              }}
              className="w-full rounded-lg border border-[#ddd] px-4 py-2.5 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
              required
            >
              <option value="">Choose an employee...</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.id})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Target Count */}
        <div>
          <label className="block text-xs font-bold text-[#555] mb-2 uppercase">
            Target Count (Leads to convert) *
          </label>
          <input
            type="number"
            value={targetCount}
            onChange={(e) => setTargetCount(e.target.value)}
            min="1"
            placeholder="10"
            className="w-full rounded-lg border border-[#ddd] px-4 py-2.5 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
            required
          />
          <p className="mt-1 text-[11px] text-[#999]">How many leads should this employee convert this month?</p>
        </div>

        {/* Price Per Won */}
        <div>
          <label className="block text-xs font-bold text-[#555] mb-2 uppercase">
            Price per Won Lead (₹) *
          </label>
          <input
            type="number"
            value={pricePerWon}
            onChange={(e) => setPricePerWon(e.target.value)}
            min="0"
            placeholder="5000"
            className="w-full rounded-lg border border-[#ddd] px-4 py-2.5 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
            required
          />
          <p className="mt-1 text-[11px] text-[#999]">Bonus or commission per won lead</p>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={saving || !selectedEmployee}
          className="w-full rounded-lg bg-[#e32028] px-4 py-2.5 text-sm font-black text-white transition hover:bg-[#c91d24] disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Target & Price"}
        </button>
      </form>

      {/* Current Targets */}
      {targets.length > 0 && (
        <div className="border-t border-[#e8e8e8] pt-6">
          <h4 className="text-sm font-black text-[#555] mb-4 uppercase">Current Targets</h4>
          <div className="space-y-3">
            {targets.map((target) => (
              <div key={target._id} className="rounded-lg border border-[#e8e8e8] p-4">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <p className="font-semibold text-[#171717]">{target.employeeName || target.employeeId}</p>
                    <p className="text-[11px] text-[#666] mt-2">
                      Target: <span className="font-bold">{target.targetCount}</span> leads
                    </p>
                    <p className="text-[11px] text-[#666]">
                      Price: <span className="font-bold">₹{target.pricePerWon}</span> per won lead
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-[#999]">Updated</p>
                    <p className="text-[11px] font-semibold text-[#666]">
                      {target.updatedAt ? new Date(target.updatedAt).toLocaleDateString() : "-"}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================
export default function AssignWorkPage() {
  const [activeSection, setActiveSection] = useState("assign-work");
  const [refreshKey, setRefreshKey] = useState(0);

  function handleWorkAssigned() {
    setRefreshKey(prev => prev + 1);
  }

  const sections = [
    { id: "assign-work", label: "Assign Work", icon: "fa-tasks" },
    { id: "auto-assign", label: "Auto-assign Rules", icon: "fa-magic" },
    { id: "assigned-leads", label: "Assigned Leads", icon: "fa-list" },
    { id: "targets", label: "Targets & Price", icon: "fa-target" },
  ];

  return (
    <div className="min-h-screen bg-[#f7f7f7] p-4 sm:p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-black text-[#171717]">Work & Lead Assignment</h1>
        <p className="mt-2 text-sm font-semibold text-[#666]">
          Assign work, manage leads, and set targets for your team members
        </p>
      </div>

      {/* Section Navigation */}
      <div className="mb-8 flex flex-wrap gap-3">
        {sections.map((section) => (
          <button
            key={section.id}
            onClick={() => setActiveSection(section.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-sm transition ${
              activeSection === section.id
                ? "bg-[#e32028] text-white shadow-md"
                : "bg-white text-[#666] border border-[#e8e8e8] hover:border-[#e32028] hover:text-[#e32028]"
            }`}
          >
            <i className={`fas ${section.icon}`}></i>
            {section.label}
          </button>
        ))}
      </div>

      {/* Sections Content */}
      <div className="max-w-6xl mx-auto">
        {activeSection === "assign-work" && (
          <AssignWorkSection key={refreshKey} onWorkAssigned={handleWorkAssigned} />
        )}

        {activeSection === "auto-assign" && (
          <AutoAssignRulesSection />
        )}

        {activeSection === "assigned-leads" && (
          <AssignedLeadsSection key={refreshKey} />
        )}

        {activeSection === "targets" && (
          <TargetAndPriceSection />
        )}
      </div>

      {/* Help Info */}
      <div className="mt-12 max-w-6xl mx-auto rounded-2xl border border-blue-200 bg-blue-50 p-6">
        <div className="flex gap-4">
          <i className="fas fa-info-circle text-blue-600 text-lg flex-shrink-0 mt-0.5"></i>
          <div>
            <h3 className="font-black text-blue-700">How to Use</h3>
            <ul className="mt-3 space-y-2 text-sm text-blue-600">
              <li><span className="font-semibold">Assign Work:</span> Create and assign tasks, leads, or follow-ups to team members</li>
              <li><span className="font-semibold">Auto-assign Rules:</span> Automatically distribute new leads to employees based on max capacity</li>
              <li><span className="font-semibold">Assigned Leads:</span> View all assigned leads, filter by employee or status, track progress</li>
              <li><span className="font-semibold">Targets & Price:</span> Set monthly targets and per-lead bonus amounts for each employee</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
