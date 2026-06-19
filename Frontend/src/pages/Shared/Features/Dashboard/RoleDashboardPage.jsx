import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { showErrorToast, showSuccessToast } from "../../../../components/Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

function getUser() {
  try {
    return JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    return {};
  }
}

function authHeaders(extra = {}) {
  const user = getUser();
  return {
    ...extra,
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-role": sessionStorage.getItem("gb_role") || user.role || "",
    "x-admin-type": user.adminType || "",
    "x-department": user.department || "",
    "x-user-name": user.name || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

function formatTime(value) {
  if (!value) return "--:--";
  return new Date(value).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function todayKey() {
  return new Date().toLocaleDateString("en-CA");
}

function dateKey(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-CA");
}

function isManagerAssignedLead(lead, employeeId = "") {
  const assignedBy = String(lead.assignedBy || "").trim().toUpperCase();
  const currentEmployee = String(employeeId || "").trim().toUpperCase();
  const source = `${lead.assignedBy || ""} ${lead.createdBy || ""} ${lead.createdByName || ""} ${lead.assignedByName || ""}`.toLowerCase();
  const managerIds = new Set(["SALES001", "CRM001", "IT001", "CRE001", "DM001"]);
  return assignedBy
    && assignedBy !== currentEmployee
    && (managerIds.has(assignedBy) || source.includes("manager"));
}

function StatCard({ label, value, tone = "red" }) {
  const tones = {
    red: "bg-red-50 text-[#e32028]",
    blue: "bg-blue-50 text-blue-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-800",
    slate: "bg-slate-100 text-slate-700",
  };
  return (
    <article className="rounded-lg border border-[#e8e8e8] bg-white p-4 shadow-sm">
      <p className={`inline-flex rounded-md px-2.5 py-1 text-xs font-black ${tones[tone] || tones.red}`}>{label}</p>
      <p className="mt-4 text-3xl font-black text-[#171717]">{value}</p>
    </article>
  );
}

export default function RoleDashboardPage({ role = "employee" }) {
  const navigate = useNavigate();
  const [user] = useState(getUser);
  const [attendance, setAttendance] = useState(null);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [attendanceBusy, setAttendanceBusy] = useState(false);
  const userId = user.employeeId || user.userId || "";
  const isManager = role === "manager";

  useEffect(() => {
    let alive = true;
    async function loadDashboard() {
      try {
        setLoading(true);
        const leadParams = new URLSearchParams();
        if (!isManager && userId) leadParams.set("employeeId", userId);
        if (!isManager) leadParams.set("ownOnly", "false");
        const [attendanceResponse, leadsResponse] = await Promise.all([
          userId
            ? fetch(`${API}/attendance/today/${encodeURIComponent(userId)}`, { headers: authHeaders() }).then((response) => response.json()).catch(() => ({ success: false }))
            : Promise.resolve({ success: false }),
          fetch(`${API}/leads${leadParams.toString() ? `?${leadParams}` : ""}`, { headers: authHeaders() }).then((response) => response.json()),
        ]);
        if (!alive) return;
        setAttendance(attendanceResponse.record || attendanceResponse.attendance || null);
        const nextLeads = leadsResponse.success ? leadsResponse.leads || [] : [];
        setLeads(isManager ? nextLeads : nextLeads.filter((lead) => isManagerAssignedLead(lead, userId)));
      } catch (error) {
        if (alive) showErrorToast(error.message || "Dashboard failed to load.");
      } finally {
        if (alive) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      alive = false;
    };
  }, [isManager, userId]);

  const today = todayKey();
  const stats = useMemo(() => {
    const todayWork = leads.filter((lead) => (
      dateKey(lead.nextMeetingDate || lead.assignedAt || lead.leadDate || lead.createdAt || lead.updatedAt) === today
    ));
    return {
      total: leads.length,
      todayWork: todayWork.length,
      target: leads.filter((lead) => lead.workStatus === "assigned" || lead.workStatus === "in_process").length,
      reports: leads.filter((lead) => dateKey(lead.updatedAt || lead.createdAt) === today).length,
      negotiation: leads.filter((lead) => lead.status === "negotiation" || lead.leadStatusValue === "negotiation").length,
      won: leads.filter((lead) => lead.status === "closed").length,
      lost: leads.filter((lead) => lead.status === "lost").length,
    };
  }, [leads, today]);

  const checkedIn = Boolean(attendance?.inTime);
  const checkedOut = Boolean(attendance?.outTime);
  const workPath = isManager ? "/manager/workspace/work/dashboard" : "/employee/workspace/work/today-works";
  const targetPath = isManager ? "/manager/workspace/work/target" : "/employee/workspace/work/target";

  async function markInTime() {
    if (!userId || attendanceBusy || checkedIn) return;
    try {
      setAttendanceBusy(true);
      const response = await fetch(`${API}/attendance/checkin`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ employeeId: userId }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "In Time update failed.");
      setAttendance(data.record || null);
      showSuccessToast("In Time saved successfully.");
    } catch (error) {
      showErrorToast(error.message || "In Time update failed.");
    } finally {
      setAttendanceBusy(false);
    }
  }

  const todayLeads = useMemo(() => {
    return leads.filter((lead) =>
      dateKey(lead.assignedAt || lead.createdAt || lead.leadDate) === today
    );
  }, [leads, today]);

  const completedToday = useMemo(() => {
    return leads.filter((lead) =>
      dateKey(lead.completedAt || lead.updatedAt) === today &&
      (lead.status === "closed" || lead.status === "won")
    );
  }, [leads, today]);

  const overallTarget = useMemo(() => {
    return leads.filter((lead) =>
      lead.workStatus === "assigned" || lead.workStatus === "in_process"
    ).length;
  }, [leads]);

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
      <section className="grid gap-4 md:grid-cols-3">
        <article className="rounded-lg border border-[#e8e8e8] bg-white p-4 shadow-sm animate-slide-up">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-blue-700">📅 Today</p>
          <h2 className="mt-1 text-xl font-black text-[#171717]">Today Work</h2>
          <p className="mt-3 text-4xl font-black text-blue-700">{loading ? "..." : todayLeads.length}</p>
        </article>

        <article className="rounded-lg border border-[#e8e8e8] bg-white p-4 shadow-sm animate-slide-up delay-100">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-700">✓ Completed</p>
          <h2 className="mt-1 text-xl font-black text-[#171717]">Completed Today</h2>
          <p className="mt-3 text-4xl font-black text-emerald-700">{loading ? "..." : completedToday.length}</p>
        </article>

        <article className="rounded-lg border border-[#e8e8e8] bg-white p-4 shadow-sm animate-slide-up delay-200">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-amber-700">🎯 Target</p>
          <h2 className="mt-1 text-xl font-black text-[#171717]">Overall Target</h2>
          <p className="mt-3 text-4xl font-black text-amber-700">{loading ? "..." : overallTarget}</p>
        </article>
      </section>

      <section className="rounded-lg border border-[#e8e8e8] bg-white p-4 shadow-sm animate-slide-up delay-300">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-blue-700">📅 Today</p>
        <h2 className="mt-1 text-xl font-black text-[#171717]">Today Assigned Work Details</h2>
        <p className="mt-2 text-sm font-semibold text-[#666]">{loading ? "Loading..." : `${todayLeads.length} leads assigned today`}</p>

        {!loading && todayLeads.length > 0 ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left font-black text-gray-700">Lead Name</th>
                  <th className="px-4 py-3 text-left font-black text-gray-700">Company</th>
                  <th className="px-4 py-3 text-left font-black text-gray-700">Contact</th>
                  <th className="px-4 py-3 text-left font-black text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {todayLeads.map((lead) => (
                  <tr key={lead._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-semibold text-gray-900">{lead.leadName}</td>
                    <td className="px-4 py-3 text-gray-700">{lead.companyName || "-"}</td>
                    <td className="px-4 py-3 text-gray-700">{lead.contactPerson || lead.phone || "-"}</td>
                    <td className="px-4 py-3">
                      <span className="inline-block rounded-full bg-blue-100 px-3 py-1 text-xs font-black text-blue-700">
                        {lead.status || "new"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : !loading ? (
          <div className="mt-4 rounded-lg border border-dashed border-gray-300 bg-gray-50 p-6 text-center text-sm font-semibold text-gray-600">
            No leads assigned today
          </div>
        ) : null}
      </section>

      <section className="grid gap-4">
        <article className="rounded-lg border border-[#e8e8e8] bg-white p-4 shadow-sm animate-slide-up delay-400">
          <h2 className="text-lg font-black text-[#171717]">Attendance</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <StatCard label="In Time" value={formatTime(attendance?.inTime)} tone={checkedIn ? "emerald" : "slate"} />
            <StatCard label="Out Time" value={formatTime(attendance?.outTime)} tone="slate" />
          </div>
          <button type="button" onClick={() => navigate(isManager ? "/manager/workspace/attendance" : "/employee/workspace/attendance")} className="mt-4 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-black text-gray-700 hover:bg-gray-50">
            Attendance
          </button>
          <button
            type="button"
            onClick={markInTime}
            disabled={attendanceBusy || checkedIn || checkedOut}
            className="ml-2 mt-4 rounded-md bg-emerald-600 px-4 py-2 text-sm font-black text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {checkedIn ? "In Time Done" : attendanceBusy ? "Saving..." : "In Time"}
          </button>
        </article>
      </section>
    </div>
  );
}
