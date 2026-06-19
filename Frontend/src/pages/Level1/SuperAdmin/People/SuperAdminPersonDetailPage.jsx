import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { PROFILE_PHOTOS } from "../../../../components/Shared/Data/profilePhotos";
import { resolveAssetUrl } from "../../../../components/Shared/Data/assetUrl";
import EmailVerificationSection from "../../../../components/Shared/Auth/EmailVerificationSection/EmailVerificationSection";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

function formatDate(value) {
  if (!value) return "--";
  return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatMoney(value) {
  return Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

function adminTypeLabel(value) {
  if (value === "manager") return "Manager";
  if (value === "hr") return "HR";
  if (value === "admin") return "Admin";
  if (value === "administrative") return "Administrative";
  return "Employee";
}

function editPathFor(person = {}) {
  const isManager = person.role === "admin" && person.adminType === "manager";
  return isManager
    ? `/super-admin/workspace/admins/edit-manager/${person.employeeId}`
    : `/super-admin/workspace/employees/edit-employee/${person.employeeId}`;
}

export default function SuperAdminPersonDetailPage() {
  const { employeeId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [activeUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });
  const authorized = activeUser.role === "super_admin"
    || (activeUser.role === "admin" && ["admin", "hr", "administrative"].includes(activeUser.adminType || ""));
  const canEditPerson = activeUser.role === "super_admin";
  const [allPeople, setAllPeople] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  const person = state?.person || allPeople.find((item) => item.employeeId === employeeId);

  useEffect(() => {
    if (!authorized) {
      navigate("/", { replace: true });
      return undefined;
    }
    const controller = new AbortController();
    Promise.all([
      fetch(`${API}/employees/users/all`, { signal: controller.signal }).then((response) => response.json()),
      fetch(`${API}/attendance/all`, { signal: controller.signal }).then((response) => response.json()),
      fetch(`${API}/attendance/employees-list`, { signal: controller.signal }).then((response) => response.json()),
    ])
      .then(([employeeData, attendanceData, attendanceEmployeeData]) => {
        const metaMap = new Map((attendanceEmployeeData.employees || []).map((item) => [item.employeeId, item]));
        const source = employeeData.users || employeeData.employees || [];
        setAllPeople(source.map((item) => ({ ...item, ...(metaMap.get(item.employeeId) || {}) })));
        setAttendance(attendanceData.records || []);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [authorized, navigate]);

  const personAttendance = useMemo(() => (
    person ? attendance.filter((record) => record.employeeId === person.employeeId) : []
  ), [attendance, person]);

  const summary = useMemo(() => ({
    total: personAttendance.length,
    present: personAttendance.filter((record) => record.inTime && !record.isAbsent && !record.isLeave).length,
    absent: personAttendance.filter((record) => record.isAbsent).length,
    leave: personAttendance.filter((record) => record.isLeave).length,
  }), [personAttendance]);

  if (!authorized) return null;

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <div className="mb-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="rounded-xl bg-[#fdeceb] px-3 py-2 text-xs font-bold text-[#e32028]"
        >
          Back
        </button>
      </div>

      {loading ? (
        <p className="py-16 text-center text-sm font-bold text-[#777]">Loading details...</p>
      ) : !person ? (
        <p className="py-16 text-center text-sm font-bold text-[#777]">Person not found.</p>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[24rem_1fr]">
          <aside className="rounded-3xl border border-[#e8e8e8] bg-white p-5 shadow-sm">
            <div className="flex items-start gap-3">
              {person.profileImage || PROFILE_PHOTOS[person.employeeId] ? (
                <img
                  src={resolveAssetUrl(person.profileImage || PROFILE_PHOTOS[person.employeeId])}
                  alt=""
                  className="h-16 w-16 rounded-2xl border border-[#f3d9d9] object-cover object-top"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#f3d9d9] bg-red-50 text-xl font-black text-[#e32028]">
                  {person.name?.[0] || "U"}
                </div>
              )}
              <div>
                <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Full Details</p>
                <h1 className="mt-1 text-xl font-black text-[#171717]">{person.name}</h1>
                <p className="mt-1 font-mono text-xs font-bold text-[#e32028]">{person.employeeId}</p>
                <p className="mt-1 text-xs font-semibold text-[#777]">{person.position || "--"}</p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2">
              {[
                ["Role", person.position || "--"],
                ["Type", adminTypeLabel(person.adminType)],
                ["Mobile", person.mobile || "--"],
                ["Email", person.email || "--"],
                ["Department", person.department || "--"],
                ["Joining", formatDate(person.joiningDate)],
                ["Salary", `Rs. ${formatMoney(person.salary)}`],
                ["BDE", person.bde || "--"],
                ["Status", person.status || "active"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-[#f7f7f7] p-3">
                  <p className="text-[0.62rem] font-black uppercase tracking-[0.12em] text-[#888]">{label}</p>
                  <p className="mt-1 break-words text-xs font-black text-[#171717]">{value}</p>
                </div>
              ))}
            </div>

            <div className="mt-3 rounded-2xl bg-[#f7f7f7] p-3">
              <p className="text-[0.62rem] font-black uppercase tracking-[0.12em] text-[#888]">Address</p>
              <p className="mt-1 text-xs font-bold leading-5 text-[#555]">{person.address || "--"}</p>
            </div>

            {canEditPerson && person.role !== "super_admin" ? (
              <button
                type="button"
                onClick={() => navigate(editPathFor(person))}
                className="mt-4 min-h-11 w-full rounded-xl bg-[#171717] px-4 text-sm font-black text-white transition hover:bg-[#333]"
              >
                Edit Full Details
              </button>
            ) : null}
          </aside>

          <section className="rounded-3xl border border-[#e8e8e8] bg-white p-5 shadow-sm">
            <div className="grid grid-cols-4 gap-2">
              {[
                ["Records", summary.total],
                ["Present", summary.present],
                ["Absent", summary.absent],
                ["Leave", summary.leave],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-[#ececec] p-3 text-center">
                  <p className="text-lg font-black text-[#171717]">{value}</p>
                  <p className="mt-0.5 text-[0.62rem] font-bold text-[#777]">{label}</p>
                </div>
              ))}
            </div>

            <div className="mt-5">
              <EmailVerificationSection
                userId={person.employeeId || person.userId}
                currentEmail={person.email}
              />
            </div>

            <div className="mt-5">
              <h2 className="text-sm font-black text-[#171717]">Attendance</h2>
              <div className="mt-3 space-y-2">
                {personAttendance.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-[#e8e8e8] px-4 py-8 text-center text-sm font-bold text-[#777]">
                    No attendance records found.
                  </p>
                ) : (
                  personAttendance.map((record) => (
                    <div key={record._id} className="rounded-2xl bg-[#f7f7f7] p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-black text-[#171717]">{record.date}</p>
                          <p className="mt-1 text-xs font-semibold text-[#777]">
                            In: {record.inTime ? new Date(record.inTime).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "--"}{" "}
                            Out: {record.outTime ? new Date(record.outTime).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "--"}
                          </p>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-[10px] font-black ${record.isLeave ? "bg-purple-100 text-purple-700" : record.isAbsent ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}>
                          {record.isLeave ? "Leave" : record.isAbsent ? "Absent" : "Present"}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
