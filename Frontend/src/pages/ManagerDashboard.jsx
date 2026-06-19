import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { showErrorToast, showSuccessToast } from "../components/Shared/UI/Toast";
import UnifiedDashboard from "../components/Shared/Dashboard/UnifiedDashboard";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

function authHeaders() {
  let user = {};
  try {
    user = JSON.parse(sessionStorage.getItem("gb_user")) || {};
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

// All Team Employees List
const ALL_EMPLOYEES = [
  // BDE Team
  { id: "GB2026001", name: "Thanga Durai", position: "Business Development Executive", team: "BDE" },
  { id: "GB2026002", name: "Vignesh", position: "Business Development Executive", team: "BDE" },
  // IT Team
  { id: "GB2026005", name: "Fradrick", position: "Full Stack Developer", team: "IT" },
  { id: "GB2026006", name: "Anbarasan", position: "Full Stack Developer", team: "IT" },
  // Others
  { id: "GB2026003", name: "Praveen", position: "Content Creator", team: "Marketing" },
  { id: "GB2026004", name: "Bala Ganesan", position: "Video Editor", team: "Marketing" },
];

// Assign Work Modal Component
function AssignWorkModal({ isOpen, onClose, onAssign }) {
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [workTitle, setWorkTitle] = useState("");
  const [workDescription, setWorkDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [assigning, setAssigning] = useState(false);

  async function handleAssign() {
    if (!selectedEmployee) {
      showErrorToast("Select an employee");
      return;
    }
    if (!workTitle.trim()) {
      showErrorToast("Enter work title");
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
          assignedTo: selectedEmployee.id,
          priority,
          dueDate: new Date().toISOString().split("T")[0],
        }),
      });

      const data = await res.json();
      if (data.success) {
        showSuccessToast("Work assigned successfully!");
        setWorkTitle("");
        setWorkDescription("");
        setPriority("medium");
        setSelectedEmployee(null);
        onClose();
        onAssign();
      } else {
        showErrorToast(data.message || "Failed to assign");
      }
    } catch (error) {
      showErrorToast("Assignment failed");
    } finally {
      setAssigning(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="border-b border-[#e8e8e8] bg-[#f9f9f9] px-6 py-4 flex justify-between items-center sticky top-0">
          <h2 className="text-xl font-black text-[#171717]">Assign Work to Employee</h2>
          <button
            onClick={onClose}
            className="text-[#999] hover:text-[#171717]"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Employee Selection */}
            <div className="md:col-span-1">
              <h3 className="text-sm font-black text-[#555] mb-3 uppercase">
                Select Employee
              </h3>
              <div className="space-y-2 max-h-[400px] overflow-y-auto">
                {ALL_EMPLOYEES.map((emp) => (
                  <button
                    key={emp.id}
                    onClick={() => setSelectedEmployee(emp)}
                    className={`w-full rounded-lg border-2 p-3 text-left transition ${
                      selectedEmployee?.id === emp.id
                        ? "border-[#e32028] bg-red-50"
                        : "border-[#e8e8e8] bg-white hover:border-[#e32028]"
                    }`}
                  >
                    <p className="font-black text-[#171717] text-sm">{emp.name}</p>
                    <p className="text-[11px] text-[#666]">{emp.position}</p>
                    <p className="text-[10px] text-[#999] mt-1">{emp.id}</p>
                  </button>
                ))}
              </div>

              {selectedEmployee && (
                <div className="mt-4 rounded-lg bg-emerald-50 p-3 border border-emerald-200">
                  <p className="text-[10px] font-bold text-emerald-600 uppercase">
                    Selected
                  </p>
                  <p className="mt-2 font-black text-emerald-700 text-sm">
                    {selectedEmployee.name}
                  </p>
                  <p className="text-[10px] text-emerald-600">{selectedEmployee.position}</p>
                </div>
              )}
            </div>

            {/* Work Details Form */}
            <div className="md:col-span-2">
              <div className="space-y-4">
                {/* Work Title */}
                <div>
                  <label className="block text-xs font-bold text-[#555] mb-1.5">
                    Work Title *
                  </label>
                  <input
                    type="text"
                    value={workTitle}
                    onChange={(e) => setWorkTitle(e.target.value)}
                    placeholder="e.g., Close 5 deals, Follow up calls"
                    className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-bold text-[#555] mb-1.5">
                    Description
                  </label>
                  <textarea
                    value={workDescription}
                    onChange={(e) => setWorkDescription(e.target.value)}
                    placeholder="Additional details..."
                    rows="2"
                    className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
                  />
                </div>

                {/* Priority */}
                <div>
                  <label className="block text-xs font-bold text-[#555] mb-1.5">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>

                {/* Date Display */}
                <div className="rounded-lg bg-blue-50 p-3 border border-blue-200">
                  <p className="text-[11px] font-bold text-blue-600 uppercase">
                    Assignment Date
                  </p>
                  <p className="mt-1 font-black text-blue-700">
                    {new Date().toLocaleDateString("en-IN")}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Buttons */}
          <div className="mt-6 flex gap-3 border-t border-[#e8e8e8] pt-6">
            <button
              onClick={onClose}
              className="flex-1 rounded-lg border border-[#ddd] px-4 py-2 text-sm font-black text-[#555] transition hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleAssign}
              disabled={assigning || !selectedEmployee}
              className="flex-1 rounded-lg bg-[#e32028] px-4 py-2 text-sm font-black text-white transition hover:bg-[#c91d24] disabled:opacity-60"
            >
              {assigning ? "Assigning..." : "Assign Work"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Assign Lead Modal Component
function AssignLeadModal({ isOpen, onClose, employees }) {
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [assignmentType, setAssignmentType] = useState("employee"); // "employee" or "team"
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [leadData, setLeadData] = useState("");
  const [assigning, setAssigning] = useState(false);

  async function handleAssignLead() {
    if (assignmentType === "employee" && !selectedEmployee) {
      showErrorToast("Select an employee");
      return;
    }
    if (assignmentType === "team" && !selectedTeam) {
      showErrorToast("Select a team");
      return;
    }
    if (!leadData.trim()) {
      showErrorToast("Enter lead information");
      return;
    }

    setAssigning(true);
    try {
      const endpoint = assignmentType === "employee"
        ? `/leads/assign/employee/${selectedEmployee.id}`
        : `/leads/assign/team/${selectedTeam}`;

      const res = await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({
          leadData,
          assignmentType,
          assignedBy: JSON.parse(sessionStorage.getItem("gb_user") || "{}").employeeId,
        }),
      });

      const data = await res.json();
      if (data.success) {
        showSuccessToast("Lead assigned successfully!");
        setLeadData("");
        setSelectedEmployee(null);
        setSelectedTeam(null);
        setAssignmentType("employee");
        onClose();
      } else {
        showErrorToast(data.message || "Failed to assign lead");
      }
    } catch (error) {
      showErrorToast("Assignment failed");
    } finally {
      setAssigning(false);
    }
  }

  if (!isOpen) return null;

  const teams = [
    { id: "BDE", name: "BDE Team", color: "blue" },
    { id: "IT", name: "IT Team", color: "green" },
    { id: "Marketing", name: "Marketing Team", color: "purple" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="border-b border-[#e8e8e8] bg-[#f9f9f9] px-6 py-4 flex justify-between items-center sticky top-0">
          <h2 className="text-xl font-black text-[#171717]">Assign Lead</h2>
          <button
            onClick={onClose}
            className="text-[#999] hover:text-[#171717]"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Assignment Type Selection */}
          <div className="mb-6">
            <p className="text-sm font-black text-[#555] mb-3 uppercase">Assignment Type</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => {
                  setAssignmentType("employee");
                  setSelectedTeam(null);
                }}
                className={`rounded-lg border-2 p-3 transition font-black ${
                  assignmentType === "employee"
                    ? "border-[#e32028] bg-red-50 text-[#e32028]"
                    : "border-[#ddd] bg-white text-[#555] hover:border-[#e32028]"
                }`}
              >
                <i className="fas fa-user mr-2"></i>Assign to Employee
              </button>
              <button
                onClick={() => {
                  setAssignmentType("team");
                  setSelectedEmployee(null);
                }}
                className={`rounded-lg border-2 p-3 transition font-black ${
                  assignmentType === "team"
                    ? "border-[#e32028] bg-red-50 text-[#e32028]"
                    : "border-[#ddd] bg-white text-[#555] hover:border-[#e32028]"
                }`}
              >
                <i className="fas fa-users mr-2"></i>Assign to Team
              </button>
            </div>
          </div>

          {/* Selection Panel */}
          <div className="mb-6">
            <p className="text-sm font-black text-[#555] mb-3 uppercase">
              {assignmentType === "employee" ? "Select Employee" : "Select Team"}
            </p>
            <div className="grid grid-cols-2 gap-3 max-h-[300px] overflow-y-auto">
              {assignmentType === "employee"
                ? employees.map((emp) => (
                    <button
                      key={emp.id}
                      onClick={() => setSelectedEmployee(emp)}
                      className={`rounded-lg border-2 p-3 text-left transition ${
                        selectedEmployee?.id === emp.id
                          ? "border-[#e32028] bg-red-50"
                          : "border-[#e8e8e8] bg-white hover:border-[#e32028]"
                      }`}
                    >
                      <p className="font-black text-[#171717] text-sm">{emp.name}</p>
                      <p className="text-[11px] text-[#666]">{emp.position}</p>
                      <p className="text-[10px] text-[#999] mt-1">{emp.id}</p>
                    </button>
                  ))
                : teams.map((team) => (
                    <button
                      key={team.id}
                      onClick={() => setSelectedTeam(team.id)}
                      className={`rounded-lg border-2 p-3 text-left transition font-black ${
                        selectedTeam === team.id
                          ? "border-[#e32028] bg-red-50 text-[#e32028]"
                          : "border-[#e8e8e8] bg-white text-[#171717] hover:border-[#e32028]"
                      }`}
                    >
                      {team.name}
                    </button>
                  ))}
            </div>
          </div>

          {/* Lead Data Input */}
          <div className="mb-6">
            <label className="block text-xs font-bold text-[#555] mb-2">
              Lead Information *
            </label>
            <textarea
              value={leadData}
              onChange={(e) => setLeadData(e.target.value)}
              placeholder="Paste or enter lead details (company name, contact, phone, email, etc.)"
              rows="4"
              className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
            />
          </div>

          {/* Buttons */}
          <div className="flex gap-3 border-t border-[#e8e8e8] pt-6">
            <button
              onClick={onClose}
              className="flex-1 rounded-lg border border-[#ddd] px-4 py-2 text-sm font-black text-[#555] transition hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleAssignLead}
              disabled={assigning || (assignmentType === "employee" && !selectedEmployee) || (assignmentType === "team" && !selectedTeam)}
              className="flex-1 rounded-lg bg-[#e32028] px-4 py-2 text-sm font-black text-white transition hover:bg-[#c91d24] disabled:opacity-60"
            >
              {assigning ? "Assigning..." : "Assign Lead"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ManagerDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("unified");
  const [loading, setLoading] = useState(false);
  const [attendance, setAttendance] = useState([]);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [attendanceBusy, setAttendanceBusy] = useState(false);
  const [workItems, setWorkItems] = useState([]);
  const [managerAssignedWork, setManagerAssignedWork] = useState([]);
  const [targets, setTargets] = useState([]);
  const [reports, setReports] = useState([]);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignLeadModalOpen, setAssignLeadModalOpen] = useState(false);
  const [stats, setStats] = useState({
    presentToday: 0,
    totalEmployees: 0,
    workAssigned: 0,
    targetsSet: 0,
  });

  const user = JSON.parse(sessionStorage.getItem("gb_user") || "{}");
  const userRole = sessionStorage.getItem("gb_role") || "manager";

  useEffect(() => {
    loadDashboardData();
  }, []);

  async function loadDashboardData() {
    setLoading(true);
    try {
      const results = await Promise.all([
        fetch(`${API}/attendance/daily`, { headers: authHeaders() }),
        fetch(`${API}/attendance/today/${user.employeeId || user.userId || ""}`, { headers: authHeaders() }),
        fetch(`${API}/work/assigned/today/${user.employeeId}`, { headers: authHeaders() }),
        fetch(`${API}/work/manager/assigned`, { headers: authHeaders() }),
        fetch(`${API}/target/manager/dashboard`, { headers: authHeaders() }),
        fetch(`${API}/portal/reports`, { headers: authHeaders() }),
      ]);

      const [attendRes, todayAttendRes, workRes, managerWorkRes, targetRes, reportRes] = await Promise.all(
        results.map(r => r.json())
      );

      setAttendance(attendRes.records || []);
      setTodayAttendance(todayAttendRes.record || todayAttendRes.attendance || null);
      setWorkItems(workRes.workItems || []);
      setManagerAssignedWork(managerWorkRes.workItems || []);
      setTargets(targetRes.targets || []);
      setReports(reportRes.reports || []);

      // Calculate stats
      setStats({
        presentToday: attendRes.presentCount || 0,
        totalEmployees: attendRes.totalCount || 0,
        workAssigned: (workRes.workItems || []).length,
        targetsSet: (targetRes.targets || []).length,
      });
    } catch (error) {
      console.error("Error loading dashboard:", error);
      showErrorToast("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }

  const checkedIn = Boolean(todayAttendance?.inTime);
  const checkedOut = Boolean(todayAttendance?.outTime);

  function formatTime(value) {
    if (!value) return "--:--";
    return new Date(value).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  }

  async function markInTime() {
    const employeeId = user.employeeId || user.userId || "";
    if (!employeeId || attendanceBusy || checkedIn || checkedOut) return;
    setAttendanceBusy(true);
    try {
      const response = await fetch(`${API}/attendance/checkin`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({ employeeId }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "In Time update failed");
      setTodayAttendance(data.record || null);
      showSuccessToast("In Time saved successfully");
      await loadDashboardData();
    } catch (error) {
      showErrorToast(error.message || "In Time update failed");
    } finally {
      setAttendanceBusy(false);
    }
  }

  const TabButton = ({ id, label, icon }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${
        activeTab === id
          ? "bg-[#e32028] text-white"
          : "bg-gray-100 text-[#555] hover:bg-gray-200"
      }`}
    >
      <i className={`fas ${icon}`}></i>
      {label}
    </button>
  );

  return (
    <>
      {/* Unified Dashboard - Primary View */}
      {activeTab === "unified" && (
        <UnifiedDashboard userRole={userRole} />
      )}

      {/* Legacy Tabbed Interface - Below for reference */}
      {activeTab !== "unified" && (
      <div className="min-h-screen bg-[#f7f7f7] p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-black text-[#171717]">Manager Dashboard</h1>
        <p className="mt-1 text-sm font-semibold text-[#666]">
          Welcome, {user.name || "Manager"}
        </p>
      </div>

      {/* Summary Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm">
          <p className="text-xs font-bold text-[#999]">ATTENDANCE TODAY</p>
          <p className="mt-2 text-2xl font-black text-[#171717]">
            {stats.presentToday}/{stats.totalEmployees}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-[#666]">Present</p>
        </div>

        <div className="rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm">
          <p className="text-xs font-bold text-[#999]">WORK ASSIGNED</p>
          <p className="mt-2 text-2xl font-black text-[#171717]">{stats.workAssigned}</p>
          <p className="mt-1 text-[11px] font-semibold text-[#666]">Today's tasks</p>
        </div>

        <div className="rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm">
          <p className="text-xs font-bold text-[#999]">TARGETS SET</p>
          <p className="mt-2 text-2xl font-black text-[#171717]">{stats.targetsSet}</p>
          <p className="mt-1 text-[11px] font-semibold text-[#666]">This month</p>
        </div>

        <div className="rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm">
          <p className="text-xs font-bold text-[#999]">REPORTS</p>
          <p className="mt-2 text-2xl font-black text-[#171717]">{reports.length}</p>
          <p className="mt-1 text-[11px] font-semibold text-[#666]">Submitted</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 rounded-xl bg-white p-3 shadow-sm">
        <TabButton id="overview" label="Overview" icon="fa-chart-pie" />
        <TabButton id="attendance" label="Attendance" icon="fa-clipboard-list" />
        <TabButton id="work" label="Work Management" icon="fa-tasks" />
        <TabButton id="assigned" label="My Assigned Work" icon="fa-check-circle" />
        <TabButton id="targets" label="Targets" icon="fa-bullseye" />
        <TabButton id="reports" label="Reports" icon="fa-file-alt" />
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin h-8 w-8 border-4 border-[#e32028] border-t-transparent rounded-full" />
        </div>
      ) : (
        <>
          {/* Overview Tab */}
          {activeTab === "overview" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#e8e8e8] bg-white p-6 shadow-sm">
                <h2 className="text-lg font-black text-[#171717]">Quick Actions</h2>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    aria-label="Assign Work"
                    onClick={() => navigate("/manager/workspace/work")}
                    className="rounded-lg bg-[#e32028] px-4 py-3 text-sm font-black text-white transition hover:bg-[#c91d24] flex items-center gap-2"
                  >
                    <i className="fas fa-tasks"></i> Assign Work
                  </button>
                  <button
                    aria-label="Assign Lead"
                    onClick={() => navigate("/manager/workspace/work/target")}
                    className="rounded-lg bg-orange-500 px-4 py-3 text-sm font-black text-white transition hover:bg-orange-600 flex items-center gap-2"
                  >
                    <i className="fas fa-users"></i> Assign Lead
                  </button>
                  <button
                    aria-label="Set Targets"
                    onClick={() => navigate("/manager/workspace/attendance")}
                    className="rounded-lg bg-blue-500 px-4 py-3 text-sm font-black text-white transition hover:bg-blue-600 flex items-center gap-2"
                  >
                    <i className="fas fa-bullseye"></i> Set Targets
                  </button>
                  <button
                    aria-label="View Attendance"
                    onClick={() => navigate("/manager/workspace/work/reports")}
                    className="rounded-lg bg-emerald-500 px-4 py-3 text-sm font-black text-white transition hover:bg-emerald-600 flex items-center gap-2"
                  >
                    <i className="fas fa-clipboard-list"></i> View Attendance
                  </button>
                  <button
                    aria-label="Review Reports"
                    onClick={() => navigate("/manager/workspace/work")}
                    className="hidden"
                  >
                    <i className="fas fa-file-alt"></i> Review Reports
                  </button>
                </div>
              </div>
              <div className="rounded-2xl border border-[#e8e8e8] bg-white p-6 shadow-sm">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-700">Attendance</p>
                    <h2 className="mt-1 text-lg font-black text-[#171717]">In Time</h2>
                    <p className="mt-1 text-sm font-semibold text-[#666]">Today: {formatTime(todayAttendance?.inTime)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={markInTime}
                    disabled={attendanceBusy || checkedIn || checkedOut}
                    className="min-h-11 rounded-lg bg-emerald-600 px-5 text-sm font-black text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {checkedIn ? "In Time Done" : attendanceBusy ? "Saving..." : "Mark In Time"}
                  </button>
                </div>
              </div>
              {checkedIn ? (
                <div className="rounded-2xl border border-[#e8e8e8] bg-white p-6 shadow-sm">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Assigned Work</p>
                      <h2 className="mt-1 text-lg font-black text-[#171717]">Today's Work</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate("/manager/workspace/work")}
                      className="min-h-10 rounded-lg border border-[#dddddd] bg-white px-4 text-sm font-black text-[#555] hover:bg-[#f7f7f7]"
                    >
                      Open Work Page
                    </button>
                  </div>
                  {workItems.length === 0 ? (
                    <p className="mt-4 rounded-lg border border-dashed border-[#dddddd] bg-[#fbfbfb] p-5 text-center text-sm font-bold text-[#777]">No assigned work today.</p>
                  ) : (
                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      {workItems.slice(0, 4).map((work) => (
                        <article key={work.id || work._id || work.title} className="rounded-xl border border-[#eeeeee] bg-[#fbfbfb] p-4">
                          <p className="text-sm font-black text-[#171717]">{work.title}</p>
                          {work.description ? <p className="mt-1 text-xs font-semibold leading-5 text-[#666]">{work.description}</p> : null}
                          <span className="mt-3 inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-[0.68rem] font-black capitalize text-blue-700">{work.status || "assigned"}</span>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* Attendance Tab */}
          {activeTab === "attendance" && (
            <div className="rounded-2xl border border-[#e8e8e8] bg-white shadow-sm overflow-hidden">
              <div className="border-b border-[#e8e8e8] bg-[#f9f9f9] p-4">
                <h2 className="text-lg font-black text-[#171717]">Today's Attendance</h2>
              </div>
              <div className="p-4">
                {attendance.length === 0 ? (
                  <p className="text-center text-sm text-[#999]">No attendance data</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="border-b border-[#e8e8e8] bg-[#f9f9f9]">
                        <tr>
                          <th className="px-3 py-2 text-left font-black">Employee</th>
                          <th className="px-3 py-2 text-left font-black">Status</th>
                          <th className="px-3 py-2 text-left font-black">Check In</th>
                        </tr>
                      </thead>
                      <tbody>
                        {attendance.map((att, i) => (
                          <tr key={i} className="border-b border-[#e8e8e8]">
                            <td className="px-3 py-2 font-semibold">{att.employeeName}</td>
                            <td className="px-3 py-2">
                              <span
                                className={`inline-flex rounded-full px-2 py-1 text-[11px] font-bold items-center gap-1 ${
                                  att.status === "present"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-red-100 text-red-700"
                                }`}
                              >
                                <i className={`fas ${att.status === "present" ? "fa-check-circle" : "fa-times-circle"}`}></i>
                                {att.status === "present" ? "Present" : "Absent"}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-[#666]">{att.checkInTime || "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Work Management Tab */}
          {activeTab === "work" && (
            <div className="rounded-2xl border border-[#e8e8e8] bg-white shadow-sm overflow-hidden">
              <div className="border-b border-[#e8e8e8] bg-[#f9f9f9] p-4">
                <h2 className="text-lg font-black text-[#171717]">Assigned Work</h2>
              </div>
              <div className="p-4">
                {workItems.length === 0 ? (
                  <p className="text-center text-sm text-[#999]">No work assigned today</p>
                ) : (
                  <div className="space-y-3">
                    {workItems.map((work, i) => (
                      <div key={i} className="rounded-lg border border-[#e8e8e8] p-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-black text-[#171717]">{work.title}</p>
                            <p className="mt-1 text-[11px] text-[#666]">{work.description}</p>
                          </div>
                          <span
                            className={`inline-flex rounded-full px-2 py-1 text-[10px] font-bold ${
                              work.status === "assigned"
                                ? "bg-blue-100 text-blue-700"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {work.status}
                          </span>
                        </div>
                        <div className="mt-2 text-[11px] font-semibold text-[#999]">
                          Target: ₹{work.targetDetails?.amount || 0}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Targets Tab */}
          {activeTab === "targets" && (
            <div className="rounded-2xl border border-[#e8e8e8] bg-white shadow-sm overflow-hidden">
              <div className="border-b border-[#e8e8e8] bg-[#f9f9f9] p-4">
                <h2 className="text-lg font-black text-[#171717]">Employee Targets</h2>
              </div>
              <div className="p-4">
                {targets.length === 0 ? (
                  <p className="text-center text-sm text-[#999]">No targets set</p>
                ) : (
                  <div className="space-y-3">
                    {targets.map((target, i) => (
                      <div key={i} className="rounded-lg border border-[#e8e8e8] p-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-black text-[#171717]">{target.employeeName}</p>
                            <p className="mt-1 text-[11px] text-[#666]">
                              {target.targetTypeName} - ₹{target.targetAmount}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-black text-[#171717]">{target.progress}</p>
                            <p className="text-[11px] text-[#666]">{target.status}</p>
                          </div>
                        </div>
                        {/* Progress bar */}
                        <div className="mt-2 h-2 rounded-full bg-gray-200">
                          <div
                            className="h-full rounded-full bg-[#e32028]"
                            style={{ width: target.progress }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* My Assigned Work Tab */}
          {activeTab === "assigned" && (
            <div className="rounded-2xl border border-[#e8e8e8] bg-white shadow-sm overflow-hidden">
              <div className="border-b border-[#e8e8e8] bg-[#f9f9f9] p-4">
                <h2 className="text-lg font-black text-[#171717]">Work Assigned by Me</h2>
                <p className="mt-1 text-[11px] text-[#666]">
                  Total: {managerAssignedWork.length} | Completed: {managerAssignedWork.filter(w => w.status === "completed").length} | Pending: {managerAssignedWork.filter(w => w.status !== "completed").length}
                </p>
              </div>
              <div className="p-4">
                {managerAssignedWork.length === 0 ? (
                  <p className="text-center text-sm text-[#999]">No work assigned yet</p>
                ) : (
                  <div className="space-y-3">
                    {managerAssignedWork.map((work, i) => (
                      <div key={i} className={`rounded-lg border-2 p-4 ${
                        work.status === "completed"
                          ? "border-emerald-200 bg-emerald-50"
                          : "border-[#e8e8e8] bg-white"
                      }`}>
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <p className="font-black text-[#171717]">{work.title}</p>
                            <p className="mt-1 text-[11px] text-[#666]">{work.description}</p>
                            <p className="mt-1 text-[10px] font-bold text-[#999]">
                              Assigned to: <span className="text-[#171717]">{work.assignedTo}</span>
                            </p>
                          </div>
                          <span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-bold ${
                            work.status === "completed"
                              ? "bg-emerald-200 text-emerald-700"
                              : "bg-blue-100 text-blue-700"
                          }`}>
                            {work.status}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-[#e8e8e8]">
                          <div>
                            <p className="text-[10px] font-bold text-[#999] uppercase">Priority</p>
                            <p className="text-xs font-bold text-[#171717] capitalize mt-1">{work.priority}</p>
                          </div>
                          <div>
                            <p className="text-[10px] font-bold text-[#999] uppercase">Due Date</p>
                            <p className="text-xs font-bold text-[#171717] mt-1">{new Date(work.dueDate).toLocaleDateString()}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] font-bold text-[#999] uppercase">Points</p>
                            <p className="text-xs font-black text-[#e32028] mt-1">{work.completionPoints}</p>
                          </div>
                        </div>

                        {work.status === "completed" && work.completionSummary && (
                          <div className="mt-3 pt-3 border-t border-emerald-200">
                            <p className="text-[10px] font-bold text-emerald-600 uppercase">Completion Summary</p>
                            <p className="mt-1 text-[11px] text-emerald-700">{work.completionSummary}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Reports Tab */}
          {activeTab === "reports" && (
            <div className="rounded-2xl border border-[#e8e8e8] bg-white shadow-sm overflow-hidden">
              <div className="border-b border-[#e8e8e8] bg-[#f9f9f9] p-4">
                <h2 className="text-lg font-black text-[#171717]">Submitted Reports</h2>
              </div>
              <div className="p-4">
                {reports.length === 0 ? (
                  <p className="text-center text-sm text-[#999]">No reports submitted</p>
                ) : (
                  <div className="space-y-3">
                    {reports.map((report, i) => (
                      <div key={i} className="rounded-lg border border-[#e8e8e8] p-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-black text-[#171717]">{report.employeeName}</p>
                            <p className="mt-1 text-[11px] text-[#666]">{report.period}</p>
                          </div>
                          <span
                            className={`inline-flex rounded-full px-2 py-1 text-[10px] font-bold ${
                              report.status === "submitted"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {report.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Assign Lead Modal */}
      {assignLeadModalOpen && (
        <AssignLeadModal
          isOpen={assignLeadModalOpen}
          onClose={() => setAssignLeadModalOpen(false)}
          employees={ALL_EMPLOYEES}
        />
      )}

      {/* Assign Work Modal */}
      <AssignWorkModal
        isOpen={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        onAssign={loadDashboardData}
      />
      </div>
      )}
    </>
  );
}
