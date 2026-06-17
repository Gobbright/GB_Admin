import { useEffect, useState, useMemo } from "react";
import { PROFILE_PHOTOS } from "../../../../Shared/Data/profilePhotos";
import { resolveAssetUrl } from "../../../../Shared/Data/assetUrl";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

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

function AttendanceHistoryModal({ employee, onClose }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await fetch(`${API}/attendance/history/${employee.employeeId}?days=30`);
        const data = await res.json();
        setHistory(data.records || []);
      } catch (e) {
        console.error("Error fetching history:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [employee.employeeId]);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b p-6 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{employee.name}</h2>
            <p className="text-sm text-gray-600">ID: {employee.employeeId}</p>
          </div>
          <button
            onClick={onClose}
            className="text-2xl font-bold text-gray-500 hover:text-gray-700"
          >
            ×
          </button>
        </div>

        {loading ? (
          <div className="p-6 text-center text-gray-500">Loading...</div>
        ) : history.length === 0 ? (
          <div className="p-6 text-center text-gray-500">No attendance records found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700">Date</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-700">In Time</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-700">Out Time</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-700">Work Duration</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-700">Break</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-700">Lunch</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {history.map((record) => {
                  const status = !record ? "No Data" : record.isLeave ? "Leave" : record.isAbsent ? "Absent" : record.inTime && !record.outTime ? "Active" : record.inTime ? "Present" : "No Data";
                  return (
                    <tr key={record._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-900">{formatDate(record.date)}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusClass(
                            status
                          )}`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center text-gray-700">
                        {formatTime(record.inTime)}
                      </td>
                      <td className="px-4 py-3 text-center text-gray-700">
                        {record.outTime ? formatTime(record.outTime) : record.inTime ? "Active" : "--:--"}
                      </td>
                      <td className="px-4 py-3 text-center text-gray-700">
                        {formatDuration(getWorkMinutes(record))}
                      </td>
                      <td className="px-4 py-3 text-center text-gray-700">
                        {formatDuration(record.totalBreakMinutes || 0)}
                      </td>
                      <td className="px-4 py-3 text-center text-gray-700">
                        {formatDuration(record.totalLunchMinutes || 0)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TeamAttendancePage() {
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(getTodayIST());
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [managerCategory, setManagerCategory] = useState(3);
  const [filter, setFilter] = useState("all");

  const managerId = localStorage.getItem("userId") || "ADMIN";

  useEffect(() => {
    const fetchAttendance = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API}/attendance/manager/team-attendance/${managerId}?date=${selectedDate}`);
        const data = await res.json();
        if (data.success) {
          setAttendance(data.attendanceData || []);
          setManagerCategory(data.managerCategory);
        }
      } catch (e) {
        console.error("Error fetching attendance:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchAttendance();
  }, [managerId, selectedDate]);

  const filteredAttendance = useMemo(() => {
    if (filter === "all") return attendance;
    return attendance.filter((item) => item.status === filter);
  }, [attendance, filter]);

  const stats = useMemo(() => {
    return {
      total: attendance.length,
      present: attendance.filter((a) => a.status === "Present").length,
      absent: attendance.filter((a) => a.status === "Absent").length,
      leave: attendance.filter((a) => a.status === "Leave").length,
      active: attendance.filter((a) => a.status === "Active").length,
    };
  }, [attendance]);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Team Attendance</h1>
          {managerCategory === 1 && (
            <p className="text-lg text-gray-600">Viewing all employees</p>
          )}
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

            <div className="flex gap-2 flex-wrap">
              {["all", "Present", "Active", "Absent", "Leave"].map((status) => (
                <button
                  key={status}
                  onClick={() => setFilter(status)}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    filter === status
                      ? "bg-blue-600 text-white"
                      : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                  }`}
                >
                  {status === "all" ? "All" : status} ({status === "all" ? stats.total : stats[status.toLowerCase()] || 0})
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
                    <th className="px-6 py-4 text-center font-semibold text-gray-700">Work Hours</th>
                    <th className="px-6 py-4 text-center font-semibold text-gray-700">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredAttendance.map((item) => (
                    <tr
                      key={item.employeeId}
                      className="hover:bg-blue-50 transition-colors cursor-pointer"
                      onClick={() => setSelectedEmployee(item)}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-red-50 font-bold text-[#e32028]">
                            {item.profileImage || PROFILE_PHOTOS[item.employeeId] ? (
                              <img
                                src={resolveAssetUrl(item.profileImage || PROFILE_PHOTOS[item.employeeId])}
                                alt={item.name}
                                className="h-full w-full object-cover"
                              />
                            ) : item.name?.[0] || "U"}
                          </span>
                          <div>
                            <p className="font-medium text-gray-900">{item.name}</p>
                            <p className="text-xs text-gray-500">{item.department}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-700 font-mono">{item.employeeId}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusClass(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center text-gray-700">
                        {formatTime(item.record?.inTime)}
                      </td>
                      <td className="px-6 py-4 text-center text-gray-700">
                        {item.record?.outTime
                          ? formatTime(item.record.outTime)
                          : item.record?.inTime
                          ? "Active"
                          : "--:--"}
                      </td>
                      <td className="px-6 py-4 text-center text-gray-700 font-medium">
                        {formatDuration(getWorkMinutes(item.record))}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEmployee(item);
                          }}
                          className="px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 font-medium"
                        >
                          View History
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* History Modal */}
      {selectedEmployee && (
        <AttendanceHistoryModal
          employee={selectedEmployee}
          onClose={() => setSelectedEmployee(null)}
        />
      )}
    </div>
  );
}
