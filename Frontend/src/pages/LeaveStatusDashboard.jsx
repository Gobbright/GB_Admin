import React, { useState } from "react";
import useFastDataFetch from "../hooks/useFastDataFetch";
import "./LeaveStatusDashboard.css";

const LeaveStatusDashboard = () => {
  const [activeTab, setActiveTab] = useState("by-level");

  const { data: leavesByLevel, loading: loadingLevel } = useFastDataFetch(
    "/api/leaveStatus/level/1",
    { refreshInterval: 10000 }
  );

  const { data: stats, loading: loadingStats } = useFastDataFetch(
    "/api/leaveStatus/stats/summary",
    { refreshInterval: 15000 }
  );

  const { data: draftLeaves } = useFastDataFetch("/api/leaveStatus/status/draft");
  const { data: submittedLeaves } = useFastDataFetch("/api/leaveStatus/status/submitted");
  const { data: underReviewLeaves } = useFastDataFetch("/api/leaveStatus/status/under_review");
  const { data: approvedLeaves } = useFastDataFetch("/api/leaveStatus/status/approved");
  const { data: rejectedLeaves } = useFastDataFetch("/api/leaveStatus/status/rejected");

  return (
    <div className="leave-status-dashboard">
      <h1>📋 Leave Status Management</h1>

      <div className="status-tabs">
        <button
          className={`tab-btn ${activeTab === "by-level" ? "active" : ""}`}
          onClick={() => setActiveTab("by-level")}
        >
          By Level (1-5)
        </button>
        <button
          className={`tab-btn ${activeTab === "by-status" ? "active" : ""}`}
          onClick={() => setActiveTab("by-status")}
        >
          By Status
        </button>
        <button
          className={`tab-btn ${activeTab === "timeline" ? "active" : ""}`}
          onClick={() => setActiveTab("timeline")}
        >
          Timeline View
        </button>
      </div>

      {activeTab === "by-level" && (
        <ByLevelView
          stats={stats}
          loading={loadingStats}
          draftLeaves={draftLeaves}
          submittedLeaves={submittedLeaves}
          underReviewLeaves={underReviewLeaves}
          approvedLeaves={approvedLeaves}
        />
      )}

      {activeTab === "by-status" && (
        <ByStatusView
          draftLeaves={draftLeaves}
          submittedLeaves={submittedLeaves}
          underReviewLeaves={underReviewLeaves}
          approvedLeaves={approvedLeaves}
          rejectedLeaves={rejectedLeaves}
        />
      )}

      {activeTab === "timeline" && (
        <TimelineView leaves={[...draftLeaves, ...submittedLeaves, ...underReviewLeaves]} />
      )}
    </div>
  );
};

const ByLevelView = ({ stats, loading, draftLeaves, submittedLeaves, underReviewLeaves, approvedLeaves }) => {
  if (loading) return <div className="loader">Loading...</div>;

  const levels = [
    { num: 1, name: "Draft", leaves: draftLeaves, color: "#ffc107" },
    { num: 2, name: "Submitted to Manager", leaves: submittedLeaves, color: "#17a2b8" },
    { num: 3, name: "Under Review", leaves: underReviewLeaves, color: "#ffc107" },
    { num: 4, name: "HR Approved", leaves: approvedLeaves, color: "#28a745" },
    { num: 5, name: "Final Approved", leaves: [], color: "#20c997" },
  ];

  return (
    <div className="by-level-view">
      <h2>Leave Request Workflow (5 Levels)</h2>
      <div className="levels-flow">
        {levels.map((level) => (
          <div key={level.num} className="level-card">
            <div className="level-header" style={{ backgroundColor: level.color }}>
              <h3>Level {level.num}</h3>
              <span className="badge">{level.leaves?.length || 0}</span>
            </div>
            <div className="level-name">{level.name}</div>
            <div className="leaves-list">
              {level.leaves && level.leaves.length > 0 ? (
                <ul>
                  {level.leaves.slice(0, 5).map((leave) => (
                    <li key={leave._id}>
                      <strong>{leave.employeeName}</strong>
                      <br />
                      <small>{leave.leaveType}</small>
                    </li>
                  ))}
                  {level.leaves.length > 5 && (
                    <li className="more-count">+{level.leaves.length - 5} more</li>
                  )}
                </ul>
              ) : (
                <p className="empty">No leaves</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const ByStatusView = ({ draftLeaves, submittedLeaves, underReviewLeaves, approvedLeaves, rejectedLeaves }) => {
  const statuses = [
    { status: "draft", leaves: draftLeaves, icon: "📝", color: "#e9ecef" },
    { status: "submitted", leaves: submittedLeaves, icon: "📤", color: "#cfe2ff" },
    { status: "under_review", leaves: underReviewLeaves, icon: "🔍", color: "#fff3cd" },
    { status: "approved", leaves: approvedLeaves, icon: "✅", color: "#d1e7dd" },
    { status: "rejected", leaves: rejectedLeaves, icon: "❌", color: "#f8d7da" },
  ];

  return (
    <div className="by-status-view">
      <h2>Leaves by Overall Status</h2>
      <div className="status-grid">
        {statuses.map((item) => (
          <div key={item.status} className="status-card" style={{ backgroundColor: item.color }}>
            <div className="status-icon">{item.icon}</div>
            <div className="status-name">{item.status.replace("_", " ").toUpperCase()}</div>
            <div className="status-count">{item.leaves?.length || 0}</div>
            <div className="leaves-preview">
              {item.leaves && item.leaves.slice(0, 3).map((leave) => (
                <div key={leave._id} className="leave-item">
                  {leave.employeeName}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const TimelineView = ({ leaves }) => {
  return (
    <div className="timeline-view">
      <h2>Leave Request Timeline</h2>
      <div className="timeline">
        {leaves && leaves.map((leave) => (
          <div key={leave._id} className="timeline-item">
            <div className="timeline-marker"></div>
            <div className="timeline-content">
              <h4>{leave.employeeName}</h4>
              <p>
                <strong>Type:</strong> {leave.leaveType}
              </p>
              <p>
                <strong>Dates:</strong> {new Date(leave.fromDate).toLocaleDateString()} →{" "}
                {new Date(leave.toDate).toLocaleDateString()}
              </p>
              <p>
                <strong>Current Level:</strong> {leave.statusLevel}
              </p>
              <p>
                <strong>Status:</strong> <span className={`status ${leave.overallStatus}`}>{leave.overallStatus}</span>
              </p>
              <p className="reason">{leave.reason}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LeaveStatusDashboard;
