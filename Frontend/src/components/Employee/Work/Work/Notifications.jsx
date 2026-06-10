import { useEffect, useMemo, useState } from "react";
import {
  CURRENT_EXECUTIVE,
  formatDisplayDate,
  getExecutiveNotifications,
  getExecutiveVisits,
  markNotificationRead,
  todayStr,
  updateVisit,
} from "../salesVisitStore";

const actionBtnCls = "px-3 py-1 rounded-full border border-[#ddd] text-[#5c1f1f] text-xs font-medium hover:bg-[#f3ece6] transition-colors";
const closedStatuses = ["Converted", "Closed Won", "Not Interested"];

export default function Notifications() {
  const [visits, setVisits] = useState([]);
  const [assignmentNotifications, setAssignmentNotifications] = useState([]);

  function loadData() {
    setVisits(getExecutiveVisits(CURRENT_EXECUTIVE));
    setAssignmentNotifications(getExecutiveNotifications(CURRENT_EXECUTIVE));
  }

  useEffect(() => {
    loadData();
    window.addEventListener("sales-visits-updated", loadData);
    window.addEventListener("sales-notifications-updated", loadData);
    return () => {
      window.removeEventListener("sales-visits-updated", loadData);
      window.removeEventListener("sales-notifications-updated", loadData);
    };
  }, []);

  const today = todayStr();

  const todayNewLeadReminders = useMemo(
    () =>
      visits
        .filter((visit) => visit.nextMeetingDate === today && !closedStatuses.includes(visit.leadStatus))
        .sort((a, b) => a.clientName.localeCompare(b.clientName)),
    [visits, today]
  );

  function markFollowUp(visit) {
    updateVisit(visit.id, { ...visit, leadStatus: "Follow-up" });
    loadData();
  }

  function markAssignmentRead(id) {
    markNotificationRead(id);
    loadData();
  }

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-5">
      <div className="flex items-center gap-2">
        <span className="text-base">🔔</span>
        <h2 className="text-[#5c1f1f] font-bold text-lg">Notifications</h2>
      </div>

      <section className="bg-white rounded-2xl shadow-sm p-5 md:p-6">
        <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
          <div>
            <h3 className="text-[#7a1f1f] font-bold text-sm">Assigned Tasks</h3>
            <p className="text-[#a56f6f] text-xs mt-1">Tasks assigned to {CURRENT_EXECUTIVE} by admin.</p>
          </div>
          <span className="rounded-full bg-[#f3ece6] px-3 py-1 text-xs font-bold text-[#7a1f1f]">
            {assignmentNotifications.filter((notification) => !notification.read).length} new
          </span>
        </div>

        {assignmentNotifications.length === 0 ? (
          <p className="text-[#a99a93] text-sm py-6">No assigned task notifications.</p>
        ) : (
          <ul className="divide-y divide-[#f0e7e1]">
            {assignmentNotifications.map((notification) => (
              <li key={notification.id} className="flex items-center justify-between gap-3 py-4 flex-wrap">
                <div>
                  <p className="text-[#3a2c2c] text-sm font-bold">
                    {notification.title}
                    {!notification.read && <span className="ml-2 rounded-full bg-[#c9342c] px-2 py-0.5 text-[10px] font-bold text-white">New</span>}
                  </p>
                  <p className="text-[#7a3b3b] text-xs mt-0.5">{notification.message}</p>
                  <p className="text-[#a99a93] text-xs">{notification.clientName || "-"} · {notification.areaLocality || "-"} · {formatDisplayDate(notification.date)}</p>
                </div>
                {!notification.read && (
                  <button type="button" className={actionBtnCls} onClick={() => markAssignmentRead(notification.id)}>
                    Mark Read
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-white rounded-2xl shadow-sm p-5 md:p-6">
        <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
          <div>
            <h3 className="text-[#7a1f1f] font-bold text-sm">Today's Client Follow-Ups</h3>
            <p className="text-[#a56f6f] text-xs mt-1">
              Showing active entries whose next meeting date is {formatDisplayDate(today)}.
            </p>
          </div>
          <span className="rounded-full bg-[#f3ece6] px-3 py-1 text-xs font-bold text-[#7a1f1f]">
            {todayNewLeadReminders.length} due
          </span>
        </div>

        {todayNewLeadReminders.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12">
            <div className="w-12 h-12 rounded-xl bg-emerald-400 flex items-center justify-center text-white text-2xl">✓</div>
            <p className="text-[#a99a93] text-sm">No client notifications for today.</p>
          </div>
        ) : (
          <ul className="divide-y divide-[#f0e7e1]">
            {todayNewLeadReminders.map((visit) => (
              <li key={visit.id} className="flex items-center justify-between gap-3 py-4 flex-wrap">
                <div>
                  <p className="text-[#3a2c2c] text-sm font-bold">{visit.clientName}</p>
                  <p className="text-[#7a3b3b] text-xs mt-0.5">{visit.contactPerson} · {visit.contactNumber}</p>
                  <p className="text-[#a99a93] text-xs">{visit.businessName || "-"} · {visit.areaLocality}</p>
                  <p className="text-[#5d4650] text-xs mt-2">
                    <span className="font-semibold text-[#7a3b3b]">Last meeting notes:</span>{" "}
                    {visit.meetingNotes || "No notes added."}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <a className={actionBtnCls} href={`tel:${visit.contactNumber}`}>Call</a>
                  <button type="button" className={actionBtnCls} onClick={() => markFollowUp(visit)}>Move to Follow-Up</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
