import { useCallback, useEffect, useState } from "react";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

async function fetchApprovalRequests(url, options) {
  let lastError;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    try {
      return await fetch(url, options);
    } catch (error) {
      if (error.name === "AbortError") throw error;
      lastError = error;
      if (attempt < 5) {
        await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

function actionLabel(action) {
  if (action === "employee_create") return "Add";
  if (action === "employee_update") return "Edit";
  if (action === "employee_delete") return "Delete";
  return action;
}

export default function ApprovalRequestsPage() {
  const [activeUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const isSuperAdmin = activeUser.role === "super_admin";
  const isDelegatedAdmin = activeUser.role === "admin"
    && ["hr", "administrative"].includes(activeUser.adminType || "");
  const canAccess = isSuperAdmin || isDelegatedAdmin;

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const endpoint = isSuperAdmin ? "pending" : "mine";
      const response = await fetchApprovalRequests(`${API}/employees/approvals/${endpoint}`, {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
          "x-user-id": activeUser.employeeId || activeUser.userId || "",
          "x-user-role": activeUser.role || "",
        },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error(data.message || `Unable to load approval requests (${response.status}).`);
      setRequests(data.requests || []);
      setMessage("");
    } catch (error) {
      setRequests([]);
      setMessage(error.name === "TypeError"
        ? "Unable to connect to the backend. Please refresh after the server is available."
        : error.message);
    } finally {
      setLoading(false);
    }
  }, [activeUser.employeeId, activeUser.userId, isSuperAdmin]);

  useEffect(() => {
    if (canAccess) fetchRequests();
    else setLoading(false);
  }, [canAccess, fetchRequests]);

  async function review(request, status) {
    const reviewNote = window.prompt(status === "approved" ? "Approval note" : "Rejection reason", "");
    if (reviewNote === null) return;
    setMessage("");
    try {
      const response = await fetch(`${API}/employees/approvals/${request._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
        },
        body: JSON.stringify({
          status,
          reviewNote,
          actorId: activeUser.employeeId || activeUser.userId || "",
          actorRole: activeUser.role || "",
          actorAdminType: activeUser.adminType || "",
        }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Review failed.");
      setMessage(`Request ${status}.`);
      await fetchRequests();
    } catch (error) {
      setMessage(error.message);
    }
  }

  if (!canAccess) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <p className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
          Super Admin, HR or Administrative access is required.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <header className="mb-5">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">
          {isSuperAdmin ? "Super Admin Approval" : "Waiting For Super Admin"}
        </p>
        <h1 className="mt-1 text-2xl font-black text-[#171717] sm:text-3xl">HR Administrative Approval</h1>
        <p className="mt-1 text-sm font-medium text-[#777]">
          {isSuperAdmin
            ? "Approve or reject HR and Administrative add, edit and delete requests before employee records change."
            : "Your employee changes remain here until Super Admin approves or rejects them."}
        </p>
      </header>

      {message ? <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-[#e32028]">{message}</p> : null}

      <section className="overflow-hidden rounded-3xl border border-[#e8e8e8] bg-white shadow-sm">
        {loading ? <p className="p-10 text-center text-sm font-bold text-[#777]">Loading requests...</p> : null}
        {!loading && requests.length === 0 ? <p className="p-10 text-center text-sm font-bold text-[#777]">No pending requests.</p> : null}
        <div className="divide-y divide-[#eeeeee]">
          {requests.map((request) => {
            const payload = request.details?.payload || {};
            const currentData = request.details?.currentData || {};
            const reviewFields = ["employeeId", "name", "position", "department", "role", "adminType", "mobile", "email", "salary", "status"];
            return (
              <article key={request._id} className="p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <span className="rounded-full bg-[#171717] px-3 py-1 text-xs font-black text-white">{actionLabel(request.action)}</span>
                    <h2 className="mt-3 text-sm font-black text-[#171717]">{payload.name || request.entityId}</h2>
                    <p className="mt-1 font-mono text-xs font-bold text-[#e32028]">{request.entityId || payload.employeeId}</p>
                    <p className="mt-1 text-xs font-bold text-[#777]">Requested by: {request.actorId}</p>
                  </div>
                  {isSuperAdmin ? (
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => review(request, "approved")} className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-black text-white">Approve</button>
                      <button onClick={() => review(request, "rejected")} className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-black text-white">Reject</button>
                    </div>
                  ) : (
                    <span className="rounded-full bg-amber-100 px-3 py-2 text-xs font-black text-amber-800">Waiting Approval</span>
                  )}
                </div>
                <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-3">
                  {reviewFields
                    .filter((key) => payload[key] !== undefined || currentData[key] !== undefined)
                    .map((key) => {
                      const before = currentData[key];
                      const after = payload[key];
                      const changed = request.action === "employee_update" && String(before ?? "") !== String(after ?? "");
                      return (
                        <div key={key} className={`rounded-xl px-3 py-2 font-bold ${changed ? "bg-amber-50 text-amber-900" : "bg-[#fafafa] text-[#555]"}`}>
                          <span className="block text-[0.65rem] uppercase text-[#999]">{key}</span>
                          {request.action === "employee_update" ? (
                            <>
                              <span className="block text-[0.65rem] font-semibold text-[#999]">Before: {String(before ?? "--")}</span>
                              <span className="block">After: {String(after ?? "--")}</span>
                            </>
                          ) : String(after ?? before ?? "--")}
                        </div>
                      );
                    })}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
