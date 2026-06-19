import { useEffect, useState, useMemo } from "react";
import { showErrorToast, showSuccessToast } from "../../../../components/Shared/UI/Toast";
import { exportToCSV, exportToJSON } from "../../../../utils/reportExport";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

function authHeaders(extra = {}) {
  return {
    ...extra,
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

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

export default function MonthlyAttendanceReport() {
  const [allRecords, setAllRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(getTodayIST().slice(0, 7));

  useEffect(() => {
    const fetchRecords = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API}/attendance/all`);
        const data = await res.json();
        if (data.success) {
          setAllRecords(data.records || []);
        }
      } catch (e) {
        console.error("Error fetching records:", e);
        showErrorToast("Failed to load attendance records");
      } finally {
        setLoading(false);
      }
    };
    fetchRecords();
  }, []);

  const monthlyData = useMemo(() => {
    const filtered = allRecords.filter((r) => r.date.startsWith(selectedMonth));
    const grouped = {};

    filtered.forEach((record) => {
      if (!grouped[record.employeeId]) {
        grouped[record.employeeId] = {
          employeeId: record.employeeId,
          employeeName: record.employeeName,
          position: record.position,
          records: [],
          presentDays: 0,
          absentDays: 0,
          leaveDays: 0,
          totalWorkMinutes: 0,
          daysWorked: 0,
        };
      }
      grouped[record.employeeId].records.push(record);

      if (record.isAbsent) {
        grouped[record.employeeId].absentDays += 1;
      } else if (record.isLeave) {
        grouped[record.employeeId].leaveDays += 1;
      } else if (record.inTime) {
        grouped[record.employeeId].presentDays += 1;
        grouped[record.employeeId].daysWorked += 1;
        grouped[record.employeeId].totalWorkMinutes += getWorkMinutes(record);
      }
    });

    return Object.values(grouped).sort((a, b) => a.employeeId.localeCompare(b.employeeId));
  }, [allRecords, selectedMonth]);

  const stats = useMemo(() => {
    const totalMinutes = monthlyData.reduce((sum, emp) => sum + emp.totalWorkMinutes, 0);
    const totalEmployees = monthlyData.length;
    const avgMinutes = totalEmployees > 0 ? totalMinutes / totalEmployees : 0;

    return {
      totalEmployees,
      totalPresent: monthlyData.reduce((sum, emp) => sum + emp.presentDays, 0),
      totalAbsent: monthlyData.reduce((sum, emp) => sum + emp.absentDays, 0),
      totalLeave: monthlyData.reduce((sum, emp) => sum + emp.leaveDays, 0),
      averageHoursPerEmployee: formatDuration(avgMinutes),
      totalWorkMinutes,
    };
  }, [monthlyData]);

  const handleExportCSV = () => {
    if (monthlyData.length === 0) {
      showErrorToast("No records to export");
      return;
    }

    const exportData = monthlyData.map((emp) => {
      const avgMinutes = emp.daysWorked > 0 ? emp.totalWorkMinutes / emp.daysWorked : 0;
      return {
        Employee: emp.employeeName,
        ID: emp.employeeId,
        Position: emp.position,
        Present: emp.presentDays,
        Absent: emp.absentDays,
        Leave: emp.leaveDays,
        "Total Hours": formatDuration(emp.totalWorkMinutes),
        "Avg Hours/Day": formatDuration(avgMinutes),
      };
    });

    exportToCSV(exportData, `Monthly-Attendance-${selectedMonth}`, [
      "Employee",
      "ID",
      "Position",
      "Present",
      "Absent",
      "Leave",
      "Total Hours",
      "Avg Hours/Day",
    ]);
    showSuccessToast("Monthly attendance report exported successfully");
  };

  const handleExportJSON = () => {
    if (monthlyData.length === 0) {
      showErrorToast("No records to export");
      return;
    }

    const exportData = {
      month: selectedMonth,
      exportedAt: new Date().toISOString(),
      stats,
      employees: monthlyData,
    };

    exportToJSON(exportData, `Monthly-Attendance-${selectedMonth}`);
    showSuccessToast("Monthly attendance report exported successfully");
  };

  const handleExportExcel = async () => {
    if (monthlyData.length === 0) {
      showErrorToast("No records to export");
      return;
    }

    try {
      const response = await fetch(`${API}/attendance/export`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          month: selectedMonth,
          employeeIds: monthlyData.map((employee) => employee.employeeId),
        }),
      });

      if (!response.ok) {
        showErrorToast("Failed to export to Excel");
        return;
      }

      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `Attendance-${selectedMonth}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
      showSuccessToast("Excel file downloaded successfully");
    } catch (e) {
      console.error("Export error:", e);
      showErrorToast("Failed to export attendance report");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Monthly Attendance Report</h1>
          <p className="text-lg text-gray-600">Comprehensive attendance summary for selected month</p>
        </div>

        {/* Controls */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Month
              </label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="flex gap-2 flex-wrap">
              <button
                onClick={handleExportExcel}
                disabled={loading || monthlyData.length === 0}
                className="px-6 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                Export Excel
              </button>
              <button
                onClick={handleExportCSV}
                disabled={loading || monthlyData.length === 0}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                Export CSV
              </button>
              <button
                onClick={handleExportJSON}
                disabled={loading || monthlyData.length === 0}
                className="px-6 py-2 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                Export JSON
              </button>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-6">
          {[
            { label: "Total Employees", value: stats.totalEmployees, color: "blue" },
            { label: "Present", value: stats.totalPresent, color: "green" },
            { label: "Absent", value: stats.totalAbsent, color: "red" },
            { label: "Leave", value: stats.totalLeave, color: "purple" },
            { label: "Avg Hours/Day", value: stats.averageHoursPerEmployee, color: "amber" },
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
          ) : monthlyData.length === 0 ? (
            <div className="p-12 text-center text-gray-500 text-lg">
              No attendance records found for selected month
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b sticky top-0">
                  <tr>
                    <th className="px-6 py-4 text-left font-semibold text-gray-700">Employee</th>
                    <th className="px-6 py-4 text-left font-semibold text-gray-700">ID</th>
                    <th className="px-6 py-4 text-center font-semibold text-gray-700">Present</th>
                    <th className="px-6 py-4 text-center font-semibold text-gray-700">Absent</th>
                    <th className="px-6 py-4 text-center font-semibold text-gray-700">Leave</th>
                    <th className="px-6 py-4 text-center font-semibold text-gray-700 bg-yellow-50">Total Hours</th>
                    <th className="px-6 py-4 text-center font-semibold text-gray-700">Avg/Day</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {monthlyData.map((emp) => {
                    const avgMinutes = emp.daysWorked > 0 ? emp.totalWorkMinutes / emp.daysWorked : 0;
                    const avgHours = avgMinutes / 60;
                    let avgColor = "text-gray-700";
                    let avgBgColor = "bg-white";
                    if (avgHours >= 8) {
                      avgColor = "text-green-800";
                      avgBgColor = "bg-green-100 font-bold";
                    } else if (avgHours >= 6) {
                      avgColor = "text-yellow-800";
                      avgBgColor = "bg-yellow-100 font-bold";
                    } else if (avgHours > 0) {
                      avgColor = "text-red-800";
                      avgBgColor = "bg-red-100 font-bold";
                    }

                    return (
                      <tr key={emp.employeeId} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <div>
                            <p className="font-medium text-gray-900">{emp.employeeName}</p>
                            <p className="text-xs text-gray-500">{emp.position}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-gray-700 font-mono">{emp.employeeId}</td>
                        <td className="px-6 py-4 text-center">
                          <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-semibold">
                            {emp.presentDays}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-semibold">
                            {emp.absentDays}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-semibold">
                            {emp.leaveDays}
                          </span>
                        </td>
                        <td className={`px-6 py-4 text-center font-semibold ${avgBgColor}`}>
                          {formatDuration(emp.totalWorkMinutes)}
                        </td>
                        <td className={`px-6 py-4 text-center ${avgBgColor}`}>
                          {formatDuration(avgMinutes)}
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
            <p className="font-semibold">✓ 8+ Hours/Day</p>
            <p className="text-sm">Target work hours met</p>
          </div>
          <div className="bg-yellow-100 text-yellow-800 p-4 rounded-lg">
            <p className="font-semibold">⚠ 6-8 Hours/Day</p>
            <p className="text-sm">Below target hours</p>
          </div>
          <div className="bg-red-100 text-red-800 p-4 rounded-lg">
            <p className="font-semibold">✕ Below 6 Hours/Day</p>
            <p className="text-sm">Significantly below target</p>
          </div>
        </div>
      </div>
    </div>
  );
}
