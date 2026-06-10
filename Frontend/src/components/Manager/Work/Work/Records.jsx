import { useEffect, useMemo, useState } from "react";
import {
  BUSINESS_TYPES,
  LEAD_STATUSES,
  STATUS_STYLES,
  deleteVisit,
  exportVisitsCsv,
  formatDisplayDate,
  formatDisplayDateTime,
  getVisits,
  getVisitMapLink,
  updateVisit,
} from "../salesVisitStore";

const inputClass =
  "h-12 rounded-xl border border-[#eadcda] bg-white px-4 text-base text-black shadow-sm outline-none transition focus:border-[#a00000] focus:ring-2 focus:ring-[#a00000]/10";
const ghostButtonClass =
  "h-8 rounded-full border border-[#eadcda] bg-white px-3 text-sm font-medium text-black transition hover:bg-[#fff7f7]";
const dangerButtonClass =
  "h-8 rounded-full bg-[#d13a2f] px-3 text-sm font-bold text-white transition hover:bg-[#ad2d25]";
const labelCls = "mb-2 block text-sm font-bold uppercase tracking-wide text-[#5d4650]";
const formInputCls =
  "w-full rounded-xl border border-[#eadcda] bg-[#fbf7f7] px-4 py-2.5 text-sm text-black outline-none transition focus:border-[#a00000] focus:ring-2 focus:ring-[#a00000]/10";

const EXECUTIVES = ["Thangadurai", "Vignesh"];

export default function Records() {
  const [visits, setVisits] = useState([]);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [executive, setExecutive] = useState("All Executives");
  const [status, setStatus] = useState("All Statuses");
  const [area, setArea] = useState("All Areas");
  const [search, setSearch] = useState("");
  const [viewingVisit, setViewingVisit] = useState(null);
  const [editingVisit, setEditingVisit] = useState(null);
  const [profileClient, setProfileClient] = useState(null);
  const [timelineClient, setTimelineClient] = useState(null);

  function loadVisits() {
    setVisits(getVisits());
  }

  useEffect(() => {
    loadVisits();
    window.addEventListener("sales-visits-updated", loadVisits);
    return () => window.removeEventListener("sales-visits-updated", loadVisits);
  }, []);

  const executives = useMemo(
    () => ["All Executives", ...new Set([...EXECUTIVES, ...visits.map((visit) => visit.salesExecutive)].filter(Boolean))],
    [visits]
  );

  const statuses = useMemo(
    () => ["All Statuses", ...new Set([...LEAD_STATUSES, ...visits.map((visit) => visit.leadStatus)].filter(Boolean))],
    [visits]
  );

  const areas = useMemo(
    () => ["All Areas", ...new Set(visits.map((visit) => visit.areaLocality).filter(Boolean))],
    [visits]
  );

  const filteredRecords = useMemo(() => {
    const term = search.trim().toLowerCase();

    return visits.filter((visit) => {
      const matchesFromDate = !fromDate || visit.date >= fromDate;
      const matchesToDate = !toDate || visit.date <= toDate;
      const matchesExecutive = executive === "All Executives" || visit.salesExecutive === executive;
      const matchesStatus = status === "All Statuses" || visit.leadStatus === status;
      const matchesArea = area === "All Areas" || visit.areaLocality === area;
      const matchesSearch =
        !term ||
        [
          visit.clientName,
          visit.areaLocality,
          visit.businessName,
          visit.contactPerson,
          visit.contactNumber,
          visit.salesExecutive,
        ]
          .join(" ")
          .toLowerCase()
          .includes(term);

      return matchesFromDate && matchesToDate && matchesExecutive && matchesStatus && matchesArea && matchesSearch;
    });
  }, [area, executive, fromDate, search, status, toDate, visits]);

  const profileHistory = useMemo(
    () => (profileClient ? visits.filter((visit) => visit.clientName === profileClient.clientName) : []),
    [profileClient, visits]
  );

  const timelineHistory = useMemo(
    () =>
      timelineClient
        ? visits
            .filter((visit) => visit.clientName === timelineClient.clientName)
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [timelineClient, visits]
  );

  function clearFilters() {
    setFromDate("");
    setToDate("");
    setExecutive("All Executives");
    setStatus("All Statuses");
    setArea("All Areas");
    setSearch("");
  }

  function handleDelete(id) {
    if (!window.confirm("Delete this sales record?")) return;
    deleteVisit(id);
    if (viewingVisit?.id === id) setViewingVisit(null);
    if (editingVisit?.id === id) setEditingVisit(null);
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

  function markFollowUp(visit) {
    const next = { ...visit, leadStatus: "Follow-up" };
    updateVisit(visit.id, next);
    loadVisits();
  }

  return (
    <div className="min-h-screen bg-[#fbf7f7] px-4 py-5 text-black md:px-6">
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xl" aria-hidden="true">📋</span>
            <h2 className="text-2xl font-bold text-[#5a0000]">All Records</h2>
          </div>

          <button
            type="button"
            onClick={() => exportVisitsCsv(filteredRecords, "sales_records.csv")}
            className="rounded-xl bg-[#19864a] px-5 py-2.5 text-base font-bold text-white shadow-sm transition hover:bg-[#12693a]"
          >
            ⬇ Export Filtered
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(150px,1fr)_minmax(150px,1fr)_minmax(170px,1fr)_minmax(170px,1fr)_minmax(170px,1fr)_minmax(220px,1fr)_auto]">
          <input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} className={inputClass} aria-label="Filter from date" />

          <input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} className={inputClass} aria-label="Filter to date" />

          <select value={executive} onChange={(event) => setExecutive(event.target.value)} className={`${inputClass} appearance-none`} aria-label="Filter by executive">
            {executives.map((item) => <option key={item}>{item}</option>)}
          </select>

          <select value={status} onChange={(event) => setStatus(event.target.value)} className={`${inputClass} appearance-none`} aria-label="Filter by status">
            {statuses.map((item) => <option key={item}>{item}</option>)}
          </select>

          <select value={area} onChange={(event) => setArea(event.target.value)} className={`${inputClass} appearance-none`} aria-label="Filter by area">
            {areas.map((item) => <option key={item}>{item}</option>)}
          </select>

          <label className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base" aria-hidden="true">🔍</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search clients, area..."
              className={`${inputClass} w-full pl-11`}
              aria-label="Search clients or area"
            />
          </label>

          <button type="button" onClick={clearFilters} className="h-12 rounded-xl border border-[#eadcda] bg-white px-5 text-base font-semibold text-black shadow-sm transition hover:bg-[#fff7f7]">
            Clear
          </button>
        </div>

        {viewingVisit && (
          <section className="rounded-2xl border border-[#f1dfdd] bg-white p-5 shadow-[0_0_15px_rgba(90,0,0,0.12)]">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="text-xl font-bold text-[#5a0000]">Record Details</h3>
              <button type="button" onClick={() => setViewingVisit(null)} className={ghostButtonClass}>Close</button>
            </div>
            <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <p><span className="font-bold text-[#684348]">Client:</span> {viewingVisit.clientName}</p>
              <p><span className="font-bold text-[#684348]">Executive:</span> {viewingVisit.salesExecutive}</p>
              <p><span className="font-bold text-[#684348]">Contact:</span> {viewingVisit.contactPerson} · {viewingVisit.contactNumber}</p>
              <p><span className="font-bold text-[#684348]">Location:</span> {viewingVisit.areaLocality}</p>
              <p><span className="font-bold text-[#684348]">Company:</span> {viewingVisit.businessName || "-"}</p>
              <p><span className="font-bold text-[#684348]">Next Meeting:</span> {formatDisplayDate(viewingVisit.nextMeetingDate)}</p>
              <p><span className="font-bold text-[#684348]">Source:</span> {viewingVisit.sourceBy}{viewingVisit.sourceByOther ? ` - ${viewingVisit.sourceByOther}` : ""}</p>
              <p><span className="font-bold text-[#684348]">Created:</span> {formatDisplayDateTime(viewingVisit.createdAt)}</p>
              <p><span className="font-bold text-[#684348]">Updated:</span> {formatDisplayDateTime(viewingVisit.updatedAt)}</p>
              <p>
                <span className="font-bold text-[#684348]">Map:</span>{" "}
                {getVisitMapLink(viewingVisit) ? (
                  <a href={getVisitMapLink(viewingVisit)} target="_blank" rel="noreferrer" className="font-bold text-[#a00000] underline">View Map</a>
                ) : "-"}
              </p>
            </div>
            {viewingVisit.requirementDetails && <p className="mt-3 text-sm"><span className="font-bold text-[#684348]">Requirement:</span> {viewingVisit.requirementDetails}</p>}
            {viewingVisit.meetingNotes && <p className="mt-2 text-sm"><span className="font-bold text-[#684348]">Notes:</span> {viewingVisit.meetingNotes}</p>}
            {viewingVisit.photoPreview && <img src={viewingVisit.photoPreview} alt="Visit proof" className="mt-4 max-h-56 rounded-xl object-cover" />}
          </section>
        )}

        {profileClient && (
          <section className="rounded-2xl border border-[#f1dfdd] bg-white p-5 shadow-[0_0_15px_rgba(90,0,0,0.12)]">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="text-xl font-bold text-[#5a0000]">Client Profile</h3>
              <button type="button" onClick={() => setProfileClient(null)} className={ghostButtonClass}>Close</button>
            </div>
            <p className="text-lg font-bold">{profileClient.clientName}</p>
            <p className="text-sm text-[#684348]">{profileClient.businessName || "-"} · {profileClient.areaLocality}</p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-[#f3ece6] p-4 text-center">
                <p className="text-2xl font-bold text-[#7a1f1f]">{profileHistory.length}</p>
                <p className="text-xs uppercase tracking-wide text-[#7a3b3b]">Interactions</p>
              </div>
              <div className="rounded-xl bg-[#f3ece6] p-4 text-center">
                <p className="text-lg font-bold text-[#7a1f1f]">{formatDisplayDate(profileHistory.at(-1)?.date)}</p>
                <p className="text-xs uppercase tracking-wide text-[#7a3b3b]">First Contact</p>
              </div>
              <div className="rounded-xl bg-[#f3ece6] p-4 text-center">
                <p className="text-lg font-bold text-[#7a1f1f]">{formatDisplayDate(profileHistory[0]?.date)}</p>
                <p className="text-xs uppercase tracking-wide text-[#7a3b3b]">Last Contact</p>
              </div>
            </div>
          </section>
        )}

        {timelineClient && (
          <section className="rounded-2xl border border-[#f1dfdd] bg-white p-5 shadow-[0_0_15px_rgba(90,0,0,0.12)]">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="text-xl font-bold text-[#5a0000]">Timeline · {timelineClient.clientName}</h3>
              <button type="button" onClick={() => setTimelineClient(null)} className={ghostButtonClass}>Close</button>
            </div>
            <ol className="ml-2 space-y-5 border-l-2 border-[#f0e7e1]">
              {timelineHistory.map((entry) => (
                <li key={entry.id} className="ml-4">
                  <p className="text-sm font-bold">{formatDisplayDate(entry.date)} · {entry.salesExecutive}</p>
                  <span className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-bold ${STATUS_STYLES[entry.leadStatus] || "bg-zinc-100 text-zinc-700"}`}>{entry.leadStatus}</span>
                  {entry.meetingNotes && <p className="mt-1 text-sm text-[#684348]">{entry.meetingNotes}</p>}
                </li>
              ))}
            </ol>
          </section>
        )}

        {editingVisit && (
          <form onSubmit={saveEdit} className="rounded-2xl border border-[#f1dfdd] bg-white p-5 shadow-[0_0_15px_rgba(90,0,0,0.12)]">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h3 className="text-xl font-bold text-[#5a0000]">Edit Record</h3>
              <button type="button" onClick={() => setEditingVisit(null)} className={ghostButtonClass}>Cancel</button>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div><label className={labelCls}>Date</label><input type="date" value={editingVisit.date} onChange={(e) => setEditingVisit({ ...editingVisit, date: e.target.value })} className={formInputCls} /></div>
              <div><label className={labelCls}>Executive</label><select value={editingVisit.salesExecutive} onChange={(e) => setEditingVisit({ ...editingVisit, salesExecutive: e.target.value })} className={formInputCls}>{executives.filter((item) => item !== "All Executives").map((item) => <option key={item}>{item}</option>)}</select></div>
              <div><label className={labelCls}>Client</label><input value={editingVisit.clientName} onChange={(e) => setEditingVisit({ ...editingVisit, clientName: e.target.value })} className={formInputCls} /></div>
              <div><label className={labelCls}>Contact Person</label><input value={editingVisit.contactPerson} onChange={(e) => setEditingVisit({ ...editingVisit, contactPerson: e.target.value })} className={formInputCls} /></div>
              <div><label className={labelCls}>Phone</label><input value={editingVisit.contactNumber} onChange={(e) => setEditingVisit({ ...editingVisit, contactNumber: e.target.value })} className={formInputCls} /></div>
              <div><label className={labelCls}>Company</label><input value={editingVisit.businessName} onChange={(e) => setEditingVisit({ ...editingVisit, businessName: e.target.value })} className={formInputCls} /></div>
              <div><label className={labelCls}>Area</label><input value={editingVisit.areaLocality} onChange={(e) => setEditingVisit({ ...editingVisit, areaLocality: e.target.value })} className={formInputCls} /></div>
              <div>
                <label className={labelCls}>Business Type</label>
                <select
                  value={editingVisit.businessType}
                  onChange={(e) => setEditingVisit({
                    ...editingVisit,
                    businessType: e.target.value,
                    businessTypeOther: e.target.value === "Other" ? editingVisit.businessTypeOther : "",
                  })}
                  className={formInputCls}
                >
                  {BUSINESS_TYPES.map((item) => <option key={item}>{item}</option>)}
                </select>
              </div>
              {editingVisit.businessType === "Other" && (
                <div>
                  <label className={labelCls}>Mention Business Type</label>
                  <input value={editingVisit.businessTypeOther || ""} onChange={(e) => setEditingVisit({ ...editingVisit, businessTypeOther: e.target.value })} className={formInputCls} />
                </div>
              )}
              <div><label className={labelCls}>Status</label><select value={editingVisit.leadStatus} onChange={(e) => setEditingVisit({ ...editingVisit, leadStatus: e.target.value })} className={formInputCls}>{statuses.filter((item) => item !== "All Statuses").map((item) => <option key={item}>{item}</option>)}</select></div>
              <div><label className={labelCls}>Next Meeting</label><input type="date" value={editingVisit.nextMeetingDate} onChange={(e) => setEditingVisit({ ...editingVisit, nextMeetingDate: e.target.value })} className={formInputCls} /></div>
            </div>
            <div className="mt-4">
              <label className={labelCls}>Meeting Notes</label>
              <textarea rows={3} value={editingVisit.meetingNotes} onChange={(e) => setEditingVisit({ ...editingVisit, meetingNotes: e.target.value })} className={`${formInputCls} resize-y`} />
            </div>
            <button type="submit" className="mt-5 rounded-xl bg-[#a00000] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#7d0000]">Save Changes</button>
          </form>
        )}

        <section className="rounded-2xl border border-[#f1dfdd] bg-white p-5 shadow-[0_0_15px_rgba(90,0,0,0.12)]">
          <p className="mb-5 text-base text-[#5d4650]">{filteredRecords.length} records found</p>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse overflow-hidden rounded-xl text-left">
              <thead>
                <tr className="bg-[#a00000] text-sm uppercase text-white">
                  <th className="rounded-tl-xl px-4 py-4 font-bold">Date</th>
                  <th className="px-4 py-4 font-bold">Executive</th>
                  <th className="px-4 py-4 font-bold">Client</th>
                  <th className="px-4 py-4 font-bold">Location</th>
                  <th className="px-4 py-4 font-bold">Status</th>
                  <th className="px-4 py-4 font-bold">Next Meeting</th>
                  <th className="rounded-tr-xl px-4 py-4 font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eadcda]">
                {filteredRecords.map((record) => (
                  <tr key={record.id} className="align-middle">
                    <td className="px-4 py-4 text-base whitespace-nowrap">{formatDisplayDate(record.date)}</td>
                    <td className="px-4 py-4 text-base whitespace-nowrap">{record.salesExecutive}</td>
                    <td className="px-4 py-4">
                      <p className="text-lg font-bold text-black">{record.clientName}</p>
                      <p className="mt-1 text-base text-[#684348]">{record.contactPerson} · {record.contactNumber}</p>
                      <p className="mt-1 text-sm text-[#a56f6f]">{record.businessName}</p>
                    </td>
                    <td className="px-4 py-4 text-base whitespace-nowrap">{record.areaLocality}</td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex min-w-[106px] items-center justify-center rounded-full px-3 py-2 text-sm font-bold ${STATUS_STYLES[record.leadStatus] || "bg-zinc-100 text-zinc-700"}`}>
                        {record.leadStatus}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-base whitespace-nowrap">{formatDisplayDate(record.nextMeetingDate)}</td>
                    <td className="px-4 py-4">
                      <div className="flex max-w-[240px] flex-wrap gap-1.5">
                        <button type="button" onClick={() => setViewingVisit(record)} className={ghostButtonClass}>View</button>
                        <button type="button" onClick={() => setEditingVisit(record)} className={ghostButtonClass}>Edit</button>
                        <button type="button" onClick={() => markFollowUp(record)} className="h-8 rounded-full bg-[#a00000] px-3 text-sm font-bold text-white transition hover:bg-[#790000]">Follow-Up</button>
                        <button type="button" onClick={() => setProfileClient(record)} className={ghostButtonClass}>Profile</button>
                        <button type="button" onClick={() => setTimelineClient(record)} className={ghostButtonClass}>Timeline</button>
                        <button type="button" onClick={() => handleDelete(record.id)} className={dangerButtonClass}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredRecords.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[#a56f6f]">No sales records found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
