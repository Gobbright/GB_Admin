import { useCallback, useEffect, useMemo, useState } from "react";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

function monthValue() {
  return new Date().toISOString().slice(0, 7);
}

function canReview(user) {
  return user.role === "super_admin" || user.role === "admin";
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

function todayValue() {
  return new Date().toISOString().split("T")[0];
}

export default function ReportsTargetsPage({ type = "daily" }) {
  const [user] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });
  const reviewer = canReview(user);
  const canCreateReport = user.role === "admin" || !reviewer;
  const canDeleteReports = user.role === "super_admin";
  const reportType = type === "target" ? "employee" : type;
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [workRecords, setWorkRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    period: type === "monthly" || type === "target" ? monthValue() : new Date().toISOString().split("T")[0],
    title: "",
    content: "",
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const url = reviewer
        ? type === "all"
          ? `${API}/resources/reports`
          : `${API}/resources/reports?type=${encodeURIComponent(reportType)}`
        : `${API}/resources/reports?employeeId=${encodeURIComponent(user.employeeId || user.userId || "")}&type=${encodeURIComponent(reportType)}`;
      const requests = [fetch(url, { headers: authHeaders() }).then((response) => response.json())];
      if (reviewer) requests.push(fetch(`${API}/attendance/employees-list?includeAll=true`).then((response) => response.json()));
      if (user.role === "admin" && user.adminType === "manager") {
        requests.push(fetch(`${API}/resources/work?assignmentType=work`, { headers: authHeaders() }).then((response) => response.json()));
      }
      const [reportData, employeeData, workData] = await Promise.all(requests);
      setRecords(reportData.records || []);
      setEmployees(employeeData?.employees || []);
      setWorkRecords(workData?.records || []);
    } catch {
      setRecords([]);
      setWorkRecords([]);
    } finally {
      setLoading(false);
    }
  }, [reportType, reviewer, user]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const employeeMap = useMemo(() => new Map(employees.map((employee) => [employee.employeeId, employee])), [employees]);
  const visibleRecords = useMemo(() => {
    if (!reviewer) return records;
    if (user.role === "super_admin") return records;
    if (["admin", "hr", "administrative"].includes(user.adminType || "")) return records;
    const activeId = user.employeeId || user.userId || "";
    return records.filter((record) => record.employeeId === activeId || employeeMap.get(record.employeeId)?.department === user.department);
  }, [employeeMap, records, reviewer, user]);

  const managerWorkSummary = useMemo(() => {
    const today = todayValue();
    const activeId = user.employeeId || user.userId || "";
    const owned = workRecords.filter((task) => task.assignedBy === activeId);
    const todaysCompleted = owned.filter((task) => task.status === "completed" && String(task.completedAt || "").slice(0, 10) === today);
    return {
      assigned: owned.filter((task) => task.status === "assigned").length,
      inProgress: owned.filter((task) => task.status === "in_progress").length,
      completed: owned.filter((task) => task.status === "completed").length,
      pending: owned.filter((task) => task.status === "pending").length,
      todaysCompleted,
      total: owned.length,
    };
  }, [user, workRecords]);

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    try {
      const response = await fetch(`${API}/resources/reports`, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({
          employeeId: user.employeeId || user.userId,
          employeeName: user.name,
          type: reportType,
          period: form.period,
          title: form.title,
          content: form.content,
          status: "submitted",
        }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Submit failed.");
      setForm((current) => ({ ...current, title: "", content: "" }));
      setMessage(`${type === "target" ? "Target" : "Report"} submitted.`);
      await fetchData();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function markReviewed(record) {
    await fetch(`${API}/resources/reports/${record._id}`, {
      method: "PUT",
      headers: authHeaders(true),
      body: JSON.stringify({
        status: "reviewed",
        reviewedBy: user.employeeId || user.userId,
        reviewedAt: new Date().toISOString(),
      }),
    });
    await fetchData();
  }

  async function deleteReport(record) {
    if (!window.confirm("Delete this report?")) return;
    setMessage("");
    try {
      const response = await fetch(`${API}/resources/reports/${record._id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Delete failed.");
      setMessage("Report deleted.");
      await fetchData();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function submitManagerWorkReport() {
    setMessage("");
    const today = todayValue();
    const activeId = user.employeeId || user.userId;
    const completedLines = managerWorkSummary.todaysCompleted.length
      ? managerWorkSummary.todaysCompleted.map((task, index) => `${index + 1}. ${task.title} - ${task.assignedTo}${task.completionSummary ? `\n   Summary: ${task.completionSummary}` : ""}`).join("\n")
      : "No work completed today.";
    const content = [
      `Manager: ${user.name} (${activeId})`,
      `Department: ${user.department || "-"}`,
      "",
      `Assigned: ${managerWorkSummary.assigned}`,
      `In Progress: ${managerWorkSummary.inProgress}`,
      `Completed: ${managerWorkSummary.completed}`,
      `Pending: ${managerWorkSummary.pending}`,
      `Total Active Records: ${managerWorkSummary.total}`,
      "",
      "Today's Completed Work:",
      completedLines,
    ].join("\n");
    try {
      const response = await fetch(`${API}/resources/reports`, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({
          employeeId: activeId,
          employeeName: user.name,
          type: "daily",
          period: today,
          title: `Team Work Result - ${today}`,
          content,
          status: "submitted",
        }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Unable to submit team work result.");
      setMessage("Today team work result submitted to Super Admin.");
      await fetchData();
    } catch (error) {
      setMessage(error.message.includes("duplicate") ? "Today report already submitted. Super Admin can review it now." : error.message);
    }
  }

  const title = type === "all" ? "All Reports" : type === "target" ? "Employee Target" : type === "employee" ? "Employee Report" : type === "monthly" ? "Monthly Report" : "Daily Report";
  const showManagerWorkSubmit = user.role === "admin" && user.adminType === "manager" && type === "daily";

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <header className="mb-5">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Reports</p>
        <h1 className="mt-1 text-2xl font-black text-[#171717] sm:text-3xl">{reviewer ? `${title} View` : title}</h1>
        <p className="mt-1 text-sm font-medium text-[#777]">{reviewer ? "Review submitted employee records." : "Submit your work update for review."}</p>
      </header>

      {message ? <p className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">{message}</p> : null}

      {showManagerWorkSubmit ? (
        <section className="mb-5 rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Manager Work Result</p>
              <h2 className="mt-1 text-lg font-black text-[#171717]">Submit Today Team Work Result</h2>
              <p className="mt-1 text-sm font-semibold text-[#777]">Send today assigned, progress, completed and pending work status to Super Admin.</p>
            </div>
            <div className="grid grid-cols-4 gap-2 sm:min-w-[28rem]">
              {[
                ["Assigned", managerWorkSummary.assigned, "text-blue-700"],
                ["Progress", managerWorkSummary.inProgress, "text-violet-700"],
                ["Completed", managerWorkSummary.completed, "text-emerald-700"],
                ["Pending", managerWorkSummary.pending, "text-amber-700"],
              ].map(([label, value, color]) => (
                <div key={label} className="rounded-xl border border-[#eeeeee] bg-[#fbfbfb] p-3 text-center">
                  <p className={`text-xl font-black ${color}`}>{value}</p>
                  <p className="mt-1 text-[0.65rem] font-black uppercase text-[#777]">{label}</p>
                </div>
              ))}
            </div>
            <button type="button" onClick={submitManagerWorkReport} className="min-h-11 rounded-xl bg-[#e32028] px-5 text-sm font-black text-white">
              Submit to Super Admin
            </button>
          </div>
        </section>
      ) : null}

      <div className={`grid gap-5 ${canCreateReport ? "lg:grid-cols-[24rem_1fr]" : ""}`}>
        {canCreateReport ? (
          <form onSubmit={submit} className="rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm">
            <div className="space-y-3">
              <h2 className="text-sm font-black text-[#171717]">Create Report</h2>
              <input type={type === "daily" ? "date" : "month"} name="period" value={form.period} onChange={change} required className="min-h-11 w-full rounded-xl border border-[#dddddd] px-3 text-sm font-semibold outline-none focus:border-[#e32028]" />
              <input name="title" value={form.title} onChange={change} placeholder={type === "target" ? "Target title" : "Report title"} required className="min-h-11 w-full rounded-xl border border-[#dddddd] px-3 text-sm font-semibold outline-none focus:border-[#e32028]" />
              <textarea name="content" value={form.content} onChange={change} placeholder="Details" rows={5} required className="w-full rounded-xl border border-[#dddddd] p-3 text-sm font-semibold outline-none focus:border-[#e32028]" />
              <button className="min-h-11 w-full rounded-xl bg-[#e32028] text-sm font-black text-white">Submit to Super Admin</button>
            </div>
          </form>
        ) : null}

        <section className="rounded-2xl border border-[#e8e8e8] bg-white shadow-sm">
          {loading ? <p className="p-10 text-center text-sm font-bold text-[#777]">Loading records...</p> : null}
          {!loading && visibleRecords.length === 0 ? <p className="p-10 text-center text-sm font-bold text-[#777]">No records found.</p> : null}
          <div className="divide-y divide-[#eeeeee]">
            {visibleRecords.map((record) => (
              <article key={record._id} className="p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="text-sm font-black text-[#171717]">{record.title}</h2>
                    <p className="mt-1 text-xs font-bold text-[#777]">{record.employeeName} - {record.employeeId} | {record.period}</p>
                  </div>
                  <span className="w-fit rounded-full bg-red-50 px-3 py-1 text-xs font-black capitalize text-[#e32028]">{record.status}</span>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm font-medium leading-6 text-[#555]">{record.content}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {reviewer && record.status !== "reviewed" ? (
                    <button onClick={() => markReviewed(record)} className="rounded-xl bg-[#171717] px-3 py-2 text-xs font-black text-white">Mark Reviewed</button>
                  ) : null}
                  {canDeleteReports ? (
                    <button onClick={() => deleteReport(record)} className="rounded-xl bg-red-100 px-3 py-2 text-xs font-black text-red-700">Delete</button>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
