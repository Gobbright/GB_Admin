import { useCallback, useEffect, useMemo, useState } from "react";
import { PROFILE_PHOTOS } from "../../../../components/Shared/Data/profilePhotos";
import { resolveAssetUrl } from "../../../../components/Shared/Data/assetUrl";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

const ACTIONS = {
  checkin: { title: "Start Work", message: "Confirm your In Time and start today's work session?", confirm: "Start Work" },
  "break-start": { title: "Start Break", message: "Confirm that you want to start your break now?", confirm: "Start Break" },
  "break-end": { title: "End Break", message: "End your break and resume work now?", confirm: "Resume Work" },
  "lunch-in": { title: "Start Lunch", message: "Confirm that you want to start lunch now?", confirm: "Start Lunch" },
  "lunch-out": { title: "End Lunch", message: "End lunch and resume your work session?", confirm: "Resume Work" },
  checkout: { title: "End Work", message: "Confirm your Out Time and complete today's work session?", confirm: "End Work" },
  "field-work-in": { title: "Start Field Work", message: "Confirm your field work in time now?", confirm: "Start Field Work" },
  "field-work-out": { title: "End Field Work", message: "Confirm your field work out time now?", confirm: "End Field Work" },
  "shoot-work-in": { title: "Start Shoot Work", message: "Confirm your shoot work in time now?", confirm: "Start Shoot Work" },
  "shoot-work-out": { title: "End Shoot Work", message: "Confirm your shoot work out time now?", confirm: "End Shoot Work" },
};

function formatTime(value) {
  if (!value) return "--:--";
  return new Date(value).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function minutesBetween(start, end) {
  if (!start || !end) return 0;
  return Math.max(0, Math.round((new Date(end) - new Date(start)) / 60000));
}

function formatDuration(minutes) {
  const safeMinutes = Math.max(0, Math.round(minutes || 0));
  const hours = Math.floor(safeMinutes / 60);
  const mins = safeMinutes % 60;
  return hours ? `${hours}h ${mins}m` : `${mins}m`;
}

function getLiveTotals(record, now) {
  if (!record?.inTime) return { breakMinutes: 0, lunchMinutes: 0, overallMinutes: 0, workMinutes: 0 };
  const end = record.outTime ? new Date(record.outTime) : now;
  const breakMinutes = (record.breaks || []).reduce((total, item) => (
    total + minutesBetween(item.start, item.end || end)
  ), 0);
  const lunchMinutes = record.lunchInTime
    ? minutesBetween(record.lunchInTime, record.lunchOutTime || end)
    : 0;
  const overallMinutes = minutesBetween(record.inTime, end);
  return {
    breakMinutes,
    lunchMinutes,
    overallMinutes,
    workMinutes: Math.max(0, overallMinutes - breakMinutes - lunchMinutes),
  };
}

function userText(user, employeeId) {
  return [
    employeeId,
    user.name,
    user.position,
    user.department,
    user.team,
    user.adminType,
  ].filter(Boolean).join(" ").toLowerCase();
}

function isSalesStaff(user, employeeId) {
  const text = userText(user, employeeId);
  return text.includes("sales") || ["gb2026001", "gb2026002", "sales001"].some((id) => text.includes(id));
}

function isCreativeStaff(user, employeeId) {
  const text = userText(user, employeeId);
  return ["creative", "shoot", "video", "media", "content", "designer"].some((word) => text.includes(word));
}

function Icon({ type }) {
  const paths = {
    clock: "M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z",
    coffee: "M4 8h13v5a5 5 0 01-5 5H9a5 5 0 01-5-5V8zm13 2h2a2 2 0 010 4h-2M6 4h9",
    lunch: "M7 3v7m3-7v7M5 3v5a4 4 0 008 0V3m5 0v18m0-18c-2 2-2 6 0 8",
    work: "M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2m-11 4h16M5 21h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
  };
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path d={paths[type] || paths.clock} strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
    </svg>
  );
}

function TimeTile({ color, icon, label, value }) {
  return (
    <article className="rounded-2xl border border-[#e9e9e9] bg-white p-3 shadow-sm sm:p-4">
      <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${color}`}>
        <Icon type={icon} />
      </span>
      <p className="mt-3 text-[0.65rem] font-black uppercase tracking-[0.12em] text-[#888]">{label}</p>
      <p className="mt-1 truncate text-sm font-black text-[#171717] sm:text-base">{value}</p>
    </article>
  );
}

function ActionButton({ action, busy, disabled, label, onRequest, style }) {
  return (
    <button
      type="button"
      disabled={disabled || Boolean(busy)}
      onClick={() => onRequest(action)}
      className={`flex min-h-12 items-center justify-center rounded-xl px-3 text-sm font-black text-white shadow-sm transition active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#dedede] disabled:text-[#888] disabled:shadow-none ${style}`}
    >
      {busy === action ? "Saving..." : label}
    </button>
  );
}

function ConfirmationModal({ action, onCancel, onConfirm, working }) {
  const details = ACTIONS[action];
  if (!details) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-3 sm:items-center" onClick={onCancel}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="attendance-confirm-title"
        className="w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-[0_25px_80px_rgba(0,0,0,0.25)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="p-5 text-center sm:p-6">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-[#e32028]">
            <Icon type="clock" />
          </span>
          <h2 id="attendance-confirm-title" className="mt-4 text-xl font-black text-[#171717]">{details.title}</h2>
          <p className="mt-2 text-sm font-medium leading-6 text-[#666]">{details.message}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 border-t border-[#eeeeee] p-3">
          <button type="button" onClick={onCancel} disabled={working} className="min-h-12 rounded-xl bg-[#f2f2f2] text-sm font-black text-[#555]">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} disabled={working} className="min-h-12 rounded-xl bg-[#e32028] text-sm font-black text-white disabled:opacity-60">
            {working ? "Saving..." : details.confirm}
          </button>
        </div>
      </section>
    </div>
  );
}

export default function PersonalAttendancePage() {
  const [activeUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });
  const employeeId = activeUser.employeeId || sessionStorage.getItem("gb_employee_id") || "";
  const [record, setRecord] = useState(null);
  const [now, setNow] = useState(() => new Date());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [confirmAction, setConfirmAction] = useState("");
  const [message, setMessage] = useState("");
  const photo = resolveAssetUrl(activeUser.profileImage || PROFILE_PHOTOS[employeeId]);

  const fetchToday = useCallback(async () => {
    if (!employeeId) {
      setLoading(false);
      return;
    }
    try {
      const response = await fetch(`${API}/attendance/today/${employeeId}`);
      const data = await response.json();
      setRecord(data.record || null);
    } catch {
      setMessage("Attendance server connection failed.");
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    fetchToday();
  }, [fetchToday]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const totals = useMemo(() => getLiveTotals(record, now), [record, now]);
  const activeBreak = record?.breaks?.find((item) => item.start && !item.end);
  const onBreak = Boolean(activeBreak);
  const onLunch = Boolean(record?.lunchInTime && !record?.lunchOutTime);
  const checkedIn = Boolean(record?.inTime);
  const checkedOut = Boolean(record?.outTime);
  const showFieldWork = isSalesStaff(activeUser, employeeId);
  const showShootWork = isCreativeStaff(activeUser, employeeId);
  const fieldStarted = Boolean(record?.fieldWorkInTime);
  const fieldEnded = Boolean(record?.fieldWorkOutTime);
  const shootStarted = Boolean(record?.shootWorkInTime);
  const shootEnded = Boolean(record?.shootWorkOutTime);

  async function runAction() {
    const action = confirmAction;
    if (!action) return;
    setBusy(action);
    setMessage("");
    try {
      const response = await fetch(`${API}/attendance/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Attendance update failed.");
      setRecord(data.record);
      setConfirmAction("");
      setMessage(`${ACTIONS[action].title} saved successfully.`);
    } catch (error) {
      setMessage(error.message || "Attendance update failed.");
      setConfirmAction("");
    } finally {
      setBusy("");
    }
  }

  if (!employeeId) {
    return (
      <div className="p-4 sm:p-6">
        <section className="mx-auto max-w-xl rounded-3xl border border-red-100 bg-white p-6 text-center shadow-sm">
          <h1 className="text-xl font-black">Personal attendance unavailable</h1>
          <p className="mt-2 text-sm font-medium text-[#666]">This owner account is not linked to an employee ID.</p>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl p-3 sm:p-6">
      <section className="overflow-hidden rounded-3xl border border-[#e8e8e8] bg-white p-4 text-[#171717] shadow-sm sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#e32028] font-black">
            {photo ? <img src={photo} alt={`${activeUser.name} profile`} className="h-full w-full object-cover" /> : activeUser.name?.[0] || "U"}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-black">{activeUser.name || employeeId}</p>
            <p className="mt-0.5 text-xs font-bold text-[#aaa]">{employeeId} · Personal Attendance</p>
          </div>
          <span className={`rounded-full px-3 py-1.5 text-[0.65rem] font-black ${checkedOut ? "bg-blue-100 text-blue-700" : checkedIn ? "bg-emerald-100 text-emerald-700" : "bg-[#f2f2f2] text-[#777]"}`}>
            {checkedOut ? "Completed" : checkedIn ? onBreak ? "On Break" : onLunch ? "At Lunch" : "Working" : "Not Started"}
          </span>
        </div>
      </section>

      {message ? (
        <p className={`mt-3 rounded-xl px-4 py-3 text-sm font-bold ${message.includes("successfully") ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
          {message}
        </p>
      ) : null}

      {loading ? (
        <div className="py-16 text-center text-sm font-bold text-[#777]">Loading attendance...</div>
      ) : (
        <>
          <section className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            <TimeTile label="In Time" value={formatTime(record?.inTime)} icon="clock" color="bg-emerald-50 text-emerald-600" />
            <TimeTile label="Break Time" value={formatDuration(totals.breakMinutes)} icon="coffee" color="bg-orange-50 text-orange-600" />
            <TimeTile label="Lunch Time" value={formatDuration(totals.lunchMinutes)} icon="lunch" color="bg-violet-50 text-violet-600" />
            <TimeTile label="Out Time" value={formatTime(record?.outTime)} icon="clock" color="bg-blue-50 text-blue-600" />
            <TimeTile label="Overall Time" value={formatDuration(totals.overallMinutes)} icon="clock" color="bg-slate-100 text-slate-700" />
            <TimeTile label="Total Work" value={formatDuration(totals.workMinutes)} icon="work" color="bg-red-50 text-[#e32028]" />
            {showFieldWork ? (
              <>
                <TimeTile label="Field In" value={formatTime(record?.fieldWorkInTime)} icon="work" color="bg-blue-50 text-blue-700" />
                <TimeTile label="Field Out" value={formatTime(record?.fieldWorkOutTime)} icon="work" color="bg-blue-50 text-blue-700" />
              </>
            ) : null}
            {showShootWork ? (
              <>
                <TimeTile label="Shoot In" value={formatTime(record?.shootWorkInTime)} icon="work" color="bg-purple-50 text-purple-700" />
                <TimeTile label="Shoot Out" value={formatTime(record?.shootWorkOutTime)} icon="work" color="bg-purple-50 text-purple-700" />
              </>
            ) : null}
          </section>

          <section className="mt-4 rounded-3xl border border-[#e8e8e8] bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4">
              <h2 className="text-lg font-black text-[#171717]">Today Actions</h2>
              <p className="mt-1 text-xs font-semibold text-[#777]">Each action requires confirmation and is saved to the database.</p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <ActionButton action="checkin" label="IN TIME" style="bg-emerald-600 hover:bg-emerald-700" disabled={checkedIn} busy={busy} onRequest={setConfirmAction} />
              <ActionButton action={onBreak ? "break-end" : "break-start"} label={onBreak ? "END BREAK" : "START BREAK"} style="bg-orange-600 hover:bg-orange-700" disabled={!checkedIn || checkedOut || onLunch} busy={busy} onRequest={setConfirmAction} />
              <ActionButton action={onLunch ? "lunch-out" : "lunch-in"} label={onLunch ? "END LUNCH" : "START LUNCH"} style="bg-violet-600 hover:bg-violet-700" disabled={!checkedIn || checkedOut || onBreak || Boolean(record?.lunchOutTime)} busy={busy} onRequest={setConfirmAction} />
              <ActionButton action="checkout" label="OUT TIME" style="bg-blue-600 hover:bg-blue-700" disabled={!checkedIn || checkedOut || onBreak || onLunch} busy={busy} onRequest={setConfirmAction} />
              {showFieldWork ? (
                <ActionButton
                  action={fieldStarted && !fieldEnded ? "field-work-out" : "field-work-in"}
                  label={fieldStarted && !fieldEnded ? "FIELD OUT" : "FIELD IN"}
                  style="bg-sky-600 hover:bg-sky-700"
                  disabled={checkedOut || fieldEnded}
                  busy={busy}
                  onRequest={setConfirmAction}
                />
              ) : null}
              {showShootWork ? (
                <ActionButton
                  action={shootStarted && !shootEnded ? "shoot-work-out" : "shoot-work-in"}
                  label={shootStarted && !shootEnded ? "SHOOT OUT" : "SHOOT IN"}
                  style="bg-purple-600 hover:bg-purple-700"
                  disabled={checkedOut || shootEnded}
                  busy={busy}
                  onRequest={setConfirmAction}
                />
              ) : null}
            </div>
          </section>

          <section className="mt-4 rounded-3xl border border-[#e8e8e8] bg-white p-4 shadow-sm sm:p-5">
            <h2 className="text-lg font-black">Break History</h2>
            <div className="mt-3 space-y-2">
              {record?.breaks?.length ? record.breaks.map((item, index) => (
                <div key={item._id || `${item.start}-${index}`} className="flex items-center justify-between rounded-xl bg-[#f7f7f7] px-3 py-2.5 text-xs font-bold">
                  <span>Break {index + 1}: {formatTime(item.start)} - {item.end ? formatTime(item.end) : "Active"}</span>
                  <span className="text-orange-600">{formatDuration(minutesBetween(item.start, item.end || now))}</span>
                </div>
              )) : <p className="text-sm font-medium text-[#888]">No breaks recorded today.</p>}
            </div>
          </section>
        </>
      )}

      <ConfirmationModal
        action={confirmAction}
        working={Boolean(busy)}
        onCancel={() => !busy && setConfirmAction("")}
        onConfirm={runAction}
      />
    </div>
  );
}
