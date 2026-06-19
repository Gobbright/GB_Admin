import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PROFILE_PHOTOS as PHOTOS } from "../../../../components/Shared/Data/profilePhotos";
import { resolveAssetUrl } from "../../../../components/Shared/Data/assetUrl";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";
const DEFAULT_SALARY = 20000;

function authHeaders(extra = {}) {
  return {
    ...extra,
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

async function downloadExcel(rows, month) {
  const response = await fetch(`${API}/attendance/payroll-export`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ month, employeeIds: rows.map(({ emp }) => emp.employeeId) }),
  });
  if (!response.ok) return;
  const url = URL.createObjectURL(await response.blob());
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `salary-details-${month}.xlsx`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function SuperAdminSalaryDetailsPage() {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [allRecords, setAllRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const currentMonth = new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 7);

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

  const summary = useMemo(() => {
    const recs = allRecords.filter((record) => record.date?.startsWith(currentMonth));
    return employees.map((emp) => {
      const empRecs = recs.filter((record) => record.employeeId === emp.employeeId);
      const absent = empRecs.filter((record) => record.isAbsent).length;
      const base = Number(emp.salary) || DEFAULT_SALARY;
      const deduct = Math.round(absent * (base / 26));
      const net = Math.max(0, Math.round(base - deduct));
      return { emp, base, deduct, net };
    });
  }, [employees, allRecords, currentMonth]);

  const totals = useMemo(() => {
    return summary.reduce((acc, item) => ({
      basic: acc.basic + item.base,
      deduction: acc.deduction + item.deduct,
      net: acc.net + item.net,
    }), { basic: 0, deduction: 0, net: 0 });
  }, [summary]);

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Super Admin Salary</p>
          <h1 className="mt-1 text-2xl font-black text-[#171717] sm:text-3xl">Salary Details</h1>
          <p className="mt-1 text-sm font-medium text-[#777]">{currentMonth} salary list and overall data</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => window.print()} className="rounded-xl border border-[#e32028] bg-white px-3 py-2 text-xs font-black text-[#e32028]">Export PDF</button>
          <button onClick={() => downloadExcel(summary, currentMonth)} className="rounded-xl bg-[#e32028] px-3 py-2 text-xs font-black text-white">Export Excel</button>
        </div>
      </header>

      <section className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          ["Overall Salary", totals.basic],
          ["Overall Deduction", totals.deduction],
          ["Overall Net Salary", totals.net],
        ].map(([label, value]) => (
          <article key={label} className="rounded-2xl border border-[#f3d9d9] bg-white p-4 shadow-sm">
            <p className="text-xs font-black uppercase text-[#777]">{label}</p>
            <p className="mt-2 text-xl font-black text-[#171717]">Rs. {value.toLocaleString("en-IN")}</p>
          </article>
        ))}
      </section>

      {loading ? (
        <p className="py-10 text-center text-sm font-bold text-[#777]">Loading salary details...</p>
      ) : null}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3">
        {summary.map(({ emp, base, deduct, net }) => (
          <article key={emp.employeeId} className="rounded-3xl border border-[#f3d9d9] bg-white p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <img src={resolveAssetUrl(emp.profileImage || PHOTOS[emp.employeeId])} alt="" className="h-14 w-14 rounded-2xl border border-[#f3d9d9] object-cover object-top" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black text-[#1a1a1a]">{emp.name}</p>
                <p className="mt-1 font-mono text-[11px] text-[#e32028]">{emp.employeeId}</p>
                <p className="mt-1 truncate text-xs text-[#666]">{emp.position || "--"}</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-[#fdeceb] p-3 text-center">
                <p className="text-[10px] font-bold uppercase text-[#777]">Basic</p>
                <p className="mt-1 text-sm font-black text-[#171717]">Rs. {base.toLocaleString("en-IN")}</p>
              </div>
              <div className="rounded-2xl bg-[#fdeceb] p-3 text-center">
                <p className="text-[10px] font-bold uppercase text-[#777]">Deduct</p>
                <p className="mt-1 text-sm font-black text-red-600">Rs. {deduct.toLocaleString("en-IN")}</p>
              </div>
              <div className="rounded-2xl bg-[#fdeceb] p-3 text-center">
                <p className="text-[10px] font-bold uppercase text-[#777]">Net</p>
                <p className="mt-1 text-sm font-black text-green-600">Rs. {net.toLocaleString("en-IN")}</p>
              </div>
            </div>

            <button
              onClick={() => navigate("/super-admin/workspace/payroll/payslips", { state: { emp } })}
              className="mt-4 rounded-xl bg-[#e32028] px-3 py-2 text-[10px] font-bold text-white"
            >
              Open Payslip
            </button>
          </article>
        ))}

        {!loading && summary.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#f3d9d9] bg-white px-4 py-10 text-center text-sm font-bold text-[#777]">
            No employee salary data found.
          </p>
        ) : null}
      </div>
    </div>
  );
}
