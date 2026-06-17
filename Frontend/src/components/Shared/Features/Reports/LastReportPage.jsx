import { useEffect, useState, useMemo } from "react";
import { showErrorToast } from "../../UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

function formatDate(date) {
  if (!date) return "--";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getTodayIST() {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000);
}

function startOfWeek(date = new Date()) {
  const copy = new Date(date);
  const day = copy.getDay() || 7;
  copy.setHours(0, 0, 0, 0);
  copy.setDate(copy.getDate() - day + 1);
  return copy;
}

function isToday(date) {
  const d = new Date(date);
  const today = getTodayIST();
  return d.toDateString() === today.toDateString();
}

function isCurrentWeek(date) {
  const d = new Date(date);
  const start = startOfWeek();
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  return d >= start && d < end;
}

function isCurrentMonth(date) {
  const d = new Date(date);
  const now = getTodayIST();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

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
    "x-user-role": sessionStorage.getItem("gb_role") || "",
    "x-department": user.department || "",
    "x-user-name": user.name || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

const statusColors = {
  schedule: "bg-blue-100 text-blue-700",
  meeting: "bg-purple-100 text-purple-700",
  negotiation: "bg-orange-100 text-orange-700",
  proposal_sent: "bg-yellow-100 text-yellow-700",
  won: "bg-green-100 text-green-700",
  lost: "bg-red-100 text-red-700",
};

export default function LastReportPage() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeads();
  }, []);

  async function fetchLeads() {
    try {
      setLoading(true);
      const res = await fetch(`${API}/leads`, { headers: authHeaders() });
      const data = await res.json();
      setLeads(data.leads || []);
    } catch (error) {
      console.error("Failed to fetch leads:", error);
      showErrorToast("✕ Failed to load reports");
    } finally {
      setLoading(false);
    }
  }

  const todayLeads = useMemo(() => {
    return leads.filter(l => isToday(l.assignedAt || l.createdAt));
  }, [leads]);

  const weekLeads = useMemo(() => {
    return leads.filter(l => isCurrentWeek(l.assignedAt || l.createdAt));
  }, [leads]);

  const monthLeads = useMemo(() => {
    return leads.filter(l => isCurrentMonth(l.assignedAt || l.createdAt));
  }, [leads]);

  const todayStats = useMemo(() => ({
    total: todayLeads.length,
    schedule: todayLeads.filter(l => l.status === "contacted").length,
    meeting: todayLeads.filter(l => l.status === "qualified").length,
    negotiation: todayLeads.filter(l => l.status === "negotiation").length,
    proposal: todayLeads.filter(l => l.status === "negotiation" && l.status !== "qualified").length,
    won: todayLeads.filter(l => l.status === "closed").length,
    lost: todayLeads.filter(l => l.status === "lost").length,
  }), [todayLeads]);

  const weekStats = useMemo(() => ({
    total: weekLeads.length,
    schedule: weekLeads.filter(l => l.status === "contacted").length,
    meeting: weekLeads.filter(l => l.status === "qualified").length,
    negotiation: weekLeads.filter(l => l.status === "negotiation").length,
    proposal: weekLeads.filter(l => l.status === "negotiation" && l.status !== "qualified").length,
    won: weekLeads.filter(l => l.status === "closed").length,
    lost: weekLeads.filter(l => l.status === "lost").length,
  }), [weekLeads]);

  const monthStats = useMemo(() => ({
    total: monthLeads.length,
    schedule: monthLeads.filter(l => l.status === "contacted").length,
    meeting: monthLeads.filter(l => l.status === "qualified").length,
    negotiation: monthLeads.filter(l => l.status === "negotiation").length,
    proposal: monthLeads.filter(l => l.status === "negotiation" && l.status !== "qualified").length,
    won: monthLeads.filter(l => l.status === "closed").length,
    lost: monthLeads.filter(l => l.status === "lost").length,
  }), [monthLeads]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f7f7f7]">
        <div className="rounded-lg bg-white p-8 shadow-lg">
          <p className="text-center text-lg font-bold text-[#666]">Loading reports...</p>
        </div>
      </div>
    );
  }

  function ReportSection({ title, icon, stats, leads: sectionLeads }) {
    return (
      <section className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-6 py-4">
          <h3 className="text-lg font-black text-[#171717]">{icon} {title}</h3>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-2 px-6 py-4 sm:grid-cols-4">
          <div className="rounded-lg bg-gray-50 p-3">
            <p className="text-xs font-black uppercase text-[#777]">Total</p>
            <p className="mt-1 text-2xl font-black text-[#171717]">{stats.total}</p>
          </div>
          <div className="rounded-lg bg-blue-50 p-3">
            <p className="text-xs font-black uppercase text-blue-600">Schedule</p>
            <p className="mt-1 text-2xl font-black text-blue-600">{stats.schedule}</p>
          </div>
          <div className="rounded-lg bg-green-50 p-3">
            <p className="text-xs font-black uppercase text-green-600">Won</p>
            <p className="mt-1 text-2xl font-black text-green-600">{stats.won}</p>
          </div>
          <div className="rounded-lg bg-red-50 p-3">
            <p className="text-xs font-black uppercase text-red-600">Lost</p>
            <p className="mt-1 text-2xl font-black text-red-600">{stats.lost}</p>
          </div>
        </div>

        {/* Leads Table */}
        {sectionLeads.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-t border-gray-200 bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left font-black text-gray-700">Lead Name</th>
                  <th className="px-6 py-3 text-left font-black text-gray-700">Company</th>
                  <th className="px-6 py-3 text-left font-black text-gray-700">Assigned To</th>
                  <th className="px-6 py-3 text-left font-black text-gray-700">Status</th>
                  <th className="px-6 py-3 text-left font-black text-gray-700">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {sectionLeads.map((lead) => (
                  <tr key={lead._id} className="hover:bg-gray-50">
                    <td className="px-6 py-3 font-semibold text-gray-900">{lead.leadName}</td>
                    <td className="px-6 py-3 text-gray-600">{lead.companyName || "-"}</td>
                    <td className="px-6 py-3 text-gray-600">{lead.assignedToName || "-"}</td>
                    <td className="px-6 py-3">
                      <span className={`rounded-full px-3 py-1 text-xs font-black ${statusColors[lead.status] || "bg-gray-100 text-gray-700"}`}>
                        {lead.status || "-"}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-gray-600">{formatDate(lead.assignedAt || lead.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-8 text-center text-sm font-semibold text-gray-500">
            No leads data for this period
          </div>
        )}
      </section>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f7f7] p-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6">
          <h1 className="text-3xl font-black text-[#171717]">📊 Last Report</h1>
          <p className="mt-1 text-sm font-semibold text-[#666]">Today's assigned work and daily, weekly, monthly summaries</p>
        </div>

        <div className="space-y-6">
          <ReportSection title="Today's Assigned Work" icon="📅" stats={todayStats} leads={todayLeads} />
          <ReportSection title="Daily Report" icon="📅" stats={todayStats} leads={todayLeads} />
          <ReportSection title="Weekly Report" icon="📊" stats={weekStats} leads={weekLeads} />
          <ReportSection title="Monthly Report" icon="📈" stats={monthStats} leads={monthLeads} />
        </div>
      </div>
    </div>
  );
}
