import { useEffect, useState, useMemo } from "react";
import { showErrorToast } from "../../../../../Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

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

const ROLE_INFO = {
  1: { label: "LEVEL 1 - CHAIRMAN", color: "bg-purple-50 border-purple-200", icon: "👑" },
  2: { label: "LEVEL 2 - DIRECTORS/HR/ADMIN", color: "bg-blue-50 border-blue-200", icon: "👔" },
  3: { label: "LEVEL 3 - DEPARTMENT HEADS", color: "bg-amber-50 border-amber-200", icon: "👨‍💼" },
  4: { label: "LEVEL 4 - EMPLOYEES", color: "bg-green-50 border-green-200", icon: "👤" },
};

export default function AllEmployeesBoxView() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRole, setSelectedRole] = useState("all");

  useEffect(() => {
    fetchEmployees();
  }, []);

  async function fetchEmployees() {
    try {
      setLoading(true);
      const res = await fetch(`${API}/employees`, { headers: authHeaders() });
      const data = await res.json();
      setEmployees(data.employees || []);
    } catch (error) {
      console.error("Error loading employees:", error);
      showErrorToast("Failed to load employees");
    } finally {
      setLoading(false);
    }
  }

  const employeesByRole = useMemo(() => {
    const grouped = { 1: [], 2: [], 3: [], 4: [] };
    employees.forEach(emp => {
      const role = emp.category || 4;
      if (grouped[role]) {
        if (selectedRole === "all" || selectedRole === String(role)) {
          const matchesSearch = !searchQuery.trim() ||
            emp.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            emp.employeeId?.toLowerCase().includes(searchQuery.toLowerCase());
          if (matchesSearch) {
            grouped[role].push(emp);
          }
        }
      }
    });
    return grouped;
  }, [employees, searchQuery, selectedRole]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-100">
        <p className="font-semibold text-gray-700">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 pb-20 md:pb-6">
      <div className="space-y-4 md:space-y-6 p-3 md:p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">All Employees</h1>
          <p className="text-sm md:text-base mt-1 md:mt-2 text-gray-600">View employees organized by role level</p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-gray-200 p-3 md:p-4 space-y-3 md:space-y-0 md:flex md:gap-3">
          <input
            type="text"
            placeholder="Search by name or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
          />
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
          >
            <option value="all">All Roles</option>
            <option value="1">Level 1 - Chairman</option>
            <option value="2">Level 2 - Directors/HR</option>
            <option value="3">Level 3 - Department Heads</option>
            <option value="4">Level 4 - Employees</option>
          </select>
        </div>

        {/* Employee Boxes by Role */}
        {[1, 2, 3, 4].map(role => {
          const roleEmployees = employeesByRole[role] || [];
          if (roleEmployees.length === 0) return null;

          const roleInfo = ROLE_INFO[role];
          return (
            <section key={role} className={`border-2 rounded-lg p-4 md:p-6 space-y-4 ${roleInfo.color}`}>
              <div className="flex items-center justify-between">
                <h2 className="text-lg md:text-xl font-bold text-gray-900">
                  {roleInfo.icon} {roleInfo.label}
                </h2>
                <span className="bg-white px-3 py-1 rounded-full text-sm font-bold text-gray-700 border border-gray-200">
                  {roleEmployees.length}
                </span>
              </div>

              {/* Employee Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {roleEmployees.map(emp => (
                  <div key={emp._id || emp.employeeId} className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
                    <div className="text-center">
                      <div className="w-12 h-12 mx-auto rounded-full bg-gray-300 flex items-center justify-center text-xl font-bold text-white mb-2">
                        {emp.name?.charAt(0)?.toUpperCase() || "?"}
                      </div>
                      <h3 className="font-bold text-gray-900 text-sm truncate">{emp.name || "-"}</h3>
                      <p className="text-xs text-gray-600 mt-1">{emp.employeeId || "-"}</p>
                      <p className="text-xs text-gray-500 mt-2">{emp.designation || emp.position || "-"}</p>
                      {emp.department && (
                        <p className="text-xs text-gray-500 mt-1">📍 {emp.department}</p>
                      )}
                      {emp.email && (
                        <p className="text-xs text-blue-600 mt-2 truncate">📧 {emp.email}</p>
                      )}
                      {emp.phone && (
                        <p className="text-xs text-green-600 mt-1">📱 {emp.phone}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}

        {/* No employees */}
        {Object.values(employeesByRole).every(arr => arr.length === 0) && (
          <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
            <p className="text-gray-500 font-semibold">No employees found</p>
          </div>
        )}
      </div>
    </div>
  );
}
