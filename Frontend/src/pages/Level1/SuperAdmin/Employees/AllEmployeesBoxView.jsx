import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PROFILE_PHOTOS } from "../../../../components/Shared/Data/profilePhotos";
import { resolveAssetUrl } from "../../../../components/Shared/Data/assetUrl";
import { showErrorToast } from "../../../../components/Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

const ROLE_INFO = {
  1: { label: "Level 1", title: "Chairman / Super Admin", tone: "bg-[#171717] text-white" },
  2: { label: "Level 2", title: "Directors, HR & Admin", tone: "bg-[#fdeceb] text-[#e32028]" },
  3: { label: "Level 3", title: "Department Heads", tone: "bg-amber-50 text-amber-700" },
  4: { label: "Level 4", title: "Employees", tone: "bg-emerald-50 text-emerald-700" },
};

function authHeaders(extra = {}) {
  let user = {};
  try {
    user = JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    user = {};
  }
  return {
    ...extra,
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-role": sessionStorage.getItem("gb_role") || "",
    "x-admin-type": user.adminType || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

function categoryFor(person = {}) {
  if (person.role === "super_admin") return 1;
  if (person.role === "admin" && ["admin", "hr", "administrative"].includes(person.adminType || "")) return 2;
  if (person.role === "admin") return 3;
  return person.category || 4;
}

function accessLabel(person = {}) {
  if (person.role === "super_admin") return "Super Admin";
  if (person.adminType === "manager") return "Manager";
  if (person.adminType === "hr") return "HR";
  if (person.adminType === "administrative") return "Administrative";
  if (person.adminType === "admin") return "Admin";
  return "Employee";
}

function editPathFor(person = {}) {
  const isManager = person.role === "admin" && person.adminType === "manager";
  return isManager
    ? `/super-admin/workspace/admins/edit-manager/${person.employeeId}`
    : `/super-admin/workspace/employees/edit-employee/${person.employeeId}`;
}

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl border border-[#eeeeee] bg-white px-4 py-3">
      <p className="text-xl font-black text-[#171717]">{value}</p>
      <p className="mt-1 text-[0.68rem] font-black uppercase tracking-[0.12em] text-[#777]">{label}</p>
    </div>
  );
}

export default function AllEmployeesBoxView() {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRole, setSelectedRole] = useState("all");
  const [activeUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });
  const canEditPeople = activeUser.role === "super_admin";

  useEffect(() => {
    fetchEmployees();
  }, []);

  async function fetchEmployees() {
    try {
      setLoading(true);
      const res = await fetch(`${API}/employees/users/all`, { headers: authHeaders() });
      const data = await res.json();
      setEmployees(data.users || []);
    } catch (error) {
      console.error("Error loading employees:", error);
      showErrorToast("Failed to load employees");
    } finally {
      setLoading(false);
    }
  }

  const employeesByRole = useMemo(() => {
    const grouped = { 1: [], 2: [], 3: [], 4: [] };
    const query = searchQuery.trim().toLowerCase();
    employees.forEach((emp) => {
      const role = categoryFor(emp);
      if (!grouped[role] || (selectedRole !== "all" && selectedRole !== String(role))) return;
      const matchesSearch = !query
        || emp.name?.toLowerCase().includes(query)
        || emp.employeeId?.toLowerCase().includes(query)
        || emp.department?.toLowerCase().includes(query)
        || emp.position?.toLowerCase().includes(query)
        || emp.email?.toLowerCase().includes(query);
      if (matchesSearch) grouped[role].push(emp);
    });
    return grouped;
  }, [employees, searchQuery, selectedRole]);

  const stats = useMemo(() => ({
    total: employees.length,
    active: employees.filter((emp) => emp.status !== "inactive").length,
    admins: employees.filter((emp) => emp.role === "admin" || emp.role === "super_admin").length,
    employees: employees.filter((emp) => emp.role === "employee").length,
  }), [employees]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#f7f7f7]">
        <div className="rounded-2xl border border-red-100 bg-white px-5 py-4 shadow-sm">
          <p className="text-sm font-black text-[#171717]">Loading employees...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f7f7] pb-24 md:pb-8">
      <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
        <header className="rounded-3xl border border-red-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Super Admin Employees</p>
              <h1 className="mt-2 text-2xl font-black text-[#171717] sm:text-3xl">All Employees By Role</h1>
              <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-[#666]">
                View full employee details, open profiles, and edit records from one role-wise control page.
              </p>
            </div>
            {canEditPeople ? (
              <button
                type="button"
                onClick={() => navigate("/super-admin/workspace/employees/add-employee")}
                className="min-h-11 rounded-xl bg-[#e32028] px-5 text-sm font-black text-white shadow-sm transition hover:bg-[#c91c22]"
              >
                Add Employee
              </button>
            ) : null}
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Total Users" value={stats.total} />
            <Stat label="Active" value={stats.active} />
            <Stat label="Admin Access" value={stats.admins} />
            <Stat label="Employees" value={stats.employees} />
          </div>
        </header>

        <div className="rounded-3xl border border-[#e8e8e8] bg-white p-4 shadow-sm">
          <div className="grid gap-3 lg:grid-cols-[1fr_16rem]">
            <label className="block">
              <span className="mb-1.5 block text-xs font-black text-[#555]">Search</span>
              <input
                type="text"
                placeholder="Search name, ID, department, email..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#dddddd] px-3 text-sm font-semibold outline-none focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-black text-[#555]">Role Level</span>
              <select
                value={selectedRole}
                onChange={(event) => setSelectedRole(event.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#dddddd] px-3 text-sm font-semibold outline-none focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
              >
                <option value="all">All Levels</option>
                <option value="1">Level 1 - Chairman</option>
                <option value="2">Level 2 - Directors / HR / Admin</option>
                <option value="3">Level 3 - Department Heads</option>
                <option value="4">Level 4 - Employees</option>
              </select>
            </label>
          </div>
        </div>

        {[1, 2, 3, 4].map((role) => {
          const roleEmployees = employeesByRole[role] || [];
          if (!roleEmployees.length) return null;
          const roleInfo = ROLE_INFO[role];
          return (
            <section key={role} className="rounded-3xl border border-[#e8e8e8] bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className={`inline-flex rounded-full px-3 py-1 text-[0.68rem] font-black uppercase tracking-[0.12em] ${roleInfo.tone}`}>
                    {roleInfo.label}
                  </span>
                  <h2 className="mt-2 text-lg font-black text-[#171717] sm:text-xl">{roleInfo.title}</h2>
                </div>
                <span className="w-fit rounded-full border border-red-100 bg-[#fdeceb] px-3 py-1 text-sm font-black text-[#e32028]">
                  {roleEmployees.length}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {roleEmployees.map((emp) => {
                  const photo = resolveAssetUrl(emp.profileImage || PROFILE_PHOTOS[emp.employeeId]);
                  return (
                    <article key={emp._id || emp.employeeId} className="rounded-2xl border border-[#eeeeee] bg-[#fbfbfb] p-4 transition hover:-translate-y-0.5 hover:border-red-100 hover:bg-white hover:shadow-md">
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => navigate(`/super-admin/person/${emp.employeeId}`, { state: { person: emp, type: "employees" } })}
                          className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-red-100 bg-white text-lg font-black text-[#e32028]"
                          aria-label={`View ${emp.name || emp.employeeId}`}
                        >
                          {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : emp.name?.charAt(0)?.toUpperCase() || "?"}
                        </button>
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-sm font-black text-[#171717]">{emp.name || "-"}</h3>
                          <p className="mt-1 font-mono text-xs font-black text-[#e32028]">{emp.employeeId || "-"}</p>
                          <p className="mt-1 truncate text-xs font-semibold text-[#666]">{emp.designation || emp.position || "-"}</p>
                        </div>
                        <span className="rounded-full bg-white px-2.5 py-1 text-[0.65rem] font-black text-[#555] ring-1 ring-[#eeeeee]">
                          {accessLabel(emp)}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <div className="rounded-xl bg-white p-3">
                          <p className="text-[0.62rem] font-black uppercase tracking-[0.1em] text-[#888]">Department</p>
                          <p className="mt-1 truncate text-xs font-black text-[#171717]">{emp.department || emp.team || "--"}</p>
                        </div>
                        <div className="rounded-xl bg-white p-3">
                          <p className="text-[0.62rem] font-black uppercase tracking-[0.1em] text-[#888]">Contact</p>
                          <p className="mt-1 truncate text-xs font-black text-[#171717]">{emp.mobile || emp.phone || "--"}</p>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-white p-3">
                        <p className="min-w-0 flex-1 truncate text-xs font-semibold text-[#777]">{emp.email || "No email"}</p>
                        <span className={`shrink-0 rounded-full px-2 py-1 text-[0.6rem] font-black whitespace-nowrap ${emp.emailVerified ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>
                          {emp.emailVerified ? "Verified" : "Pending"}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => navigate(`/super-admin/person/${emp.employeeId}`, { state: { person: emp, type: "employees" } })}
                          className="min-h-10 rounded-xl bg-[#fdeceb] px-3 text-xs font-black text-[#e32028]"
                        >
                          Full Details
                        </button>
                        {canEditPeople && emp.role !== "super_admin" ? (
                          <button
                            type="button"
                            onClick={() => navigate(editPathFor(emp))}
                            className="min-h-10 rounded-xl bg-[#171717] px-3 text-xs font-black text-white"
                          >
                            Edit
                          </button>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}

        {Object.values(employeesByRole).every((group) => group.length === 0) ? (
          <div className="rounded-3xl border border-dashed border-[#dddddd] bg-white p-10 text-center">
            <p className="text-sm font-black text-[#777]">No employees found</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
