import { useCallback, useEffect, useMemo, useState } from "react";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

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

function dateKey(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-CA");
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function htmlText(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function exportTasksPdf(tasks, title) {
  const rows = tasks.map((task) => `
    <tr>
      <td>${htmlText(task.title)}</td>
      <td>${htmlText(task.clientName || "-")}</td>
      <td>${htmlText(task.assignedTo)}</td>
      <td>${htmlText(task.priority)}</td>
      <td>${htmlText(statusText(task.status))}</td>
      <td>${htmlText(formatDate(task.dueDate))}</td>
      <td>${htmlText(task.description)}</td>
    </tr>
  `).join("");
  const win = window.open("", "_blank", "width=1200,height=800");
  if (!win) return;
  win.document.write(`
    <html><head><title>${htmlText(title)}</title><style>
      @page{size:A4 landscape;margin:10mm}
      *{box-sizing:border-box}
      body{font-family:Arial,sans-serif;color:#171717;margin:0;padding:12px}
      h1{font-size:18px;margin:0 0 12px}
      table{border-collapse:collapse;width:100%;table-layout:fixed;font-size:10px}
      th,td{border:1px solid #ddd;padding:6px;text-align:left;vertical-align:top;word-break:break-word}
      th{background:#f5f5f5}
    </style></head><body><h1>${htmlText(title)}</h1><table><thead><tr>
      <th>Work</th><th>Client</th><th>Employee</th><th>Priority</th><th>Status</th><th>Due</th><th>Description</th>
    </tr></thead><tbody>${rows || "<tr><td colspan='7'>No data</td></tr>"}</tbody></table></body></html>
  `);
  win.document.close();
  win.focus();
  win.print();
}

function emptyForm(assignmentType) {
  return {
    title: "",
    description: "",
    clientName: "",
    clientId: "",
    assignedTo: "",
    priority: "medium",
    dueDate: todayValue(),
    assignmentType: assignmentType === "all" ? "work" : assignmentType,
    targetDetails: "",
  };
}

function emptyClientForm() {
  return {
    leadName: "",
    companyName: "",
    contactPerson: "",
    phone: "",
    email: "",
    city: "",
    requirementDetails: "",
  };
}

export default function TaskTrackerPage({
  mode = "mine",
  view = "active",
  assignmentType = "work",
  clientOnly = false,
  targetScope = "all",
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
  const [clients, setClients] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(() => emptyForm(assignmentType));
  const [editingTaskId, setEditingTaskId] = useState("");
  const [completionTask, setCompletionTask] = useState(null);
  const [completionSummary, setCompletionSummary] = useState("");
  const [completionFiles, setCompletionFiles] = useState([]);
  const [completionUploading, setCompletionUploading] = useState(false);
  const [summaryFilter, setSummaryFilter] = useState(view);
  const [clientForm, setClientForm] = useState(() => emptyClientForm());
  const [showClientForm, setShowClientForm] = useState(false);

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
        requests.push(fetch(`${API}/leads?employeeId=${user.employeeId || user.userId || ""}&ownOnly=true`, { headers: authHeaders() }).then((response) => response.json()));
      }
      const [taskData, employeeData, clientData] = await Promise.all(requests);
      if (!taskData.success) throw new Error(taskData.message || "Unable to load work.");
      setTasks(taskData.records || []);
      if (clientData?.success) setClients(clientData.leads || []);
      if (employeeData) {
        const companyAccess = user.role === "super_admin"
          || ["admin", "hr", "administrative"].includes(user.adminType || "");
        setEmployees((employeeData.employees || []).filter((employee) => {
          const identity = [
            employee.department,
            employee.team,
            employee.position,
            employee.designation,
            employee.bde,
          ].join(" ").toLowerCase();
          if (targetScope === "sales-managers") {
            return employee.role === "admin"
              && employee.adminType === "manager"
              && (identity.includes("sales") || identity.includes("crm") || ["SALES001", "CRM001"].includes(employee.employeeId || employee.userId));
          }
          if (targetScope === "bde-employees") {
            return employee.role === "employee"
              && (identity.includes("business development")
                || identity.includes("bde")
                || identity.includes("sales")
                || identity.includes("crm"));
          }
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
  }, [assignmentType, canEdit, targetScope, user.adminType, user.department, user.role]);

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
    if (summaryFilter === "pending") return task.status === "pending";
    if (summaryFilter === "in-progress") return task.status === "in_progress";
    if (summaryFilter === "today") {
      const today = todayValue();
      return [task.dueDate, task.createdAt, task.updatedAt].some((value) => dateKey(value) === today);
    }
    if (summaryFilter === "active") return task.status !== "completed";
    return true;
  }), [summaryFilter, tasks]);

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function changeClient(event) {
    setClientForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submitClient(event) {
    event.preventDefault();
    setMessage("");
    try {
      const response = await fetch(`${API}/leads`, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({
          ...clientForm,
          createdBy: user.employeeId || user.userId || "",
          sourceBy: `${user.department || user.team || "Department"} Manager`,
        }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Client save failed.");
      setClients((current) => [data.lead, ...current]);
      setClientForm(emptyClientForm());
      setShowClientForm(false);
      setMessage("Client added successfully.");
    } catch (error) {
      setMessage(error.message);
    }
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
      setSummaryFilter("assigned");
      await fetchData();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function uploadCompletionFiles(task) {
    if (!completionFiles.length) return [];
    setCompletionUploading(true);
    try {
      const uploaded = [];
      for (const file of completionFiles.slice(0, 4)) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("category", "report");
        formData.append("relatedTo", task._id || task.id || "");
        const response = await fetch(`${API}/uploads`, {
          method: "POST",
          headers: authHeaders(),
          body: formData,
        });
        const data = await response.json();
        if (!response.ok || !data.success) throw new Error(data.message || "Image upload failed.");
        uploaded.push(data.file?.fileUrl || data.file?._id || data.file?.fileName);
      }
      return uploaded.filter(Boolean);
    } finally {
      setCompletionUploading(false);
    }
  }

  async function updateStatus(task, status, summaryText = "", attachments = []) {
    setMessage("");
    try {
      const response = await fetch(`${API}/resources/work/${task._id}`, {
        method: "PUT",
        headers: authHeaders(true),
        body: JSON.stringify({
          status,
          completionSummary: summaryText,
          completedAt: status === "completed" ? new Date().toISOString() : null,
          attachments,
        }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Work update failed.");
      setCompletionTask(null);
      setCompletionSummary("");
      setCompletionFiles([]);
      setMessage(
        status === "completed"
          ? "Work completed and summary submitted."
          : status === "pending"
            ? "Work moved to pending."
            : "Work moved to progress.",
      );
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
      clientName: task.clientName || "",
      clientId: task.clientId || "",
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

  async function exportTasksExcel() {
    setMessage("");
    try {
      const params = new URLSearchParams();
      if (assignmentType !== "all") params.set("assignmentType", assignmentType);
      const status = summaryFilter === "in-progress" ? "in_progress" : summaryFilter;
      if (status && status !== "all") params.set("status", status);
      const response = await fetch(`${API}/resources/work/export?${params}`, { headers: authHeaders() });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Excel export failed.");
      }
      downloadBlob(await response.blob(), `${summaryFilter || "all"}-work.xlsx`);
    } catch (error) {
      setMessage(error.message);
    }
  }

  const groupedTasks = useMemo(() => visibleTasks.reduce((groups, task) => {
    const key = task.dueDate
      ? new Date(task.dueDate).toLocaleDateString("en-IN", { dateStyle: "medium" })
      : "No Date";
    return { ...groups, [key]: [...(groups[key] || []), task] };
  }, {}), [visibleTasks]);

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      {message ? <p className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-[#e32028]">{message}</p> : null}

      {canEdit && assignmentType !== "target" ? (
        <section className="mb-5 rounded-2xl border border-[#eeeeee] bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-wide text-[#e32028]">Clients</p>
              <h2 className="text-lg font-black text-[#171717]">Client List</h2>
            </div>
            <button type="button" onClick={() => setShowClientForm((value) => !value)} className="min-h-10 rounded-xl bg-[#171717] px-4 text-sm font-black text-white">
              {showClientForm ? "Close" : "Add Client"}
            </button>
          </div>
          {showClientForm ? (
            <form onSubmit={submitClient} className="mt-4 grid gap-3 md:grid-cols-2">
              <input name="leadName" value={clientForm.leadName} onChange={changeClient} required placeholder="Client name" className="min-h-11 rounded-xl border border-[#dddddd] px-3 text-sm font-semibold" />
              <input name="companyName" value={clientForm.companyName} onChange={changeClient} placeholder="Company name" className="min-h-11 rounded-xl border border-[#dddddd] px-3 text-sm font-semibold" />
              <input name="contactPerson" value={clientForm.contactPerson} onChange={changeClient} placeholder="Contact person" className="min-h-11 rounded-xl border border-[#dddddd] px-3 text-sm font-semibold" />
              <input name="phone" value={clientForm.phone} onChange={changeClient} placeholder="Phone" className="min-h-11 rounded-xl border border-[#dddddd] px-3 text-sm font-semibold" />
              <input name="email" value={clientForm.email} onChange={changeClient} placeholder="Email" className="min-h-11 rounded-xl border border-[#dddddd] px-3 text-sm font-semibold" />
              <input name="city" value={clientForm.city} onChange={changeClient} placeholder="City" className="min-h-11 rounded-xl border border-[#dddddd] px-3 text-sm font-semibold" />
              <textarea name="requirementDetails" value={clientForm.requirementDetails} onChange={changeClient} placeholder="Requirement / notes" rows={3} className="rounded-xl border border-[#dddddd] p-3 text-sm font-semibold md:col-span-2" />
              <button className="min-h-11 rounded-xl bg-[#e32028] px-4 text-sm font-black text-white md:col-span-2">Save Client</button>
            </form>
          ) : null}
          {clients.length ? (
            <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
              {clients.slice(0, 12).map((client) => (
                <button
                  key={client._id}
                  type="button"
                  onClick={() => setForm((current) => ({ ...current, clientName: client.leadName || client.companyName || "", clientId: client._id }))}
                  className="min-w-48 rounded-xl border border-[#eeeeee] bg-[#fbfbfb] p-3 text-left text-sm"
                >
                  <p className="font-black text-[#171717]">{client.leadName || client.companyName}</p>
                  <p className="mt-1 truncate text-xs font-bold text-[#777]">{client.phone || client.city || "No contact"}</p>
                </button>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {!clientOnly ? (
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
              {assignmentType !== "target" ? (
                <input name="clientName" value={form.clientName} onChange={change} placeholder="Client name" className="min-h-11 w-full rounded-xl border border-[#dddddd] bg-[#fbfbfb] px-3 text-sm font-semibold outline-none focus:border-[#e32028] focus:bg-white" />
              ) : null}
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
            <div>
              <p className="text-sm font-black text-[#171717]">{visibleTasks.length} records</p>
              <p className="mt-1 text-xs font-bold capitalize text-[#777]">Current view: {summaryFilter.replace("-", " ")}</p>
            </div>
            <div className="flex w-full gap-2 sm:w-auto">
              <button
                type="button"
                onClick={exportTasksExcel}
                className="min-h-10 flex-1 rounded-xl bg-emerald-600 px-3 text-xs font-black text-white sm:flex-none"
              >
                Excel
              </button>
              <button
                type="button"
                onClick={() => exportTasksPdf(visibleTasks, `${statusText(summaryFilter)} Work`)}
                className="min-h-10 flex-1 rounded-xl bg-[#e32028] px-3 text-xs font-black text-white sm:flex-none"
              >
                PDF
              </button>
            </div>
          </div>
          {loading ? <p className="p-10 text-center text-sm font-bold text-[#777]">Loading...</p> : null}
          {!loading && visibleTasks.length === 0 ? <p className="p-10 text-center text-sm font-bold text-[#777]">No work found.</p> : null}
          <div className="divide-y divide-[#eeeeee]">
            {Object.entries(groupedTasks).map(([dateLabel, dateTasks]) => (
              <div key={dateLabel}>
                <div className="bg-[#f7f7f7] px-4 py-2 text-xs font-black uppercase tracking-wide text-[#555]">
                  {dateLabel} | {dateTasks.length} work
                </div>
                {dateTasks.map((task) => {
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
                        Employee: {task.assignedToName || task.assignedTo} | Assigned by: {task.assignedByName || task.assignedBy} | Due: {formatDate(task.dueDate)}
                      </p>
                      {task.clientName ? <p className="mt-2 text-xs font-black text-[#e32028]">Client: {task.clientName}</p> : null}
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
                    <div className="mt-4 flex flex-wrap gap-2">
                      {task.status !== "in_progress" ? (
                        <button type="button" onClick={() => updateStatus(task, "in_progress")} className="rounded-xl bg-[#171717] px-4 py-2.5 text-xs font-black text-white transition hover:bg-black">Start Progress</button>
                      ) : (
                        <button type="button" onClick={() => { setCompletionTask(task); setCompletionSummary(""); setCompletionFiles([]); }} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-black text-white transition hover:bg-emerald-700">Complete Work</button>
                      )}
                      {task.status !== "pending" ? (
                        <button type="button" onClick={() => updateStatus(task, "pending")} className="rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-black text-white transition hover:bg-amber-600">Mark Pending</button>
                      ) : null}
                    </div>
                  ) : null}
                </article>
              );
            })}
              </div>
            ))}
          </div>
        </section>
      </div>
      ) : null}

      {completionTask && !clientOnly ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              uploadCompletionFiles(completionTask)
                .then((attachments) => updateStatus(completionTask, "completed", completionSummary, attachments))
                .catch((error) => setMessage(error.message));
            }}
            className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl"
          >
            <h2 className="text-xl font-black text-[#171717]">Complete Work</h2>
            <p className="mt-1 text-sm font-semibold text-[#777]">{completionTask.title}</p>
            <label className="mt-4 block text-sm font-black text-[#333]">
              Completion summary
              <textarea value={completionSummary} onChange={(event) => setCompletionSummary(event.target.value)} rows={5} minLength={10} required placeholder="Explain what was completed, result, and important notes." className="mt-2 w-full rounded-xl border border-[#dddddd] p-3 text-sm font-semibold outline-none focus:border-emerald-500" />
            </label>
            <label className="mt-4 block text-sm font-black text-[#333]">
              Completion images
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(event) => setCompletionFiles(Array.from(event.target.files || []).slice(0, 4))}
                className="mt-2 block w-full rounded-xl border border-[#dddddd] p-3 text-sm font-semibold file:mr-3 file:rounded-lg file:border-0 file:bg-[#171717] file:px-3 file:py-2 file:text-xs file:font-black file:text-white"
              />
            </label>
            {completionFiles.length ? (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {completionFiles.map((file) => (
                  <div key={`${file.name}-${file.size}`} className="rounded-xl border border-emerald-100 bg-emerald-50 p-2 text-xs font-bold text-emerald-800">
                    {file.name}
                  </div>
                ))}
              </div>
            ) : null}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => { setCompletionTask(null); setCompletionFiles([]); }} disabled={completionUploading} className="min-h-11 rounded-xl bg-[#eeeeee] text-sm font-black text-[#555] disabled:opacity-60">Cancel</button>
              <button disabled={completionUploading} className="min-h-11 rounded-xl bg-emerald-600 text-sm font-black text-white disabled:opacity-60">
                {completionUploading ? "Uploading..." : "Submit Completed"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
