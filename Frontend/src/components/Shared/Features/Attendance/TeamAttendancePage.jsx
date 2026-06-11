import { useEffect, useMemo, useState } from "react";
import { PROFILE_PHOTOS } from "../../Data/profilePhotos";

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

function statusFor(record) {
  if (!record) return "No Data";
  if (record.isLeave) return "Leave";
  if (record.isAbsent) return "Absent";
  if (record.inTime && !record.outTime) return "Active";
  if (record.inTime) return "Present";
  return "No Data";
}

function statusClass(status) {
  if (status === "Present") return "bg-blue-50 text-blue-700 border-blue-100";
  if (status === "Active") return "bg-emerald-50 text-emerald-700 border-emerald-100";
  if (status === "Absent") return "bg-red-50 text-[#d91820] border-red-100";
  if (status === "Leave") return "bg-violet-50 text-violet-700 border-violet-100";
  return "bg-[#f4f4f4] text-[#666] border-[#e8e8e8]";
}

function categoryLabel(category) {
  return `Category ${Number(category || 3)}`;
}

function workModeFor(row) {
  const text = [
    row.employeeId,
    row.name,
    row.position,
    row.department,
    row.team,
    row.record?.fieldWorkInTime ? "field" : "",
    row.record?.shootWorkInTime ? "shoot" : "",
  ].filter(Boolean).join(" ").toLowerCase();
  if (row.record?.fieldWorkInTime || text.includes("sales")) return "Field Work";
  if (row.record?.shootWorkInTime || ["creative", "shoot", "video", "media", "content", "designer"].some((word) => text.includes(word))) return "Shoot Work";
  return "Office Work";
}

function workModeClass(mode) {
  if (mode === "Field Work") return "bg-sky-50 text-sky-700 border-sky-100";
  if (mode === "Shoot Work") return "bg-purple-50 text-purple-700 border-purple-100";
  return "bg-slate-50 text-slate-700 border-slate-100";
}

function csvValue(value) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function downloadBlob(content, filename, type) {
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(new Blob([content], { type }));
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(anchor.href);
}

function buildExportRows(rows) {
  return rows.map((row) => ({
    date: row.date,
    employeeId: row.employeeId,
    name: row.name,
    position: row.position,
    category: categoryLabel(row.category),
    workMode: workModeFor(row),
    status: row.status,
    inTime: formatTime(row.record?.inTime),
    outTime: row.record?.outTime ? formatTime(row.record.outTime) : row.record?.inTime ? "Active" : "--:--",
    fieldIn: formatTime(row.record?.fieldWorkInTime),
    fieldOut: formatTime(row.record?.fieldWorkOutTime),
    shootIn: formatTime(row.record?.shootWorkInTime),
    shootOut: formatTime(row.record?.shootWorkOutTime),
    breakTime: formatDuration(row.record?.totalBreakMinutes || 0),
    lunchTime: formatDuration(row.record?.totalLunchMinutes || 0),
    workTime: formatDuration(getWorkMinutes(row.record)),
  }));
}

function downloadExcel(rows, filename) {
  const headers = ["Date", "Employee ID", "Name", "Position", "Category", "Work Mode", "Status", "In Time", "Out Time", "Field In", "Field Out", "Shoot In", "Shoot Out", "Break", "Lunch", "Work Time"];
  const body = buildExportRows(rows).map((row) => [
    formatDate(row.date),
    row.employeeId,
    row.name,
    row.position,
    row.category,
    row.workMode,
    row.status,
    row.inTime,
    row.outTime,
    row.fieldIn,
    row.fieldOut,
    row.shootIn,
    row.shootOut,
    row.breakTime,
    row.lunchTime,
    row.workTime,
  ]);
  const csv = [headers, ...body].map((line) => line.map(csvValue).join(",")).join("\n");
  downloadBlob(csv, `${filename}.csv`, "text/csv;charset=utf-8");
}

function downloadPdf(rows, title) {
  const exportRows = buildExportRows(rows);
  const tableRows = exportRows.map((row) => `
    <tr>
      <td>${formatDate(row.date)}</td>
      <td>${row.employeeId}</td>
      <td>${row.name}</td>
      <td>${row.position}</td>
      <td>${row.category}</td>
      <td>${row.workMode}</td>
      <td>${row.status}</td>
      <td>${row.inTime}</td>
      <td>${row.outTime}</td>
      <td>${row.fieldIn}</td>
      <td>${row.fieldOut}</td>
      <td>${row.shootIn}</td>
      <td>${row.shootOut}</td>
      <td>${row.workTime}</td>
    </tr>
  `).join("");
  const printWindow = window.open("", "_blank", "width=1200,height=800");
  if (!printWindow) return;
  printWindow.document.write(`
    <html>
      <head>
        <title>${title}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #171717; }
          h1 { margin: 0 0 6px; font-size: 22px; }
          p { margin: 0 0 18px; color: #666; font-size: 12px; }
          table { border-collapse: collapse; width: 100%; font-size: 11px; }
          th, td { border: 1px solid #ddd; padding: 7px; text-align: left; }
          th { background: #f5f5f5; }
        </style>
      </head>
      <body>
        <h1>${title}</h1>
        <p>Generated from GoBright Super Admin attendance access.</p>
        <table>
          <thead>
            <tr>
              <th>Date</th><th>Employee ID</th><th>Name</th><th>Position</th><th>Category</th><th>Work Mode</th><th>Status</th><th>In</th><th>Out</th><th>Field In</th><th>Field Out</th><th>Shoot In</th><th>Shoot Out</th><th>Work</th>
            </tr>
          </thead>
          <tbody>${tableRows || "<tr><td colspan='14'>No data</td></tr>"}</tbody>
        </table>
      </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}

export default function TeamAttendancePage({ initialMode = "today" }) {
  const [user] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });
  const category = Number(user.category || sessionStorage.getItem("gb_category") || 3);
  const adminType = user.adminType || "";
  const authorized = category <= 2;
  const todayStr = getTodayIST();

  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState(initialMode);
  const [dateInput, setDateInput] = useState(todayStr);
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  useEffect(() => {
    if (!authorized) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    Promise.all([
      fetch(`${API}/attendance/all`, { signal: controller.signal }).then((response) => response.json()),
      fetch(`${API}/attendance/employees-list?includeAll=true`, { signal: controller.signal }).then((response) => response.json()),
    ])
      .then(([attendanceData, employeesData]) => {
        const visibleEmployees = (employeesData.employees || []).filter((employee) => {
          const employeeCategory = Number(employee.category || 3);
          if (category === 1) return true;
          if (["admin", "hr", "administrative"].includes(adminType)) return true;
          if (category === 2) return employeeCategory === 3 && (!user.department || employee.department === user.department);
          return false;
        });
        const visibleEmployeeIds = new Set(visibleEmployees.map((employee) => employee.employeeId));
        setEmployees(visibleEmployees);
        setRecords((attendanceData.records || []).filter((record) => visibleEmployeeIds.has(record.employeeId)));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [adminType, authorized, category]);

  const employeeMap = useMemo(() => new Map(employees.map((employee) => [employee.employeeId, employee])), [employees]);
  const recordMapByDate = useMemo(() => {
    const map = new Map();
    records.forEach((record) => {
      map.set(`${record.date}-${record.employeeId}`, record);
    });
    return map;
  }, [records]);

  const tableDate = mode === "today" ? todayStr : selectedDate;
  const baseRows = useMemo(() => (
    employees.map((employee) => {
      const record = recordMapByDate.get(`${tableDate}-${employee.employeeId}`) || null;
      return {
        date: tableDate,
        employeeId: employee.employeeId,
        name: record?.employeeName || employee.name,
        position: record?.position || employee.position || "--",
        department: employee.department || "",
        team: employee.team || "",
        category: Number(employee.category || 3),
        record,
        status: statusFor(record),
      };
    })
  ), [employees, recordMapByDate, tableDate]);

  const filteredRows = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return baseRows.filter((row) => {
      const matchesQuery = !normalizedQuery
        || row.name.toLowerCase().includes(normalizedQuery)
        || row.employeeId.toLowerCase().includes(normalizedQuery);
      const matchesStatus = statusFilter === "all" || row.status === statusFilter;
      const matchesCategory = categoryFilter === "all" || String(row.category) === categoryFilter;
      return matchesQuery && matchesStatus && matchesCategory;
    });
  }, [baseRows, categoryFilter, query, statusFilter]);

  const counts = useMemo(() => {
    const workHours = filteredRows.map(row => getWorkMinutes(row.record || {}));
    const maxWorkHours = Math.max(...workHours, 0);
    return {
      total: filteredRows.length,
      present: filteredRows.filter((row) => row.status === "Present" || row.status === "Active").length,
      absent: filteredRows.filter((row) => row.status === "Absent").length,
      leave: filteredRows.filter((row) => row.status === "Leave").length,
      noData: filteredRows.filter((row) => row.status === "No Data").length,
      maxWorkHours: maxWorkHours,
      fieldWork: filteredRows.filter((row) => workModeFor(row) === "Field Work").length,
      shootWork: filteredRows.filter((row) => workModeFor(row) === "Shoot Work").length,
    };
  }, [filteredRows]);

  function handleDateSubmit(event) {
    event.preventDefault();
    setMode("overall");
    setSelectedDate(dateInput || todayStr);
  }

  function resetFilters() {
    setQuery("");
    setStatusFilter("all");
    setCategoryFilter("all");
  }

  if (!authorized) {
    return (
      <div className="mx-auto max-w-3xl p-4 sm:p-6">
        <section className="rounded-3xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-[#e32028]">
            <svg aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 10-8 0v2" />
            </svg>
          </span>
          <h1 className="mt-4 text-xl font-black text-[#171717]">Access restricted</h1>
          <p className="mt-2 text-sm font-medium text-[#777]">
            Category 3 users cannot view team attendance. Contact the super admin if you need access.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <header className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Attendance</p>
          <h1 className="mt-1 text-2xl font-black text-[#171717] sm:text-3xl">
            {mode === "today" ? "Today Attendance" : "Overall Attendance"}
          </h1>
          <p className="mt-1 text-sm font-medium text-[#777]">
            {category === 1 || ["admin", "hr", "administrative"].includes(adminType)
              ? "View all active staff attendance data including HR, Administrative, managers and employees."
              : "Managers can view employee attendance data."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setMode("today");
              setSelectedDate(todayStr);
            }}
            className={`min-h-10 rounded-xl px-4 text-xs font-black transition ${mode === "today" ? "bg-[#e32028] text-white" : "border border-red-100 bg-white text-[#555] hover:bg-red-50"}`}
          >
            Today Attendance
          </button>
          <button
            type="button"
            onClick={() => setMode("overall")}
            className={`min-h-10 rounded-xl px-4 text-xs font-black transition ${mode === "overall" ? "bg-[#171717] text-white" : "border border-[#e8e8e8] bg-white text-[#555] hover:bg-[#f7f7f7]"}`}
          >
            Overall Attendance
          </button>
        </div>
      </header>

      <section className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
        {[
          ["🕐 Max Work Hours", formatDuration(counts.maxWorkHours), "bg-orange-50 text-orange-700 lg:col-span-2"],
          ["Field Work", counts.fieldWork, "bg-sky-50 text-sky-700"],
          ["Shoot Work", counts.shootWork, "bg-purple-50 text-purple-700"],
          ["Total", counts.total, "bg-slate-50 text-slate-700"],
          ["Present", counts.present, "bg-emerald-50 text-emerald-700"],
          ["Absent", counts.absent, "bg-red-50 text-[#d91820]"],
          ["Leave", counts.leave, "bg-violet-50 text-violet-700"],
        ].map(([label, value, color]) => (
          <article key={label} className={`rounded-2xl border border-[#ececec] bg-white p-4 shadow-sm ${color.includes("lg:col-span") ? color.split(" ").pop() : ""}`}>
            <p className={`inline-flex rounded-full px-2.5 py-1 text-[0.65rem] font-black ${color.split(" ").slice(0, -1).join(" ")}`}>{label}</p>
            <p className="mt-3 text-2xl font-black text-[#171717]">{value}</p>
          </article>
        ))}
      </section>

      <section className="mb-5 rounded-3xl border border-[#e8e8e8] bg-white p-4 shadow-sm">
        <form onSubmit={handleDateSubmit} className="grid gap-3 lg:grid-cols-[1fr_1fr_1fr_1fr_auto_auto] lg:items-end">
          <div>
            <label className="mb-1.5 block text-xs font-black text-[#555]">Search Name / ID</label>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by employee name or ID"
              className="min-h-11 w-full rounded-xl border border-[#dddddd] px-3 text-sm font-semibold outline-none focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-black text-[#555]">Status Filter</label>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="min-h-11 w-full rounded-xl border border-[#dddddd] px-3 text-sm font-semibold outline-none focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
            >
              <option value="all">All Status</option>
              <option value="Present">Present</option>
              <option value="Active">Active</option>
              <option value="Absent">Absent</option>
              <option value="Leave">Leave</option>
              <option value="No Data">No Data</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-black text-[#555]">Category Filter</label>
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className="min-h-11 w-full rounded-xl border border-[#dddddd] px-3 text-sm font-semibold outline-none focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
            >
              <option value="all">All Categories</option>
              {category === 1 ? <option value="1">Category 1</option> : null}
              {category === 1 ? <option value="2">Category 2</option> : null}
              <option value="3">Category 3</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-black text-[#555]">Select Date</label>
            <input
              type="date"
              value={dateInput}
              onChange={(event) => setDateInput(event.target.value)}
              className="min-h-11 w-full rounded-xl border border-[#dddddd] px-3 text-sm font-semibold outline-none focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
            />
          </div>
          <button type="submit" className="min-h-11 rounded-xl bg-[#171717] px-4 text-xs font-black text-white">
            Submit
          </button>
          <button type="button" onClick={resetFilters} className="min-h-11 rounded-xl border border-[#e8e8e8] bg-white px-4 text-xs font-black text-[#555]">
            Reset
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#eeeeee] pt-4">
          <p className="text-xs font-bold text-[#777]">
            Showing {filteredRows.length} rows for {formatDate(tableDate)}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => downloadExcel(filteredRows, `attendance_${tableDate}`)}
              className="min-h-10 rounded-xl bg-emerald-600 px-4 text-xs font-black text-white hover:bg-emerald-700"
            >
              Excel / CSV Download
            </button>
            <button
              type="button"
              onClick={() => downloadPdf(filteredRows, `Attendance ${formatDate(tableDate)}`)}
              className="min-h-10 rounded-xl bg-[#e32028] px-4 text-xs font-black text-white hover:bg-[#c91d24]"
            >
              PDF Download
            </button>
          </div>
        </div>
      </section>

      {loading ? (
        <p className="py-16 text-center font-bold text-[#777]">Loading attendance...</p>
      ) : (
        <>
        {filteredRows.length === 0 ? (
          <section className="rounded-3xl border border-[#e8e8e8] bg-white p-10 text-center shadow-sm">
            <p className="text-sm font-bold text-[#777]">No attendance data found.</p>
          </section>
        ) : (
          <section className="mb-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredRows.map((row) => {
              const photo = row.profileImage || PROFILE_PHOTOS[row.employeeId];
              const workMode = workModeFor(row);
              const workMinutes = getWorkMinutes(row.record);
              const outTime = row.record?.outTime ? formatTime(row.record.outTime) : row.record?.inTime ? "Active" : "--:--";
              const details = [
                ["Date", formatDate(row.date)],
                ["In Time", formatTime(row.record?.inTime)],
                ["Out Time", outTime],
                ["Field Work", `${formatTime(row.record?.fieldWorkInTime)} - ${formatTime(row.record?.fieldWorkOutTime)}`],
                ["Shoot Work", `${formatTime(row.record?.shootWorkInTime)} - ${formatTime(row.record?.shootWorkOutTime)}`],
                ["Break", formatDuration(row.record?.totalBreakMinutes || 0)],
                ["Lunch", formatDuration(row.record?.totalLunchMinutes || 0)],
                ["Work Time", formatDuration(workMinutes)],
              ];

              return (
                <article key={`card-${row.date}-${row.employeeId}`} className="rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-red-50 text-base font-black text-[#e32028]">
                        {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : row.name?.[0] || "U"}
                      </span>
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-black text-[#171717]">{row.name}</h2>
                        <p className="mt-0.5 truncate text-[0.72rem] font-bold text-[#777]">{row.employeeId} - {row.position}</p>
                        <p className="mt-0.5 truncate text-[0.68rem] font-bold text-[#999]">{categoryLabel(row.category)}</p>
                      </div>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[0.66rem] font-black ${statusClass(row.status)}`}>
                      {row.status}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className={`inline-flex rounded-full border px-2.5 py-1 text-[0.68rem] font-black ${workModeClass(workMode)}`}>
                      {workMode}
                    </span>
                    {workMinutes === counts.maxWorkHours && workMinutes > 0 ? (
                      <span className="inline-flex rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[0.68rem] font-black text-orange-800">
                        Max Work Hours
                      </span>
                    ) : null}
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
                    {details.map(([label, value]) => (
                      <div key={`${row.employeeId}-${label}`} className="rounded-xl border border-[#eeeeee] bg-[#fafafa] p-3">
                        <dt className="text-[0.65rem] font-black uppercase text-[#888]">{label}</dt>
                        <dd className={`mt-1 break-words font-black ${label === "Field Work" ? "text-sky-700" : label === "Shoot Work" ? "text-purple-700" : label === "Work Time" && workMinutes === counts.maxWorkHours && workMinutes > 0 ? "text-orange-800" : "text-[#171717]"}`}>
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </article>
              );
            })}
          </section>
        )}

        <section className="overflow-hidden rounded-3xl border border-[#e8e8e8] bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1280px] text-left text-xs">
              <thead className="bg-[#fdeceb] text-[#666]">
                <tr>
                  <th className="px-4 py-3 font-black uppercase tracking-wider">Employee</th>
                  <th className="px-4 py-3 font-black uppercase tracking-wider">Category</th>
                  <th className="px-4 py-3 font-black uppercase tracking-wider">Work Mode</th>
                  <th className="px-4 py-3 font-black uppercase tracking-wider">Date</th>
                  <th className="px-4 py-3 font-black uppercase tracking-wider">In Time</th>
                  <th className="px-4 py-3 font-black uppercase tracking-wider">Out Time</th>
                  <th className="px-4 py-3 font-black uppercase tracking-wider">Field Work</th>
                  <th className="px-4 py-3 font-black uppercase tracking-wider">Shoot Work</th>
                  <th className="px-4 py-3 font-black uppercase tracking-wider">Break</th>
                  <th className="px-4 py-3 font-black uppercase tracking-wider">Lunch</th>
                  <th className="px-4 py-3 font-black uppercase tracking-wider">Work</th>
                  <th className="px-4 py-3 font-black uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f3d9d9]">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="px-4 py-12 text-center text-sm font-bold text-[#777]">No attendance data found.</td>
                  </tr>
                ) : filteredRows.map((row) => {
                  const photo = row.profileImage || PROFILE_PHOTOS[row.employeeId];
                  const workMode = workModeFor(row);
                  const workMinutes = getWorkMinutes(row.record);
                  return (
                    <tr key={`${row.date}-${row.employeeId}`} className="bg-white transition hover:bg-[#fff8f8]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-red-50 text-sm font-black text-[#e32028]">
                            {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : row.name?.[0] || "U"}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-black text-[#171717]">{row.name}</span>
                            <span className="mt-0.5 block truncate text-[0.68rem] font-bold text-[#888]">{row.employeeId} · {row.position}</span>
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-bold text-[#555]">{categoryLabel(row.category)}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full border px-2.5 py-1 text-[0.68rem] font-black ${workModeClass(workMode)}`}>
                          {workMode}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-[#555]">{formatDate(row.date)}</td>
                      <td className="px-4 py-3 font-bold text-[#555]">{formatTime(row.record?.inTime)}</td>
                      <td className="px-4 py-3 font-bold text-[#555]">{row.record?.outTime ? formatTime(row.record.outTime) : row.record?.inTime ? "Active" : "--:--"}</td>
                      <td className="px-4 py-3 font-bold text-sky-700">{formatTime(row.record?.fieldWorkInTime)} - {formatTime(row.record?.fieldWorkOutTime)}</td>
                      <td className="px-4 py-3 font-bold text-purple-700">{formatTime(row.record?.shootWorkInTime)} - {formatTime(row.record?.shootWorkOutTime)}</td>
                      <td className="px-4 py-3 font-bold text-[#555]">{formatDuration(row.record?.totalBreakMinutes || 0)}</td>
                      <td className="px-4 py-3 font-bold text-[#555]">{formatDuration(row.record?.totalLunchMinutes || 0)}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-lg px-3 py-1.5 font-black ${workMinutes === counts.maxWorkHours && workMinutes > 0 ? "bg-orange-100 text-orange-800 ring-2 ring-orange-200" : "bg-red-50 text-[#e32028]"}`}>
                          {formatDuration(workMinutes)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full border px-2.5 py-1 text-[0.68rem] font-black ${statusClass(row.status)}`}>
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
        </>
      )}
    </div>
  );
}
