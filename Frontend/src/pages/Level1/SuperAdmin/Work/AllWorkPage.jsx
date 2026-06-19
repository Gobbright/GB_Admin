import { useEffect, useMemo, useState } from "react";
import Avatar3D from "../../../../components/Shared/UI/Avatar3D";
import { showSuccessToast, showErrorToast } from "../../../../components/Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

const STATUS_STYLES = {
  assigned: "bg-blue-50 text-blue-700",
  pending: "bg-amber-50 text-amber-700",
  in_progress: "bg-violet-50 text-violet-700",
  completed: "bg-emerald-50 text-emerald-700",
};

function authHeaders() {
  let user = {};
  try {
    user = JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    user = {};
  }
  return {
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-role": sessionStorage.getItem("gb_role") || user.role || "",
    "x-admin-type": user.adminType || "",
    "x-department": user.department || "",
    "x-user-name": user.name || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

function formatDate(value, withTime = false) {
  if (!value) return "--";
  return new Date(value).toLocaleString("en-IN", withTime
    ? { dateStyle: "medium", timeStyle: "short" }
    : { dateStyle: "medium" });
}

function personLabel(person = {}) {
  if (person.role === "admin" && person.adminType === "manager") return "Manager";
  if (person.role === "employee") return "Employee";
  return person.adminType || person.role || "User";
}

function isWorkPerson(person = {}) {
  return person.role === "employee" || (person.role === "admin" && person.adminType === "manager");
}

function statusText(value = "assigned") {
  return value.replace("_", " ");
}

function StatCard({ label, value, tone = "text-[#171717]" }) {
  return (
    <div className="rounded-xl border border-[#eeeeee] bg-white p-3 shadow-sm">
      <p className="text-[0.65rem] font-black uppercase text-[#777]">{label}</p>
      <p className={`mt-1 text-2xl font-black ${tone}`}>{value}</p>
    </div>
  );
}

export default function AllWorkPage({ view = "all" }) {
  const [people, setPeople] = useState([]);
  const [work, setWork] = useState([]);
  const [reports, setReports] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [activeTab, setActiveTab] = useState("people");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setMessage("");
      try {
        const [peopleData, workData, reportData] = await Promise.all([
          fetch(`${API}/employees/users/all`, { signal: controller.signal }).then((response) => response.json()),
          fetch(`${API}/resources/work`, { headers: authHeaders(), signal: controller.signal }).then((response) => response.json()),
          fetch(`${API}/resources/reports?type=daily`, { headers: authHeaders(), signal: controller.signal }).then((response) => response.json()),
        ]);
        if (!workData.success) throw new Error(workData.message || "Unable to load work records.");
        setPeople((peopleData.users || []).filter(isWorkPerson));
        setWork(workData.records || []);
        setReports(reportData.records || []);
      } catch (error) {
        if (error.name !== "AbortError") setMessage(error.message || "Unable to load all work.");
      } finally {
        setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, []);

  const peopleMap = useMemo(() => new Map(people.map((person) => [person.employeeId, person])), [people]);

  const visibleWork = useMemo(() => work.filter((task) => {
    if (view === "completed") return task.status === "completed";
    if (view === "assigned") return task.status === "assigned" || task.status === "pending";
    if (view === "in-progress") return task.status === "in_progress";
    return true;
  }), [view, work]);

  const selectedPerson = peopleMap.get(selectedId);
  const selectedWork = useMemo(() => {
    if (!selectedId) return visibleWork;
    return visibleWork.filter((task) => task.assignedTo === selectedId || task.assignedBy === selectedId);
  }, [selectedId, visibleWork]);

  const summary = useMemo(() => ({
    total: visibleWork.length,
    assigned: visibleWork.filter((task) => task.status === "assigned").length,
    progress: visibleWork.filter((task) => task.status === "in_progress").length,
    completed: visibleWork.filter((task) => task.status === "completed").length,
    pending: visibleWork.filter((task) => task.status === "pending").length,
  }), [visibleWork]);

  const peopleRows = useMemo(() => people.map((person) => {
    const id = person.employeeId;
    const assignedTo = work.filter((task) => task.assignedTo === id);
    const assignedBy = work.filter((task) => task.assignedBy === id);
    return {
      person,
      assignedTo,
      assignedBy,
      total: assignedTo.length + assignedBy.length,
      completed: [...assignedTo, ...assignedBy].filter((task) => task.status === "completed").length,
    };
  }).sort((a, b) => b.total - a.total || a.person.employeeId.localeCompare(b.person.employeeId)), [people, work]);

  const managerReports = useMemo(() => reports.filter((report) => {
    const person = peopleMap.get(report.employeeId);
    return person?.role === "admin" && person.adminType === "manager" && report.title?.toLowerCase().includes("team work result");
  }), [peopleMap, reports]);

  async function markReviewed(report) {
    await fetch(`${API}/resources/reports/${report._id}`, {
      method: "PUT",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "reviewed",
        reviewedBy: "SUPER_ADMIN",
        reviewedAt: new Date().toISOString(),
      }),
    });
    setReports((current) => current.map((item) => (
      item._id === report._id ? { ...item, status: "reviewed" } : item
    )));
  }

  async function deleteWork(workId) {
    if (!confirm("Delete this work assignment?")) return;
    try {
      const res = await fetch(`${API}/resources/work/${workId}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = await res.json();
      if (data.success) {
        showSuccessToast("✓ Work deleted!");
        setWork((current) => current.filter(w => w._id !== workId));
      } else {
        showErrorToast("✕ Failed to delete work");
      }
    } catch (e) {
      console.error("Error:", e);
      showErrorToast("✕ Error deleting work");
    }
  }

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <header className="mb-5 rounded-2xl border border-[#eeeeee] bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Super Admin Work</p>
            <h1 className="mt-1 text-2xl font-black text-[#171717] sm:text-3xl">All Work Overview</h1>
            <p className="mt-2 text-sm font-semibold text-[#666]">View work details and track progress across all managers and employees.</p>
          </div>

          {/* Dropdown at top-right */}
          <div className="flex flex-col gap-3 lg:min-w-[250px]">
            <label className="text-xs font-black uppercase text-[#666]">Select Person</label>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="rounded-lg border border-[#ddd] px-3 py-2 text-sm font-semibold focus:border-[#e32028] focus:outline-none"
            >
              <option value="">📊 Show All Work</option>
              {peopleRows.map(({ person, total }) => (
                <option key={person.employeeId} value={person.employeeId}>
                  {person.name} ({personLabel(person)}) - {total} work
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <StatCard label="All" value={summary.total} />
          <StatCard label="Assigned" value={summary.assigned} tone="text-blue-700" />
          <StatCard label="Progress" value={summary.progress} tone="text-violet-700" />
          <StatCard label="Completed" value={summary.completed} tone="text-emerald-700" />
          <StatCard label="Pending" value={summary.pending} tone="text-amber-700" />
        </div>
      </header>


      <div className="mb-4 flex flex-wrap gap-2">
        {[
          ["people", "People Work"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`rounded-xl px-4 py-2 text-sm font-black ${activeTab === id ? "bg-[#e32028] text-white" : "bg-white text-[#555] ring-1 ring-[#eeeeee]"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {message ? <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-[#e32028]">{message}</p> : null}
      {loading ? <p className="rounded-2xl bg-white p-10 text-center text-sm font-bold text-[#777]">Loading all work...</p> : null}

      {!loading && activeTab === "people" ? (
        <section className="rounded-2xl border border-[#eeeeee] bg-white shadow-sm">
            <div className="border-b border-[#eeeeee] bg-[#fbfbfb] p-4">
              <h2 className="text-base font-black text-[#171717]">
                {selectedPerson ? `${selectedPerson.name} Work` : "All Company Work"}
              </h2>
              <p className="mt-1 text-xs font-bold text-[#777]">{selectedWork.length} work records</p>
            </div>
            {selectedWork.length === 0 ? <p className="p-10 text-center text-sm font-bold text-[#777]">No work found.</p> : null}
            <div className="divide-y divide-[#eeeeee]">
              {selectedWork.map((task) => {
                const assignee = peopleMap.get(task.assignedTo);
                const assigner = peopleMap.get(task.assignedBy);
                const status = task.status || "assigned";
                return (
                  <article key={task._id} className="p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div>
                        <h3 className="text-sm font-black text-[#171717]">{task.title}</h3>
                        <p className="mt-1 text-xs font-bold text-[#777]">
                          To: {assignee?.name || task.assignedTo} | By: {assigner?.name || task.assignedBy}
                        </p>
                        <p className="mt-1 text-xs font-semibold text-[#999]">Due: {formatDate(task.dueDate)} | Priority: {task.priority || "medium"}</p>
                      </div>
                      <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3">
                        <span className={`w-fit rounded-full px-3 py-1 text-xs font-black capitalize ${STATUS_STYLES[status] || STATUS_STYLES.assigned}`}>
                          {statusText(status)}
                        </span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => window.location.href = `/manager/workspace/manager-assigned-work?taskId=${task._id}`}
                            className="rounded-lg bg-blue-100 px-2 py-1 text-xs font-bold text-blue-700 hover:bg-blue-200"
                            title="Edit"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            onClick={() => deleteWork(task._id)}
                            className="rounded-lg bg-red-100 px-2 py-1 text-xs font-bold text-red-700 hover:bg-red-200"
                            title="Delete"
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      </div>
                    </div>
                    <p className="mt-3 text-sm font-medium leading-6 text-[#555]">{task.description}</p>
                    {task.targetDetails ? <p className="mt-2 rounded-xl bg-blue-50 p-3 text-sm font-bold text-blue-800">Target: {task.targetDetails}</p> : null}

                    {/* Time Tracking for Sales Team */}
                    {assigner?.adminType === "sales_manager" || assignee?.adminType === "sales_manager" ? (
                      <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 p-3">
                        <p className="text-xs font-black uppercase text-blue-700">🕐 Sales Team Time Tracking</p>
                        <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <p className="font-semibold text-blue-900">In Time</p>
                            <p className="text-blue-700">{task.inTime ? formatDate(task.inTime, true) : "Not marked"}</p>
                          </div>
                          <div>
                            <p className="font-semibold text-blue-900">Out Time</p>
                            <p className="text-blue-700">{task.outTime ? formatDate(task.outTime, true) : "Not marked"}</p>
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {/* Screenshot Time for Creative Team */}
                    {assigner?.department === "Creative" || assignee?.department === "Creative" ? (
                      <div className="mt-3 rounded-xl border border-purple-200 bg-purple-50 p-3">
                        <p className="text-xs font-black uppercase text-purple-700">📸 Screenshot Time Tracking</p>
                        <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <p className="font-semibold text-purple-900">Screenshot In</p>
                            <p className="text-purple-700">{task.screenshotInTime ? formatDate(task.screenshotInTime, true) : "Not marked"}</p>
                          </div>
                          <div>
                            <p className="font-semibold text-purple-900">Screenshot Out</p>
                            <p className="text-purple-700">{task.screenshotOutTime ? formatDate(task.screenshotOutTime, true) : "Not marked"}</p>
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {task.completionSummary ? (
                      <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                        <p className="text-xs font-black uppercase text-emerald-700">Completion Summary</p>
                        <p className="mt-1 text-sm font-semibold text-emerald-950">{task.completionSummary}</p>
                        <p className="mt-2 text-xs font-bold text-emerald-700">Completed: {formatDate(task.completedAt, true)}</p>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          </section>
      ) : null}

    </div>
  );
}
