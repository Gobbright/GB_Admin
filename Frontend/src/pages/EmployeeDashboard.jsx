import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { showErrorToast, showSuccessToast } from "../components/Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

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
    "x-user-name": user.name || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

export default function EmployeeDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(false);
  const [attendance, setAttendance] = useState({});
  const [todayWork, setTodayWork] = useState([]);
  const [pendingWork, setPendingWork] = useState([]);
  const [target, setTarget] = useState(null);
  const [report, setReport] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [selectedWork, setSelectedWork] = useState(null);
  const [completionSummary, setCompletionSummary] = useState("");
  const [completionPoints, setCompletionPoints] = useState("0");
  const [completing, setCompleting] = useState(false);
  const [stats, setStats] = useState({
    presentDays: 0,
    totalDays: 0,
    todayTasks: 0,
    pendingTasks: 0,
  });

  const user = JSON.parse(sessionStorage.getItem("gb_user") || "{}");
  const employeeId = user.employeeId || user.userId || "";

  useEffect(() => {
    loadDashboardData();
  }, [employeeId]);

  async function loadDashboardData() {
    if (!employeeId) {
      showErrorToast("Employee ID not found");
      return;
    }

    setLoading(true);
    try {
      const headers = authHeaders();
      const today = new Date().toISOString().split("T")[0];

      const results = await Promise.all([
        fetch(`${API}/attendance/personal/${employeeId}`, { headers }),
        fetch(`${API}/work/assigned/today/${employeeId}`, { headers }),
        fetch(`${API}/work/pending/${employeeId}`, { headers }),
        fetch(`${API}/target/get/${employeeId}/${"Current Month"}`, { headers }),
        fetch(`${API}/work/report/daily/${employeeId}`, { headers }),
      ]);

      const [attRes, todayRes, pendRes, targetRes, reportRes] = await Promise.all(
        results.map(r => r.json())
      );

      // Set data
      setAttendance(attRes.summary || {});
      const todayWorkItems = todayRes.workItems || [];
      setTodayWork(todayWorkItems);
      setPendingWork(pendRes.pendingWork || []);
      setTarget(targetRes.target);
      setReport(reportRes.report);

      // Create notifications for new work items
      const newNotifications = todayWorkItems.map(work => ({
        id: work._id,
        type: "work_assigned",
        title: "New Work Assigned",
        message: `New task: ${work.title}`,
        timestamp: new Date(work.createdAt || Date.now()),
        read: false,
      }));

      if (newNotifications.length > 0) {
        setNotifications(newNotifications);
      }

      // Calculate stats
      setStats({
        presentDays: attRes.summary?.presentDays || 0,
        totalDays: attRes.summary?.totalDays || 0,
        todayTasks: (todayRes.workItems || []).length,
        pendingTasks: (pendRes.pendingWork || []).length,
      });
    } catch (error) {
      console.error("Error loading dashboard:", error);
      showErrorToast("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }

  async function handleCompleteWork() {
    if (!selectedWork || !completionPoints) {
      showErrorToast("Enter completion points");
      return;
    }

    setCompleting(true);
    try {
      const res = await fetch(`${API}/work/complete/${selectedWork.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({
          completionSummary,
          completionPoints: parseInt(completionPoints),
        }),
      });

      const data = await res.json();
      if (data.success) {
        showSuccessToast("Work completed! Points added.");
        // Update work in todayWork
        setTodayWork(todayWork.filter(w => w.id !== selectedWork.id));
        setSelectedWork(null);
        setCompletionSummary("");
        setCompletionPoints("0");
      } else {
        showErrorToast(data.message || "Failed to complete work");
      }
    } catch (error) {
      console.error("Error completing work:", error);
      showErrorToast("Failed to complete work");
    } finally {
      setCompleting(false);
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
      <span className="text-lg">{icon}</span>
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-[#f7f7f7] p-4 sm:p-6">
      {/* Header with Notifications */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-[#171717]">My Dashboard</h1>
          <p className="mt-1 text-sm font-semibold text-[#666]">
            Welcome, {user.name || "Employee"}
          </p>
        </div>
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative rounded-full bg-white p-3 shadow-sm hover:bg-gray-50 transition"
          >
            <span className="text-xl">🔔</span>
            {notifications.length > 0 && (
              <span className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#e32028] text-[10px] font-bold text-white">
                {notifications.length}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 rounded-lg border border-[#e8e8e8] bg-white shadow-xl z-50 max-h-96 overflow-y-auto">
              <div className="border-b border-[#e8e8e8] bg-[#f9f9f9] p-4">
                <p className="text-sm font-black text-[#171717]">Notifications ({notifications.length})</p>
              </div>
              {notifications.length === 0 ? (
                <div className="p-4 text-center text-sm text-[#999]">No notifications</div>
              ) : (
                <div className="divide-y divide-[#e8e8e8]">
                  {notifications.map((notif) => (
                    <div key={notif.id} className="border-l-4 border-[#e32028] bg-red-50 p-3">
                      <p className="text-sm font-bold text-[#171717]">{notif.title}</p>
                      <p className="mt-1 text-[11px] text-[#666]">{notif.message}</p>
                      <p className="mt-2 text-[10px] text-[#999]">
                        {notif.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm">
          <p className="text-xs font-bold text-[#999]">ATTENDANCE</p>
          <p className="mt-2 text-2xl font-black text-[#171717]">
            {stats.presentDays}/{stats.totalDays}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-[#666]">Days present</p>
        </div>

        <div className="rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm">
          <p className="text-xs font-bold text-[#999]">TODAY'S WORK</p>
          <p className="mt-2 text-2xl font-black text-[#171717]">{stats.todayTasks}</p>
          <p className="mt-1 text-[11px] font-semibold text-[#666]">Tasks assigned</p>
        </div>

        <div className="rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm">
          <p className="text-xs font-bold text-[#999]">PENDING WORK</p>
          <p className="mt-2 text-2xl font-black text-[#171717]">{stats.pendingTasks}</p>
          <p className="mt-1 text-[11px] font-semibold text-[#666]">From yesterday</p>
        </div>

        <div className="rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm">
          <p className="text-xs font-bold text-[#999]">TARGET</p>
          <p className="mt-2 text-2xl font-black text-[#171717]">
            ₹{target?.targetAmount || 0}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-[#666]">This month</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 rounded-xl bg-white p-3 shadow-sm">
        <TabButton id="overview" label="Overview" icon="📊" />
        <TabButton id="attendance" label="Attendance" icon="📋" />
        <TabButton id="today-work" label="Today's Work" icon="📝" />
        <TabButton id="pending" label="Pending Work" icon="⏳" />
        <TabButton id="target" label="Target" icon="🎯" />
        <TabButton id="report" label="Daily Report" icon="📄" />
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
            <div className="rounded-2xl border border-[#e8e8e8] bg-white p-6 shadow-sm">
              <h2 className="text-lg font-black text-[#171717]">Quick Stats</h2>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between border-b border-[#e8e8e8] pb-2">
                  <span className="text-[#666]">Attendance Rate</span>
                  <span className="font-black text-[#171717]">
                    {stats.totalDays > 0
                      ? ((stats.presentDays / stats.totalDays) * 100).toFixed(1)
                      : 0}
                    %
                  </span>
                </div>
                <div className="flex justify-between border-b border-[#e8e8e8] pb-2">
                  <span className="text-[#666]">Tasks Completed Today</span>
                  <span className="font-black text-[#171717]">
                    {todayWork.filter(w => w.status === "completed").length}/{todayWork.length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#666]">Target Progress</span>
                  <span className="font-black text-[#171717]">
                    {target?.progress || "0%"}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Attendance Tab */}
          {activeTab === "attendance" && (
            <div className="rounded-2xl border border-[#e8e8e8] bg-white shadow-sm overflow-hidden">
              <div className="border-b border-[#e8e8e8] bg-[#f9f9f9] p-4">
                <h2 className="text-lg font-black text-[#171717]">Attendance Summary</h2>
              </div>
              <div className="p-4 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#666]">Total Working Days</span>
                  <span className="font-black text-[#171717]">{stats.totalDays}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#666]">Days Present</span>
                  <span className="font-black text-emerald-600">{stats.presentDays}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#666]">Days Absent</span>
                  <span className="font-black text-red-600">
                    {Math.max(0, stats.totalDays - stats.presentDays)}
                  </span>
                </div>
                <button
                  onClick={() => navigate("/employee/workspace/attendance")}
                  className="mt-4 w-full rounded-lg bg-[#e32028] px-4 py-2 text-sm font-black text-white hover:bg-[#c91d24]"
                >
                  View Detailed Attendance
                </button>
              </div>
            </div>
          )}

          {/* Today's Work Tab */}
          {activeTab === "today-work" && (
            <div className="rounded-2xl border border-[#e8e8e8] bg-white shadow-sm overflow-hidden">
              <div className="border-b border-[#e8e8e8] bg-[#f9f9f9] p-4">
                <h2 className="text-lg font-black text-[#171717]">Today's Assigned Work</h2>
              </div>
              <div className="p-4">
                {todayWork.length === 0 ? (
                  <p className="text-center text-sm text-[#999]">No work assigned today</p>
                ) : (
                  <div className="space-y-3">
                    {todayWork.map((work, i) => (
                      <div key={i} className="rounded-lg border-2 border-[#e8e8e8] p-4 bg-gradient-to-br from-white to-blue-50">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <p className="font-black text-[#171717] text-sm">{work.title}</p>
                            <p className="mt-1 text-[11px] text-[#666]">{work.description}</p>
                          </div>
                          <span
                            className={`ml-2 inline-flex rounded-full px-2 py-1 text-[10px] font-bold whitespace-nowrap ${
                              work.status === "completed"
                                ? "bg-emerald-100 text-emerald-700"
                                : work.status === "in_progress"
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-blue-100 text-blue-700"
                            }`}
                          >
                            {work.status}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-[#e8e8e8]">
                          <div>
                            <p className="text-[10px] text-[#999] font-bold uppercase">Priority</p>
                            <p className="text-xs font-bold text-[#171717] capitalize mt-0.5">{work.priority || "medium"}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] text-[#999] font-bold uppercase">Target Amount</p>
                            <p className="text-xs font-black text-[#e32028] mt-0.5">
                              {work.targetDetails?.amount ? `₹${work.targetDetails.amount}` : "-"}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => setSelectedWork(work)}
                          className="mt-3 w-full rounded-lg bg-[#e32028] px-3 py-2 text-xs font-black text-white transition hover:bg-[#c91d24]"
                        >
                          View & Complete
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Pending Work Tab */}
          {activeTab === "pending" && (
            <div className="rounded-2xl border border-[#e8e8e8] bg-white shadow-sm overflow-hidden">
              <div className="border-b border-[#e8e8e8] bg-[#f9f9f9] p-4">
                <h2 className="text-lg font-black text-[#171717]">Pending Work (Read-only)</h2>
              </div>
              <div className="p-4">
                {pendingWork.length === 0 ? (
                  <p className="text-center text-sm text-[#999]">✓ No pending work</p>
                ) : (
                  <div className="space-y-3">
                    {pendingWork.map((work, i) => (
                      <div key={i} className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-black text-[#171717]">{work.title}</p>
                            <p className="mt-1 text-[11px] text-[#666]">Status: {work.status}</p>
                          </div>
                          <span className="inline-flex rounded-full px-2 py-1 text-[10px] font-bold bg-amber-200 text-amber-700">
                            {work.daysOverdue} days overdue
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Target Tab */}
          {activeTab === "target" && (
            <div className="rounded-2xl border border-[#e8e8e8] bg-white shadow-sm overflow-hidden">
              <div className="border-b border-[#e8e8e8] bg-[#f9f9f9] p-4">
                <h2 className="text-lg font-black text-[#171717]">This Month's Target</h2>
              </div>
              <div className="p-4">
                {!target ? (
                  <p className="text-center text-sm text-[#999]">No target set for this month</p>
                ) : (
                  <div className="space-y-4">
                    <div className="rounded-lg bg-gradient-to-r from-blue-50 to-blue-100 p-4">
                      <p className="text-[11px] font-bold text-[#999]">TARGET TYPE</p>
                      <p className="mt-1 text-lg font-black text-[#171717]">
                        {target.targetTypeName || target.targetType}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-lg bg-emerald-50 p-3">
                        <p className="text-[11px] font-bold text-[#999]">GOAL</p>
                        <p className="mt-1 text-lg font-black text-emerald-600">
                          ₹{target.targetAmount}
                        </p>
                      </div>
                      <div className="rounded-lg bg-amber-50 p-3">
                        <p className="text-[11px] font-bold text-[#999]">ACHIEVED</p>
                        <p className="mt-1 text-lg font-black text-amber-600">
                          ₹{target.achievedAmount || 0}
                        </p>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] font-bold text-[#666] mb-2">
                        <span>PROGRESS</span>
                        <span>{target.progress}</span>
                      </div>
                      <div className="h-3 rounded-full bg-gray-200">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#e32028] to-orange-500 transition-all"
                          style={{ width: target.progress }}
                        />
                      </div>
                    </div>

                    <p className="text-[11px] text-[#999]">
                      Status: <span className="font-bold text-[#171717]">{target.status}</span>
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Report Tab */}
          {activeTab === "report" && (
            <div className="rounded-2xl border border-[#e8e8e8] bg-white shadow-sm overflow-hidden">
              <div className="border-b border-[#e8e8e8] bg-[#f9f9f9] p-4">
                <h2 className="text-lg font-black text-[#171717]">Daily Report</h2>
              </div>
              <div className="p-4">
                {!report ? (
                  <p className="text-center text-sm text-[#999]">No report submitted</p>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <p className="text-[11px] font-bold text-[#999]">PERIOD</p>
                      <p className="mt-1 font-black text-[#171717]">{report.period}</p>
                    </div>

                    {report.content && (
                      <div>
                        <p className="text-[11px] font-bold text-[#999]">SUMMARY</p>
                        <p className="mt-1 rounded-lg bg-gray-50 p-3 text-sm text-[#666]">
                          {report.content}
                        </p>
                      </div>
                    )}

                    <div>
                      <p className="text-[11px] font-bold text-[#999]">STATUS</p>
                      <p className="mt-1">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-[11px] font-bold ${
                            report.status === "submitted"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {report.status === "submitted" ? "✓ Submitted" : "Draft"}
                        </span>
                      </p>
                    </div>

                    <button
                      onClick={() => navigate("/employee/workspace/work/report")}
                      className="w-full rounded-lg bg-[#e32028] px-4 py-2 text-sm font-black text-white hover:bg-[#c91d24]"
                    >
                      Edit & Submit Report
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Work Detail & Completion Modal */}
      {selectedWork && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="border-b border-[#e8e8e8] bg-[#f9f9f9] px-6 py-4 flex justify-between items-center sticky top-0">
              <h2 className="text-xl font-black text-[#171717]">Work Details & Complete</h2>
              <button
                onClick={() => {
                  setSelectedWork(null);
                  setCompletionSummary("");
                  setCompletionPoints("0");
                }}
                className="text-[#999] hover:text-[#171717] text-2xl"
              >
                ✕
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {/* Work Details */}
              <div className="mb-6 rounded-lg bg-blue-50 border border-blue-200 p-4">
                <h3 className="text-sm font-black text-blue-700 uppercase mb-3">Work Details</h3>
                <div className="space-y-2">
                  <div>
                    <p className="text-[11px] font-bold text-[#999]">TITLE</p>
                    <p className="mt-1 font-black text-[#171717]">{selectedWork.title}</p>
                  </div>
                  {selectedWork.description && (
                    <div>
                      <p className="text-[11px] font-bold text-[#999]">DESCRIPTION</p>
                      <p className="mt-1 text-sm text-[#666]">{selectedWork.description}</p>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-4 mt-3">
                    <div>
                      <p className="text-[11px] font-bold text-[#999]">PRIORITY</p>
                      <p className="mt-1 text-sm font-bold capitalize text-[#171717]">{selectedWork.priority}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-[#999]">ASSIGNED DATE</p>
                      <p className="mt-1 text-sm font-bold text-[#171717]">
                        {new Date(selectedWork.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Completion Form */}
              <div className="mb-6 rounded-lg bg-green-50 border border-green-200 p-4">
                <h3 className="text-sm font-black text-green-700 uppercase mb-4">Mark as Complete</h3>
                <div className="space-y-4">
                  {/* Summary */}
                  <div>
                    <label className="block text-xs font-bold text-[#555] mb-1.5">
                      Completion Summary (Optional)
                    </label>
                    <textarea
                      value={completionSummary}
                      onChange={(e) => setCompletionSummary(e.target.value)}
                      placeholder="Describe what was accomplished..."
                      rows="3"
                      className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
                    />
                  </div>

                  {/* Completion Points */}
                  <div>
                    <label className="block text-xs font-bold text-[#555] mb-1.5">
                      Completion Points * (Required)
                    </label>
                    <input
                      type="number"
                      value={completionPoints}
                      onChange={(e) => setCompletionPoints(e.target.value)}
                      placeholder="0"
                      min="0"
                      max="100"
                      className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
                    />
                    <p className="mt-1 text-[11px] text-[#999]">Enter points earned for completing this work (0-100)</p>
                  </div>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex gap-3 border-t border-[#e8e8e8] pt-6">
                <button
                  onClick={() => {
                    setSelectedWork(null);
                    setCompletionSummary("");
                    setCompletionPoints("0");
                  }}
                  className="flex-1 rounded-lg border border-[#ddd] px-4 py-2 text-sm font-black text-[#555] transition hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCompleteWork}
                  disabled={completing || !completionPoints}
                  className="flex-1 rounded-lg bg-[#e32028] px-4 py-2 text-sm font-black text-white transition hover:bg-[#c91d24] disabled:opacity-60"
                >
                  {completing ? "Completing..." : `Complete & Add ${completionPoints} Points`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
