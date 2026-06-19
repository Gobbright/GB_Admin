import { useEffect, useMemo, useState } from "react";
import { PROFILE_PHOTOS } from "../../../../../components/Shared/Data/profilePhotos";
import { resolveAssetUrl } from "../../../../../components/Shared/Data/assetUrl";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

function canSeeAll(user) {
  return user.role === "super_admin" || ["admin", "hr", "administrative"].includes(user.adminType || "");
}

function isSalesManager(user = {}) {
  const text = `${user.employeeId || user.userId || ""} ${user.position || ""} ${user.department || ""} ${user.team || ""}`.toLowerCase();
  return user.adminType === "manager" && (text.includes("sales001") || text.includes("sales manager") || text.includes("sales team"));
}

function managerDepartment(user = {}) {
  if (String(user.department || "").trim()) return String(user.department).trim();
  const identity = `${user.employeeId || user.userId || ""} ${user.name || ""} ${user.position || ""} ${user.team || ""}`.toLowerCase();
  if (identity.includes("dm001") || (identity.includes("digital") && identity.includes("market"))) return "Digital Marketing Team";
  if (identity.includes("it001") || /(^|\s)it(\s|$)/.test(identity) || identity.includes("information technology")) return "IT Team";
  if (identity.includes("cre001") || identity.includes("creative")) return "Creative Team";
  if (identity.includes("sales001") || identity.includes("sales")) return "Sales Team";
  if (identity.includes("crm001") || identity.includes("crm")) return "CRM Team";
  return "";
}

function roleLabel(person) {
  if (person.adminType === "manager") return "Manager";
  if (person.adminType === "hr") return "HR";
  if (person.adminType === "admin") return "Admin";
  return "Employee";
}

export default function DepartmentEmployeesPage({ managersOnly = false }) {
  const [user] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });
  const [people, setPeople] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const viewerId = user.employeeId || user.userId || "";
    const params = new URLSearchParams();
    if (viewerId) params.set("viewerId", viewerId);
    fetch(`${API}/employees/users/all?${params}`, { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => setPeople(data.users || []))
      .catch(() => setPeople([]))
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [user.employeeId, user.userId]);

  const visiblePeople = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const department = managerDepartment(user);
    return people
      .filter((person) => person.status !== "inactive" && person.role !== "super_admin")
      .filter((person) => {
        if (managersOnly) return person.adminType === "manager";
        if (canSeeAll(user)) return !["admin", "administrative"].includes(person.adminType || "");
        if (isSalesManager(user)) return ["GB2026001", "GB2026002"].includes(person.employeeId) || person.department === "Sales Team";
        return person.role === "employee" && (
          !department
          || person.department === department
          || person.team === department
          || person.reportsTo === (user.employeeId || user.userId)
        );
      })
      .filter((person) => (
        !normalizedQuery
        || person.name?.toLowerCase().includes(normalizedQuery)
        || person.employeeId?.toLowerCase().includes(normalizedQuery)
        || person.department?.toLowerCase().includes(normalizedQuery)
      ));
  }, [managersOnly, people, query, user]);

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <header className="mb-5">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">People</p>
        <h1 className="mt-1 text-2xl font-black text-[#171717] sm:text-3xl">
          {managersOnly ? "Manager Details" : canSeeAll(user) ? "All Employee List" : `${managerDepartment(user) || "Department"} Employees`}
        </h1>
        <p className="mt-1 text-sm font-medium text-[#777]">
          {managersOnly ? "Active managers and their departments." : "Responsive employee list with role and department details."}
        </p>
      </header>

      <section className="mb-5 rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search name, ID or department"
          className="min-h-11 w-full rounded-xl border border-[#dddddd] px-3 text-sm font-semibold outline-none focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
        />
      </section>

      {loading ? (
        <p className="py-16 text-center text-sm font-bold text-[#777]">Loading employees...</p>
      ) : (
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visiblePeople.map((person) => {
            const photo = resolveAssetUrl(person.profileImage || PROFILE_PHOTOS[person.employeeId]);
            return (
              <article key={person.employeeId} className="rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm">
                <div className="flex items-start gap-3">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-red-50 text-lg font-black text-[#e32028]">
                    {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : person.name?.[0] || "U"}
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-black text-[#171717]">{person.name}</h2>
                    <p className="mt-1 font-mono text-xs font-bold text-[#e32028]">{person.employeeId}</p>
                    <p className="mt-1 truncate text-xs font-semibold text-[#777]">{person.position || "--"}</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="rounded-full bg-[#171717] px-2.5 py-1 text-[0.65rem] font-black text-white">{roleLabel(person)}</span>
                  <span className="rounded-full bg-red-50 px-2.5 py-1 text-[0.65rem] font-black text-[#e32028]">{person.department || "No Department"}</span>
                </div>
              </article>
            );
          })}
          {visiblePeople.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#e8e8e8] bg-white px-4 py-10 text-center text-sm font-bold text-[#777]">
              No employees found.
            </p>
          ) : null}
        </section>
      )}
    </div>
  );
}
