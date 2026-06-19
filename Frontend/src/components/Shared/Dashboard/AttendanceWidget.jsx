import { formatTime, getAuthHeaders } from "../../../utils/codeUtilities";
import { showErrorToast, showSuccessToast } from "../UI/Toast";

/**
 * Attendance Widget Component
 * Displays today's check-in/out status and allows marking attendance
 */
export default function AttendanceWidget({
  todayAttendance = null,
  onAttendanceUpdate = null,
  loading = false,
  allowCheckOut = true,
}) {
  const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";
  const checkedIn = Boolean(todayAttendance?.inTime);
  const checkedOut = Boolean(todayAttendance?.outTime);

  async function markInTime() {
    if (!checkedIn || checkedOut || loading) return;

    try {
      const user = JSON.parse(sessionStorage.getItem("gb_user") || "{}");
      const employeeId = user.employeeId || user.userId;

      if (!employeeId) {
        showErrorToast("Employee ID not found");
        return;
      }

      const response = await fetch(`${API}/attendance/checkin`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ employeeId }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Check-in failed");
      }

      showSuccessToast("Checked in successfully");
      if (onAttendanceUpdate) {
        onAttendanceUpdate(data.record || null);
      }
    } catch (error) {
      showErrorToast(error.message || "Check-in failed");
    }
  }

  async function markOutTime() {
    if (!checkedIn || checkedOut || loading) return;

    try {
      const user = JSON.parse(sessionStorage.getItem("gb_user") || "{}");
      const employeeId = user.employeeId || user.userId;

      if (!employeeId) {
        showErrorToast("Employee ID not found");
        return;
      }

      const response = await fetch(`${API}/attendance/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ employeeId }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Check-out failed");
      }

      showSuccessToast("Checked out successfully");
      if (onAttendanceUpdate) {
        onAttendanceUpdate(data.record || null);
      }
    } catch (error) {
      showErrorToast(error.message || "Check-out failed");
    }
  }

  return (
    <div className="rounded-2xl border border-[#e8e8e8] bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-700 flex items-center gap-1">
            <i className="fas fa-clock"></i>Today's Attendance
          </p>
          <h2 className="mt-1 text-lg font-black text-[#171717]">Check In/Out</h2>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {/* Check-in Time */}
          <div className="rounded-lg bg-blue-50 border border-blue-200 p-3">
            <p className="text-[11px] font-bold text-blue-600 uppercase flex items-center gap-1">
              <i className="fas fa-sign-in-alt"></i> Check In
            </p>
            <p className="mt-1 text-lg font-black text-blue-700">
              {formatTime(todayAttendance?.inTime)}
            </p>
          </div>

          {/* Check-out Time */}
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3">
            <p className="text-[11px] font-bold text-emerald-600 uppercase flex items-center gap-1">
              <i className="fas fa-sign-out-alt"></i> Check Out
            </p>
            <p className="mt-1 text-lg font-black text-emerald-700">
              {formatTime(todayAttendance?.outTime)}
            </p>
          </div>
        </div>
      </div>

      {/* Status and Buttons */}
      <div className="mt-4 pt-4 border-t border-[#e8e8e8] flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold text-[#666]">Status:</p>
          <p className="mt-1">
            {!checkedIn ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-xs font-bold text-gray-700">
                <i className="fas fa-circle text-gray-400"></i> Not Yet
              </span>
            ) : !checkedOut ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700">
                <i className="fas fa-check-circle"></i> Checked In
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700">
                <i className="fas fa-check-double"></i> Checked Out
              </span>
            )}
          </p>
        </div>

        <div className="flex gap-2">
          {!checkedIn && (
            <button
              onClick={markInTime}
              disabled={loading}
              className="min-h-11 rounded-lg bg-emerald-600 px-4 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 flex items-center gap-2"
            >
              {loading ? (
                <>
                  <i className="fas fa-spinner fa-spin"></i> Processing...
                </>
              ) : (
                <>
                  <i className="fas fa-sign-in-alt"></i> Mark Check In
                </>
              )}
            </button>
          )}

          {checkedIn && !checkedOut && allowCheckOut && (
            <button
              onClick={markOutTime}
              disabled={loading}
              className="min-h-11 rounded-lg bg-red-600 px-4 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50 flex items-center gap-2"
            >
              {loading ? (
                <>
                  <i className="fas fa-spinner fa-spin"></i> Processing...
                </>
              ) : (
                <>
                  <i className="fas fa-sign-out-alt"></i> Mark Check Out
                </>
              )}
            </button>
          )}

          {checkedOut && (
            <span className="inline-flex items-center gap-2 rounded-lg bg-gray-100 px-4 py-2 text-sm font-bold text-gray-600">
              <i className="fas fa-check-double"></i> Day Complete
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
