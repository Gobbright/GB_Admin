import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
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

// Summary Card Component
function SummaryCard({ icon, label, value, color, loading = false }) {
  const colorMap = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
    purple: "bg-purple-50 text-purple-600",
    red: "bg-red-50 text-red-600",
  };

  return (
    <div className="rounded-2xl border border-[#e8e8e8] bg-white p-6 shadow-sm hover:shadow-md transition">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className={`inline-flex items-center justify-center h-12 w-12 rounded-lg ${colorMap[color] || colorMap.blue}`}>
            <i className={`fas ${icon} text-lg`}></i>
          </div>
          <p className="mt-3 text-xs font-bold text-[#555] uppercase tracking-[0.1em]">{label}</p>
          {loading ? (
            <div className="mt-2 animate-pulse">
              <div className="h-8 w-20 bg-gray-200 rounded"></div>
            </div>
          ) : (
            <p className="mt-2 text-3xl font-black text-[#171717]">{value}</p>
          )}
        </div>
      </div>
    </div>
  );
}

// Attendance Widget
function AttendanceWidget({ userId }) {
  const [checkInTime, setCheckInTime] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAttendance();
  }, [userId]);

  async function loadAttendance() {
    try {
      setLoading(true);
      const res = await fetch(`${API}/attendance/today/${userId}`, { headers: authHeaders() });
      const data = await res.json();

      if (data.data) {
        setCheckInTime(data.data.checkInTime);
      }
    } catch (error) {
      console.error("Error loading attendance:", error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#e8e8e8] bg-white p-6 shadow-sm">
      <p className="text-xs font-bold text-[#555] uppercase tracking-[0.1em]">Today's Check-in</p>
      {loading ? (
        <div className="mt-4 animate-pulse">
          <div className="h-8 w-32 bg-gray-200 rounded"></div>
        </div>
      ) : (
        <div className="mt-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-emerald-50 text-emerald-600">
              <i className="fas fa-clock text-lg"></i>
            </div>
            <div>
              <p className="text-sm text-[#666]">Check-in Time</p>
              <p className="text-2xl font-black text-[#171717]">
                {checkInTime ? new Date(checkInTime).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "Not checked in"}
              </p>
            </div>
          </div>
          <p className="mt-3 text-[11px] text-[#999]">
            {checkInTime ? new Date(checkInTime).toLocaleDateString("en-IN") : "Today"}
          </p>
        </div>
      )}
    </div>
  );
}

export default function ManagerDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [summaryData, setSummaryData] = useState({
    pendingLeaves: 0,
    totalLeads: 0,
    wonLeads: 0,
    lostLeads: 0,
    followUpLeads: 0,
    unassignedLeads: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userData = JSON.parse(sessionStorage.getItem("gb_user") || "{}");
    setUser(userData);
    loadDashboardData(userData.employeeId || userData.userId || "");
  }, []);

  async function loadDashboardData(managerId) {
    try {
      setLoading(true);

      const requests = [
        // Pending Leaves
        fetch(`${API}/leaveStatus/pending/${managerId}`, { headers: authHeaders() }),
        // All Leads
        fetch(`${API}/leads?limit=10000`, { headers: authHeaders() }),
        // Today Follow-ups
        fetch(`${API}/leads/followup/auto-today`, { headers: authHeaders() }).catch(() => ({ ok: false })),
      ];

      const [leavesRes, leadsRes, followupRes] = await Promise.all(requests);

      const leavesData = await leavesRes.json();
      const leadsData = await leadsRes.json();
      const followupData = followupRes.ok ? await followupRes.json() : { data: [] };

      const pendingLeaves = leavesData.data ? leavesData.data.length : 0;
      const allLeads = Array.isArray(leadsData.data) ? leadsData.data : [];
      const followUpLeads = Array.isArray(followupData.data) ? followupData.data.length : 0;

      const wonLeads = allLeads.filter(l => l.status === "converted").length;
      const lostLeads = allLeads.filter(l => l.status === "lost").length;
      const unassignedLeads = allLeads.filter(l => !l.assignedTo || l.assignedTo === "").length;

      setSummaryData({
        pendingLeaves,
        totalLeads: allLeads.length,
        wonLeads,
        lostLeads,
        followUpLeads,
        unassignedLeads,
      });
    } catch (error) {
      console.error("Error loading dashboard data:", error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f7f7] p-4 sm:p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-black text-[#171717]">
          Welcome, {user?.name || "Manager"}! 👋
        </h1>
        <p className="mt-2 text-sm font-semibold text-[#666]">
          Here's your team's performance overview and quick actions
        </p>
      </div>

      {/* Attendance Section */}
      <div className="mb-8 max-w-6xl">
        <AttendanceWidget userId={user?.employeeId || user?.userId} />
      </div>

      {/* Summary Cards Grid */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl">
        <SummaryCard
          icon="fa-hourglass-half"
          label="Pending Leaves"
          value={summaryData.pendingLeaves}
          color="amber"
          loading={loading}
        />
        <SummaryCard
          icon="fa-briefcase"
          label="Total Leads"
          value={summaryData.totalLeads}
          color="blue"
          loading={loading}
        />
        <SummaryCard
          icon="fa-check-circle"
          label="Won Leads"
          value={summaryData.wonLeads}
          color="emerald"
          loading={loading}
        />
        <SummaryCard
          icon="fa-times-circle"
          label="Lost Leads"
          value={summaryData.lostLeads}
          color="rose"
          loading={loading}
        />
        <SummaryCard
          icon="fa-sync-alt"
          label="Follow-up Today"
          value={summaryData.followUpLeads}
          color="purple"
          loading={loading}
        />
        <SummaryCard
          icon="fa-inbox"
          label="Unassigned Leads"
          value={summaryData.unassignedLeads}
          color="red"
          loading={loading}
        />
      </div>

      {/* Action Button */}
      <div className="mb-8 max-w-6xl">
        <button
          onClick={() => navigate("/manager/workspace/work/assign-work")}
          className="w-full sm:w-auto rounded-2xl bg-[#e32028] px-8 py-4 text-base font-black text-white transition hover:bg-[#c91d24] shadow-md hover:shadow-lg flex items-center justify-center gap-3"
        >
          <i className="fas fa-plus-circle"></i>
          Next: Assign Work
        </button>
      </div>

      {/* Quick Links Section */}
      <div className="max-w-6xl grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <button
          onClick={() => navigate("/manager/workspace/work/assign-work")}
          className="rounded-2xl border border-[#e8e8e8] bg-white p-6 shadow-sm hover:shadow-md transition text-left group"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-black text-[#171717]">Assign Work</h3>
              <p className="mt-1 text-sm text-[#666]">Assign leads and tasks</p>
            </div>
            <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-100 transition">
              <i className="fas fa-arrow-right"></i>
            </div>
          </div>
        </button>

        <button
          onClick={() => navigate("/manager/workspace/attendance/team-attendance")}
          className="rounded-2xl border border-[#e8e8e8] bg-white p-6 shadow-sm hover:shadow-md transition text-left group"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-black text-[#171717]">Team Attendance</h3>
              <p className="mt-1 text-sm text-[#666]">View team check-ins</p>
            </div>
            <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100 transition">
              <i className="fas fa-arrow-right"></i>
            </div>
          </div>
        </button>

        <button
          onClick={() => navigate("/manager/workspace/leave/requests")}
          className="rounded-2xl border border-[#e8e8e8] bg-white p-6 shadow-sm hover:shadow-md transition text-left group"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-black text-[#171717]">Approve Leaves</h3>
              <p className="mt-1 text-sm text-[#666]">Review leave requests</p>
            </div>
            <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-amber-50 text-amber-600 group-hover:bg-amber-100 transition">
              <i className="fas fa-arrow-right"></i>
            </div>
          </div>
        </button>
      </div>

      {/* Help Section */}
      <div className="mt-12 max-w-6xl rounded-2xl border border-blue-200 bg-blue-50 p-6">
        <div className="flex gap-4">
          <i className="fas fa-info-circle text-blue-600 text-lg flex-shrink-0 mt-0.5"></i>
          <div>
            <h3 className="font-black text-blue-700">Dashboard Overview</h3>
            <ul className="mt-3 space-y-2 text-sm text-blue-600">
              <li><span className="font-semibold">Today's Check-in:</span> Your current check-in time</li>
              <li><span className="font-semibold">Summary Cards:</span> Key metrics about your team's leads and leaves</li>
              <li><span className="font-semibold">Quick Actions:</span> Fast access to assign work, view attendance, and approve leaves</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
