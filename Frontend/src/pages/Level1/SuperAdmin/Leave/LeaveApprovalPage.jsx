import { useEffect, useState, useMemo } from "react";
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

const statusColors = {
  pending: "bg-yellow-100 text-yellow-800",
  manager_approved: "bg-blue-100 text-blue-800",
  hr_approved: "bg-indigo-100 text-indigo-800",
  admin_approved: "bg-purple-100 text-purple-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
};

const ROLE_NAMES = {
  1: "Chairman",
  2: "Director/HR/Admin",
  3: "Department Head",
  4: "Employee",
};

export default function LeaveApprovalPage() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("manager_approved");
  const [approvingId, setApprovingId] = useState(null);
  const [selectedLeave, setSelectedLeave] = useState(null);

  useEffect(() => {
    fetchLeaves();
  }, []);

  async function fetchLeaves() {
    try {
      setLoading(true);
      // Fetch both hr_approved and admin_approved leaves for super admin final review
      const res = await fetch(`${API}/resources/leaves`, { headers: authHeaders() });
      const data = await res.json();
      const records = data.records || [];
      // Filter to show only leaves that need super admin approval or are already handled
      const filtered = records.filter(l =>
        l.status === "hr_approved" ||
        l.status === "admin_approved" ||
        l.status === "approved" ||
        l.status === "rejected" ||
        (l.status === "manager_approved" && l.requesterRole === "admin")
      );
      setLeaves(filtered);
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
      const res = await fetch(`${API}/resources/leaves/${leaveId}`, {
        method: "PUT",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ status: "approved", reviewNote: "" }),
      });
      const data = await res.json();
      if (data.success) {
        showSuccessToast("Leave approved! Email sent to employee.");
        setLeaves(current =>
          current.map(l => l._id === leaveId ? data.record : l)
        );
        setSelectedLeave(null);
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
      const res = await fetch(`${API}/resources/leaves/${leaveId}`, {
        method: "PUT",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ status: "rejected", reviewNote: "Rejected by Super Admin" }),
      });
      const data = await res.json();
      if (data.success) {
        showSuccessToast("Leave rejected! Email sent to employee.");
        setLeaves(current =>
          current.map(l => l._id === leaveId ? data.record : l)
        );
        setSelectedLeave(null);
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

  const filteredLeaves = useMemo(() => {
    return leaves.filter(l => filterStatus === "all" || l.status === filterStatus);
  }, [leaves, filterStatus]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-100">
        <p className="font-semibold text-gray-700">Loading...</p>
      </div>
    );
  }

  const LeaveDetailModal = ({ leave, onClose }) => {
    if (!leave) return null;

    const daysRemaining = getDaysRemaining(leave.toDate);
    const isExpired = daysRemaining < 0;

    return (
      <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
        <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full my-8">
          {/* Header */}
          <div className="border-b border-gray-200 px-6 py-4 flex items-center justify-between bg-blue-50">
            <h2 className="text-xl font-bold text-gray-900">Leave Request Details</h2>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-2xl">×</button>
          </div>

          {/* Body */}
          <div className="px-6 py-4 space-y-4">
            {/* Employee Info */}
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <h3 className="text-sm font-bold text-gray-700 uppercase mb-3">Employee Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-600">Name</p>
                  <p className="text-sm font-semibold text-gray-900">{leave.employeeName}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Role</p>
                  <p className="text-sm font-semibold text-gray-900">{ROLE_NAMES[leave.employeeRole] || "Employee"}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Department</p>
                  <p className="text-sm font-semibold text-gray-900">{leave.employeeDepartment || "-"}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Manager</p>
                  <p className="text-sm font-semibold text-gray-900">{leave.managerName || "-"}</p>
                </div>
              </div>
            </div>

            {/* Leave Details */}
            <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
              <h3 className="text-sm font-bold text-amber-700 uppercase mb-3">Leave Details</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-amber-600">From Date</p>
                  <p className="text-sm font-semibold text-amber-900">{formatDate(leave.fromDate)}</p>
                </div>
                <div>
                  <p className="text-xs text-amber-600">To Date</p>
                  <p className="text-sm font-semibold text-amber-900">{formatDate(leave.toDate)}</p>
                </div>
                <div>
                  <p className="text-xs text-amber-600">Total Days</p>
                  <p className="text-sm font-semibold text-amber-900">{leave.totalDays} days</p>
                </div>
                <div>
                  <p className="text-xs text-amber-600">Leave Type</p>
                  <p className="text-sm font-semibold text-amber-900">{leave.leaveType || "Casual"}</p>
                </div>
              </div>
            </div>

            {/* Reason */}
            {leave.reason && (
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <h3 className="text-sm font-bold text-blue-700 uppercase mb-2">Reason</h3>
                <p className="text-sm text-blue-900">{leave.reason}</p>
              </div>
            )}

            {/* Manager Approval - Level 1 */}
            <div className={`rounded-lg p-4 border ${leave.managerReviewedAt ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}`}>
              <h3 className="text-sm font-bold text-gray-700 uppercase mb-2">Level 1: Manager Approval</h3>
              {leave.managerReviewedAt ? (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-green-600">✓</span>
                    <p className="text-sm text-gray-900">
                      Approved by <span className="font-semibold">{leave.managerReviewedBy}</span> on {formatDate(leave.managerReviewedAt)}
                    </p>
                  </div>
                  {leave.managerReviewNote && (
                    <p className="text-sm text-gray-700 ml-6">Note: {leave.managerReviewNote}</p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-red-900">❌ Pending manager approval</p>
              )}
            </div>

            {/* HR/Admin Approval - Level 2 */}
            <div className={`rounded-lg p-4 border ${leave.hr_approvedAt ? leave.hr_approverRole === "hr" ? "bg-indigo-50 border-indigo-200" : "bg-purple-50 border-purple-200" : "bg-yellow-50 border-yellow-200"}`}>
              <h3 className="text-sm font-bold text-gray-700 uppercase mb-2">
                Level 2: {leave.hr_approverRole === "hr" ? "HR" : leave.hr_approverRole === "administrative" ? "Administrative" : "HR/Admin"} Approval
              </h3>
              {leave.hr_approvedAt ? (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={leave.hr_approverRole === "hr" ? "text-indigo-600" : "text-purple-600"}>✓</span>
                    <p className="text-sm text-gray-900">
                      Approved by <span className="font-semibold">{leave.hr_approvedBy}</span> ({leave.hr_approverRole || "HR"}) on {formatDate(leave.hr_approvedAt)}
                    </p>
                  </div>
                  {leave.hr_approveNote && (
                    <p className="text-sm text-gray-700 ml-6">Note: {leave.hr_approveNote}</p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-yellow-900">⏳ Awaiting HR/Admin review</p>
              )}
            </div>

            {/* Status & Timeline */}
            {isExpired && (
              <div className="bg-red-50 rounded-lg p-4 border border-red-200">
                <p className="text-sm font-semibold text-red-700">⚠️ Expiry date has passed</p>
              </div>
            )}
            {daysRemaining > 0 && (
              <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
                <p className="text-sm font-semibold text-orange-700">⏰ {daysRemaining} days remaining for decision</p>
              </div>
            )}

            {/* Current Status */}
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <p className="text-xs text-gray-600 mb-1">Current Status</p>
              <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${statusColors[leave.status] || "bg-gray-100 text-gray-800"}`}>
                {leave.status === "manager_approved" ? "Manager Approved - Awaiting Super Admin" : leave.status}
              </span>
            </div>
          </div>

          {/* Footer */}
          {(leave.status === "hr_approved" || leave.status === "admin_approved") && (
            <div className="border-t border-gray-200 px-6 py-4 bg-gray-50 flex gap-3 justify-end">
              <button
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-100 transition"
              >
                Close
              </button>
              <button
                onClick={() => rejectLeave(leave._id)}
                disabled={approvingId === leave._id}
                className="px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 disabled:opacity-50 transition"
              >
                {approvingId === leave._id ? "..." : "Reject"}
              </button>
              <button
                onClick={() => approveLeave(leave._id)}
                disabled={approvingId === leave._id}
                className="px-4 py-2 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 disabled:opacity-50 transition"
              >
                {approvingId === leave._id ? "..." : "Final Approval"}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-100 pb-20 md:pb-6">
      <div className="space-y-4 md:space-y-6 p-3 md:p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Leave Approval Workflow</h1>
          <p className="text-sm md:text-base mt-1 md:mt-2 text-gray-600">Level 1: Manager → Level 2: HR/Admin → Level 3: Super Admin Final Approval</p>
        </div>

        {/* Filter */}
        <div className="bg-white rounded-lg border border-gray-200 p-3 md:p-4">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="manager_approved">Manager Approved - Admin Leaves</option>
            <option value="hr_approved">HR Approved (Awaiting Super Admin)</option>
            <option value="admin_approved">Admin Approved (Awaiting Super Admin)</option>
            <option value="approved">Approved by Super Admin</option>
            <option value="rejected">Rejected</option>
            <option value="all">All Requests</option>
          </select>
        </div>

        {/* Leave Requests List */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          {filteredLeaves.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <p className="text-lg font-medium">No leave requests found</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredLeaves.map((leave) => {
                const daysRemaining = getDaysRemaining(leave.toDate);
                return (
                  <div key={leave._id} className="p-4 md:p-6 hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => setSelectedLeave(leave)}>
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-gray-900">{leave.employeeName}</h3>
                        <p className="text-sm text-gray-600 mt-1">
                          📅 {formatDate(leave.fromDate)} to {formatDate(leave.toDate)} ({leave.totalDays} days)
                        </p>
                        <p className="text-xs text-gray-500 mt-1">Manager: {leave.managerName || "-"}</p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <div className="text-right">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusColors[leave.status] || "bg-gray-100 text-gray-800"}`}>
                            {leave.status === "manager_approved" ? "Pending" : leave.status}
                          </span>
                          {daysRemaining > 0 && (
                            <p className="text-xs text-orange-600 mt-1">{daysRemaining} days left</p>
                          )}
                        </div>
                        <div className="text-gray-400">→</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3 md:p-4">
            <p className="text-xs font-semibold text-indigo-700 uppercase">HR Approved</p>
            <p className="text-xl md:text-2xl font-bold text-indigo-900 mt-2">
              {leaves.filter(l => l.status === "hr_approved").length}
            </p>
          </div>
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 md:p-4">
            <p className="text-xs font-semibold text-purple-700 uppercase">Admin Approved</p>
            <p className="text-xl md:text-2xl font-bold text-purple-900 mt-2">
              {leaves.filter(l => l.status === "admin_approved").length}
            </p>
          </div>
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 md:p-4">
            <p className="text-xs font-semibold text-green-700 uppercase">Approved</p>
            <p className="text-xl md:text-2xl font-bold text-green-900 mt-2">
              {leaves.filter(l => l.status === "approved").length}
            </p>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 md:p-4">
            <p className="text-xs font-semibold text-red-700 uppercase">Rejected</p>
            <p className="text-xl md:text-2xl font-bold text-red-900 mt-2">
              {leaves.filter(l => l.status === "rejected").length}
            </p>
          </div>
        </div>
      </div>

      {/* Detail Modal */}
      <LeaveDetailModal leave={selectedLeave} onClose={() => setSelectedLeave(null)} />
    </div>
  );
}
