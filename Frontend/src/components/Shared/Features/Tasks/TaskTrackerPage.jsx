import { useCallback, useEffect, useMemo, useState } from "react";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

const STATUS_STYLES = {
  assigned: "bg-blue-50 text-blue-700 ring-blue-100",
  pending: "bg-amber-50 text-amber-700 ring-amber-100",
  in_progress: "bg-violet-50 text-violet-700 ring-violet-100",
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-100",
};

const PRIORITY_STYLES = {
  low: "bg-slate-50 text-slate-600",
  medium: "bg-blue-50 text-blue-700",
  high: "bg-orange-50 text-orange-700",
  urgent: "bg-red-50 text-[#e32028]",
};

function todayValue() {
  return new Date().toISOString().split("T")[0];
}

function authHeaders(json = false) {
  let user = {};
  try {
    user = JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    user = {};
  }
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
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

function statusText(status) {
  return String(status || "assigned").replace("_", " ");
}

function isDueSoon(value) {
  if (!value) return false;
  const today = new Date();
  const due = new Date(value);
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  const days = Math.ceil((due - today) / 86400000);
  return days >= 0 && days <= 2;
}

function emptyForm(assignmentType) {
  return {
    title: "",
    description: "",
    assignedTo: "",
    priority: "medium",
    dueDate: todayValue(),
    assignmentType: assignmentType === "all" ? "work" : assignmentType,
    targetDetails: "",
  };
}

function SummaryTile({ label, value, tone, active = false, onClick }) {
  const tones = {
    assigned: "bg-blue-50 text-blue-700",
    progress: "bg-violet-50 text-violet-700",
    completed: "bg-emerald-50 text-emerald-700",
    pending: "bg-amber-50 text-amber-700",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
        active ? "border-[#e32028] ring-4 ring-red-50" : "border-[#eeeeee]"
      }`}
    >
      <p className="text-xs font-black uppercase tracking-wide text-[#777]">{label}</p>
      <p className={`mt-2 text-2xl font-black ${tones[tone] || "text-[#171717]"}`}>{value}</p>
    </button>
  );
}

export default function TaskTrackerPage({
  mode = "mine",
  view = "active",
  assignmentType = "work",
  title,
}) {
  const [user] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });
  const canAssign = user.role === "super_admin" || (user.role === "admin" && user.adminType === "manager");
  const canEdit = mode === "assign" && canAssign;
  const isManageMode = mode === "assign" || mode === "view";
  const [employees, setEmployees] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(() => emptyForm(assignmentType));
  const [editingTaskId, setEditingTaskId] = useState("");
  const [completionTask, setCompletionTask] = useState(null);
  const [completionSummary, setCompletionSummary] = useState("");
  const [summaryFilter, setSummaryFilter] = useState(view);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (assignmentType !== "all") params.set("assignmentType", assignmentType);
      const requests = [
        fetch(`${API}/resources/work?${params}`, { headers: authHeaders() }).then((response) => response.json()),
      ];
      if (canEdit) {
        requests.push(fetch(`${API}/attendance/employees-list?includeAll=true`).then((response) => response.json()));
      }
      const [taskData, employeeData] = await Promise.all(requests);
      if (!taskData.success) throw new Error(taskData.message || "Unable to load work.");
      setTasks(taskData.records || []);
      if (employeeData) {
        const companyAccess = user.role === "super_admin"
          || ["admin", "hr", "administrative"].includes(user.adminType || "");
        setEmployees((employeeData.employees || []).filter((employee) => {
          if (user.role === "super_admin") {
            return employee.role === "employee" || employee.adminType === "manager";
          }
          return employee.role === "employee"
            && (companyAccess || !user.department || employee.department === user.department);
        }));
      }
    } catch (error) {
      setTasks([]);
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }, [assignmentType, canEdit, user.adminType, user.department, user.role]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    setSummaryFilter(view);
  }, [view]);

  const employeeMap = useMemo(
    () => new Map(employees.map((employee) => [employee.employeeId, employee])),
    [employees],
  );

  const visibleTasks = useMemo(() => tasks.filter((task) => {
    if (summaryFilter === "completed") return task.status === "completed";
    if (summaryFilter === "assigned") return task.status === "assigned";
    if (summaryFilter === "pending") return task.status === "pending" || (task.status !== "completed" && isDueSoon(task.dueDate));
    if (summaryFilter === "in-progress") return task.status === "in_progress";
    if (summaryFilter === "active") return task.status !== "completed";
    return true;
  }), [summaryFilter, tasks]);

  const summary = useMemo(() => ({
    assigned: tasks.filter((task) => task.status === "assigned").length,
    inProgress: tasks.filter((task) => task.status === "in_progress").length,
    completed: tasks.filter((task) => task.status === "completed").length,
    pending: tasks.filter((task) => task.status === "pending" || (task.status !== "completed" && isDueSoon(task.dueDate))).length,
  }), [tasks]);

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submitTask(event) {
    event.preventDefault();
    setMessage("");
    const target = employeeMap.get(form.assignedTo);
    try {
      const response = await fetch(`${API}/resources/work${editingTaskId ? `/${editingTaskId}` : ""}`, {
        method: editingTaskId ? "PUT" : "POST",
        headers: authHeaders(true),
        body: JSON.stringify({
          ...form,
          department: target?.department || user.department || "",
        }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Work save failed.");
      setForm(emptyForm(assignmentType));
      setEditingTaskId("");
      setMessage(editingTaskId ? "Work updated successfully." : "Work assigned successfully.");
      await fetchData();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function updateStatus(task, status, summaryText = "") {
    setMessage("");
    try {
      const response = await fetch(`${API}/resources/work/${task._id}`, {
        method: "PUT",
        headers: authHeaders(true),
        body: JSON.stringify({
          status,
          completionSummary: summaryText,
          completedAt: status === "completed" ? new Date().toISOString() : null,
        }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Work update failed.");
      setCompletionTask(null);
      setCompletionSummary("");
      setMessage(status === "completed" ? "Work completed and summary submitted." : "Work started.");
      await fetchData();
    } catch (error) {
      setMessage(error.message);
    }
  }

  function editTask(task) {
    setEditingTaskId(task._id);
    setForm({
      title: task.title || "",
      description: task.description || "",
      assignedTo: task.assignedTo || "",
      priority: task.priority || "medium",
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : todayValue(),
      assignmentType: task.assignmentType || (assignmentType === "all" ? "work" : assignmentType),
      targetDetails: task.targetDetails || "",
    });
    setMessage("");
  }

  function cancelEdit() {
    setEditingTaskId("");
    setForm(emptyForm(assignmentType));
  }

  async function deleteTask(task) {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    try {
      const response = await fetch(`${API}/resources/work/${task._id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Delete failed.");
      setMessage("Work deleted successfully.");
      await fetchData();
    } catch (error) {
      setMessage(error.message);
    }
  }

  const pageTitle = title || (assignmentType === "target"
    ? "Assign Employee Target"
    : isManageMode
      ? "Work Management"
      : view === "completed"
        ? "Completed Work"
        : "Assigned Work");
  const eyebrow = assignmentType === "target" ? "Targets" : assignmentType === "all" ? "Team Work" : "Work";

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <header className="mb-5 rounded-2xl border border-[#eeeeee] bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">{eyebrow}</p>
            <h1 className="mt-1 text-2xl font-black text-[#171717] sm:text-3xl">{pageTitle}</h1>
            <p className="mt-2 max-w-2xl text-sm font-medium leading-6 text-[#666]">
              {canEdit
                ? "Assign work, set priorities, and track employee progress from the connected work database."
                : isManageMode
                  ? "Review assigned, in-progress, and completed team work with submitted summaries."
                  : "Start your assigned work and submit a completion summary when it is done."}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[32rem]">
            <SummaryTile label="Assigned" value={summary.assigned} tone="assigned" active={summaryFilter === "assigned"} onClick={() => setSummaryFilter("assigned")} />
            <SummaryTile label="Progress" value={summary.inProgress} tone="progress" active={summaryFilter === "in-progress"} onClick={() => setSummaryFilter("in-progress")} />
            <SummaryTile label="Completed" value={summary.completed} tone="completed" active={summaryFilter === "completed"} onClick={() => setSummaryFilter("completed")} />
            <SummaryTile label="Pending" value={summary.pending} tone="pending" active={summaryFilter === "pending"} onClick={() => setSummaryFilter("pending")} />
          </div>
        </div>
      </header>

      {message ? <p className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-[#e32028]">{message}</p> : null}

      <div className={`grid gap-5 ${canEdit ? "xl:grid-cols-[25rem_1fr]" : ""}`}>
        {canEdit ? (
          <form onSubmit={submitTask} className="h-fit rounded-2xl border border-[#eeeeee] bg-white p-5 shadow-sm">
            <div className="mb-4">
              <p className="text-xs font-black uppercase tracking-wide text-[#e32028]">{editingTaskId ? "Edit Assignment" : "New Assignment"}</p>
              <h2 className="mt-1 text-xl font-black text-[#171717]">
                {assignmentType === "target" ? "Target Details" : "Work Details"}
              </h2>
            </div>
            <div className="space-y-3">
              <input name="title" value={form.title} onChange={change} placeholder={assignmentType === "target" ? "Target title" : "Work title"} required className="min-h-11 w-full rounded-xl border border-[#dddddd] bg-[#fbfbfb] px-3 text-sm font-semibold outline-none focus:border-[#e32028] focus:bg-white" />
              <select name="assignedTo" value={form.assignedTo} onChange={change} required className="min-h-11 w-full rounded-xl border border-[#dddddd] bg-[#fbfbfb] px-3 text-sm font-semibold outline-none focus:border-[#e32028] focus:bg-white">
                <option value="">Select employee</option>
                {employees.map((employee) => (
                  <option key={employee.employeeId} value={employee.employeeId}>
                    {employee.name} - {employee.employeeId}{employee.adminType === "manager" ? " (Manager)" : ""}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <select name="priority" value={form.priority} onChange={change} className="min-h-11 rounded-xl border border-[#dddddd] bg-[#fbfbfb] px-3 text-sm font-semibold outline-none focus:border-[#e32028] focus:bg-white">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
                <input name="dueDate" value={form.dueDate} onChange={change} type="date" className="min-h-11 rounded-xl border border-[#dddddd] bg-[#fbfbfb] px-3 text-sm font-semibold outline-none focus:border-[#e32028] focus:bg-white" />
              </div>
              <textarea name="description" value={form.description} onChange={change} placeholder="Instructions and expected result" rows={4} required className="w-full rounded-xl border border-[#dddddd] bg-[#fbfbfb] p-3 text-sm font-semibold outline-none focus:border-[#e32028] focus:bg-white" />
              {assignmentType === "target" ? (
                <textarea name="targetDetails" value={form.targetDetails} onChange={change} placeholder="Target value, measurement, or milestone" rows={3} required className="w-full rounded-xl border border-[#dddddd] bg-[#fbfbfb] p-3 text-sm font-semibold outline-none focus:border-[#e32028] focus:bg-white" />
              ) : null}
              <button className="min-h-11 w-full rounded-xl bg-[#e32028] text-sm font-black text-white shadow-sm transition hover:bg-[#c91b22]">
                {editingTaskId ? "Update" : assignmentType === "target" ? "Assign Target" : "Assign Work"}
              </button>
              {editingTaskId ? <button type="button" onClick={cancelEdit} className="min-h-11 w-full rounded-xl border border-[#dddddd] text-sm font-black text-[#555] transition hover:bg-[#f7f7f7]">Cancel Edit</button> : null}
            </div>
          </form>
        ) : null}

        <section className="overflow-hidden rounded-2xl border border-[#eeeeee] bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-[#eeeeee] bg-[#fbfbfb] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-black text-[#171717]">{visibleTasks.length} records</p>
            <p className="text-xs font-bold capitalize text-[#777]">Current view: {summaryFilter.replace("-", " ")}</p>
          </div>
          {loading ? <p className="p-10 text-center text-sm font-bold text-[#777]">Loading...</p> : null}
          {!loading && visibleTasks.length === 0 ? <p className="p-10 text-center text-sm font-bold text-[#777]">No work found.</p> : null}
          <div className="divide-y divide-[#eeeeee]">
            {visibleTasks.map((task) => {
              const priority = task.priority || "medium";
              const status = task.status || "assigned";
              return (
                <article key={task._id} className="p-4 transition hover:bg-[#fffafa]">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-black text-[#171717]">{task.title}</h2>
                        <span className={`rounded-full px-2.5 py-1 text-[0.68rem] font-black uppercase ${PRIORITY_STYLES[priority] || PRIORITY_STYLES.medium}`}>
                          {priority}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-bold text-[#777]">
                        Employee: {task.assignedTo} | Assigned by: {task.assignedBy} | Due: {formatDate(task.dueDate)}
                      </p>
                      <p className="mt-2 text-sm font-medium leading-6 text-[#555]">{task.description}</p>
                      {task.targetDetails ? <p className="mt-2 rounded-xl bg-blue-50 p-3 text-sm font-bold text-blue-800">Target: {task.targetDetails}</p> : null}
                      {task.startedAt ? <p className="mt-2 text-xs font-bold text-violet-700">Started: {formatDate(task.startedAt, true)}</p> : null}
                      {task.completionSummary ? (
                        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                          <p className="text-xs font-black uppercase tracking-wide text-emerald-700">Completion Summary</p>
                          <p className="mt-1 text-sm font-semibold leading-6 text-emerald-950">{task.completionSummary}</p>
                          <p className="mt-2 text-xs font-bold text-emerald-700">Completed: {formatDate(task.completedAt, true)}</p>
                        </div>
                      ) : null}
                    </div>
                    <span className={`w-fit rounded-full px-3 py-1 text-xs font-black capitalize ring-1 ${STATUS_STYLES[status] || STATUS_STYLES.assigned}`}>
                      {statusText(status)}
                    </span>
                  </div>

                  {canEdit ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button type="button" onClick={() => editTask(task)} className="rounded-xl bg-[#171717] px-3 py-2 text-xs font-black text-white transition hover:bg-black">Edit</button>
                      <button type="button" onClick={() => deleteTask(task)} className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-black text-white transition hover:bg-rose-700">Delete</button>
                    </div>
                  ) : !isManageMode && task.status !== "completed" ? (
                    <div className="mt-4">
                      {task.status !== "in_progress" ? (
                        <button type="button" onClick={() => updateStatus(task, "in_progress")} className="rounded-xl bg-[#171717] px-4 py-2.5 text-xs font-black text-white transition hover:bg-black">Start Progress</button>
                      ) : (
                        <button type="button" onClick={() => { setCompletionTask(task); setCompletionSummary(""); }} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-black text-white transition hover:bg-emerald-700">Complete Work</button>
                      )}
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        </section>
      </div>

      {completionTask ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              updateStatus(completionTask, "completed", completionSummary);
            }}
            className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl"
          >
            <h2 className="text-xl font-black text-[#171717]">Complete Work</h2>
            <p className="mt-1 text-sm font-semibold text-[#777]">{completionTask.title}</p>
            <label className="mt-4 block text-sm font-black text-[#333]">
              Completion summary
              <textarea value={completionSummary} onChange={(event) => setCompletionSummary(event.target.value)} rows={5} minLength={10} required placeholder="Explain what was completed, result, and important notes." className="mt-2 w-full rounded-xl border border-[#dddddd] p-3 text-sm font-semibold outline-none focus:border-emerald-500" />
            </label>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setCompletionTask(null)} className="min-h-11 rounded-xl bg-[#eeeeee] text-sm font-black text-[#555]">Cancel</button>
              <button className="min-h-11 rounded-xl bg-emerald-600 text-sm font-black text-white">Submit Completed</button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
