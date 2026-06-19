import { useState } from "react";

const STATUS_BADGE_COLORS = {
  meeting_scheduled: "bg-cyan-100 text-cyan-800",
  followup_pending: "bg-violet-100 text-violet-800",
  proposal_sent: "bg-orange-100 text-orange-800",
  negotiation: "bg-amber-100 text-amber-800",
  converted: "bg-green-100 text-green-800",
  lost: "bg-red-100 text-red-800",
};

const STATUS_DISPLAY_NAMES = {
  meeting_scheduled: "Meeting Scheduled",
  followup_pending: "Follow-up Pending",
  proposal_sent: "Proposal Sent",
  negotiation: "Negotiation",
  converted: "Converted",
  lost: "Lost",
};

function formatDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function statusLabel(value) {
  return STATUS_DISPLAY_NAMES[value] || String(value || "-").replaceAll("_", " ");
}

export default function AssignedWorkSection({ leads }) {
  const [viewingLead, setViewingLead] = useState(null);

  if (leads.length === 0) {
    return (
      <div className="rounded border border-[#e8e8e8] bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-bold text-[#999]">No assigned leads</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded border border-[#e8e8e8] bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[750px] text-sm">
            <thead className="border-b border-[#e8e8e8] bg-[#f9f9f9]">
              <tr>
                <th className="px-4 py-3 text-left font-bold text-[#555]" style={{ width: "25%" }}>Lead</th>
                <th className="px-3 py-3 text-left font-bold text-[#555]" style={{ width: "15%" }}>Phone</th>
                <th className="px-3 py-3 text-left font-bold text-[#555]" style={{ width: "15%" }}>Assigned To</th>
                <th className="px-3 py-3 text-left font-bold text-[#555]" style={{ width: "15%" }}>Status</th>
                <th className="px-3 py-3 text-left font-bold text-[#555]" style={{ width: "15%" }}>Next Meeting</th>
                <th className="px-3 py-3 text-left font-bold text-[#555]" style={{ width: "15%" }}>Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8e8e8]">
              {leads.map((lead) => (
                <tr key={lead._id} className="hover:bg-[#fafafa]">
                  <td className="px-4 py-3">
                    <p className="font-bold text-[#171717]">{lead.leadName || lead.companyName || "-"}</p>
                    <p className="text-xs text-[#666]">{lead.businessType || lead.requirementDetails || "-"}</p>
                    <p className="text-xs text-[#999]">{lead.city || "-"}</p>
                  </td>
                  <td className="px-3 py-3">
                    {lead.phone ? (
                      <a href={`tel:${lead.phone}`} className="font-bold text-blue-700 hover:text-blue-900 text-sm">
                        {lead.phone}
                      </a>
                    ) : "-"}
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-bold text-[#171717]">{lead.assignedToName || lead.assignedTo || "-"}</p>
                    <p className="text-xs text-[#999]">{lead.assignedAt ? new Date(lead.assignedAt).toLocaleDateString("en-IN") : "-"}</p>
                  </td>
                  <td className="px-3 py-3">
                    <span className={`inline-block rounded px-2 py-1 text-xs font-bold ${STATUS_BADGE_COLORS[lead.status] || "bg-gray-100 text-gray-700"}`}>
                      {STATUS_DISPLAY_NAMES[lead.status] || lead.status}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-sm text-[#666]">
                    {lead.nextMeetingDate ? new Date(lead.nextMeetingDate).toLocaleDateString("en-IN") : "-"}
                  </td>
                  <td className="px-3 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => setViewingLead(lead)}
                      className="rounded border border-[#ddd] bg-white px-3 py-1.5 text-sm font-bold text-[#555] hover:border-[#171717] hover:text-[#171717] whitespace-nowrap"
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
                    <p className="mt-2 text-sm font-bold text-[#171717]">{viewingLead.city || viewingLead.areaLocality || "-"}</p>
                  </div>
                </div>
              </div>

              {/* Assignment Information */}
              <div>
                <h3 className="text-sm font-black uppercase text-[#777] mb-4">Assignment Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                    <p className="text-xs font-black uppercase text-[#777]">Assigned To</p>
                    <p className="mt-2 text-sm font-bold text-[#171717]">{viewingLead.assignedToName || viewingLead.assignedTo || "-"}</p>
                  </div>
                  <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                    <p className="text-xs font-black uppercase text-[#777]">Assigned Date</p>
                    <p className="mt-2 text-sm font-bold text-[#171717]">{viewingLead.assignedAt ? new Date(viewingLead.assignedAt).toLocaleDateString("en-IN") : "-"}</p>
                  </div>
                  <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                    <p className="text-xs font-black uppercase text-[#777]">Current Status</p>
                    <p className="mt-2">
                      <span className={`inline-block rounded px-2 py-1 text-xs font-bold ${STATUS_BADGE_COLORS[viewingLead.status] || "bg-gray-100 text-gray-700"}`}>
                        {statusLabel(viewingLead.status)}
                      </span>
                    </p>
                  </div>
                  <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                    <p className="text-xs font-black uppercase text-[#777]">Work Status</p>
                    <p className="mt-2 text-sm font-bold capitalize text-[#171717]">{statusLabel(viewingLead.workStatus)}</p>
                  </div>
                  <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                    <p className="text-xs font-black uppercase text-[#777]">Assignment Notes</p>
                    <p className="mt-2 text-sm font-bold text-[#171717]">{viewingLead.notes || "-"}</p>
                  </div>
                </div>
              </div>

              {/* Meeting & Follow-up Dates */}
              <div>
                <h3 className="text-sm font-black uppercase text-[#777] mb-4">Meeting & Follow-up</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                    <p className="text-xs font-black uppercase text-[#777]">Next Meeting Date</p>
                    <p className="mt-2 text-sm font-bold text-[#171717]">{viewingLead.nextMeetingDate ? new Date(viewingLead.nextMeetingDate).toLocaleDateString("en-IN") : "-"}</p>
                  </div>
                  <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                    <p className="text-xs font-black uppercase text-[#777]">Follow-up Date</p>
                    <p className="mt-2 text-sm font-bold text-[#171717]">{viewingLead.followUpDate ? new Date(viewingLead.followUpDate).toLocaleDateString("en-IN") : "-"}</p>
                  </div>
                  <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                    <p className="text-xs font-black uppercase text-[#777]">Last Follow-up</p>
                    <p className="mt-2 text-sm font-bold text-[#171717]">{viewingLead.lastFollowUpAt ? new Date(viewingLead.lastFollowUpAt).toLocaleDateString("en-IN") : "-"}</p>
                  </div>
                  <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                    <p className="text-xs font-black uppercase text-[#777]">Updated At</p>
                    <p className="mt-2 text-sm font-bold text-[#171717]">{viewingLead.updatedAt ? new Date(viewingLead.updatedAt).toLocaleDateString("en-IN") : "-"}</p>
                  </div>
                </div>
              </div>

              {/* Employee Status Updates */}
              <div>
                <h3 className="text-sm font-black uppercase text-[#777] mb-4">Employee Status Updates</h3>
                {Array.isArray(viewingLead.statusHistory) && viewingLead.statusHistory.length ? (
                  <div className="space-y-3">
                    {[...viewingLead.statusHistory].reverse().map((item, index) => (
                      <article key={`${item.updateDate || index}-${item.updatedBy || index}`} className="rounded border border-blue-100 bg-blue-50 p-4">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <p className="text-sm font-black capitalize text-blue-950">{statusLabel(item.action || item.leadStatus || item.workStatus)}</p>
                            <p className="mt-1 text-xs font-bold text-blue-700">
                              Updated by {item.updatedBy || viewingLead.assignedToName || viewingLead.assignedTo || "-"}
                            </p>
                          </div>
                          <p className="text-xs font-bold text-blue-700">{formatDateTime(item.updateDate)}</p>
                        </div>
                        <div className="mt-3 grid gap-3 sm:grid-cols-3">
                          <div className="rounded bg-white/80 p-3">
                            <p className="text-[11px] font-black uppercase text-blue-700">Lead Status</p>
                            <p className="mt-1 text-sm font-bold text-[#171717]">{statusLabel(item.leadStatus)}</p>
                          </div>
                          <div className="rounded bg-white/80 p-3">
                            <p className="text-[11px] font-black uppercase text-blue-700">Work Status</p>
                            <p className="mt-1 text-sm font-bold text-[#171717]">{statusLabel(item.workStatus)}</p>
                          </div>
                          <div className="rounded bg-white/80 p-3">
                            <p className="text-[11px] font-black uppercase text-blue-700">Next Date</p>
                            <p className="mt-1 text-sm font-bold text-[#171717]">{formatDateTime(item.nextMeetingDate)}</p>
                          </div>
                        </div>
                        <p className="mt-3 rounded bg-white/80 p-3 text-sm font-semibold leading-6 text-[#171717]">
                          {item.note || "No notes added."}
                        </p>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4 text-sm font-bold text-[#777]">
                    No employee status updates submitted yet.
                  </p>
                )}
              </div>

              {/* Follow-up Report */}
              <div>
                <h3 className="text-sm font-black uppercase text-[#777] mb-4">Follow-up Report</h3>
                {Array.isArray(viewingLead.followUps) && viewingLead.followUps.length ? (
                  <div className="space-y-3">
                    {[...viewingLead.followUps].reverse().map((item, index) => (
                      <article key={`${item.updatedAt || index}-${item.stage || index}`} className="rounded border border-violet-100 bg-violet-50 p-4">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <p className="text-sm font-black text-violet-950">Follow-up #{item.stage || index + 1}</p>
                          <p className="text-xs font-bold text-violet-700">{formatDateTime(item.updatedAt)}</p>
                        </div>
                        <p className="mt-2 text-xs font-bold text-violet-700">Next date: {formatDateTime(item.nextDate)}</p>
                        <p className="mt-3 rounded bg-white/80 p-3 text-sm font-semibold leading-6 text-[#171717]">
                          {item.note || "No notes added."}
                        </p>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4 text-sm font-bold text-[#777]">
                    No follow-up report submitted yet.
                  </p>
                )}
              </div>

              {/* Requirements */}
              <div>
                <h3 className="text-sm font-black uppercase text-[#777] mb-4">Requirements & Details</h3>
                <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                  <p className="text-xs font-black uppercase text-[#777]">Requirements</p>
                  <p className="mt-2 text-sm font-bold leading-6 text-[#171717]">{viewingLead.requirementDetails || "-"}</p>
                </div>
                <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4 mt-3">
                  <p className="text-xs font-black uppercase text-[#777]">Meeting Notes</p>
                  <p className="mt-2 text-sm font-bold leading-6 text-[#171717]">{viewingLead.meetingNotes || "-"}</p>
                </div>
                <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4 mt-3">
                  <p className="text-xs font-black uppercase text-[#777]">Last Follow-up Notes</p>
                  <p className="mt-2 text-sm font-bold leading-6 text-[#171717]">{viewingLead.lastFollowUpNote || "-"}</p>
                </div>
              </div>

              {/* Address */}
              <div>
                <h3 className="text-sm font-black uppercase text-[#777] mb-4">Address & Location</h3>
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
          </div>
        </div>
      )}
    </div>
  );
}
