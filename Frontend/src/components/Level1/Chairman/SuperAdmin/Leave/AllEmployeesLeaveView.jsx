import { useEffect, useState, useMemo } from "react";
import { showErrorToast, showSuccessToast } from "../../../../../Shared/UI/Toast";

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

function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function getDaysRemaining(toDate) {
  if (!toDate) return 0;
  const today = new Date();
  const endDate = new Date(toDate);
  const diff = endDate - today;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

const ROLE_CATEGORIES = {
  1: { label: "LEVEL 1 - CHAIRMAN", color: "bg-purple-50 border-purple-200" },
  2: { label: "LEVEL 2 - DIRECTORS / HR / ADMINISTRATION", color: "bg-blue-50 border-blue-200" },
  3: { label: "LEVEL 3 - DEPARTMENT HEADS", color: "bg-amber-50 border-amber-200" },
  4: { label: "LEVEL 4 - EMPLOYEES", color: "bg-green-50 border-green-200" },
};

const statusColors = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
};

export default function AllEmployeesLeaveView() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [approvingId, setApprovingId] = useState(null);

  useEffect(() => {
    fetchLeaves();
  }, []);

  async function fetchLeaves() {
    try {
      setLoading(true);
      const res = await fetch(`${API}/leaves`, { headers: authHeaders() });
      const data = await res.json();
      setLeaves(data.leaves || []);
    } catch (error) {
      console.error("Error loading leaves:", error);
      showErrorToast("Failed to load leave requests");
    } finally {
      setLoading(false);
    }
  }

  async function approveLeave(leaveId) {
    try {
      setApprovingId(leaveId);
      const res = await fetch(`${API}/leaves/${leaveId}/approve`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
      });
      const data = await res.json();
      if (data.success) {
        showSuccessToast("Leave approved");
        setLeaves(current =>
          current.map(l => l._id === leaveId ? { ...l, status: "approved" } : l)
        );
      } else {
        showErrorToast(data.message || "Failed to approve");
      }
    } catch (error) {
      console.error("Error approving leave:", error);
      showErrorToast("Error approving leave");
    } finally {
      setApprovingId(null);
    }
  }

  async function rejectLeave(leaveId) {
    try {
      setApprovingId(leaveId);
      const res = await fetch(`${API}/leaves/${leaveId}/reject`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
      });
      const data = await res.json();
      if (data.success) {
        showSuccessToast("Leave rejected");
        setLeaves(current =>
          current.map(l => l._id === leaveId ? { ...l, status: "rejected" } : l)
        );
      } else {
        showErrorToast(data.message || "Failed to reject");
      }
    } catch (error) {
      console.error("Error rejecting leave:", error);
      showErrorToast("Error rejecting leave");
    } finally {
      setApprovingId(null);
    }
  }

  const leavesByRole = useMemo(() => {
    const grouped = { 1: [], 2: [], 3: [], 4: [] };
    leaves.forEach(leave => {
      const role = leave.employeeRole || 4;
      if (grouped[role]) grouped[role].push(leave);
    });
    return grouped;
  }, [leaves]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-100">
        <p className="font-semibold text-gray-700">Loading...</p>
      </div>
    );
  }

  const LeaveCard = ({ leave }) => {
    const daysRemaining = getDaysRemaining(leave.toDate);
    const isExpired = daysRemaining < 0;

    return (
      <div className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-gray-900">{leave.employeeName}</h3>
            <p className="text-sm text-gray-700 mt-2">
              📅 {formatDate(leave.fromDate)} to {formatDate(leave.toDate)}
            </p>
            {isExpired && (
              <p className="text-xs text-red-600 font-semibold mt-2">
                ⚠️ Expiry date passed
              </p>
            )}
            {daysRemaining > 0 && (
              <p className="text-xs text-orange-600 mt-1">
                ⏰ {daysRemaining} days remaining
              </p>
            )}
          </div>
        </div>

        {/* Status & Days */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusColors[leave.status] || "bg-gray-100 text-gray-800"}`}>
            {leave.status}
          </span>
          <span className="text-xs font-semibold text-gray-600">
            {leave.totalDays} days
          </span>
        </div>

        {/* Actions */}
        {leave.status === "pending" && (
          <div className="mt-3 flex gap-2 justify-end">
            <button
              onClick={() => rejectLeave(leave._id)}
              disabled={approvingId === leave._id}
              className="px-3 py-1.5 text-xs font-bold bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition disabled:opacity-50"
            >
              {approvingId === leave._id ? "..." : "Reject"}
            </button>
            <button
              onClick={() => approveLeave(leave._id)}
              disabled={approvingId === leave._id}
              className="px-3 py-1.5 text-xs font-bold bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition disabled:opacity-50"
            >
              {approvingId === leave._id ? "..." : "Approve"}
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-100 pb-20 md:pb-6">
      <div className="space-y-6 p-3 md:p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">All Employees Leave Requests</h1>
          <p className="text-sm md:text-base mt-1 md:mt-2 text-gray-600">Manage leave requests by employee role</p>
        </div>

        {/* Role-wise sections */}
        {[1, 2, 3, 4].map(role => {
          const roleLeaves = leavesByRole[role] || [];
          if (roleLeaves.length === 0) return null;

          return (
            <section key={role} className={`border rounded-lg p-4 md:p-6 space-y-3 ${ROLE_CATEGORIES[role].color}`}>
              <div className="flex items-center justify-between">
                <h2 className="text-lg md:text-xl font-bold text-gray-900">
                  {ROLE_CATEGORIES[role].label}
                </h2>
                <span className="bg-white px-3 py-1 rounded-full text-xs font-bold text-gray-700">
                  {roleLeaves.length} request{roleLeaves.length !== 1 ? 's' : ''}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {roleLeaves.map(leave => (
                  <LeaveCard key={leave._id} leave={leave} />
                ))}
              </div>
            </section>
          );
        })}

        {/* No leaves */}
        {leaves.length === 0 && (
          <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
            <p className="text-gray-500 font-semibold">No leave requests found</p>
          </div>
        )}
      </div>
    </div>
  );
}
