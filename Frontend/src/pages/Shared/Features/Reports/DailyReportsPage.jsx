import { useEffect, useState, useMemo } from "react";
import Avatar3D from "../../../../components/Shared/UI/Avatar3D";
import { showSuccessToast, showErrorToast } from "../../../../components/Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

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

function getTodayIST() {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().split("T")[0];
}

export default function DailyReportsPage() {
  const [reports, setReports] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userInfo] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });
  const [activeTab, setActiveTab] = useState("reports");
  const [showReportForm, setShowReportForm] = useState(false);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [editingReport, setEditingReport] = useState(null);
  const [editingTask, setEditingTask] = useState(null);
  const [reportForm, setReportForm] = useState({
    title: "",
    content: "",
    date: getTodayIST(),
  });
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    status: "pending",
    date: getTodayIST(),
  });

  useEffect(() => {
    fetchData();
  }, [userInfo]);

  async function fetchData() {
    try {
      setLoading(true);
      const userId = userInfo.employeeId || userInfo.userId;

      // Fetch reports
      const reportsRes = await fetch(
        `${API}/resources/reports?type=daily&employeeId=${userId}`,
        { headers: { Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}` } }
      );
      const reportsData = await reportsRes.json();
      setReports(reportsData.records || []);

      // Fetch tasks
      const tasksRes = await fetch(`${API}/resources/work?assignmentType=work`, {
        headers: { Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}` },
      });
      const tasksData = await tasksRes.json();
      const userTasks = (tasksData.records || []).filter(
        t => t.assignedTo === userId || t.assignedBy === userId
      );
      setTasks(userTasks);
    } catch (e) {
      console.error("Failed to fetch data:", e);
      showErrorToast("✕ Failed to load reports and tasks");
    } finally {
      setLoading(false);
    }
  }

  async function submitReport(e) {
    e.preventDefault();
    if (!reportForm.title.trim()) {
      showErrorToast("✕ Please enter report title");
      return;
    }
    if (!reportForm.content.trim()) {
      showErrorToast("✕ Please enter report content");
      return;
    }

    try {
      const method = editingReport ? "PUT" : "POST";
      const url = editingReport
        ? `${API}/resources/reports/${editingReport._id}`
        : `${API}/resources/reports`;

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
        },
        body: JSON.stringify({
          ...reportForm,
          type: "daily",
          employeeId: userInfo.employeeId || userInfo.userId,
          employeeName: userInfo.name || userInfo.displayName,
          period: reportForm.date,
          status: "submitted",
        }),
      });

      const data = await res.json();
      if (data.success || data._id) {
        showSuccessToast(editingReport ? "✓ Report updated!" : "✓ Report submitted!");
        setReportForm({ title: "", content: "", date: getTodayIST() });
        setEditingReport(null);
        setShowReportForm(false);
        fetchData();
      } else {
        showErrorToast("✕ Failed to submit report");
      }
    } catch (e) {
      console.error("Error:", e);
      showErrorToast("✕ Error submitting report");
    }
  }

  async function deleteReport(id) {
    if (!confirm("Delete this report?")) return;
    try {
      const res = await fetch(`${API}/resources/reports/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}` },
      });
      const data = await res.json();
      if (data.success) {
        showSuccessToast("✓ Report deleted!");
        fetchData();
      }
    } catch (e) {
      showErrorToast("✕ Failed to delete report");
    }
  }

  async function submitTask(e) {
    e.preventDefault();
    if (!taskForm.title.trim()) {
      showErrorToast("✕ Please enter task title");
      return;
    }

    try {
      const method = editingTask ? "PUT" : "POST";
      const url = editingTask
        ? `${API}/resources/work/${editingTask._id}`
        : `${API}/resources/work`;

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
        },
        body: JSON.stringify({
          ...taskForm,
          assignmentType: "work",
          assignedTo: userInfo.employeeId || userInfo.userId,
          assignedBy: userInfo.employeeId || userInfo.userId,
          createdAt: editingTask?.createdAt || new Date().toISOString(),
        }),
      });

      const data = await res.json();
      if (data.success || data._id) {
        showSuccessToast(editingTask ? "✓ Task updated!" : "✓ Task submitted!");
        setTaskForm({ title: "", description: "", status: "pending", date: getTodayIST() });
        setEditingTask(null);
        setShowTaskForm(false);
        fetchData();
      } else {
        showErrorToast("✕ Failed to submit task");
      }
    } catch (e) {
      console.error("Error:", e);
      showErrorToast("✕ Error submitting task");
    }
  }

  async function deleteTask(id) {
    if (!confirm("Delete this task?")) return;
    try {
      const res = await fetch(`${API}/resources/work/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}` },
      });
      const data = await res.json();
      if (data.success) {
        showSuccessToast("✓ Task deleted!");
        fetchData();
      }
    } catch (e) {
      showErrorToast("✕ Failed to delete task");
    }
  }

  const userReports = useMemo(() =>
    reports.filter(r => r.employeeId === (userInfo.employeeId || userInfo.userId)),
    [reports, userInfo]
  );

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f7f7f7]">
        <div className="text-center">
          <p className="font-bold text-[#666]">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f7f7] p-6">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-black text-[#171717]">📋 Daily Reports & Tasks</h1>
          <p className="mt-1 text-sm text-[#666]">Submit daily reports and manage your tasks</p>
        </div>

        {/* Tabs */}
        <div className="mb-6 flex gap-3">
          <button
            onClick={() => setActiveTab("reports")}
            className={`px-4 py-2 rounded-lg font-bold transition ${
              activeTab === "reports"
                ? "bg-[#e32028] text-white"
                : "bg-white text-[#666] border border-[#e8e8e8]"
            }`}
          >
            📊 Reports ({userReports.length})
          </button>
          <button
            onClick={() => setActiveTab("tasks")}
            className={`px-4 py-2 rounded-lg font-bold transition ${
              activeTab === "tasks"
                ? "bg-[#e32028] text-white"
                : "bg-white text-[#666] border border-[#e8e8e8]"
            }`}
          >
            ✅ Tasks ({tasks.length})
          </button>
        </div>

        {/* Reports Tab */}
        {activeTab === "reports" && (
          <div className="grid gap-6 lg:grid-cols-[350px_1fr]">
            {/* Report Form */}
            <div className="rounded-lg bg-white p-6 shadow-sm h-fit">
              <button
                onClick={() => {
                  setShowReportForm(!showReportForm);
                  setEditingReport(null);
                  setReportForm({ title: "", content: "", date: getTodayIST() });
                }}
                className="w-full rounded-lg bg-[#e32028] px-4 py-2 font-bold text-white hover:bg-[#c80811]"
              >
                {showReportForm ? "✕ Cancel" : "+ New Report"}
              </button>

              {showReportForm && (
                <form onSubmit={submitReport} className="mt-4 space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-[#666] mb-2">Report Title</label>
                    <input
                      type="text"
                      value={reportForm.title}
                      onChange={(e) => setReportForm({ ...reportForm, title: e.target.value })}
                      placeholder="e.g., Daily Progress Report"
                      className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm focus:border-[#e32028] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#666] mb-2">Date</label>
                    <input
                      type="date"
                      value={reportForm.date}
                      onChange={(e) => setReportForm({ ...reportForm, date: e.target.value })}
                      className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#666] mb-2">Content</label>
                    <textarea
                      value={reportForm.content}
                      onChange={(e) => setReportForm({ ...reportForm, content: e.target.value })}
                      placeholder="Enter your daily report..."
                      rows={6}
                      className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm focus:border-[#e32028] focus:outline-none"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 rounded-lg bg-green-600 px-4 py-2 font-bold text-white hover:bg-green-700"
                    >
                      {editingReport ? "Update Report" : "Submit Report"}
                    </button>
                    {editingReport && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingReport(null);
                          setReportForm({ title: "", content: "", date: getTodayIST() });
                        }}
                        className="px-3 rounded-lg bg-[#ddd] font-bold hover:bg-[#ccc]"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>

            {/* Reports List */}
            <div className="rounded-lg bg-white shadow-sm">
              <div className="border-b border-[#e8e8e8] p-4">
                <h2 className="font-bold text-[#171717]">Your Daily Reports</h2>
              </div>

              {userReports.length === 0 ? (
                <div className="p-8 text-center text-[#666]">
                  <p className="font-semibold">No reports yet</p>
                  <p className="text-sm">Create your first report to get started</p>
                </div>
              ) : (
                <div className="divide-y divide-[#e8e8e8]">
                  {userReports.map((report) => (
                    <div key={report._id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <h3 className="font-bold text-[#171717]">{report.title}</h3>
                          <p className="mt-1 text-xs text-[#999]">
                            📅 {formatDate(report.period || report.createdAt)} | 🕐 {formatTime(report.createdAt)}
                          </p>
                          <p className="mt-2 whitespace-pre-wrap text-sm text-[#555]">{report.content}</p>
                          <div className="mt-3 flex gap-2">
                            <button
                              onClick={() => {
                                setEditingReport(report);
                                setReportForm({
                                  title: report.title,
                                  content: report.content,
                                  date: (report.period || report.createdAt).split("T")[0],
                                });
                                setShowReportForm(true);
                              }}
                              className="rounded-lg bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700 hover:bg-blue-200"
                            >
                              ✏️ Edit
                            </button>
                            <button
                              onClick={() => deleteReport(report._id)}
                              className="rounded-lg bg-red-100 px-3 py-1 text-xs font-bold text-red-700 hover:bg-red-200"
                            >
                              🗑️ Delete
                            </button>
                          </div>
                        </div>
                        <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-bold ${
                          report.status === "reviewed" ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                        }`}>
                          {report.status || "pending"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tasks Tab */}
        {activeTab === "tasks" && (
          <div className="grid gap-6 lg:grid-cols-[350px_1fr]">
            {/* Task Form */}
            <div className="rounded-lg bg-white p-6 shadow-sm h-fit">
              <button
                onClick={() => {
                  setShowTaskForm(!showTaskForm);
                  setEditingTask(null);
                  setTaskForm({ title: "", description: "", status: "pending", date: getTodayIST() });
                }}
                className="w-full rounded-lg bg-[#e32028] px-4 py-2 font-bold text-white hover:bg-[#c80811]"
              >
                {showTaskForm ? "✕ Cancel" : "+ New Task"}
              </button>

              {showTaskForm && (
                <form onSubmit={submitTask} className="mt-4 space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-[#666] mb-2">Task Title</label>
                    <input
                      type="text"
                      value={taskForm.title}
                      onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                      placeholder="e.g., Client Meeting"
                      className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm focus:border-[#e32028] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#666] mb-2">Date</label>
                    <input
                      type="date"
                      value={taskForm.date}
                      onChange={(e) => setTaskForm({ ...taskForm, date: e.target.value })}
                      className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#666] mb-2">Description</label>
                    <textarea
                      value={taskForm.description}
                      onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                      placeholder="Task details..."
                      rows={4}
                      className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm focus:border-[#e32028] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#666] mb-2">Status</label>
                    <select
                      value={taskForm.status}
                      onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })}
                      className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm"
                    >
                      <option value="pending">📍 Pending</option>
                      <option value="in_progress">⏳ In Progress</option>
                      <option value="completed">✅ Completed</option>
                    </select>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 rounded-lg bg-green-600 px-4 py-2 font-bold text-white hover:bg-green-700"
                    >
                      {editingTask ? "Update Task" : "Submit Task"}
                    </button>
                    {editingTask && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTask(null);
                          setTaskForm({ title: "", description: "", status: "pending", date: getTodayIST() });
                        }}
                        className="px-3 rounded-lg bg-[#ddd] font-bold hover:bg-[#ccc]"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>

            {/* Tasks List */}
            <div className="rounded-lg bg-white shadow-sm">
              <div className="border-b border-[#e8e8e8] p-4">
                <h2 className="font-bold text-[#171717]">Your Tasks</h2>
              </div>

              {tasks.length === 0 ? (
                <div className="p-8 text-center text-[#666]">
                  <p className="font-semibold">No tasks yet</p>
                  <p className="text-sm">Create your first task to get started</p>
                </div>
              ) : (
                <div className="divide-y divide-[#e8e8e8]">
                  {tasks.map((task) => (
                    <div key={task._id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <h3 className="font-bold text-[#171717]">{task.title}</h3>
                          <p className="mt-1 text-sm text-[#555]">{task.description}</p>
                          <p className="mt-2 text-xs text-[#999]">
                            📅 {formatDate(task.createdAt)} | Priority: {task.priority || "Medium"}
                          </p>
                          <div className="mt-3 flex gap-2">
                            <button
                              onClick={() => {
                                setEditingTask(task);
                                setTaskForm({
                                  title: task.title,
                                  description: task.description || "",
                                  status: task.status || "pending",
                                  date: (task.createdAt || "").split("T")[0],
                                });
                                setShowTaskForm(true);
                              }}
                              className="rounded-lg bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700 hover:bg-blue-200"
                            >
                              ✏️ Edit
                            </button>
                            <button
                              onClick={() => deleteTask(task._id)}
                              className="rounded-lg bg-red-100 px-3 py-1 text-xs font-bold text-red-700 hover:bg-red-200"
                            >
                              🗑️ Delete
                            </button>
                          </div>
                        </div>
                        <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-bold ${
                          task.status === "completed" ? "bg-green-100 text-green-700" :
                          task.status === "in_progress" ? "bg-blue-100 text-blue-700" :
                          "bg-amber-100 text-amber-700"
                        }`}>
                          {task.status || "pending"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
