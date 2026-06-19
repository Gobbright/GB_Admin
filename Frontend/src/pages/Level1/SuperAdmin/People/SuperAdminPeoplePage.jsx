import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PROFILE_PHOTOS } from "../../../../components/Shared/Data/profilePhotos";
import { resolveAssetUrl } from "../../../../components/Shared/Data/assetUrl";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

async function readResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    throw new Error(data.message || `Request failed (${response.status}).`);
  }
  return data;
}

function categoryFor(person) {
  if (person.role === "super_admin") return 1;
  if (person.role === "admin" && ["admin", "hr", "administrative"].includes(person.adminType || "")) return 2;
  if (person.role === "admin") return 3;
  return 4;
}

function adminTypeLabel(value) {
  if (value === "manager") return "Manager";
  if (value === "hr") return "HR";
  if (value === "admin") return "Admin";
  if (value === "administrative") return "Administrative";
  return "Employee";
}

function isManager(person) {
  const text = `${person.adminType || ""} ${person.position || ""}`.toLowerCase();
  return person.role === "admin" && (text.includes("manager") || text.includes("managing"));
}

export default function SuperAdminPeoplePage({ type = "employees", basePath = "/super-admin/workspace" }) {
  const navigate = useNavigate();
  const isAdmins = type === "admins";
  const isAllUsers = type === "all";
  const [activeUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });
  const canManagePeople = activeUser.role === "super_admin"
    || (activeUser.role === "admin" && ["admin", "hr", "administrative"].includes(activeUser.adminType || ""));
  const needsApproval = activeUser.role === "admin"
    && ["hr", "administrative"].includes(activeUser.adminType || "");
  const [people, setPeople] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API}/employees/users/all`, { signal: controller.signal })
      .then(readResponse)
      .then((peopleData) => setPeople(peopleData.users || []))
      .catch((error) => {
        if (error.name !== "AbortError") {
          setMessage(error.message || "Unable to load details.");
        }
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [isAdmins, isAllUsers]);

  async function deletePerson(person) {
    if (person.role === "super_admin") return;
    if (!canManagePeople) return;
    const ok = window.confirm(needsApproval
      ? `Send delete request for ${person.name} to Super Admin?`
      : `Delete ${person.name}?`);
    if (!ok) return;
    setMessage("");
    try {
      const response = await fetch(`${API}/employees/${person.employeeId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
        },
        body: JSON.stringify({
          requestApproval: needsApproval,
          actorId: activeUser.employeeId || activeUser.userId || "",
          actorRole: activeUser.role || "",
          actorAdminType: activeUser.adminType || "",
        }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Delete failed.");
      if (data.pendingApproval) {
        setMessage(`Delete request for ${person.name} sent to Super Admin.`);
        setTimeout(() => navigate(`${basePath}/hr-administrative-approval`), 700);
        return;
      }
      setPeople((current) => current.filter((item) => item.employeeId !== person.employeeId));
      setMessage(`${person.name} deleted successfully.`);
    } catch (error) {
      setMessage(error.message || "Delete failed.");
    }
  }

  const visiblePeople = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return people
      .filter((person) => {
        if (isAdmins) return isManager(person);
        if (isAllUsers) return true;
        return person.role !== "super_admin"
          && person.status !== "inactive"
          && !isManager(person);
      })
      .filter((person) => (
        !normalizedQuery
        || person.name?.toLowerCase().includes(normalizedQuery)
        || person.employeeId?.toLowerCase().includes(normalizedQuery)
        || person.position?.toLowerCase().includes(normalizedQuery)
        || person.adminType?.toLowerCase().includes(normalizedQuery)
        || person.email?.toLowerCase().includes(normalizedQuery)
      ));
  }, [isAdmins, isAllUsers, people, query]);

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Super Admin Access</p>
          <h1 className="mt-1 text-2xl font-black text-[#171717] sm:text-3xl">
            {isAllUsers ? "All Users" : isAdmins ? "Manager Details" : "All Employee Details"}
          </h1>
          <p className="mt-1 text-sm font-medium text-[#777]">
            {isAllUsers ? "All active login users." : isAdmins ? "Manager add, edit and full detail access." : "All 9 staff members with employee, manager and admin access status."}
          </p>
        </div>
        {!isAllUsers && canManagePeople ? (
          <button
            type="button"
            onClick={() => navigate(isAdmins ? `${basePath}/admins/add-manager` : `${basePath}/employees/add-employee`)}
            className="min-h-11 rounded-xl bg-[#e32028] px-4 text-sm font-black text-white shadow-sm"
          >
            {isAdmins ? "Add Manager" : "Add Employee"}
          </button>
        ) : null}
      </header>

      <section className="mb-5 rounded-3xl border border-[#e8e8e8] bg-white p-4 shadow-sm">
        <label className="mb-1.5 block text-xs font-black text-[#555]">Search Name / ID / Role / Email</label>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={isAllUsers ? "Search user name, ID, role, email..." : isAdmins ? "Search manager..." : "Search employee name, ID, role, email..."}
          className="min-h-11 w-full rounded-xl border border-[#dddddd] px-3 text-sm font-semibold outline-none focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
        />
      </section>

      {message ? <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">{message}</p> : null}

      {loading ? (
        <p className="py-16 text-center text-sm font-bold text-[#777]">Loading details...</p>
      ) : (
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visiblePeople.map((person) => {
            const photo = resolveAssetUrl(person.profileImage || PROFILE_PHOTOS[person.employeeId]);
            return (
              <article
                key={person.employeeId}
                className="rounded-3xl border border-[#e8e8e8] bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (person.role !== "super_admin") {
                      navigate(`/super-admin/person/${person.employeeId}`, { state: { person, type: isAdmins ? "admins" : "employees" } });
                    }
                  }}
                  className="block w-full text-left"
                >
                <span className="flex items-start gap-3">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-red-50 text-lg font-black text-[#e32028]">
                    {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : person.name?.[0] || "U"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-black text-[#171717]">{person.name}</span>
                    <span className="mt-1 block text-xs font-bold text-[#e32028]">{person.employeeId}</span>
                    <span className="mt-1 block truncate text-xs font-semibold text-[#777]">{person.position || "--"}</span>
                  </span>
                </span>
                <span className="mt-3 block text-xs font-semibold text-[#666]">
                  <span className="font-black text-[#171717]">{person.email || "--"}</span>
                </span>
                <span className="mt-4 flex flex-wrap gap-2">
                  <span className="rounded-full bg-[#171717] px-2.5 py-1 text-[0.65rem] font-black text-white">
                    Category {categoryFor(person)}
                  </span>
                  <span className="rounded-full bg-red-50 px-2.5 py-1 text-[0.65rem] font-black text-[#e32028]">
                    {person.role === "super_admin" ? "Super Admin" : person.role === "admin" ? adminTypeLabel(person.adminType) : "Employee"}
                  </span>
                  {person.emailVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-[0.65rem] font-black text-green-700">
                      <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Verified
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[0.65rem] font-black text-amber-700">
                      Pending
                    </span>
                  )}
                </span>
                </button>
                <span className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/super-admin/person/${person.employeeId}`, { state: { person, type: isAdmins ? "admins" : "employees" } })}
                    className="rounded-xl bg-[#fdeceb] px-3 py-2 text-[10px] font-black text-[#e32028]"
                  >
                    View Full Details
                  </button>
                  {canManagePeople && person.role !== "super_admin" ? (
                    <button
                      type="button"
                      onClick={() => navigate(isAdmins ? `${basePath}/admins/edit-manager/${person.employeeId}` : `${basePath}/employees/edit-employee/${person.employeeId}`)}
                      className="rounded-xl bg-[#171717] px-3 py-2 text-[10px] font-black text-white"
                    >
                      Edit
                    </button>
                  ) : null}
                  {canManagePeople && person.role !== "super_admin" ? (
                    <button
                      type="button"
                      onClick={() => deletePerson(person)}
                      className="rounded-xl border border-red-100 bg-white px-3 py-2 text-[10px] font-black text-red-600"
                    >
                      Delete
                    </button>
                  ) : null}
                </span>
              </article>
            );
          })}
          {visiblePeople.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#e8e8e8] bg-white px-4 py-10 text-center text-sm font-bold text-[#777]">
              No details found.
            </p>
          ) : null}
        </section>
      )}
    </div>
  );
}
