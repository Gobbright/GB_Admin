import { useEffect, useState, useMemo } from "react";
import { PROFILE_PHOTOS } from "../../../../components/Shared/Data/profilePhotos";
import { showErrorToast, showSuccessToast } from "../../../../components/Shared/UI/Toast";
import { exportToCSV } from "../../../../utils/reportExport";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

function getTodayIST() {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().split("T")[0];
}

function formatDate(value) {
  if (!value) return "--";
  const [year, month, day] = value.split("-");
  return new Date(Number(year), Number(month) - 1, Number(day)).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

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

function getWorkMinutes(record) {
  if (!record?.inTime) return 0;
  const end = record.outTime || new Date();
  const total = minutesBetween(record.inTime, end);
  return Math.max(0, total - Number(record.totalBreakMinutes || 0) - Number(record.totalLunchMinutes || 0));
}

function statusClass(status) {
  if (status === "Present") return "bg-blue-50 text-blue-700 border-blue-100";
  if (status === "Active") return "bg-emerald-50 text-emerald-700 border-emerald-100";
  if (status === "Absent") return "bg-red-50 text-[#d91820] border-red-100";
  if (status === "Leave") return "bg-violet-50 text-violet-700 border-violet-100";
  return "bg-[#f4f4f4] text-[#666] border-[#e8e8e8]";
}

function workHoursClass(workMinutes) {
  const workHours = workMinutes / 60;
  if (workHours >= 8) return "bg-green-100 text-green-800 font-bold";
  if (workHours >= 6) return "bg-yellow-100 text-yellow-800 font-bold";
  return "bg-red-100 text-red-800 font-bold";
}

export default function TodayAttendanceReport() {
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(getTodayIST());
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    const fetchAttendance = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API}/attendance/all`);
        const data = await res.json();
        if (data.success) {
          const filtered = (data.records || []).filter((r) => r.date === selectedDate);
          setAttendance(filtered);
        }
      } catch (e) {
        console.error("Error fetching attendance:", e);
        showErrorToast("Failed to load attendance records");
      } finally {
        setLoading(false);
      }
    };
    fetchAttendance();
  }, [selectedDate]);

  const filteredAttendance = useMemo(() => {
    if (filter === "all") return attendance;
    const filterMap = {
      present: "Present",
      active: "Active",
      absent: "Absent",
      leave: "Leave",
    };
    return attendance.filter((item) => {
      const status = !item ? "No Data" : item.isLeave ? "Leave" : item.isAbsent ? "Absent" : item.inTime && !item.outTime ? "Active" : item.inTime ? "Present" : "No Data";
      return status === filterMap[filter];
    });
  }, [attendance, filter]);

  const stats = useMemo(() => {
    return {
      total: attendance.length,
      present: attendance.filter((a) => a.inTime && a.outTime).length,
      active: attendance.filter((a) => a.inTime && !a.outTime).length,
      absent: attendance.filter((a) => a.isAbsent).length,
      leave: attendance.filter((a) => a.isLeave).length,
    };
  }, [attendance]);

  const handleExportCSV = () => {
    if (filteredAttendance.length === 0) {
      showErrorToast("No records to export");
      return;
    }

    const exportData = filteredAttendance.map((item) => {
      const status = !item ? "No Data" : item.isLeave ? "Leave" : item.isAbsent ? "Absent" : item.inTime && !item.outTime ? "Active" : item.inTime ? "Present" : "No Data";
      const workMinutes = getWorkMinutes(item);
      return {
        Employee: item.employeeName,
        ID: item.employeeId,
        Position: item.position,
        Status: status,
        InTime: formatTime(item.inTime),
        OutTime: item.outTime ? formatTime(item.outTime) : "-",
        "Work Hours": formatDuration(workMinutes),
        "Break (min)": item.totalBreakMinutes || 0,
        "Lunch (min)": item.totalLunchMinutes || 0,
      };
    });

    exportToCSV(exportData, `Attendance-${selectedDate}`, [
      "Employee",
      "ID",
      "Position",
      "Status",
      "InTime",
      "OutTime",
      "Work Hours",
      "Break (min)",
      "Lunch (min)",
    ]);
    showSuccessToast("Attendance report exported successfully");
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Today's Attendance Report</h1>
          <p className="text-lg text-gray-600">All employees attendance for {formatDate(selectedDate)}</p>
        </div>

        {/* Controls */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Date
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <button
              onClick={handleExportCSV}
              disabled={loading || attendance.length === 0}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              Export CSV
            </button>

            <div className="flex gap-2 flex-wrap">
              {[
                { value: "all", label: "All" },
                { value: "present", label: "Present" },
                { value: "active", label: "Active" },
                { value: "absent", label: "Absent" },
                { value: "leave", label: "Leave" },
              ].map((status) => (
                <button
                  key={status.value}
                  onClick={() => setFilter(status.value)}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    filter === status.value
                      ? "bg-blue-600 text-white"
                      : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                  }`}
                >
                  {status.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-6">
          {[
            { label: "Total", value: stats.total, color: "blue" },
            { label: "Present", value: stats.present, color: "green" },
            { label: "Active", value: stats.active, color: "emerald" },
            { label: "Absent", value: stats.absent, color: "red" },
            { label: "Leave", value: stats.leave, color: "purple" },
          ].map((stat) => (
            <div
              key={stat.label}
              className={`bg-white rounded-lg shadow p-4 text-center border-l-4 border-${stat.color}-500`}
            >
              <p className="text-sm text-gray-600 mb-1">{stat.label}</p>
              <p className={`text-3xl font-bold text-${stat.color}-600`}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-gray-500 text-lg">Loading...</div>
          ) : filteredAttendance.length === 0 ? (
            <div className="p-12 text-center text-gray-500 text-lg">
              No records found for selected filter
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b sticky top-0">
                  <tr>
                    <th className="px-6 py-4 text-left font-semibold text-gray-700">Employee</th>
                    <th className="px-6 py-4 text-left font-semibold text-gray-700">ID</th>
                    <th className="px-6 py-4 text-left font-semibold text-gray-700">Status</th>
                    <th className="px-6 py-4 text-center font-semibold text-gray-700">In Time</th>
                    <th className="px-6 py-4 text-center font-semibold text-gray-700">Out Time</th>
                    <th className="px-6 py-4 text-center font-semibold text-gray-700 bg-yellow-50">Work Hours</th>
                    <th className="px-6 py-4 text-center font-semibold text-gray-700">Break</th>
                    <th className="px-6 py-4 text-center font-semibold text-gray-700">Lunch</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredAttendance.map((item) => {
                    const status = !item ? "No Data" : item.isLeave ? "Leave" : item.isAbsent ? "Absent" : item.inTime && !item.outTime ? "Active" : item.inTime ? "Present" : "No Data";
                    const workMinutes = getWorkMinutes(item);
                    return (
                      <tr key={item._id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={PROFILE_PHOTOS[item.employeeId] || PROFILE_PHOTOS.default}
                              alt={item.employeeName}
                              className="w-10 h-10 rounded-full object-cover"
                            />
                            <div>
                              <p className="font-medium text-gray-900">{item.employeeName}</p>
                              <p className="text-xs text-gray-500">{item.position}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-gray-700 font-mono">{item.employeeId}</td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusClass(
                              status
                            )}`}
                          >
                            {status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center text-gray-700">
                          {formatTime(item.inTime)}
                        </td>
                        <td className="px-6 py-4 text-center text-gray-700">
                          {item.outTime
                            ? formatTime(item.outTime)
                            : item.inTime
                            ? "Active"
                            : "--:--"}
                        </td>
                        <td className={`px-6 py-4 text-center ${workHoursClass(workMinutes)}`}>
                          {formatDuration(workMinutes)}
                        </td>
                        <td className="px-6 py-4 text-center text-gray-700">
                          {formatDuration(item.totalBreakMinutes || 0)}
                        </td>
                        <td className="px-6 py-4 text-center text-gray-700">
                          {formatDuration(item.totalLunchMinutes || 0)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Legend */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-green-100 text-green-800 p-4 rounded-lg">
            <p className="font-semibold">✓ 8+ Hours</p>
            <p className="text-sm">Target work hours met</p>
          </div>
          <div className="bg-yellow-100 text-yellow-800 p-4 rounded-lg">
            <p className="font-semibold">⚠ 6-8 Hours</p>
            <p className="text-sm">Below target hours</p>
          </div>
          <div className="bg-red-100 text-red-800 p-4 rounded-lg">
            <p className="font-semibold">✕ Below 6 Hours</p>
            <p className="text-sm">Significantly below target</p>
          </div>
        </div>
      </div>
    </div>
  );
}
