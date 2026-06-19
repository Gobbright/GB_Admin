import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PROFILE_PHOTOS } from "../../../../components/Shared/Data/profilePhotos";
import { resolveAssetUrl } from "../../../../components/Shared/Data/assetUrl";
import { showErrorToast, showSuccessToast } from "../../../../components/Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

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

function accessLabel(person = {}) {
  if (person.role === "super_admin") return "Super Admin";
  if (person.adminType === "manager") return "Manager";
  if (person.adminType === "hr") return "HR";
  if (person.adminType === "administrative") return "Administrative";
  if (person.adminType === "admin") return "Admin";
  return "Employee";
}

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl border border-[#eeeeee] bg-white px-4 py-3">
      <p className="text-xl font-black text-[#171717]">{value}</p>
      <p className="mt-1 text-[0.68rem] font-black uppercase tracking-[0.12em] text-[#777]">{label}</p>
    </div>
  );
}

export default function AdminEmployeeListPage() {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedEmployees, setSelectedEmployees] = useState(new Set());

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

  const filteredEmployees = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return employees.filter((emp) => {
      const matchesSearch = !query
        || emp.name?.toLowerCase().includes(query)
        || emp.employeeId?.toLowerCase().includes(query)
        || emp.department?.toLowerCase().includes(query)
        || emp.position?.toLowerCase().includes(query)
        || emp.email?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all"
        || (statusFilter === "active" && emp.status !== "inactive")
        || (statusFilter === "inactive" && emp.status === "inactive");

      return matchesSearch && matchesStatus;
    });
  }, [employees, searchQuery, statusFilter]);

  const stats = useMemo(() => ({
    total: employees.length,
    active: employees.filter((emp) => emp.status !== "inactive").length,
    inactive: employees.filter((emp) => emp.status === "inactive").length,
  }), [employees]);

  const toggleSelectEmployee = (employeeId) => {
    setSelectedEmployees((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(employeeId)) {
        newSet.delete(employeeId);
      } else {
        newSet.add(employeeId);
      }
      return newSet;
    });
  };

  const toggleSelectAll = () => {
    if (selectedEmployees.size === filteredEmployees.length) {
      setSelectedEmployees(new Set());
    } else {
      setSelectedEmployees(new Set(filteredEmployees.map((e) => e.employeeId)));
    }
  };

  const handleBulkAction = async (action) => {
    if (selectedEmployees.size === 0) {
      showErrorToast("Please select at least one employee");
      return;
    }

    if (action === "deactivate") {
      try {
        const employeeIds = Array.from(selectedEmployees);
        const response = await fetch(`${API}/employees/bulk-update`, {
          method: "PATCH",
          headers: authHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({ employeeIds, status: "inactive" }),
        });

        if (response.ok) {
          showSuccessToast(`${selectedEmployees.size} employee(s) deactivated`);
          setSelectedEmployees(new Set());
          fetchEmployees();
        } else {
          showErrorToast("Failed to update employees");
        }
      } catch (error) {
        console.error("Error:", error);
        showErrorToast("Failed to perform bulk action");
      }
    }
  };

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
        {/* Header */}
        <header className="rounded-3xl border border-red-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Administration Department</p>
              <h1 className="mt-2 text-2xl font-black text-[#171717] sm:text-3xl">Employee List</h1>
              <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-[#666]">
                Manage and view all employees. Search, filter, and perform bulk actions from here.
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <Stat label="Total Employees" value={stats.total} />
            <Stat label="Active" value={stats.active} />
            <Stat label="Inactive" value={stats.inactive} />
          </div>
        </header>

        {/* Filters and Search */}
        <div className="rounded-3xl border border-[#e8e8e8] bg-white p-4 shadow-sm">
          <div className="grid gap-3 lg:grid-cols-[1fr_16rem_16rem]">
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
              <span className="mb-1.5 block text-xs font-black text-[#555]">Status</span>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#dddddd] px-3 text-sm font-semibold outline-none focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
              >
                <option value="all">All</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
            {selectedEmployees.size > 0 && (
              <div className="flex items-end gap-2">
                <button
                  onClick={() => handleBulkAction("deactivate")}
                  className="min-h-11 w-full rounded-xl bg-[#e32028] px-3 text-xs font-black text-white hover:bg-[#c91c22] transition-colors"
                >
                  Deactivate ({selectedEmployees.size})
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bulk Actions Header */}
        {filteredEmployees.length > 0 && (
          <div className="rounded-3xl border border-[#e8e8e8] bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={selectedEmployees.size === filteredEmployees.length && filteredEmployees.length > 0}
                onChange={toggleSelectAll}
                className="w-5 h-5 cursor-pointer"
              />
              <label className="text-sm font-semibold text-[#666]">
                {selectedEmployees.size === 0
                  ? `Select All (${filteredEmployees.length})`
                  : `${selectedEmployees.size} Selected`}
              </label>
            </div>
          </div>
        )}

        {/* Employee Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredEmployees.length > 0 ? (
            filteredEmployees.map((emp) => {
              const photo = resolveAssetUrl(emp.profileImage || PROFILE_PHOTOS[emp.employeeId]);
              const isSelected = selectedEmployees.has(emp.employeeId);
              return (
                <article
                  key={emp._id || emp.employeeId}
                  className={`rounded-2xl border transition cursor-pointer ${
                    isSelected
                      ? "border-[#e32028] bg-[#fdeceb] shadow-md"
                      : "border-[#eeeeee] bg-[#fbfbfb] hover:-translate-y-0.5 hover:border-red-100 hover:bg-white hover:shadow-md"
                  }`}
                >
                  <div className="p-4">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectEmployee(emp.employeeId)}
                        className="w-5 h-5 mt-1 cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => navigate(`/admin/person/${emp.employeeId}`, { state: { person: emp, type: "employees" } })}
                        className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-red-100 bg-white text-lg font-black text-[#e32028]"
                      >
                        {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : emp.name?.charAt(0)?.toUpperCase() || "?"}
                      </button>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-black text-[#171717]">{emp.name || "-"}</h3>
                        <p className="mt-1 font-mono text-xs font-black text-[#e32028]">{emp.employeeId || "-"}</p>
                        <p className="mt-1 truncate text-xs font-semibold text-[#666]">{emp.designation || emp.position || "-"}</p>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-[0.65rem] font-black ${
                        emp.status === "inactive"
                          ? "bg-red-100 text-red-700"
                          : "bg-green-100 text-green-700"
                      }`}>
                        {emp.status === "inactive" ? "Inactive" : "Active"}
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
                        onClick={() => navigate(`/admin/person/${emp.employeeId}`, { state: { person: emp, type: "employees" } })}
                        className="min-h-10 rounded-xl bg-[#fdeceb] px-3 text-xs font-black text-[#e32028]"
                      >
                        Full Details
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="col-span-full rounded-3xl border border-dashed border-[#dddddd] bg-white p-10 text-center">
              <p className="text-sm font-black text-[#777]">No employees found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
