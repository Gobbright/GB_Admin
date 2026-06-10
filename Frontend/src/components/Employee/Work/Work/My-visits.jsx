import { Fragment, useEffect, useMemo, useState } from "react";
import {
  BUSINESS_TYPES,
  CURRENT_EXECUTIVE,
  LEAD_STATUSES,
  STATUS_STYLES,
  addVisit,
  deleteVisit,
  exportVisitsCsv,
  formatDisplayDate,
  formatDisplayDateTime,
  getExecutiveVisits,
  getVisitMapLink,
  updateVisit,
} from "../salesVisitStore";

const actionBtnCls = "px-3 py-1 rounded-full border border-[#ddd] text-[#5c1f1f] text-xs font-medium hover:bg-[#f3ece6] transition-colors";
const dangerBtnCls = "px-3 py-1 rounded-full bg-[#c9342c] text-white text-xs font-semibold hover:bg-[#a92b25] transition-colors";
const closedStatuses = ["Converted", "Closed Won", "Not Interested"];
const STATUS_FLOW = ["New Lead", "Follow-up", "Interested", "Proposal Sent", "Converted"];

function getStatusProgressIndex(status) {
  if (status === "Closed Won" || status === "Not Interested") return STATUS_FLOW.length - 1;
  return STATUS_FLOW.indexOf(status);
}

function getVisitMapEmbedUrl(visit) {
  const query =
    visit.locationLatitude && visit.locationLongitude
      ? `${visit.locationLatitude},${visit.locationLongitude}`
      : visit.locationDetails || visit.areaLocality;

  return query ? `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed` : "";
}

function getClientKey(visit) {
  return [visit.clientName, visit.contactNumber, visit.businessName]
    .map((value) => String(value || "").trim().toLowerCase())
    .join("|");
}

function isSameDay(dateValue, compareDate) {
  return dateValue === compareDate.toISOString().slice(0, 10);
}

function isSameWeek(dateValue, compareDate) {
  if (!dateValue) return false;

  const visitDate = new Date(`${dateValue}T00:00:00`);
  const weekStart = new Date(compareDate);
  const day = weekStart.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  weekStart.setDate(weekStart.getDate() + diffToMonday);
  weekStart.setHours(0, 0, 0, 0);

  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);

  return visitDate >= weekStart && visitDate <= weekEnd;
}

function isSameMonth(dateValue, compareDate) {
  if (!dateValue) return false;

  const visitDate = new Date(`${dateValue}T00:00:00`);
  return visitDate.getFullYear() === compareDate.getFullYear() && visitDate.getMonth() === compareDate.getMonth();
}

async function getAreaFromCoordinates(latitude, longitude) {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
    );
    const data = await response.json();
    const address = data.address || {};

    return [
      address.neighbourhood || address.suburb || address.city_district || address.town || address.village,
      address.city || address.town || address.village || address.county,
      address.state,
    ]
      .filter(Boolean)
      .filter((value, index, values) => values.indexOf(value) === index)
      .join(", ");
  } catch {
    return "";
  }
}

export default function MyVisits() {
  const [visits, setVisits] = useState([]);
  const [editingVisit, setEditingVisit] = useState(null);
  const [newMeetup, setNewMeetup] = useState(null);
  const [editLocationMessage, setEditLocationMessage] = useState("");
  const [openClientKey, setOpenClientKey] = useState("");

  function loadVisits() {
    setVisits(getExecutiveVisits(CURRENT_EXECUTIVE));
  }

  useEffect(() => {
    loadVisits();
    window.addEventListener("sales-visits-updated", loadVisits);
    return () => window.removeEventListener("sales-visits-updated", loadVisits);
  }, []);

  const stats = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const activeFollowUps = visits.filter((visit) => visit.nextMeetingDate && visit.nextMeetingDate <= today && !closedStatuses.includes(visit.leadStatus)).length;
    const upcomingMeetings = visits.filter((visit) => visit.nextMeetingDate && visit.nextMeetingDate > today && !closedStatuses.includes(visit.leadStatus)).length;

    return [
      { label: "Today Assigned", value: visits.filter((visit) => visit.date === today).length },
      { label: "Today Completed", value: visits.filter((visit) => visit.date === today && ["Converted", "Closed Won"].includes(visit.leadStatus)).length },
      { label: "Pending Follow-Ups", value: activeFollowUps },
      { label: "Upcoming Meetings", value: upcomingMeetings },
    ];
  }, [visits]);

  const clientGroups = useMemo(() => {
    const groups = new Map();

    visits.forEach((visit) => {
      const key = getClientKey(visit);
      const current = groups.get(key) || [];
      groups.set(key, [...current, visit]);
    });

    return Array.from(groups.entries())
      .map(([key, groupVisits]) => {
        const sortedVisits = [...groupVisits].sort((a, b) => new Date(`${b.date}T00:00:00`) - new Date(`${a.date}T00:00:00`));
        return { key, latestVisit: sortedVisits[0], visits: sortedVisits };
      })
      .sort((a, b) => new Date(`${b.latestVisit.date}T00:00:00`) - new Date(`${a.latestVisit.date}T00:00:00`));
  }, [visits]);

  function handleDelete(id) {
    deleteVisit(id);
    if (editingVisit?.id === id) setEditingVisit(null);
    setOpenClientKey("");
    loadVisits();
  }

  function startEditing(visit) {
    setEditingVisit(visit);
    setNewMeetup(null);
    setEditLocationMessage("");
  }

  function startNewMeetup(visit) {
    setNewMeetup({
      date: new Date().toISOString().slice(0, 10),
      salesExecutive: visit.salesExecutive,
      clientName: visit.clientName,
      contactPerson: visit.contactPerson,
      contactNumber: visit.contactNumber,
      businessType: visit.businessType,
      businessTypeOther: visit.businessTypeOther,
      businessName: visit.businessName,
      areaLocality: visit.areaLocality,
      locationLatitude: visit.locationLatitude,
      locationLongitude: visit.locationLongitude,
      locationDetails: visit.locationDetails,
      leadStatus: "Follow-up",
      nextMeetingDate: "",
      requirementDetails: "",
      meetingNotes: "",
      sourceBy: visit.sourceBy,
      sourceByOther: visit.sourceByOther,
      photoPreview: "",
    });
    setEditingVisit(null);
    setOpenClientKey(getClientKey(visit));
  }

  function captureEditLiveLocation() {
    setEditLocationMessage("");

    if (!navigator.geolocation) {
      setEditLocationMessage("Live location is not supported in this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const locationLatitude = position.coords.latitude.toFixed(6);
        const locationLongitude = position.coords.longitude.toFixed(6);
        const locationDetails = `https://www.google.com/maps?q=${locationLatitude},${locationLongitude}`;
        const areaLocality = await getAreaFromCoordinates(locationLatitude, locationLongitude);

        setEditingVisit((current) => ({
          ...current,
          locationLatitude,
          locationLongitude,
          locationDetails,
          areaLocality: areaLocality || current.areaLocality,
        }));
        setEditLocationMessage(areaLocality ? "Live location and area added." : "Live location added. Please enter area manually.");
      },
      () => setEditLocationMessage("Unable to get live location. Please allow location permission."),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  function saveEdit(e) {
    e.preventDefault();
    updateVisit(editingVisit.id, editingVisit);
    setEditingVisit(null);
    setEditLocationMessage("");
    loadVisits();
  }

  function saveNewMeetup(e) {
    e.preventDefault();
    addVisit(newMeetup);
    setNewMeetup(null);
    loadVisits();
  }

  function handleMeetupPhoto(file) {
    if (!file) {
      setNewMeetup((current) => ({ ...current, photoPreview: "" }));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setNewMeetup((current) => ({ ...current, photoPreview: reader.result }));
    };
    reader.readAsDataURL(file);
  }

  function exportReport(period) {
    const today = new Date();
    const reportVisits = visits.filter((visit) => {
      if (period === "today") return isSameDay(visit.date, today);
      if (period === "week") return isSameWeek(visit.date, today);
      return isSameMonth(visit.date, today);
    });

    exportVisitsCsv(reportVisits, `my_sales_visits_${period}.csv`);
  }

  const labelCls = "text-[#7a3b3b] text-[11px] uppercase tracking-wider font-semibold mb-1.5 block";
  const inputCls = "w-full bg-[#f3ece6] border border-transparent rounded-xl px-3.5 py-2.5 text-[#3a2c2c] text-sm placeholder-[#a99a93] focus:outline-none focus:border-[#7a3b3b]/40 transition-colors";

  return (
    <div className="max-w-6xl mx-auto">
      <div className="p-4 md:p-6">
        <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <span className="text-base">📋</span>
            <h2 className="text-[#5c1f1f] font-bold text-lg">My Client Visits</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => exportReport("today")}
              className="bg-[#1f7a3a] hover:bg-[#19632f] text-white text-sm font-semibold rounded-xl px-4 py-2 transition-colors"
            >
              Download Today
            </button>
            <button
              type="button"
              onClick={() => exportReport("week")}
              className="bg-[#1f7a3a] hover:bg-[#19632f] text-white text-sm font-semibold rounded-xl px-4 py-2 transition-colors"
            >
              Download Week
            </button>
            <button
              type="button"
              onClick={() => exportReport("month")}
              className="bg-[#1f7a3a] hover:bg-[#19632f] text-white text-sm font-semibold rounded-xl px-4 py-2 transition-colors"
            >
              Download Month
            </button>
            <button
              type="button"
              onClick={() => exportVisitsCsv(visits, "my_sales_visits.csv")}
              className="border border-[#1f7a3a] text-[#1f7a3a] hover:bg-[#edf8f0] text-sm font-semibold rounded-xl px-4 py-2 transition-colors"
            >
              Download All
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          {stats.map((stat) => (
            <div key={stat.label} className="bg-white border-l-4 border-[#7a1f1f] rounded-xl shadow-sm px-5 py-4 text-center">
              <p className="text-[#7a1f1f] text-2xl font-bold">{stat.value}</p>
              <p className="text-[#7a3b3b] text-xs mt-1">{stat.label}</p>
            </div>
          ))}
        </div>

        {editingVisit && (
          <form onSubmit={saveEdit} className="bg-white rounded-2xl shadow-sm p-5 md:p-6 mb-6 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h3 className="text-[#5c1f1f] font-bold text-sm">Edit Visit</h3>
              <button type="button" onClick={() => { setEditingVisit(null); setEditLocationMessage(""); }} className={actionBtnCls}>Cancel</button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
              <div>
                <label className={labelCls}>Date</label>
                <input type="date" value={editingVisit.date} onChange={(e) => setEditingVisit({ ...editingVisit, date: e.target.value })} className={inputCls} />
              </div>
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
                <select value={editingVisit.businessType} onChange={(e) => setEditingVisit({ ...editingVisit, businessType: e.target.value })} className={inputCls}>
                  {BUSINESS_TYPES.map((type) => <option key={type}>{type}</option>)}
                </select>
              </div>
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

            <div className="rounded-xl border border-[#eee2db] bg-[#fffaf7] p-4">
              <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
                <label className={labelCls}>Client Exact Location</label>
                <button
                  type="button"
                  onClick={captureEditLiveLocation}
                  className="bg-[#7a1f1f] hover:bg-[#651919] text-white text-xs font-semibold rounded-full px-3 py-1.5 transition-colors"
                >
                  Use Live Location
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                <div>
                  <label className={labelCls}>Latitude</label>
                  <input
                    type="number"
                    step="any"
                    value={editingVisit.locationLatitude || ""}
                    onChange={(e) => setEditingVisit({ ...editingVisit, locationLatitude: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Longitude</label>
                  <input
                    type="number"
                    step="any"
                    value={editingVisit.locationLongitude || ""}
                    onChange={(e) => setEditingVisit({ ...editingVisit, locationLongitude: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>

              {getVisitMapLink(editingVisit) && (
                <div className="mt-4 overflow-hidden rounded-xl border border-[#eee2db] bg-[#f3ece6]">
                  <iframe
                    title="Client exact location map"
                    src={getVisitMapEmbedUrl(editingVisit)}
                    className="h-64 w-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              )}
              {editLocationMessage && <p className="text-[#7a3b3b] text-xs mt-2">{editLocationMessage}</p>}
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

        {newMeetup && (
          <form onSubmit={saveNewMeetup} className="bg-white rounded-2xl shadow-sm p-5 md:p-6 mb-6 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h3 className="text-[#5c1f1f] font-bold text-sm">Add Meetup</h3>
                <p className="text-[#7a3b3b] text-xs mt-1">{newMeetup.clientName} - {newMeetup.contactNumber}</p>
              </div>
              <button type="button" onClick={() => setNewMeetup(null)} className={actionBtnCls}>Cancel</button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
              <div>
                <label className={labelCls}>Meetup Date</label>
                <input type="date" value={newMeetup.date} onChange={(e) => setNewMeetup({ ...newMeetup, date: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Lead Status</label>
                <select value={newMeetup.leadStatus} onChange={(e) => setNewMeetup({ ...newMeetup, leadStatus: e.target.value })} className={inputCls}>
                  {LEAD_STATUSES.map((status) => <option key={status}>{status}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Next Meeting Date</label>
                <input type="date" value={newMeetup.nextMeetingDate} onChange={(e) => setNewMeetup({ ...newMeetup, nextMeetingDate: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Area / Locality</label>
                <input value={newMeetup.areaLocality} onChange={(e) => setNewMeetup({ ...newMeetup, areaLocality: e.target.value })} className={inputCls} />
              </div>
            </div>

            <div>
              <label className={labelCls}>Requirement Details</label>
              <textarea rows={3} value={newMeetup.requirementDetails} onChange={(e) => setNewMeetup({ ...newMeetup, requirementDetails: e.target.value })} className={`${inputCls} resize-y`} />
            </div>
            <div>
              <label className={labelCls}>Meeting Notes *</label>
              <textarea rows={3} value={newMeetup.meetingNotes} onChange={(e) => setNewMeetup({ ...newMeetup, meetingNotes: e.target.value })} required className={`${inputCls} resize-y`} />
            </div>

            <div>
              <label className={labelCls}>Proof Photo</label>
              <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-[#d8cfc8] rounded-xl py-8 cursor-pointer hover:border-[#7a3b3b]/40 transition-colors text-center">
                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleMeetupPhoto(e.target.files?.[0])} />
                {newMeetup.photoPreview ? (
                  <img src={newMeetup.photoPreview} alt="Meetup proof" className="max-h-36 rounded-lg object-cover" />
                ) : (
                  <span className="text-[#a99a93] text-sm">Tap to capture or upload proof photo</span>
                )}
              </label>
            </div>

            <button type="submit" className="bg-[#7a1f1f] hover:bg-[#651919] text-white text-sm font-semibold rounded-xl px-5 py-2.5 transition-colors">
              Save Meetup
            </button>
          </form>
        )}

        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <p className="text-[#7a1f1f] text-sm px-5 pt-5 pb-3">
            {clientGroups.length} clients, {visits.length} total meetups
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#7a1f1f] text-white text-[11px] uppercase tracking-wider">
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
                {clientGroups.map(({ key, latestVisit: visit, visits: clientVisits }) => {
                  const isOpen = openClientKey === key;

                  return (
                    <Fragment key={key}>
                  <tr>
                    <td className="px-5 py-4 align-top text-[#3a2c2c]">{formatDisplayDate(visit.date)}</td>
                    <td className="px-5 py-4 align-top text-[#3a2c2c]">{visit.salesExecutive}</td>
                    <td className="px-5 py-4 align-top">
                      <button
                        type="button"
                        onClick={() => setOpenClientKey(isOpen ? "" : key)}
                        className="text-left text-[#3a2c2c] font-bold hover:text-[#7a1f1f] hover:underline"
                      >
                        {visit.clientName || "-"}
                      </button>
                      <p className="text-[#7a3b3b] text-xs mt-0.5">{visit.contactPerson} · {visit.contactNumber}</p>
                      <p className="text-[#a99a93] text-xs">{visit.businessName}</p>
                      <p className="text-[#7a1f1f] text-xs font-semibold mt-1">{clientVisits.length} meetup{clientVisits.length === 1 ? "" : "s"}</p>
                    </td>
                    <td className="px-5 py-4 align-top text-[#3a2c2c]">
                      <div className="space-y-1">
                        <p>{visit.areaLocality || "-"}</p>
                        {getVisitMapLink(visit) && (
                          <a
                            href={getVisitMapLink(visit)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex text-xs font-semibold text-[#7a1f1f] underline underline-offset-2 hover:text-[#4f1515]"
                          >
                            View Map
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${STATUS_STYLES[visit.leadStatus] || "bg-gray-100 text-gray-700"}`}>
                        {visit.leadStatus}
                      </span>
                    </td>
                    <td className="px-5 py-4 align-top text-[#3a2c2c]">{formatDisplayDate(visit.nextMeetingDate)}</td>
                    <td className="px-5 py-4 align-top">
                      <div className="flex flex-wrap gap-1.5">
                        <button className={actionBtnCls} onClick={() => setOpenClientKey(isOpen ? "" : key)}>
                          {isOpen ? "Hide Meetups" : "View Meetups"}
                        </button>
                        <button className={actionBtnCls} onClick={() => startNewMeetup(visit)}>Add Meetup</button>
                        <button className={actionBtnCls} onClick={() => startEditing(visit)}>Edit Latest</button>
                        <button className={dangerBtnCls} onClick={() => handleDelete(visit.id)}>Delete Latest</button>
                      </div>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr>
                      <td colSpan={7} className="bg-[#fffaf7] px-5 py-5">
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#eee2db] bg-white px-4 py-3">
                            {STATUS_FLOW.map((status) => {
                              const latestIndex = getStatusProgressIndex(visit.leadStatus);
                              const statusIndex = STATUS_FLOW.indexOf(status);
                              const isReached = latestIndex >= statusIndex;

                              return (
                                <span
                                  key={status}
                                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                    isReached ? "bg-[#7a1f1f] text-white" : "bg-[#f3ece6] text-[#7a3b3b]"
                                  }`}
                                >
                                  {status}
                                </span>
                              );
                            })}
                            <button type="button" onClick={() => startNewMeetup(visit)} className={`${actionBtnCls} ml-auto`}>
                              Add Meetup
                            </button>
                          </div>
                          {clientVisits.map((meetup, index) => (
                            <div key={meetup.id} className="rounded-xl border border-[#eee2db] bg-white p-4">
                              <div className="flex items-start justify-between gap-3 flex-wrap">
                                <div>
                                  <p className="text-[#5c1f1f] text-sm font-bold">Meetup {clientVisits.length - index}</p>
                                  <p className="text-[#7a3b3b] text-xs mt-1">
                                    {formatDisplayDate(meetup.date)} - {meetup.areaLocality || "-"}
                                  </p>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  <button className={actionBtnCls} onClick={() => startEditing(meetup)}>Edit</button>
                                  <button className={dangerBtnCls} onClick={() => handleDelete(meetup.id)}>Delete</button>
                                </div>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3 text-xs">
                                <div>
                                  <p className="text-[#a99a93] uppercase font-semibold">Status</p>
                                  <p className="text-[#3a2c2c] mt-1">{meetup.leadStatus}</p>
                                </div>
                                <div>
                                  <p className="text-[#a99a93] uppercase font-semibold">Next Meeting</p>
                                  <p className="text-[#3a2c2c] mt-1">{formatDisplayDate(meetup.nextMeetingDate)}</p>
                                </div>
                                <div>
                                  <p className="text-[#a99a93] uppercase font-semibold">Location</p>
                                  {getVisitMapLink(meetup) ? (
                                    <a href={getVisitMapLink(meetup)} target="_blank" rel="noreferrer" className="text-[#7a1f1f] font-semibold underline underline-offset-2 mt-1 inline-flex">
                                      View Map
                                    </a>
                                  ) : (
                                    <p className="text-[#3a2c2c] mt-1">-</p>
                                  )}
                                </div>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3 text-xs">
                                <div>
                                  <p className="text-[#a99a93] uppercase font-semibold">Captured At</p>
                                  <p className="text-[#3a2c2c] mt-1">{formatDisplayDateTime(meetup.createdAt)}</p>
                                </div>
                                <div>
                                  <p className="text-[#a99a93] uppercase font-semibold">Updated At</p>
                                  <p className="text-[#3a2c2c] mt-1">{formatDisplayDateTime(meetup.updatedAt)}</p>
                                </div>
                                <div>
                                  <p className="text-[#a99a93] uppercase font-semibold">Proof</p>
                                  <p className="text-[#3a2c2c] mt-1">{meetup.photoPreview ? "Photo attached" : "No photo"}</p>
                                </div>
                              </div>
                              {meetup.photoPreview && (
                                <img src={meetup.photoPreview} alt="Visit proof" className="mt-3 max-h-40 rounded-lg object-cover" />
                              )}
                              {meetup.requirementDetails && (
                                <div className="mt-3 text-xs">
                                  <p className="text-[#a99a93] uppercase font-semibold">Requirement</p>
                                  <p className="text-[#3a2c2c] mt-1 whitespace-pre-wrap">{meetup.requirementDetails}</p>
                                </div>
                              )}
                              {meetup.meetingNotes && (
                                <div className="mt-3 text-xs">
                                  <p className="text-[#a99a93] uppercase font-semibold">Meeting Notes</p>
                                  <p className="text-[#3a2c2c] mt-1 whitespace-pre-wrap">{meetup.meetingNotes}</p>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                    </Fragment>
                  );
                })}
                {visits.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-[#a99a93]">No visits found. Create one from New Entry.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
