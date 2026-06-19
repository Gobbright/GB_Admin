import { useCallback, useEffect, useMemo, useState } from "react";
import { showErrorToast, showSuccessToast } from "../../../../../components/Shared/UI/Toast";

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
    "x-user-role": user.role || sessionStorage.getItem("gb_role") || "",
    "x-admin-type": user.adminType || "",
    "x-department": user.department || "",
    "x-user-name": user.name || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

function formatDate(value) {
  if (!value) return "--";
  return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

const STATUS_STYLES = {
  approved: "bg-emerald-100 text-emerald-700",
  manager_approved: "bg-blue-100 text-blue-700",
  pending: "bg-amber-100 text-amber-700",
  rejected: "bg-rose-100 text-rose-700",
};

export default function ManagerLeaveApprovalPage() {
  const [activeUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [approvingId, setApprovingId] = useState(null);
  const [approvalNote, setApprovalNote] = useState("");

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API}/resources/leaves?status=pending`, { headers: authHeaders() });
      const data = await response.json();
      // Filter only pending leaves from the manager's department
      const filteredRecords = (data.records || []).filter(
        (record) => record.status === "pending" && record.requesterRole !== "admin"
      );
      setRecords(filteredRecords);
    } catch (error) {
      console.error("Error fetching leaves:", error);
      showErrorToast("Failed to load leave requests");
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  async function approveLeave(leaveId) {
    if (!approvalNote.trim()) {
      showErrorToast("Please add an approval note");
      return;
    }
    try {
      setApprovingId(leaveId);
      const response = await fetch(`${API}/resources/leaves/${leaveId}/manager-approve`, {
        method: "PUT",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          action: "approve",
          note: approvalNote,
        }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Approval failed");
      showSuccessToast("Leave approved! Request sent to HR/Admin for review.");
      setApprovalNote("");
      setSelectedLeave(null);
      await fetchRecords();
    } catch (error) {
      console.error("Error approving leave:", error);
      showErrorToast(error.message);
    } finally {
      setApprovingId(null);
    }
  }

  async function rejectLeave(leaveId) {
    if (!approvalNote.trim()) {
      showErrorToast("Please add rejection reason");
      return;
    }
    try {
      setApprovingId(leaveId);
      const response = await fetch(`${API}/resources/leaves/${leaveId}/manager-approve`, {
        method: "PUT",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          action: "reject",
          note: approvalNote,
        }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Rejection failed");
      showSuccessToast("Leave request rejected!");
      setApprovalNote("");
      setSelectedLeave(null);
      await fetchRecords();
    } catch (error) {
      console.error("Error rejecting leave:", error);
      showErrorToast(error.message);
    } finally {
      setApprovingId(null);
    }
  }

  const stats = useMemo(() => {
    return {
      pending: records.filter(l => l.status === "pending").length,
      approved: records.filter(l => l.status === "manager_approved").length,
      rejected: records.filter(l => l.status === "rejected").length,
    };
  }, [records]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-100">
        <p className="font-semibold text-gray-700">Loading leave requests...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 pb-20 md:pb-6">
      <div className="space-y-4 md:space-y-6 p-3 md:p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Manager Leave Approval</h1>
          <p className="text-sm md:text-base mt-1 md:mt-2 text-gray-600">Level 1: Review employee leave requests from your team</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <p className="text-xs font-semibold text-amber-700 uppercase">Pending Review</p>
            <p className="text-2xl font-bold text-amber-900 mt-2">{stats.pending}</p>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-xs font-semibold text-blue-700 uppercase">Approved by You</p>
            <p className="text-2xl font-bold text-blue-900 mt-2">{stats.approved}</p>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-xs font-semibold text-red-700 uppercase">Rejected</p>
            <p className="text-2xl font-bold text-red-900 mt-2">{stats.rejected}</p>
          </div>
        </div>

        {/* Leave Requests List */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          {records.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <p className="text-lg font-medium">No leave requests to review</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {records.map((leave) => (
                <div key={leave._id} className="p-4 md:p-6 hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => setSelectedLeave(leave)}>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-gray-900">{leave.employeeName}</h3>
                      <p className="text-sm text-gray-600 mt-1">
                        📅 {formatDate(leave.fromDate)} to {formatDate(leave.toDate)}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {leave.leaveType || "Leave"} | Reason: {leave.reason}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${STATUS_STYLES[leave.status] || "bg-gray-100 text-gray-800"}`}>
                        {leave.status === "pending" ? "Pending" : leave.status}
                      </span>
                      <div className="text-gray-400">→</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      {selectedLeave && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full my-8">
            {/* Header */}
            <div className="border-b border-gray-200 px-6 py-4 flex items-center justify-between bg-blue-50">
              <h2 className="text-xl font-bold text-gray-900">Leave Request Details</h2>
              <button
                onClick={() => {
                  setSelectedLeave(null);
                  setApprovalNote("");
                }}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ×
              </button>
            </div>

            {/* Body */}
            <div className="px-6 py-4 space-y-4">
              {/* Employee Info */}
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <h3 className="text-sm font-bold text-gray-700 uppercase mb-3">Employee Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-600">Name</p>
                    <p className="text-sm font-semibold text-gray-900">{selectedLeave.employeeName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Employee ID</p>
                    <p className="text-sm font-semibold text-gray-900">{selectedLeave.employeeId}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Department</p>
                    <p className="text-sm font-semibold text-gray-900">{selectedLeave.department || "-"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Type</p>
                    <p className="text-sm font-semibold text-gray-900">{selectedLeave.leaveType || selectedLeave.type}</p>
                  </div>
                </div>
              </div>

              {/* Leave Details */}
              <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
                <h3 className="text-sm font-bold text-amber-700 uppercase mb-3">Leave Details</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-amber-600">From Date</p>
                    <p className="text-sm font-semibold text-amber-900">{formatDate(selectedLeave.fromDate)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-amber-600">To Date</p>
                    <p className="text-sm font-semibold text-amber-900">{formatDate(selectedLeave.toDate)}</p>
                  </div>
                </div>
                {selectedLeave.reason && (
                  <div className="mt-3">
                    <p className="text-xs text-amber-600">Reason</p>
                    <p className="text-sm text-amber-900">{selectedLeave.reason}</p>
                  </div>
                )}
              </div>

              {/* Workflow Info */}
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <h3 className="text-sm font-bold text-blue-700 uppercase mb-2">Approval Workflow</h3>
                <p className="text-sm text-blue-900">
                  Your approval will move this request to HR/Admin for Level 2 review, then to Super Admin for final approval.
                </p>
              </div>

              {/* Approval Note Field */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Approval/Rejection Note</label>
                <textarea
                  value={approvalNote}
                  onChange={(e) => setApprovalNote(e.target.value)}
                  placeholder="Add your approval/rejection note..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows="3"
                />
              </div>
            </div>

            {/* Footer */}
            {selectedLeave.status === "pending" && (
              <div className="border-t border-gray-200 px-6 py-4 bg-gray-50 flex gap-3 justify-end">
                <button
                  onClick={() => {
                    setSelectedLeave(null);
                    setApprovalNote("");
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-100 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={() => rejectLeave(selectedLeave._id)}
                  disabled={approvingId === selectedLeave._id || !approvalNote.trim()}
                  className="px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 disabled:opacity-50 transition"
                >
                  {approvingId === selectedLeave._id ? "..." : "Reject"}
                </button>
                <button
                  onClick={() => approveLeave(selectedLeave._id)}
                  disabled={approvingId === selectedLeave._id || !approvalNote.trim()}
                  className="px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
                >
                  {approvingId === selectedLeave._id ? "..." : "Approve & Send to HR"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
