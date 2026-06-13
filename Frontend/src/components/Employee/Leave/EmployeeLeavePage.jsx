import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

function authHeaders(extra = {}) {
  let user = {};
  try {
    user = JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    user = {};
  }
  return {
    ...extra,
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-role": user.role || sessionStorage.getItem("gb_role") || "",
    "x-admin-type": user.adminType || "",
    "x-department": user.department || "",
    "x-user-name": user.name || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

function formatDate(value) {
  if (!value) return "--";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const STATUS_STYLES = {
  approved: "bg-emerald-100 text-emerald-700",
  manager_approved: "bg-blue-100 text-blue-700",
  pending: "bg-lime-100 text-lime-700",
  rejected: "bg-rose-100 text-rose-700",
};

function statusLabel(status) {
  if (status === "manager_approved") return "Manager Approved";
  return status || "pending";
}

export default function EmployeeLeavePage({ mode }) {
  const [user] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    leaveType: "",
    permissionTime: "",
    fromDate: "",
    toDate: "",
    reason: "",
  });
  const employeeId = user.employeeId || user.userId;
  const requestType = mode === "permission" ? "permission" : "leave";
  const isManager = user.role === "admin";
  const baseLeavePath = isManager ? "/manager/workspace/leave" : "/employee/workspace/leave";
  const leaveLinks = isManager
    ? [
      { label: "My History & Permission Request", to: `${baseLeavePath}/my-history-and-permission-request`, active: mode === "history" },
      { label: "My Leave", to: `${baseLeavePath}/my-leave`, active: mode === "apply" },
      { label: "Permission Request", to: `${baseLeavePath}/permission-request`, active: mode === "permission" },
    ]
    : [
      { label: "Leave / Permission History", to: `${baseLeavePath}/leave-permission-history`, active: mode === "history" },
      { label: "Apply Leave", to: `${baseLeavePath}/apply-leave`, active: mode === "apply" },
      { label: "Permission Request", to: `${baseLeavePath}/permission-request`, active: mode === "permission" },
    ];

  const fetchRecords = useCallback(async () => {
    if (!employeeId) return;
    try {
      const response = await fetch(`${API}/resources/leaves?employeeId=${encodeURIComponent(employeeId)}`, {
        headers: authHeaders(),
      });
      const data = await response.json();
      setRecords(data.records || []);
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const payload = {
        employeeId,
        employeeName: user.name,
        requesterRole: user.role === "admin" ? "admin" : "employee",
        requesterAdminType: user.adminType || "",
        department: user.department || "",
        type: requestType,
        leaveType: requestType === "permission" ? "permission" : form.leaveType,
        permissionTime: requestType === "permission" ? form.permissionTime : "",
        fromDate: form.fromDate,
        toDate: requestType === "permission" ? form.fromDate : form.toDate,
        reason: form.reason,
      };
      const response = await fetch(`${API}/resources/leaves`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Request failed.");
      setForm({ leaveType: "", permissionTime: "", fromDate: "", toDate: "", reason: "" });
      setMessage(`${requestType === "permission" ? "Permission" : "Leave"} request submitted.`);
      await fetchRecords();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  const filtered = mode === "permission"
    ? records.filter((record) => record.type === "permission")
    : mode === "history"
      ? records.filter((record) => {
        const cutoff = new Date();
        cutoff.setMonth(cutoff.getMonth() - 3);
        return new Date(record.createdAt || record.fromDate) >= cutoff;
      })
      : records.filter((record) => record.type === "leave");
  const isForm = mode !== "history";
  const title = mode === "permission" ? "Permission Request" : mode === "history" ? "Leave / Permission History" : "Apply Leave";

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      <header className="mb-5">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-600">Employee Leave</p>
        <h1 className="mt-1 text-2xl font-black text-[#171717] sm:text-3xl">{title}</h1>
        <p className="mt-1 text-sm font-medium text-[#777]">Submit and track requests stored in your employee record.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {leaveLinks.map((tab) => (
            <Link
              key={tab.to}
              to={tab.to}
              className={`rounded-xl px-3 py-2 text-xs font-black transition ${tab.active ? "bg-emerald-600 text-white shadow-sm" : "bg-white text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"}`}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </header>

      {message ? (
        <p className={`mb-4 rounded-xl px-4 py-3 text-sm font-bold ${message.includes("submitted") ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
          {message}
        </p>
      ) : null}

      <div className={`grid gap-5 ${isForm ? "lg:grid-cols-[0.9fr_1.1fr]" : ""}`}>
        {isForm ? (
          <form onSubmit={handleSubmit} className="rounded-3xl border border-emerald-200 bg-emerald-50 p-4 sm:p-5">
            <h2 className="text-lg font-black text-emerald-950">New {requestType === "permission" ? "Permission" : "Leave"} Request</h2>
            {requestType === "permission" ? (
              <p className="mt-2 rounded-xl bg-white/70 px-3 py-2 text-xs font-bold text-emerald-800">Maximum 4 permission requests allowed per month.</p>
            ) : null}
            <div className="mt-4 space-y-3">
              {requestType === "leave" ? (
                <label className="block text-xs font-black text-emerald-900">
                  Leave Type
                  <input
                    value={form.leaveType}
                    onChange={(event) => setForm((current) => ({ ...current, leaveType: event.target.value }))}
                    className="mt-1.5 min-h-12 w-full rounded-xl border border-emerald-200 bg-white px-3 text-sm font-bold text-emerald-900 outline-none focus:border-emerald-500"
                    placeholder="Type leave type"
                    required
                  />
                </label>
              ) : null}
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-black text-emerald-900">
                  {requestType === "permission" ? "Permission Date" : "From Date"}
                  <input type="date" value={form.fromDate} onChange={(event) => setForm((current) => ({ ...current, fromDate: event.target.value }))} className="mt-1.5 min-h-12 w-full rounded-xl border border-emerald-200 bg-white px-3 text-sm outline-none focus:border-emerald-500" required />
                </label>
                {requestType === "leave" ? (
                  <label className="block text-xs font-black text-emerald-900">
                    To Date
                    <input type="date" min={form.fromDate} value={form.toDate} onChange={(event) => setForm((current) => ({ ...current, toDate: event.target.value }))} className="mt-1.5 min-h-12 w-full rounded-xl border border-emerald-200 bg-white px-3 text-sm outline-none focus:border-emerald-500" required />
                  </label>
                ) : (
                  <label className="block text-xs font-black text-emerald-900">
                    Permission Time
                    <input type="time" value={form.permissionTime} onChange={(event) => setForm((current) => ({ ...current, permissionTime: event.target.value }))} className="mt-1.5 min-h-12 w-full rounded-xl border border-emerald-200 bg-white px-3 text-sm outline-none focus:border-emerald-500" required />
                  </label>
                )}
              </div>
              <label className="block text-xs font-black text-emerald-900">
                Reason
                <textarea value={form.reason} onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))} rows={4} className="mt-1.5 w-full resize-none rounded-xl border border-emerald-200 bg-white p-3 text-sm outline-none focus:border-emerald-500" placeholder="Enter request reason" required />
              </label>
              <button type="submit" disabled={saving} className="min-h-12 w-full rounded-xl bg-emerald-600 text-sm font-black text-white transition hover:bg-emerald-700 disabled:opacity-60">
                {saving ? "Submitting..." : "Submit Request"}
              </button>
            </div>
          </form>
        ) : null}

        <section className="rounded-3xl border border-emerald-200 bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-[#171717]">{isForm ? "Recent Requests" : "Last 3 Months Leave / Permission History"}</h2>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-700">{filtered.length}</span>
          </div>
          <div className="mt-4 space-y-3">
            {loading ? <p className="py-8 text-center text-sm font-bold text-[#888]">Loading...</p> : null}
            {!loading && filtered.length === 0 ? (
              <div className="rounded-2xl bg-emerald-50 p-6 text-center text-sm font-bold text-emerald-700">No requests found.</div>
            ) : null}
            {filtered.map((record) => (
              <article key={record._id} className="rounded-2xl border border-emerald-100 bg-gradient-to-r from-emerald-50 to-lime-50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-black capitalize text-emerald-950">{record.type} · {record.leaveType}</p>
                    <p className="mt-1 text-xs font-semibold text-emerald-800">{formatDate(record.fromDate)}{record.toDate && record.type === "leave" ? ` - ${formatDate(record.toDate)}` : ""}{record.type === "permission" && record.permissionTime ? ` · ${record.permissionTime}` : ""}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-[0.65rem] font-black capitalize ${STATUS_STYLES[record.status] || STATUS_STYLES.pending}`}>
                    {statusLabel(record.status)}
                  </span>
                </div>
                <p className="mt-3 text-sm font-medium leading-5 text-[#555]">{record.reason}</p>
                {record.status === "approved" ? <p className="mt-2 rounded-lg bg-white/70 px-3 py-2 text-xs font-bold text-emerald-800">Notification: Your request was approved by Super Admin{record.reviewNote ? ` - ${record.reviewNote}` : "."}</p> : null}
                {record.status === "manager_approved" ? <p className="mt-2 rounded-lg bg-white/70 px-3 py-2 text-xs font-bold text-blue-800">Manager approved. Waiting for Super Admin approval.</p> : null}
                {record.status === "rejected" ? <p className="mt-2 rounded-lg bg-white/70 px-3 py-2 text-xs font-bold text-rose-800">Notification: Your request was rejected{record.reviewNote ? ` - ${record.reviewNote}` : "."}</p> : null}
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
