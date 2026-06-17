import { useState, useEffect } from "react";
import { showErrorToast } from "../../../../Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

function authHeaders() {
  const user = JSON.parse(sessionStorage.getItem("gb_user") || "{}");
  return {
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-role": sessionStorage.getItem("gb_role") || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

function formatDate(date) {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("en-IN");
}

function formatTime(date) {
  if (!date) return "-";
  return new Date(date).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

export default function WonLostPage() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("won");
  const [viewingLead, setViewingLead] = useState(null);

  useEffect(() => {
    async function loadLeads() {
      try {
        const response = await fetch(`${API}/leads`, { headers: authHeaders() });
        const data = await response.json();
        if (data.success) {
          setLeads(data.leads || []);
        }
      } catch (error) {
        showErrorToast("Failed to load leads");
      } finally {
        setLoading(false);
      }
    }
    loadLeads();
    window.addEventListener("gb-sales-work-updated", loadLeads);
    return () => window.removeEventListener("gb-sales-work-updated", loadLeads);
  }, []);

  const wonLeads = leads.filter((lead) => lead.status === "converted");
  const lostLeads = leads.filter((lead) => lead.status === "lost");
  const displayLeads = activeTab === "won" ? wonLeads : lostLeads;

  return (
    <div className="min-h-screen bg-[#f7f7f7]">
      {/* Tabs */}
      <div className="mb-4 border-b border-[#e8e8e8] bg-white">
        <div className="flex gap-1 px-4 sm:px-6">
          <button
            onClick={() => setActiveTab("won")}
            className={`-mb-px whitespace-nowrap border-b-2 px-4 py-3 text-sm font-bold transition-colors flex items-center gap-2 ${
              activeTab === "won"
                ? "border-[#22c55e] text-[#22c55e]"
                : "border-transparent text-[#777] hover:text-[#171717]"
            }`}
          >
            <span>Won / Converted</span>
            <span className={`inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-bold ${
              activeTab === "won"
                ? "bg-[#22c55e] text-white"
                : "bg-[#f0f0f0] text-[#666]"
            }`}>
              {wonLeads.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("lost")}
            className={`-mb-px whitespace-nowrap border-b-2 px-4 py-3 text-sm font-bold transition-colors flex items-center gap-2 ${
              activeTab === "lost"
                ? "border-[#ef4444] text-[#ef4444]"
                : "border-transparent text-[#777] hover:text-[#171717]"
            }`}
          >
            <span>Lost / Not Interested</span>
            <span className={`inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-bold ${
              activeTab === "lost"
                ? "bg-[#ef4444] text-white"
                : "bg-[#f0f0f0] text-[#666]"
            }`}>
              {lostLeads.length}
            </span>
          </button>
        </div>
      </div>

      {/* Page Header */}
      <div className="mb-6 px-4 sm:px-6">
        <div className="rounded-t-lg border border-b-0 border-[#e8e8e8] bg-white px-6 py-4">
          <h1 className="text-2xl font-black text-[#171717]">
            {activeTab === "won" ? "Won / Converted Deals" : "Lost / Not Interested Leads"}
          </h1>
          <p className="mt-1 text-sm font-semibold text-[#666]">
            {activeTab === "won"
              ? "Successfully closed and converted leads"
              : "Leads that were lost or marked as not interested"}
          </p>
        </div>
      </div>

      {/* Table */}
      <div className="px-4 sm:px-6">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#e32028] border-t-transparent" />
          </div>
        ) : displayLeads.length === 0 ? (
          <div className="rounded border border-[#e8e8e8] bg-white p-8 text-center shadow-sm">
            <p className="text-sm font-bold text-[#999]">
              {activeTab === "won" ? "No won leads yet" : "No lost leads yet"}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded border border-[#e8e8e8] bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-sm">
                <thead className="border-b border-[#e8e8e8] bg-[#f9f9f9]">
                  <tr>
                    <th className="px-4 py-3 text-left font-bold text-[#555]" style={{ width: "25%" }}>
                      Lead
                    </th>
                    <th className="px-3 py-3 text-left font-bold text-[#555]" style={{ width: "15%" }}>
                      Phone
                    </th>
                    <th className="px-3 py-3 text-left font-bold text-[#555]" style={{ width: "15%" }}>
                      Assigned To
                    </th>
                    <th className="px-3 py-3 text-left font-bold text-[#555]" style={{ width: "15%" }}>
                      {activeTab === "won" ? "Won Date" : "Lost Date"}
                    </th>
                    <th className="px-3 py-3 text-left font-bold text-[#555]" style={{ width: "15%" }}>
                      Updated
                    </th>
                    <th className="px-3 py-3 text-right font-bold text-[#555]" style={{ width: "15%" }}>
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8e8e8]">
                  {displayLeads.map((lead) => (
                    <tr key={lead._id} className="hover:bg-[#fafafa]">
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#171717]">{lead.leadName || lead.companyName || "-"}</p>
                        <p className="text-xs text-[#999]">{lead.city || "-"}</p>
                      </td>
                      <td className="px-3 py-3">
                        {lead.phone ? (
                          <a
                            href={`tel:${lead.phone}`}
                            className="font-bold text-blue-700 hover:text-blue-900 text-sm"
                          >
                            {lead.phone}
                          </a>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-bold text-[#171717]">{lead.assignedToName || lead.assignedTo || "-"}</p>
                      </td>
                      <td className="px-3 py-3 text-sm text-[#666]">
                        {formatDate(lead.completedAt || lead.updatedAt)}
                      </td>
                      <td className="px-3 py-3 text-sm text-[#666]">
                        {formatTime(lead.updatedAt)}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setViewingLead(lead)}
                          className="rounded border border-[#ddd] bg-white px-3 py-1.5 text-sm font-bold text-[#555] hover:border-[#171717] hover:text-[#171717]"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {viewingLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded bg-white shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-[#e8e8e8] bg-white px-6 py-4">
              <div>
                <h2 className="text-lg font-black text-[#171717]">{viewingLead.leadName || "Lead Details"}</h2>
                <p className="mt-1 text-sm font-semibold text-[#666]">{viewingLead.phone || "-"}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingLead(null)}
                className="flex h-9 w-9 items-center justify-center rounded bg-[#f2f2f2] text-lg font-black text-[#555] hover:bg-[#e8e8e8]"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Lead Information */}
              <div>
                <h3 className="text-sm font-black uppercase text-[#777] mb-4">Lead Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                    <p className="text-xs font-black uppercase text-[#777]">Lead Name</p>
                    <p className="mt-2 text-sm font-bold text-[#171717]">{viewingLead.leadName || "-"}</p>
                  </div>
                  <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                    <p className="text-xs font-black uppercase text-[#777]">Company</p>
                    <p className="mt-2 text-sm font-bold text-[#171717]">{viewingLead.companyName || "-"}</p>
                  </div>
                  <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                    <p className="text-xs font-black uppercase text-[#777]">Phone</p>
                    <p className="mt-2 text-sm font-bold text-[#171717]">{viewingLead.phone || "-"}</p>
                  </div>
                  <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                    <p className="text-xs font-black uppercase text-[#777]">Contact Person</p>
                    <p className="mt-2 text-sm font-bold text-[#171717]">{viewingLead.contactPerson || "-"}</p>
                  </div>
                  <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                    <p className="text-xs font-black uppercase text-[#777]">Business Type</p>
                    <p className="mt-2 text-sm font-bold text-[#171717]">{viewingLead.businessType || "-"}</p>
                  </div>
                  <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                    <p className="text-xs font-black uppercase text-[#777]">Location</p>
                    <p className="mt-2 text-sm font-bold text-[#171717]">{viewingLead.city || "-"}</p>
                  </div>
                </div>
              </div>

              {/* Assignment & Status */}
              <div>
                <h3 className="text-sm font-black uppercase text-[#777] mb-4">Assignment & Status</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                    <p className="text-xs font-black uppercase text-[#777]">Assigned To</p>
                    <p className="mt-2 text-sm font-bold text-[#171717]">{viewingLead.assignedToName || "-"}</p>
                  </div>
                  <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                    <p className="text-xs font-black uppercase text-[#777]">Assigned Date</p>
                    <p className="mt-2 text-sm font-bold text-[#171717]">{formatDate(viewingLead.assignedAt)}</p>
                  </div>
                  <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                    <p className="text-xs font-black uppercase text-[#777]">
                      {activeTab === "won" ? "Won Date" : "Lost Date"}
                    </p>
                    <p className="mt-2 text-sm font-bold text-[#171717]">{formatDate(viewingLead.completedAt || viewingLead.updatedAt)}</p>
                  </div>
                  <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                    <p className="text-xs font-black uppercase text-[#777]">Status</p>
                    <p className={`mt-2 inline-block rounded px-2 py-1 text-xs font-bold ${
                      activeTab === "won"
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}>
                      {activeTab === "won" ? "Converted" : "Lost"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Requirements & Notes */}
              <div>
                <h3 className="text-sm font-black uppercase text-[#777] mb-4">Details & Notes</h3>
                <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                  <p className="text-xs font-black uppercase text-[#777]">Requirements</p>
                  <p className="mt-2 text-sm font-bold leading-6 text-[#171717]">{viewingLead.requirementDetails || "-"}</p>
                </div>
                <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4 mt-3">
                  <p className="text-xs font-black uppercase text-[#777]">Meeting Notes</p>
                  <p className="mt-2 text-sm font-bold leading-6 text-[#171717]">{viewingLead.meetingNotes || "-"}</p>
                </div>
                <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4 mt-3">
                  <p className="text-xs font-black uppercase text-[#777]">Follow-up Notes</p>
                  <p className="mt-2 text-sm font-bold leading-6 text-[#171717]">{viewingLead.lastFollowUpNote || "-"}</p>
                </div>
              </div>

              {/* Address */}
              <div>
                <h3 className="text-sm font-black uppercase text-[#777] mb-4">Address</h3>
                <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                  <p className="text-xs font-black uppercase text-[#777]">Full Address</p>
                  <p className="mt-2 text-sm font-bold text-[#171717]">{viewingLead.address || "-"}</p>
                </div>
                {viewingLead.googleMapUrl && (
                  <button
                    type="button"
                    onClick={() => window.open(viewingLead.googleMapUrl, "_blank")}
                    className="mt-3 rounded bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 w-full"
                  >
                    📍 Open Google Map
                  </button>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-[#e8e8e8] bg-[#fafafa] px-6 py-4">
              <button
                type="button"
                onClick={() => setViewingLead(null)}
                className="rounded border border-[#ddd] px-5 py-2 text-sm font-bold text-[#555] hover:bg-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
