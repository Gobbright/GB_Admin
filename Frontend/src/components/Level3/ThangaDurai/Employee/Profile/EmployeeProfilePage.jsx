import { useEffect, useState } from "react";
import { PROFILE_PHOTOS } from "../../../../Shared/Data/profilePhotos";
import { resolveAssetUrl } from "../../../../Shared/Data/assetUrl";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" }) : "Not provided";
}

export default function EmployeeProfilePage() {
  const [user] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });
  const employeeId = user.employeeId || user.userId;
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!employeeId) return;
    const controller = new AbortController();
    fetch(`${API}/employees/${employeeId}`, { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => setEmployee(data.employee || null))
      .catch(() => setEmployee(null))
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [employeeId]);

  const details = employee ? [
    ["Employee ID", employee.employeeId],
    ["Full Name", employee.name],
    ["Position", employee.position],
    ["Designation", employee.designation || employee.position],
    ["Department", employee.department || "Not provided"],
    ["Joining Date", formatDate(employee.joiningDate)],
    ["Mobile Number", employee.mobile || "Not provided"],
    ["Email Address", employee.email || "Not provided"],
    ["Address", employee.address || "Not provided"],
    ["Role", employee.role],
    ["Account Status", employee.status],
  ] : [];
  const photo = resolveAssetUrl(user.profileImage || employee?.profileImage || PROFILE_PHOTOS[employeeId]);

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6">
      <header className="mb-5">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">My Account</p>
          <h1 className="mt-1 text-2xl font-black text-[#171717] sm:text-3xl">Full Profile Details</h1>
        </div>
      </header>

      {loading ? <p className="py-16 text-center font-bold text-[#777]">Loading profile...</p> : null}
      {!loading && !employee ? <p className="rounded-2xl bg-red-50 p-5 text-center font-bold text-red-600">Profile data not found.</p> : null}

      {employee ? (
        <>
          <section className="flex flex-col items-center gap-4 rounded-3xl border border-[#e8e8e8] bg-white p-5 shadow-sm sm:flex-row">
            <span className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-3xl bg-red-50 text-2xl font-black text-[#e32028]">
              {photo ? <img src={photo} alt={`${employee.name} profile`} className="h-full w-full object-cover" /> : employee.name?.[0]}
            </span>
            <div className="text-center sm:text-left">
              <h2 className="text-2xl font-black text-[#171717]">{employee.name}</h2>
              <p className="mt-1 text-sm font-bold text-[#666]">{employee.position}</p>
              <span className="mt-3 inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-black capitalize text-emerald-700">{employee.status}</span>
            </div>
          </section>

          <section className="mt-4 grid gap-3 sm:grid-cols-2">
            {details.map(([label, value]) => (
              <article key={label} className="rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm">
                <p className="text-[0.65rem] font-black uppercase tracking-[0.12em] text-[#999]">{label}</p>
                <p className="mt-1.5 break-words text-sm font-black capitalize text-[#222]">{value}</p>
              </article>
            ))}
          </section>
        </>
      ) : null}
    </div>
  );
}
