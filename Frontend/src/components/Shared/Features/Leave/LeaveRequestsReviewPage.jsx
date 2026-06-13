import { useCallback, useEffect, useMemo, useState } from "react";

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
  return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

const STATUS_STYLES = {
  approved: "bg-emerald-100 text-emerald-700",
  manager_approved: "bg-blue-100 text-blue-700",
  pending: "bg-amber-100 text-amber-700",
  rejected: "bg-rose-100 text-rose-700",
};

function statusLabel(status) {
  if (status === "manager_approved") return "Manager Approved";
  return status || "pending";
}

export default function LeaveRequestsReviewPage({ scope = "manager", filterStatus = "all", filterType = "all", viewMode = "review" }) {
  const [activeUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API}/resources/leaves`, { headers: authHeaders() });
      const data = await response.json();
      setRecords(data.records || []);
      const employeesResponse = await fetch(`${API}/attendance/employees-list?includeAll=true`);
      const employeesData = await employeesResponse.json();
      setEmployees(employeesData.employees || []);
    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const visibleRecords = useMemo(() => {
    const employeeMap = new Map(employees.map((employee) => [employee.employeeId, employee]));
    const canReviewManagerRequests = ["admin", "hr", "administrative"].includes(activeUser.adminType || "") || activeUser.role === "super_admin";
    return records.filter((record) => {
      const requesterRole = record.requesterRole || "employee";
      if (scope === "manager") {
        if (canReviewManagerRequests) {
          if (requesterRole !== "admin") return false;
        } else {
          if (requesterRole !== "employee") return false;
          const department = record.department || employeeMap.get(record.employeeId)?.department || "";
          if (activeUser.department && department && department !== activeUser.department) return false;
        }
      }
      if (filterStatus !== "all") {
        if (scope === "super_admin" && filterStatus === "pending") {
          if (requesterRole === "employee") {
            if (record.status !== "manager_approved") return false;
          } else if (record.status !== "pending") return false;
        } else if (record.status !== filterStatus) return false;
      }
      if (filterType !== "all" && record.type !== filterType) return false;
      if (viewMode === "history") {
        const cutoff = new Date();
        cutoff.setMonth(cutoff.getMonth() - 3);
        if (new Date(record.createdAt || record.fromDate) < cutoff) return false;
      }
      return true;
    });
  }, [activeUser, employees, records, scope, filterStatus, filterType]);

  async function reviewRequest(record, status) {
    const reviewNote = window.prompt(status === "approved" ? "Approval note" : "Rejection reason", "");
    if (reviewNote === null) return;
    setMessage("");
    try {
      const response = await fetch(`${API}/resources/leaves/${record._id}`, {
        method: "PUT",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          status,
          reviewedBy: activeUser.employeeId || activeUser.userId || "SUPERADMIN",
          reviewedAt: new Date().toISOString(),
          reviewNote,
        }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Review failed.");
      setMessage(scope === "super_admin" && status === "approved"
        ? "Final approval completed. Employee notification sent."
        : status === "approved"
          ? "Manager approval completed. Sent to Super Admin."
          : `Leave request ${status}. Employee notification updated.`);
      await fetchRecords();
    } catch (error) {
      setMessage(error.message);
    }
  }

  const typeLabel = filterType === "permission" ? "Permission" : filterType === "leave" ? "Leave" : "Leave / Permission";
  const title = viewMode === "history"
    ? `${typeLabel} History`
    : scope === "super_admin"
      ? `All ${typeLabel} Requests`
      : `Employee ${typeLabel} Requests`;

  function canShowReviewActions(record) {
    if (viewMode === "history") return false;
    if (scope === "super_admin") {
      return record.status === "manager_approved" || (record.requesterRole === "admin" && record.status === "pending");
    }
    return record.status === "pending";
  }

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <header className="mb-5">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Leave Approval</p>
        <h1 className="mt-1 text-2xl font-black text-[#171717] sm:text-3xl">{title}</h1>
        <p className="mt-1 text-sm font-medium text-[#777]">
          {viewMode === "history" ? "Only last 3 months request history is visible." : scope === "super_admin" ? "Manager-approved requests wait here for final approval." : "Employee requests are sent to Super Admin after manager approval."}
        </p>
      </header>

      {message ? <p className="mb-4 rounded-xl bg-emerald-100 px-4 py-3 text-sm font-bold text-emerald-700">{message}</p> : null}

      <section className="overflow-hidden rounded-2xl border border-[#ececec] bg-white shadow-sm">
        <div className="grid grid-cols-[1.1fr_0.7fr_0.8fr_0.8fr_1fr] gap-3 border-b border-[#ececec] bg-[#fafafa] px-4 py-3 text-xs font-black uppercase text-[#666] max-lg:hidden">
          <span>Employee</span>
          <span>Type</span>
          <span>Dates</span>
          <span>Status</span>
          <span>Action</span>
        </div>
        <div className="divide-y divide-[#f0f0f0]">
          {loading ? <p className="p-8 text-center text-sm font-bold text-[#777]">Loading requests...</p> : null}
          {!loading && visibleRecords.length === 0 ? <p className="p-8 text-center text-sm font-bold text-[#777]">No requests found.</p> : null}
          {visibleRecords.map((record) => (
            <article key={record._id} className="grid gap-3 px-4 py-4 text-sm lg:grid-cols-[1.1fr_0.7fr_0.8fr_0.8fr_1fr] lg:items-center">
              <div>
                <p className="font-black text-[#171717]">{record.employeeName}</p>
                <p className="mt-0.5 font-mono text-xs text-[#e32028]">{record.employeeId}</p>
                {record.requesterRole === "admin" ? <p className="mt-1 text-xs font-bold capitalize text-[#777]">{record.requesterAdminType || "manager"}</p> : null}
              </div>
              <p className="font-bold capitalize text-[#555]">{record.type} / {record.leaveType}</p>
              <p className="font-bold text-[#555]">{formatDate(record.fromDate)}{record.type === "leave" ? ` - ${formatDate(record.toDate)}` : ""}{record.type === "permission" && record.permissionTime ? ` · ${record.permissionTime}` : ""}</p>
              <span className={`w-fit rounded-full px-3 py-1 text-xs font-black capitalize ${STATUS_STYLES[record.status] || STATUS_STYLES.pending}`}>{statusLabel(record.status)}</span>
              <div className="flex flex-wrap gap-2">
                {canShowReviewActions(record) ? (
                  <>
                    <button onClick={() => reviewRequest(record, "approved")} className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-black text-white">{scope === "super_admin" ? "Final Approve" : "Approve"}</button>
                    <button onClick={() => reviewRequest(record, "rejected")} className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-black text-white">Reject</button>
                  </>
                ) : <p className="text-xs font-bold text-[#777]">{record.reviewNote || "Reviewed"}</p>}
              </div>
              <p className="lg:col-span-5 text-sm font-medium leading-6 text-[#555]">{record.reason}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
