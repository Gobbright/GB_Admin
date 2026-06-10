import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { PROFILE_PHOTOS as PHOTOS } from "../../Shared/Data/profilePhotos";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";
const DEFAULT_SALARY = 20000;

function downloadExcel(rows, month) {
  const headers = ["Employee ID", "Name", "Present", "Absent", "Leave", "Basic Salary", "Deduction", "Net Salary"];
  const tableRows = rows.map(({ emp, present, absent, leave, base, deduct, net }) => [emp.employeeId, emp.name, present, absent, leave, base, deduct, net]);
  const html = `<table><thead><tr>${headers.map((header) => `<th>${header}</th>`).join("")}</tr></thead><tbody>${tableRows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  const blob = new Blob([html], { type: "application/vnd.ms-excel" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `payslips-${month}.xls`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function SuperAdminPayslipsPage() {
  const { state } = useLocation();
  const currentMonth = new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  const [employees, setEmployees] = useState([]);
  const [allRecords, setAllRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetch(`${API}/employees`, { signal: controller.signal }).then((response) => response.json()),
      fetch(`${API}/attendance/all`, { signal: controller.signal }).then((response) => response.json()),
    ])
      .then(([employeeData, attendanceData]) => {
        setEmployees(employeeData.employees || []);
        setAllRecords(attendanceData.records || []);
      })
      .catch(() => {
        setEmployees([]);
        setAllRecords([]);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  const slips = useMemo(() => {
    const selectedId = state?.emp?.employeeId;
    const people = selectedId ? employees.filter((emp) => emp.employeeId === selectedId) : employees;
    const recs = allRecords.filter((record) => record.date?.startsWith(month));
    return people.map((emp) => {
      const empRecs = recs.filter((record) => record.employeeId === emp.employeeId);
      const present = empRecs.filter((record) => !record.isAbsent && !record.isLeave && record.inTime).length;
      const absent = empRecs.filter((record) => record.isAbsent).length;
      const leave = empRecs.filter((record) => record.isLeave).length;
      const base = Number(emp.salary) || DEFAULT_SALARY;
      const deduct = Math.round(absent * (base / 26));
      const net = Math.max(0, Math.round(base - deduct));
      return { emp, present, absent, leave, base, deduct, net };
    });
  }, [employees, allRecords, month, state]);

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Super Admin Salary</p>
          <h1 className="mt-1 text-2xl font-black text-[#171717] sm:text-3xl">Payslips</h1>
          <p className="mt-1 text-sm font-medium text-[#777]">Salary slips for all employees</p>
        </div>
        <label className="text-xs font-black text-[#555]">
          Month
          <input
            type="month"
            value={month}
            onChange={(event) => setMonth(event.target.value)}
            className="mt-1 block rounded-xl border border-[#dddddd] bg-white px-3 py-2 text-xs outline-none focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => window.print()} className="rounded-xl border border-[#e32028] bg-white px-3 py-2 text-xs font-black text-[#e32028]">Export PDF</button>
          <button onClick={() => downloadExcel(slips, month)} className="rounded-xl bg-[#e32028] px-3 py-2 text-xs font-black text-white">Export Excel</button>
        </div>
      </header>

      {loading ? <p className="py-10 text-center text-sm font-bold text-[#777]">Loading payslips...</p> : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {slips.map(({ emp, present, absent, leave, base, deduct, net }) => (
          <article key={emp.employeeId} className="rounded-3xl border border-[#f3d9d9] bg-white p-4 shadow-sm">
            <div className="flex items-start gap-3 border-b border-[#f3d9d9] pb-4">
              <img src={PHOTOS[emp.employeeId]} alt="" className="h-14 w-14 rounded-2xl border border-[#f3d9d9] object-cover object-top" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black text-[#1a1a1a]">{emp.name}</p>
                <p className="mt-1 font-mono text-[11px] text-[#e32028]">{emp.employeeId}</p>
                <p className="mt-1 truncate text-xs text-[#666]">{emp.position || "--"}</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-[#fdeceb] p-3 text-center">
                <p className="text-[10px] font-bold uppercase text-[#777]">Present</p>
                <p className="mt-1 text-sm font-black text-green-600">{present}</p>
              </div>
              <div className="rounded-2xl bg-[#fdeceb] p-3 text-center">
                <p className="text-[10px] font-bold uppercase text-[#777]">Absent</p>
                <p className="mt-1 text-sm font-black text-red-600">{absent}</p>
              </div>
              <div className="rounded-2xl bg-[#fdeceb] p-3 text-center">
                <p className="text-[10px] font-bold uppercase text-[#777]">Leave</p>
                <p className="mt-1 text-sm font-black text-purple-600">{leave}</p>
              </div>
            </div>

            <div className="mt-4 space-y-2 text-xs font-bold">
              <div className="flex justify-between"><span className="text-[#777]">Basic Salary</span><span>Rs. {base.toLocaleString("en-IN")}</span></div>
              <div className="flex justify-between"><span className="text-[#777]">Deduction</span><span className="text-red-600">Rs. {deduct.toLocaleString("en-IN")}</span></div>
              <div className="flex justify-between border-t border-[#f3d9d9] pt-2 text-sm"><span>Net Salary</span><span className="text-green-600">Rs. {net.toLocaleString("en-IN")}</span></div>
            </div>
          </article>
        ))}

        {!loading && slips.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#f3d9d9] bg-white px-4 py-10 text-center text-sm font-bold text-[#777]">
            No payslip data found.
          </p>
        ) : null}
      </div>
    </div>
  );
}
