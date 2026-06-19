import React, { useState, useEffect } from "react";
import useFastDataFetch from "../hooks/useFastDataFetch";
import "./AutoAssignedLeadsDashboard.css";

const AutoAssignedLeadsDashboard = ({ managerId }) => {
  const [activeTab, setActiveTab] = useState("assigned");
  const [filters, setFilters] = useState({ status: "all", priority: "all" });

  const { data: assignedLeads, loading: loadingLeads } = useFastDataFetch(
    `/api/leadAutoAssignment/manager/${managerId}/assigned`,
    { refreshInterval: 15000 }
  );

  const { data: stats } = useFastDataFetch(
    "/api/leadAutoAssignment/stats/dashboard",
    { refreshInterval: 20000 }
  );

  const filteredLeads = assignedLeads?.assignments?.filter((lead) => {
    if (filters.status !== "all" && lead.status !== filters.status) return false;
    if (filters.priority !== "all" && lead.priority !== filters.priority)
      return false;
    return true;
  }) || [];

  const handleStatusUpdate = async (assignmentId, newStatus) => {
    try {
      const response = await fetch(
        `/api/leadAutoAssignment/${assignmentId}/update-status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: newStatus }),
        }
      );
      if (response.ok) {
        alert("Status updated successfully");
        window.location.reload();
      }
    } catch (error) {
      alert("Error updating status: " + error.message);
    }
  };

  return (
    <div className="auto-assigned-dashboard">
      <h1>📋 Auto-Assigned Leads Management</h1>

      <div className="dashboard-stats">
        <div className="stat-card">
          <div className="stat-number">{assignedLeads?.summary?.total || 0}</div>
          <div className="stat-label">Total Assigned</div>
        </div>
        <div className="stat-card active">
          <div className="stat-number">
            {assignedLeads?.summary?.byStatus?.assigned || 0}
          </div>
          <div className="stat-label">Active</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">
            {assignedLeads?.summary?.byStatus?.in_progress || 0}
          </div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">
            {assignedLeads?.summary?.byStatus?.completed || 0}
          </div>
          <div className="stat-label">Completed</div>
        </div>
      </div>

      <div className="filter-section">
        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          className="filter-select"
        >
          <option value="all">All Statuses</option>
          <option value="assigned">Assigned</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="rescheduled">Rescheduled</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <select
          value={filters.priority}
          onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
          className="filter-select"
        >
          <option value="all">All Priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      <div className="leads-section">
        <h2>Assigned Leads ({filteredLeads.length})</h2>
        {loadingLeads ? (
          <div className="loader">Loading...</div>
        ) : (
          <div className="leads-table">
            <table>
              <thead>
                <tr>
                  <th>Lead Name</th>
                  <th>Next Meeting</th>
                  <th>Assigned To</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.length > 0 ? (
                  filteredLeads.map((lead) => (
                    <tr key={lead._id} className={`priority-${lead.priority}`}>
                      <td className="lead-name">{lead.leadName}</td>
                      <td className="meeting-date">
                        {new Date(lead.nextMeetingDate).toLocaleDateString()}{" "}
                        {lead.meetingTime}
                      </td>
                      <td className="assigned-to">
                        {lead.assignedToEmployeeName}
                      </td>
                      <td>
                        <span className={`priority-badge ${lead.priority}`}>
                          {lead.priority.toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <span className={`status-badge ${lead.status}`}>
                          {lead.status}
                        </span>
                      </td>
                      <td className="actions">
                        <select
                          value={lead.status}
                          onChange={(e) =>
                            handleStatusUpdate(lead.assignmentId, e.target.value)
                          }
                          className="status-select"
                        >
                          <option value="assigned">Assigned</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                          <option value="rescheduled">Rescheduled</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="no-data">
                      No leads matching filters
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="employee-distribution">
        <h2>Lead Distribution by Employee</h2>
        {assignedLeads?.summary?.byEmployee && (
          <div className="distribution-bars">
            {Object.entries(assignedLeads.summary.byEmployee).map(
              ([employee, count]) => (
                <div key={employee} className="distribution-item">
                  <div className="employee-name">{employee}</div>
                  <div className="distribution-bar">
                    <div
                      className="bar-fill"
                      style={{
                        width: `${(count / assignedLeads.summary.total) * 100}%`,
                      }}
                    >
                      {count}
                    </div>
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AutoAssignedLeadsDashboard;
