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

const statusColors = {
  pending: "bg-yellow-100 text-yellow-800",
  manager_approved: "bg-blue-100 text-blue-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
};

const typeColors = {
  employee: "bg-purple-50 border-purple-200",
  manager: "bg-blue-50 border-blue-200",
  director: "bg-amber-50 border-amber-200",
};

const typeBadges = {
  employee: "bg-purple-100 text-purple-700",
  manager: "bg-blue-100 text-blue-700",
  director: "bg-amber-100 text-amber-700",
};

export default function LeaveAndPermissionManagement() {
  const [activeTab, setActiveTab] = useState("leave");
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requestType, setRequestType] = useState("employee");
  const [filterStatus, setFilterStatus] = useState("pending");
  const [approvingId, setApprovingId] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);

  useEffect(() => {
    fetchRequests();
  }, []);

  async function fetchRequests() {
    try {
      setLoading(true);
      const endpoint = activeTab === "leave" ? "/leaves" : "/permissions";
      const res = await fetch(`${API}${endpoint}`, { headers: authHeaders() });
      const data = await res.json();
      setRequests(data.leaves || data.permissions || []);
    } catch (error) {
      console.error("Error loading requests:", error);
      showErrorToast("Failed to load requests");
    } finally {
      setLoading(false);
    }
  }

  async function approveRequest(requestId) {
    try {
      setApprovingId(requestId);
      const endpoint = activeTab === "leave" ? `/leaves/${requestId}/approve` : `/permissions/${requestId}/approve`;
      const res = await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
      });
      const data = await res.json();
      if (data.success) {
        showSuccessToast(`${activeTab === "leave" ? "Leave" : "Permission"} approved! Email sent to employee.`);
        setRequests(current =>
          current.map(r => r._id === requestId ? { ...r, status: "approved" } : r)
        );
        setSelectedRequest(null);
      } else {
        showErrorToast(data.message || "Failed to approve");
      }
    } catch (error) {
      console.error("Error approving:", error);
      showErrorToast("Error approving request");
    } finally {
      setApprovingId(null);
    }
  }

  async function rejectRequest(requestId) {
    try {
      setApprovingId(requestId);
      const endpoint = activeTab === "leave" ? `/leaves/${requestId}/reject` : `/permissions/${requestId}/reject`;
      const res = await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
      });
      const data = await res.json();
      if (data.success) {
        showSuccessToast(`${activeTab === "leave" ? "Leave" : "Permission"} rejected! Email sent to employee.`);
        setRequests(current =>
          current.map(r => r._id === requestId ? { ...r, status: "rejected" } : r)
        );
        setSelectedRequest(null);
      } else {
        showErrorToast(data.message || "Failed to reject");
      }
    } catch (error) {
      console.error("Error rejecting:", error);
      showErrorToast("Error rejecting request");
    } finally {
      setApprovingId(null);
    }
  }

  const filteredRequests = useMemo(() => {
    return requests.filter(r =>
      (requestType === "all" || r.requestType === requestType) &&
      (filterStatus === "all" || r.status === filterStatus)
    );
  }, [requests, requestType, filterStatus]);

  const stats = useMemo(() => {
    return {
      pending: requests.filter(r => r.status === "pending").length,
      manager_approved: requests.filter(r => r.status === "manager_approved").length,
      approved: requests.filter(r => r.status === "approved").length,
      rejected: requests.filter(r => r.status === "rejected").length,
    };
  }, [requests]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-100">
        <p className="font-semibold text-gray-700">Loading...</p>
      </div>
    );
  }

  const RequestDetailModal = ({ request, onClose }) => {
    if (!request) return null;

    return (
      <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
        <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full my-8">
          {/* Header */}
          <div className="border-b border-gray-200 px-6 py-4 flex items-center justify-between bg-blue-50">
            <h2 className="text-xl font-bold text-gray-900">
              {activeTab === "leave" ? "Leave" : "Permission"} Request Details
            </h2>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-2xl">×</button>
          </div>

          {/* Body */}
          <div className="px-6 py-4 space-y-4">
            {/* Request Info */}
            <div className={`rounded-lg p-4 border ${typeColors[request.requestType]}`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-gray-700 uppercase">Request Information</h3>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${typeBadges[request.requestType]}`}>
                  {request.requestType === "employee" ? "Employee Request" : request.requestType === "manager" ? "Manager Request" : "Director Request"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-600">Requested By</p>
                  <p className="text-sm font-semibold text-gray-900">{request.employeeName}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Date Submitted</p>
                  <p className="text-sm font-semibold text-gray-900">{formatDate(request.createdAt)}</p>
                </div>
              </div>
            </div>

            {/* Details */}
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <h3 className="text-sm font-bold text-gray-700 uppercase mb-3">Details</h3>
              <div className="space-y-2">
                {activeTab === "leave" ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">From Date:</span>
                      <span className="font-semibold text-gray-900">{formatDate(request.fromDate)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">To Date:</span>
                      <span className="font-semibold text-gray-900">{formatDate(request.toDate)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Total Days:</span>
                      <span className="font-semibold text-gray-900">{request.totalDays} days</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Date:</span>
                      <span className="font-semibold text-gray-900">{formatDate(request.permissionDate)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">From Time:</span>
                      <span className="font-semibold text-gray-900">{request.fromTime || "-"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">To Time:</span>
                      <span className="font-semibold text-gray-900">{request.toTime || "-"}</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Reason */}
            {request.reason && (
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <h3 className="text-sm font-bold text-blue-700 uppercase mb-2">Reason</h3>
                <p className="text-sm text-blue-900">{request.reason}</p>
              </div>
            )}

            {/* Status */}
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <p className="text-xs text-gray-600 mb-1">Current Status</p>
              <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${statusColors[request.status] || "bg-gray-100 text-gray-800"}`}>
                {request.status === "manager_approved" ? "Manager Approved - Awaiting Super Admin" : request.status}
              </span>
            </div>
          </div>

          {/* Footer */}
          {(request.status === "pending" || request.status === "manager_approved") && (
            <div className="border-t border-gray-200 px-6 py-4 bg-gray-50 flex gap-3 justify-end">
              <button
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-100 transition"
              >
                Close
              </button>
              <button
                onClick={() => rejectRequest(request._id)}
                disabled={approvingId === request._id}
                className="px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 disabled:opacity-50 transition"
              >
                {approvingId === request._id ? "..." : "Reject"}
              </button>
              <button
                onClick={() => approveRequest(request._id)}
                disabled={approvingId === request._id}
                className="px-4 py-2 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 disabled:opacity-50 transition"
              >
                {approvingId === request._id ? "..." : "Approve"}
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
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Leave & Permission Management</h1>
          <p className="text-sm md:text-base mt-1 md:mt-2 text-gray-600">Manage all employee requests by type</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 bg-white rounded-lg border border-gray-200 p-1">
          <button
            onClick={() => { setActiveTab("leave"); setRequests([]); fetchRequests(); }}
            className={`px-4 py-2 rounded-lg font-semibold transition ${activeTab === "leave" ? "bg-blue-600 text-white" : "text-gray-700 hover:bg-gray-100"}`}
          >
            📋 Leave Requests
          </button>
          <button
            onClick={() => { setActiveTab("permission"); setRequests([]); fetchRequests(); }}
            className={`px-4 py-2 rounded-lg font-semibold transition ${activeTab === "permission" ? "bg-blue-600 text-white" : "text-gray-700 hover:bg-gray-100"}`}
          >
            🔐 Permission Requests
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-gray-200 p-3 md:p-4 space-y-3 md:space-y-0 md:flex md:gap-3">
          <select
            value={requestType}
            onChange={(e) => setRequestType(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
          >
            <option value="all">All Request Types</option>
            <option value="employee">Employee Request</option>
            <option value="manager">Manager Request</option>
            <option value="director">Director Request</option>
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            {activeTab === "leave" && <option value="manager_approved">Manager Approved</option>}
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4">
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-center">
            <p className="text-xs font-semibold text-yellow-700 uppercase">Pending</p>
            <p className="text-2xl font-bold text-yellow-900 mt-1">{stats.pending}</p>
          </div>
          {activeTab === "leave" && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-center">
              <p className="text-xs font-semibold text-blue-700 uppercase">Manager OK</p>
              <p className="text-2xl font-bold text-blue-900 mt-1">{stats.manager_approved}</p>
            </div>
          )}
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-center">
            <p className="text-xs font-semibold text-green-700 uppercase">Approved</p>
            <p className="text-2xl font-bold text-green-900 mt-1">{stats.approved}</p>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-center">
            <p className="text-xs font-semibold text-red-700 uppercase">Rejected</p>
            <p className="text-2xl font-bold text-red-900 mt-1">{stats.rejected}</p>
          </div>
        </div>

        {/* Request List */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          {filteredRequests.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <p className="text-lg font-medium">No {activeTab} requests found</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredRequests.map((request) => (
                <div
                  key={request._id}
                  className="p-4 md:p-6 hover:bg-gray-50 transition-colors cursor-pointer border-l-4"
                  style={{ borderLeftColor: request.requestType === "employee" ? "#a855f7" : request.requestType === "manager" ? "#3b82f6" : "#d97706" }}
                  onClick={() => setSelectedRequest(request)}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-bold text-gray-900">{request.employeeName}</h3>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${typeBadges[request.requestType]}`}>
                          {request.requestType === "employee" ? "Employee" : request.requestType === "manager" ? "Manager" : "Director"}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        {activeTab === "leave"
                          ? `📅 ${formatDate(request.fromDate)} to ${formatDate(request.toDate)} (${request.totalDays} days)`
                          : `⏰ ${formatDate(request.permissionDate)} ${request.fromTime} - ${request.toTime}`
                        }
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusColors[request.status] || "bg-gray-100 text-gray-800"}`}>
                        {request.status === "manager_approved" ? "Manager OK" : request.status}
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
      <RequestDetailModal request={selectedRequest} onClose={() => setSelectedRequest(null)} />
    </div>
  );
}
