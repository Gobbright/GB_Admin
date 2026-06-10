import { useEffect, useMemo, useState } from "react";
import {
  BUSINESS_TYPES,
  CURRENT_EXECUTIVE,
  LEAD_STATUSES,
  STATUS_STYLES,
  deleteVisit,
  formatDisplayDate,
  getExecutiveVisits,
  todayStr,
  updateVisit,
} from "../salesVisitStore";

const actionBtnCls = "px-3 py-1 rounded-full border border-[#ddd] text-[#5c1f1f] text-xs font-medium hover:bg-[#f3ece6] transition-colors";
const dangerBtnCls = "px-3 py-1 rounded-full bg-[#c9342c] text-white text-xs font-semibold hover:bg-[#a92b25] transition-colors";
const labelCls = "text-[#7a3b3b] text-[11px] uppercase tracking-wider font-semibold mb-1.5 block";
const inputCls = "w-full bg-[#f3ece6] border border-transparent rounded-xl px-3.5 py-2.5 text-[#3a2c2c] text-sm placeholder-[#a99a93] focus:outline-none focus:border-[#7a3b3b]/40 transition-colors";

export default function FollowUp() {
  const [visits, setVisits] = useState([]);
  const [viewingVisit, setViewingVisit] = useState(null);
  const [editingVisit, setEditingVisit] = useState(null);
  const [profileClient, setProfileClient] = useState(null);
  const [timelineClient, setTimelineClient] = useState(null);

  function loadVisits() {
    setVisits(getExecutiveVisits(CURRENT_EXECUTIVE));
  }

  useEffect(() => {
    loadVisits();
    window.addEventListener("sales-visits-updated", loadVisits);
    return () => window.removeEventListener("sales-visits-updated", loadVisits);
  }, []);

  const today = todayStr();

  const followUpsRequired = useMemo(
    () => visits.filter((v) => v.leadStatus === "Follow-up" || (v.nextMeetingDate && v.nextMeetingDate < today)),
    [visits, today]
  );

  const upcomingMeetings = useMemo(
    () =>
      visits
        .filter((v) => v.nextMeetingDate && v.nextMeetingDate >= today)
        .sort((a, b) => a.nextMeetingDate.localeCompare(b.nextMeetingDate)),
    [visits, today]
  );

  const profileHistory = useMemo(
    () => (profileClient ? visits.filter((v) => v.clientName === profileClient.clientName) : []),
    [visits, profileClient]
  );

  const timelineHistory = useMemo(
    () =>
      timelineClient
        ? visits
            .filter((v) => v.clientName === timelineClient.clientName)
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [visits, timelineClient]
  );

  function handleDelete(id) {
    if (!window.confirm("Delete this follow-up entry?")) return;
    deleteVisit(id);
    if (editingVisit?.id === id) setEditingVisit(null);
    if (viewingVisit?.id === id) setViewingVisit(null);
    if (profileClient?.id === id) setProfileClient(null);
    if (timelineClient?.id === id) setTimelineClient(null);
    loadVisits();
  }

  function saveEdit(e) {
    e.preventDefault();
    updateVisit(editingVisit.id, editingVisit);
    setEditingVisit(null);
    loadVisits();
  }

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-6">
        <div className="flex items-center gap-2">
          <span className="text-base">🔔</span>
          <h2 className="text-[#5c1f1f] font-bold text-lg">Follow-Up Management</h2>
        </div>

        {/* Follow-up required */}
        <div className="bg-white rounded-2xl shadow-sm p-5 md:p-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-amber-600">⚠️</span>
            <h3 className="text-[#7a1f1f] font-bold text-sm">Follow-Up Required ({followUpsRequired.length})</h3>
          </div>
          {followUpsRequired.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-12">
              <div className="w-12 h-12 rounded-xl bg-emerald-400 flex items-center justify-center text-white text-2xl">✓</div>
              <p className="text-[#a99a93] text-sm">No pending follow-ups!</p>
            </div>
          ) : (
            <ul className="divide-y divide-[#f0e7e1]">
              {followUpsRequired.map((f) => (
                <li key={f.id} className="flex items-center justify-between gap-3 py-3 flex-wrap">
                  <div>
                    <p className="text-[#3a2c2c] text-sm font-bold">{f.clientName}</p>
                    <p className="text-[#7a3b3b] text-xs mt-0.5">{f.contactPerson} · {f.contactNumber}</p>
                    <p className="text-[#a99a93] text-xs">Next meeting: {formatDisplayDate(f.nextMeetingDate)}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button className={actionBtnCls} onClick={() => setViewingVisit(f)}>View</button>
                    <button className={actionBtnCls} onClick={() => setEditingVisit(f)}>Edit</button>
                    <button className={actionBtnCls} onClick={() => setProfileClient(f)}>Profile</button>
                    <button className={actionBtnCls} onClick={() => setTimelineClient(f)}>Timeline</button>
                    <button className={dangerBtnCls} onClick={() => handleDelete(f.id)}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* View details */}
        {viewingVisit && (
          <div className="bg-white rounded-2xl shadow-sm p-5 md:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h3 className="text-[#5c1f1f] font-bold text-sm">Follow-Up Details</h3>
              <button onClick={() => setViewingVisit(null)} className={actionBtnCls}>Close</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <p><span className="text-[#7a3b3b] font-semibold">Client:</span> {viewingVisit.clientName}</p>
              <p><span className="text-[#7a3b3b] font-semibold">Contact:</span> {viewingVisit.contactPerson} · {viewingVisit.contactNumber}</p>
              <p><span className="text-[#7a3b3b] font-semibold">Company:</span> {viewingVisit.businessName || "-"}</p>
              <p><span className="text-[#7a3b3b] font-semibold">Location:</span> {viewingVisit.areaLocality}</p>
              <p><span className="text-[#7a3b3b] font-semibold">Status:</span>{" "}
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${STATUS_STYLES[viewingVisit.leadStatus] || "bg-gray-100 text-gray-700"}`}>
                  {viewingVisit.leadStatus}
                </span>
              </p>
              <p><span className="text-[#7a3b3b] font-semibold">Next Meeting:</span> {formatDisplayDate(viewingVisit.nextMeetingDate)}</p>
            </div>
            {viewingVisit.requirementDetails && (
              <p className="text-sm"><span className="text-[#7a3b3b] font-semibold">Requirement:</span> {viewingVisit.requirementDetails}</p>
            )}
            {viewingVisit.meetingNotes && (
              <p className="text-sm"><span className="text-[#7a3b3b] font-semibold">Notes:</span> {viewingVisit.meetingNotes}</p>
            )}
          </div>
        )}

        {/* Client profile */}
        {profileClient && (
          <div className="bg-white rounded-2xl shadow-sm p-5 md:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h3 className="text-[#5c1f1f] font-bold text-sm">Client Profile</h3>
              <button onClick={() => setProfileClient(null)} className={actionBtnCls}>Close</button>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-[#7a1f1f] flex items-center justify-center text-white text-lg font-bold">
                {profileClient.clientName?.charAt(0) || "?"}
              </div>
              <div>
                <p className="text-[#3a2c2c] font-bold">{profileClient.clientName}</p>
                <p className="text-[#7a3b3b] text-xs">{profileClient.businessName || "-"} · {profileClient.areaLocality}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <p><span className="text-[#7a3b3b] font-semibold">Contact Person:</span> {profileClient.contactPerson}</p>
              <p><span className="text-[#7a3b3b] font-semibold">Phone:</span> {profileClient.contactNumber}</p>
              <p><span className="text-[#7a3b3b] font-semibold">Business Type:</span> {profileClient.businessType}</p>
              <p><span className="text-[#7a3b3b] font-semibold">Source:</span> {profileClient.sourceBy}</p>
              <p><span className="text-[#7a3b3b] font-semibold">Current Status:</span>{" "}
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${STATUS_STYLES[profileClient.leadStatus] || "bg-gray-100 text-gray-700"}`}>
                  {profileClient.leadStatus}
                </span>
              </p>
              <p><span className="text-[#7a3b3b] font-semibold">Next Meeting:</span> {formatDisplayDate(profileClient.nextMeetingDate)}</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
              <div className="bg-[#f3ece6] rounded-xl px-4 py-3 text-center">
                <p className="text-[#7a1f1f] text-xl font-bold">{profileHistory.length}</p>
                <p className="text-[#7a3b3b] text-[11px] uppercase tracking-wider mt-0.5">Total Interactions</p>
              </div>
              <div className="bg-[#f3ece6] rounded-xl px-4 py-3 text-center">
                <p className="text-[#7a1f1f] text-xl font-bold">{formatDisplayDate(profileHistory[profileHistory.length - 1]?.date)}</p>
                <p className="text-[#7a3b3b] text-[11px] uppercase tracking-wider mt-0.5">First Contact</p>
              </div>
              <div className="bg-[#f3ece6] rounded-xl px-4 py-3 text-center">
                <p className="text-[#7a1f1f] text-xl font-bold">{formatDisplayDate(profileHistory[0]?.date)}</p>
                <p className="text-[#7a3b3b] text-[11px] uppercase tracking-wider mt-0.5">Last Contact</p>
              </div>
            </div>
            {profileClient.requirementDetails && (
              <p className="text-sm"><span className="text-[#7a3b3b] font-semibold">Requirement:</span> {profileClient.requirementDetails}</p>
            )}
            <div className="flex flex-wrap gap-1.5 pt-1">
              <button className={actionBtnCls} onClick={() => setEditingVisit(profileClient)}>Edit</button>
              <button className={actionBtnCls} onClick={() => { setTimelineClient(profileClient); setProfileClient(null); }}>View Timeline</button>
            </div>
          </div>
        )}

        {/* Client timeline */}
        {timelineClient && (
          <div className="bg-white rounded-2xl shadow-sm p-5 md:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h3 className="text-[#5c1f1f] font-bold text-sm">Timeline · {timelineClient.clientName}</h3>
              <button onClick={() => setTimelineClient(null)} className={actionBtnCls}>Close</button>
            </div>
            {timelineHistory.length === 0 ? (
              <p className="text-[#a99a93] text-sm">No interactions recorded yet.</p>
            ) : (
              <ol className="relative border-l-2 border-[#f0e7e1] ml-2 space-y-6">
                {timelineHistory.map((entry) => (
                  <li key={entry.id} className="ml-4">
                    <span className="absolute -left-1.75 w-3 h-3 rounded-full bg-[#7a1f1f] mt-1.5" />
                    <p className="text-[#3a2c2c] text-sm font-bold">{formatDisplayDate(entry.date)}</p>
                    <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${STATUS_STYLES[entry.leadStatus] || "bg-gray-100 text-gray-700"}`}>
                      {entry.leadStatus}
                    </span>
                    {entry.meetingNotes && <p className="text-[#7a3b3b] text-xs mt-1.5">{entry.meetingNotes}</p>}
                    {entry.nextMeetingDate && (
                      <p className="text-[#a99a93] text-xs mt-1">Next meeting scheduled: {formatDisplayDate(entry.nextMeetingDate)}</p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        {/* Edit follow-up */}
        {editingVisit && (
          <form onSubmit={saveEdit} className="bg-white rounded-2xl shadow-sm p-5 md:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h3 className="text-[#5c1f1f] font-bold text-sm">Edit Follow-Up</h3>
              <button type="button" onClick={() => setEditingVisit(null)} className={actionBtnCls}>Cancel</button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
              <div>
                <label className={labelCls}>Client Name</label>
                <input value={editingVisit.clientName} onChange={(e) => setEditingVisit({ ...editingVisit, clientName: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Contact Person</label>
                <input value={editingVisit.contactPerson} onChange={(e) => setEditingVisit({ ...editingVisit, contactPerson: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Contact Number</label>
                <input value={editingVisit.contactNumber} onChange={(e) => setEditingVisit({ ...editingVisit, contactNumber: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Business Name</label>
                <input value={editingVisit.businessName} onChange={(e) => setEditingVisit({ ...editingVisit, businessName: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Area / Locality</label>
                <input value={editingVisit.areaLocality} onChange={(e) => setEditingVisit({ ...editingVisit, areaLocality: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Business Type</label>
                <select
                  value={editingVisit.businessType}
                  onChange={(e) => setEditingVisit({
                    ...editingVisit,
                    businessType: e.target.value,
                    businessTypeOther: e.target.value === "Other" ? editingVisit.businessTypeOther : "",
                  })}
                  className={inputCls}
                >
                  {BUSINESS_TYPES.map((type) => <option key={type}>{type}</option>)}
                </select>
              </div>
              {editingVisit.businessType === "Other" && (
                <div>
                  <label className={labelCls}>Mention Business Type</label>
                  <input value={editingVisit.businessTypeOther || ""} onChange={(e) => setEditingVisit({ ...editingVisit, businessTypeOther: e.target.value })} className={inputCls} />
                </div>
              )}
              <div>
                <label className={labelCls}>Lead Status</label>
                <select value={editingVisit.leadStatus} onChange={(e) => setEditingVisit({ ...editingVisit, leadStatus: e.target.value })} className={inputCls}>
                  {LEAD_STATUSES.map((status) => <option key={status}>{status}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Next Meeting Date</label>
                <input type="date" value={editingVisit.nextMeetingDate} onChange={(e) => setEditingVisit({ ...editingVisit, nextMeetingDate: e.target.value })} className={inputCls} />
              </div>
            </div>

            <div>
              <label className={labelCls}>Meeting Notes</label>
              <textarea rows={3} value={editingVisit.meetingNotes} onChange={(e) => setEditingVisit({ ...editingVisit, meetingNotes: e.target.value })} className={`${inputCls} resize-y`} />
            </div>

            <button type="submit" className="bg-[#7a1f1f] hover:bg-[#651919] text-white text-sm font-semibold rounded-xl px-5 py-2.5 transition-colors">
              Save Changes
            </button>
          </form>
        )}

        {/* Upcoming meetings */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="flex items-center gap-2 px-5 pt-5 pb-3">
            <span className="text-base">📅</span>
            <h3 className="text-[#7a1f1f] font-bold text-sm">Upcoming Meetings ({upcomingMeetings.length})</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#7a1414] text-white text-[11px] uppercase tracking-wider">
                  <th className="px-5 py-3 text-left font-semibold">Date</th>
                  <th className="px-5 py-3 text-left font-semibold">Executive</th>
                  <th className="px-5 py-3 text-left font-semibold">Client</th>
                  <th className="px-5 py-3 text-left font-semibold">Location</th>
                  <th className="px-5 py-3 text-left font-semibold">Status</th>
                  <th className="px-5 py-3 text-left font-semibold">Next Meeting</th>
                  <th className="px-5 py-3 text-left font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0e7e1]">
                {upcomingMeetings.map((v) => (
                  <tr key={v.id}>
                    <td className="px-5 py-4 align-top text-[#3a2c2c]">{formatDisplayDate(v.date)}</td>
                    <td className="px-5 py-4 align-top text-[#3a2c2c]">{v.salesExecutive}</td>
                    <td className="px-5 py-4 align-top">
                      <p className="text-[#3a2c2c] font-bold">{v.clientName}</p>
                      <p className="text-[#7a3b3b] text-xs mt-0.5">{v.contactPerson} · {v.contactNumber}</p>
                      <p className="text-[#a99a93] text-xs">{v.businessName}</p>
                    </td>
                    <td className="px-5 py-4 align-top text-[#3a2c2c]">{v.areaLocality}</td>
                    <td className="px-5 py-4 align-top">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${STATUS_STYLES[v.leadStatus] || "bg-gray-100 text-gray-700"}`}>
                        {v.leadStatus}
                      </span>
                    </td>
                    <td className="px-5 py-4 align-top text-[#3a2c2c]">{formatDisplayDate(v.nextMeetingDate)}</td>
                    <td className="px-5 py-4 align-top">
                      <div className="flex flex-wrap gap-1.5">
                        <button className={actionBtnCls} onClick={() => setViewingVisit(v)}>View</button>
                        <button className={actionBtnCls} onClick={() => setEditingVisit(v)}>Edit</button>
                        <button className={actionBtnCls} onClick={() => setProfileClient(v)}>Profile</button>
                        <button className={actionBtnCls} onClick={() => setTimelineClient(v)}>Timeline</button>
                        <button className={dangerBtnCls} onClick={() => handleDelete(v.id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {upcomingMeetings.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-[#a99a93]">No upcoming meetings scheduled.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
    </div>
  );
}
