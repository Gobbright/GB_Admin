import { useCallback, useMemo } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { exportCSV, fD } from "../Common/attendanceHelpers";
import { PHOTOS } from "../Common/photos";

const ICON_PATHS = {
  absent:
    "M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM17 8l5 5M22 8l-5 5",
  briefcase:
    "M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2m-9 4h16m-14 9h12a2 2 0 002-2V9a2 2 0 00-2-2H6a2 2 0 00-2 2v9a2 2 0 002 2z",
  calendar:
    "M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2zM8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01",
  chevron: "M9 18l6-6-6-6",
  download: "M12 3v12m0 0l-4-4m4 4l4-4M5 21h14a2 2 0 002-2v-2M5 21a2 2 0 01-2-2v-2",
  people:
    "M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM19 8v6m3-3h-6",
  smile:
    "M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
};

const POSITION_STYLES = [
  "bg-blue-50 text-blue-600",
  "bg-violet-50 text-violet-600",
  "bg-amber-50 text-amber-600",
  "bg-emerald-50 text-emerald-600",
];

function Icon({ name, className = "h-5 w-5" }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        d={ICON_PATHS[name]}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
      />
    </svg>
  );
}

function EmployeeAvatar({ employeeId, name }) {
  const photo = PHOTOS[employeeId];
  const initials = name
    ?.split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  if (photo) {
    return (
      <img
        src={photo}
        alt={`${name || "Employee"} profile`}
        className="h-12 w-12 flex-shrink-0 rounded-2xl border border-red-100 object-cover object-top sm:h-11 sm:w-11 sm:rounded-xl"
      />
    );
  }

  return (
    <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-[#1a1a1a] text-xs font-black text-white sm:h-11 sm:w-11 sm:rounded-xl">
      {initials || "NA"}
    </div>
  );
}

export default function TodayAbsent() {
  const { allRecords = [], todayStr, employees = [] } = useOutletContext();
  const navigate = useNavigate();

  const employeeMap = useMemo(
    () => new Map(employees.map((employee) => [employee.employeeId, employee])),
    [employees],
  );

  const absentEmployees = useMemo(
    () =>
      allRecords
        .filter((record) => record.date === todayStr && record.isAbsent)
        .map((record, index) => ({
          employee: employeeMap.get(record.employeeId),
          iconStyle: POSITION_STYLES[index % POSITION_STYLES.length],
          record,
        })),
    [allRecords, employeeMap, todayStr],
  );

  const formattedDate = useMemo(() => {
    if (!todayStr) return "Today";
    const [year, month, day] = todayStr.split("-").map(Number);
    const weekday = new Date(year, month - 1, day).toLocaleDateString("en-IN", {
      weekday: "short",
    });
    return `${fD(todayStr)} (${weekday})`;
  }, [todayStr]);

  const openEmployee = useCallback(
    (employee) => {
      if (!employee) return;
      navigate(`/admin/dashboard/employee/${employee.employeeId}`, {
        state: { emp: employee },
      });
    },
    [navigate],
  );

  const handleExport = useCallback(() => {
    exportCSV(
      absentEmployees.map(({ record }) => record),
      `today_absent_${todayStr}`,
    );
  }, [absentEmployees, todayStr]);

  return (
    <section className="min-h-full bg-[#f8f8f8] p-3 sm:p-5 lg:p-7">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-2xl border border-[#ececec] bg-white shadow-[0_12px_35px_rgba(17,24,39,0.06)] sm:rounded-3xl">
        <header className="flex flex-col gap-4 border-b border-[#eeeeee] px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-[#e32028] text-white shadow-[0_8px_20px_rgba(227,32,40,0.22)]">
              <Icon name="absent" />
            </span>
            <div>
              <h1 className="text-xl font-black tracking-tight text-[#111111] sm:text-2xl">
                Today Absent
              </h1>
              <p className="mt-0.5 text-xs font-medium text-[#666666] sm:text-sm">
                View employees who are absent today.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExport}
            disabled={absentEmployees.length === 0}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#e32028] px-5 py-3 text-sm font-bold text-white shadow-[0_8px_18px_rgba(227,32,40,0.2)] transition hover:bg-[#c91d24] focus:outline-none focus:ring-4 focus:ring-red-100 disabled:cursor-not-allowed disabled:bg-[#d6d6d6] disabled:shadow-none sm:w-auto"
          >
            <Icon name="download" className="h-4 w-4" />
            Export CSV
          </button>
        </header>

        <div className="grid border-b border-[#eeeeee] sm:grid-cols-2">
          <div className="flex items-center gap-3 px-4 py-4 sm:border-r sm:border-[#eeeeee] sm:px-6 lg:px-8">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 text-[#e32028]">
              <Icon name="calendar" className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[#777777]">Date</p>
              <p className="mt-0.5 text-sm font-extrabold text-[#171717]">
                {formattedDate}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 border-t border-[#eeeeee] px-4 py-4 sm:border-t-0 sm:px-6 lg:px-8">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Icon name="people" className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[#777777]">Total Absent</p>
              <p className="mt-0.5 text-sm font-extrabold text-[#171717]">
                <span className="mr-1 text-xl text-[#e32028]">
                  {absentEmployees.length}
                </span>
                {absentEmployees.length === 1 ? "employee" : "employees"}
              </p>
            </div>
          </div>
        </div>

        {absentEmployees.length === 0 ? (
          <div className="px-4 py-12 sm:px-8 sm:py-16">
            <div className="mx-auto max-w-sm text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-50 text-emerald-600">
                <Icon name="smile" className="h-8 w-8" />
              </span>
              <h2 className="mt-4 text-base font-black text-[#171717]">
                No employees are absent today
              </h2>
              <p className="mt-1 text-sm font-medium text-[#777777]">
                Great job! Everyone is present.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="px-3 py-4 lg:hidden">
              <h2 className="px-1 pb-3 text-sm font-black text-[#171717]">
                Absent Employees
              </h2>
              <div className="space-y-3">
                {absentEmployees.map(({ employee, iconStyle, record }) => (
                  <button
                    type="button"
                    key={record._id || record.employeeId}
                    onClick={() => openEmployee(employee)}
                    disabled={!employee}
                    className="flex w-full items-center gap-3 rounded-2xl border border-[#e8e8e8] bg-white p-3 text-left shadow-[0_5px_16px_rgba(17,24,39,0.05)] transition active:scale-[0.99] disabled:cursor-default"
                  >
                    <EmployeeAvatar
                      employeeId={record.employeeId}
                      name={record.employeeName}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-black text-[#171717]">
                        {record.employeeName || employee?.name || "Unknown employee"}
                      </span>
                      <span className="mt-0.5 block truncate font-mono text-xs font-semibold text-[#777777]">
                        {record.employeeId}
                      </span>
                      <span className="mt-2 flex items-center gap-1.5 truncate text-xs font-medium text-[#555555]">
                        <span className={`flex h-6 w-6 items-center justify-center rounded-lg ${iconStyle}`}>
                          <Icon name="briefcase" className="h-3.5 w-3.5" />
                        </span>
                        <span className="truncate">
                          {employee?.position || record.position || "Position not added"}
                        </span>
                      </span>
                    </span>
                    <span className="flex flex-col items-end gap-3">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-xs font-bold text-[#d91820]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#e32028]" />
                        Absent
                      </span>
                      <Icon name="chevron" className="h-4 w-4 text-[#777777]" />
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="hidden p-5 lg:block lg:p-7">
              <div className="overflow-hidden rounded-2xl border border-[#e5e5e5]">
                <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,.8fr)_minmax(0,1fr)_100px_24px] items-center gap-3 bg-[#fafafa] px-5 py-3 text-xs font-bold text-[#555555]">
                  <span>Employee</span>
                  <span>Employee ID</span>
                  <span>Position</span>
                  <span>Status</span>
                  <span />
                </div>

                {absentEmployees.map(({ employee, iconStyle, record }) => (
                  <button
                    type="button"
                    key={record._id || record.employeeId}
                    onClick={() => openEmployee(employee)}
                    disabled={!employee}
                    className="grid w-full grid-cols-[minmax(0,1.5fr)_minmax(0,.8fr)_minmax(0,1fr)_100px_24px] items-center gap-3 border-t border-[#eeeeee] px-5 py-4 text-left transition hover:bg-red-50/40 focus:bg-red-50/40 focus:outline-none disabled:cursor-default"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <EmployeeAvatar
                        employeeId={record.employeeId}
                        name={record.employeeName}
                      />
                      <span className="truncate text-sm font-black text-[#171717]">
                        {record.employeeName || employee?.name || "Unknown employee"}
                      </span>
                    </span>
                    <span className="truncate font-mono text-xs font-semibold text-[#555555]">
                      {record.employeeId}
                    </span>
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl ${iconStyle}`}>
                        <Icon name="briefcase" className="h-4 w-4" />
                      </span>
                      <span className="truncate text-sm font-semibold text-[#333333]">
                        {employee?.position || record.position || "Position not added"}
                      </span>
                    </span>
                    <span className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-bold text-[#d91820]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#e32028]" />
                      Absent
                    </span>
                    <Icon name="chevron" className="h-4 w-4 text-[#777777]" />
                  </button>
                ))}
              </div>
            </div>

            <footer className="border-t border-[#eeeeee] px-4 py-4 text-center text-xs font-semibold text-[#777777]">
              Showing {absentEmployees.length} of {absentEmployees.length}{" "}
              {absentEmployees.length === 1 ? "employee" : "employees"}
            </footer>
          </>
        )}
      </div>
    </section>
  );
}
