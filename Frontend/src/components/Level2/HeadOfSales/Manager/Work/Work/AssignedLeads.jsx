import { useEffect, useState, useMemo } from "react";
import { showErrorToast } from "../../../../../Shared/UI/Toast";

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
    "x-user-role": sessionStorage.getItem("gb_role") || "",
    "x-admin-type": user.adminType || "",
    "x-department": user.department || "",
    "x-user-name": user.name || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function getDateKey(date) {
  if (!date) return "";
  const d = new Date(date);
  return d.toLocaleDateString("en-CA");
}

function getTodayKey() {
  return new Date().toLocaleDateString("en-CA");
}

function getTomorrowKey() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toLocaleDateString("en-CA");
}

const statusColors = {
  new: "bg-blue-100 text-blue-700",
  contacted: "bg-purple-100 text-purple-700",
  qualified: "bg-amber-100 text-amber-700",
  negotiation: "bg-orange-100 text-orange-700",
  closed: "bg-green-100 text-green-700",
  lost: "bg-red-100 text-red-700",
};

export default function AssignedLeads() {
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
      const assignedLeads = (data.leads || []).filter(l => l.assignedTo);
      setLeads(assignedLeads);
    } catch (error) {
      console.error("Error loading leads:", error);
      showErrorToast("Failed to load leads");
    } finally {
      setLoading(false);
    }
  }

  const sections = useMemo(() => {
    const today = getTodayKey();
    const tomorrow = getTomorrowKey();

    const todayFollowUp = leads.filter(l => getDateKey(l.nextMeetingDate) === today);
    const tomorrowFollowUp = leads.filter(l => getDateKey(l.nextMeetingDate) === tomorrow);
    const newLeads = leads.filter(l => l.status === "new" || l.status === "contacted");
    const oldData = leads.filter(l => {
      const key = getDateKey(l.nextMeetingDate);
      return key && key < today;
    });

    return {
      todayFollowUp,
      tomorrowFollowUp,
      newLeads,
      oldData,
      total: leads.length,
    };
  }, [leads]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-100">
        <p className="font-semibold text-gray-700">Loading...</p>
      </div>
    );
  }

  const LeadTable = ({ leads, tone = "default" }) => (
    <div className="overflow-hidden border bg-white shadow-sm rounded-lg border-gray-200">
      {leads.length === 0 ? (
        <div className="p-6 text-center text-sm text-gray-500">No leads in this section</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className={tone === "danger" ? "bg-red-700 text-white" : "bg-gray-950 text-white"}>
              <tr>
                <th className="px-3 md:px-4 py-2 md:py-3 text-left">Lead Name</th>
                <th className="px-3 md:px-4 py-2 md:py-3 text-left">Phone</th>
                <th className="hidden sm:table-cell px-3 md:px-4 py-2 md:py-3 text-left">Company</th>
                <th className="hidden md:table-cell px-3 md:px-4 py-2 md:py-3 text-left">Assigned By</th>
                <th className="px-3 md:px-4 py-2 md:py-3 text-left">Date</th>
                <th className="px-3 md:px-4 py-2 md:py-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {leads.map((lead, idx) => (
                <tr key={lead._id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-3 md:px-4 py-2 md:py-3 font-semibold text-gray-900">{lead.leadName}</td>
                  <td className="px-3 md:px-4 py-2 md:py-3">
                    <div className="flex items-center gap-3">
                      <span className="text-gray-800 font-semibold">{lead.phone || "-"}</span>
                      {lead.phone && (
                        <a
                          href={`tel:${lead.phone}`}
                          className="flex h-10 w-10 md:h-12 md:w-12 items-center justify-center rounded-full bg-green-100 text-green-700 hover:bg-green-200 transition flex-shrink-0 shadow-sm hover:shadow-md"
                          title="Call"
                        >
                          <svg className="h-5 w-5 md:h-6 md:w-6" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                          </svg>
                        </a>
                      )}
                      {(lead.googleMapUrl || lead.googleMapUrl2) && (
                        <button
                          type="button"
                          onClick={() => window.open(lead.googleMapUrl || lead.googleMapUrl2, "_blank", "noopener,noreferrer")}
                          className="flex h-10 w-10 md:h-12 md:w-12 items-center justify-center rounded-full bg-blue-100 text-blue-700 hover:bg-blue-200 transition flex-shrink-0 shadow-sm hover:shadow-md"
                          title="View Map"
                        >
                          <svg className="h-5 w-5 md:h-6 md:w-6" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5z" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="hidden sm:table-cell px-3 md:px-4 py-2 md:py-3 text-gray-700">{lead.companyName || "-"}</td>
                  <td className="hidden md:table-cell px-3 md:px-4 py-2 md:py-3">
                    <span className="inline-block rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">
                      {lead.assignedByName || "-"}
                    </span>
                  </td>
                  <td className="px-3 md:px-4 py-2 md:py-3 text-gray-700">{formatDate(lead.nextMeetingDate || lead.leadDate)}</td>
                  <td className="px-3 md:px-4 py-2 md:py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[lead.status] || "bg-gray-100 text-gray-800"}`}>
                      {lead.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-100 pb-20 md:pb-6">
      <div className="space-y-4 md:space-y-6 p-3 md:p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Assigned Leads</h1>
          <p className="text-sm md:text-base mt-1 md:mt-2 text-gray-600">Total leads assigned: <span className="font-bold text-gray-900">{sections.total}</span></p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 md:p-4">
            <p className="text-xs font-semibold text-blue-700 uppercase">Today</p>
            <p className="text-2xl md:text-3xl font-bold text-blue-900 mt-1">{sections.todayFollowUp.length}</p>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 md:p-4">
            <p className="text-xs font-semibold text-amber-700 uppercase">Tomorrow</p>
            <p className="text-2xl md:text-3xl font-bold text-amber-900 mt-1">{sections.tomorrowFollowUp.length}</p>
          </div>
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 md:p-4">
            <p className="text-xs font-semibold text-green-700 uppercase">New</p>
            <p className="text-2xl md:text-3xl font-bold text-green-900 mt-1">{sections.newLeads.length}</p>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 md:p-4">
            <p className="text-xs font-semibold text-red-700 uppercase">Old</p>
            <p className="text-2xl md:text-3xl font-bold text-red-900 mt-1">{sections.oldData.length}</p>
          </div>
        </div>

        {/* Today Follow-up */}
        {sections.todayFollowUp.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg md:text-xl font-bold text-blue-900">📅 Today Follow-up</h2>
              <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-bold">{sections.todayFollowUp.length}</span>
            </div>
            <LeadTable leads={sections.todayFollowUp} />
          </section>
        )}

        {/* Tomorrow Follow-up */}
        {sections.tomorrowFollowUp.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg md:text-xl font-bold text-amber-900">📆 Tomorrow Follow-up</h2>
              <span className="bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-xs font-bold">{sections.tomorrowFollowUp.length}</span>
            </div>
            <LeadTable leads={sections.tomorrowFollowUp} />
          </section>
        )}

        {/* New Leads */}
        {sections.newLeads.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg md:text-xl font-bold text-green-900">✨ New Leads</h2>
              <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold">{sections.newLeads.length}</span>
            </div>
            <LeadTable leads={sections.newLeads} />
          </section>
        )}

        {/* Old Data */}
        {sections.oldData.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg md:text-xl font-bold text-red-900">🕐 Overdue / Old Data</h2>
              <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-bold">{sections.oldData.length}</span>
            </div>
            <LeadTable leads={sections.oldData} tone="danger" />
          </section>
        )}

        {/* No leads */}
        {sections.total === 0 && (
          <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
            <p className="text-gray-500 font-semibold">No assigned leads found</p>
            <p className="text-sm text-gray-400 mt-1">Start by assigning leads to employees</p>
          </div>
        )}
      </div>
    </div>
  );
}
