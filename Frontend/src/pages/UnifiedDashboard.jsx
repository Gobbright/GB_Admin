import React, { useState } from "react";
import useFastDataFetch from "../hooks/useFastDataFetch";
import "./UnifiedDashboard.css";

const UnifiedDashboard = () => {
  const [activeTab, setActiveTab] = useState("level3");

  const { data: level3Managers, loading: loadingLevel3 } = useFastDataFetch(
    "/api/level3Manager",
    { refreshInterval: 10000 }
  );

  const { data: level2Admins, loading: loadingLevel2 } = useFastDataFetch(
    "/api/level2HRAdmin",
    { refreshInterval: 10000 }
  );

  const { data: employees, loading: loadingEmployees } = useFastDataFetch(
    "/api/employees",
    { refreshInterval: 10000 }
  );

  const { data: leaves, loading: loadingLeaves } = useFastDataFetch(
    "/api/leaves",
    { refreshInterval: 15000 }
  );

  return (
    <div className="unified-dashboard">
      <h1>🎯 Unified Dashboard</h1>

      <div className="dashboard-tabs">
        <button
          className={`tab-btn ${activeTab === "level3" ? "active" : ""}`}
          onClick={() => setActiveTab("level3")}
        >
          Level 3 Managers ({level3Managers?.length || 0})
        </button>
        <button
          className={`tab-btn ${activeTab === "level2" ? "active" : ""}`}
          onClick={() => setActiveTab("level2")}
        >
          Level 2 HR Admin ({level2Admins?.length || 0})
        </button>
        <button
          className={`tab-btn ${activeTab === "employees" ? "active" : ""}`}
          onClick={() => setActiveTab("employees")}
        >
          Employees ({employees?.length || 0})
        </button>
        <button
          className={`tab-btn ${activeTab === "leaves" ? "active" : ""}`}
          onClick={() => setActiveTab("leaves")}
        >
          Leave Requests ({leaves?.length || 0})
        </button>
      </div>

      <div className="dashboard-content">
        {activeTab === "level3" && (
          <Level3ManagersSection managers={level3Managers} loading={loadingLevel3} />
        )}
        {activeTab === "level2" && (
          <Level2AdminsSection admins={level2Admins} loading={loadingLevel2} />
        )}
        {activeTab === "employees" && (
          <EmployeesSection employees={employees} loading={loadingEmployees} />
        )}
        {activeTab === "leaves" && (
          <LeavesSection leaves={leaves} loading={loadingLeaves} />
        )}
      </div>
    </div>
  );
};

const Level3ManagersSection = ({ managers, loading }) => {
  if (loading) return <div className="loader">Loading Level 3 Managers...</div>;
  if (!managers || managers.length === 0) return <p>No Level 3 Managers found</p>;

  return (
    <div className="section">
      <h2>Level 3 Managers - Detailed View</h2>
      <div className="cards-grid">
        {managers.map((manager) => (
          <div key={manager._id} className="card manager-card">
            <div className="card-header">
              <h3>{manager.name}</h3>
              <span className="position-badge">{manager.position}</span>
            </div>
            <div className="card-body">
              <p>
                <strong>ID:</strong> {manager.managerId}
              </p>
              <p>
                <strong>Email:</strong> {manager.email}
              </p>
              <p>
                <strong>Department:</strong> {manager.department}
              </p>
              <p>
                <strong>Team Size:</strong> {manager.teamSize}
              </p>
              <p>
                <strong>Reports To:</strong> {manager.reportingTo}
              </p>
              <p>
                <strong>Files:</strong> {manager.files?.length || 0}
              </p>
            </div>
            <div className="card-folders">
              <h4>Folders:</h4>
              <ul>
                {Object.entries(manager.folderStructure || {}).map(([key, val]) => (
                  <li key={key}>📁 {val}</li>
                ))}
              </ul>
            </div>
            <div className="card-footer">
              <span className="status-badge active">{manager.status}</span>
              <span className="date">{new Date(manager.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const Level2AdminsSection = ({ admins, loading }) => {
  if (loading) return <div className="loader">Loading Level 2 Admins...</div>;
  if (!admins || admins.length === 0) return <p>No Level 2 Admins found</p>;

  return (
    <div className="section">
      <h2>Level 2 HR Admin & Directors</h2>
      <div className="cards-grid">
        {admins.map((admin) => (
          <div key={admin._id} className="card admin-card">
            <div className="card-header">
              <h3>{admin.name}</h3>
              <span className="position-badge hr">{admin.position}</span>
            </div>
            <div className="card-body">
              <p>
                <strong>ID:</strong> {admin.adminId}
              </p>
              <p>
                <strong>Email:</strong> {admin.email}
              </p>
              <p>
                <strong>Department:</strong> {admin.department}
              </p>
              <p>
                <strong>Files:</strong> {admin.files?.length || 0}
              </p>
              <div className="permissions">
                <small>
                  Leave: {admin.permissions?.canManageLeave ? "✓" : "✗"} | Attendance:{" "}
                  {admin.permissions?.canManageAttendance ? "✓" : "✗"} | Payroll:{" "}
                  {admin.permissions?.canManagePayroll ? "✓" : "✗"}
                </small>
              </div>
            </div>
            <div className="card-folders">
              <h4>Folders:</h4>
              <ul>
                {Object.entries(admin.folderStructure || {}).map(([key, val]) => (
                  <li key={key}>📁 {val}</li>
                ))}
              </ul>
            </div>
            <div className="card-footer">
              <span className="status-badge active">{admin.status}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const EmployeesSection = ({ employees, loading }) => {
  if (loading) return <div className="loader">Loading Employees...</div>;
  if (!employees || employees.length === 0) return <p>No Employees found</p>;

  return (
    <div className="section">
      <h2>All Employees</h2>
      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Position</th>
              <th>Role</th>
              <th>Level</th>
              <th>Department</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {employees.map((emp) => (
              <tr key={emp._id}>
                <td>{emp.employeeId}</td>
                <td>{emp.name}</td>
                <td>{emp.position}</td>
                <td>
                  <span className={`badge ${emp.role}`}>{emp.role}</span>
                </td>
                <td>
                  <span className="level-badge">L{emp.level}</span>
                </td>
                <td>{emp.department}</td>
                <td>
                  <span className={`status-badge ${emp.status}`}>{emp.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const LeavesSection = ({ leaves, loading }) => {
  if (loading) return <div className="loader">Loading Leave Requests...</div>;
  if (!leaves || leaves.length === 0) return <p>No Leave Requests found</p>;

  return (
    <div className="section">
      <h2>Leave Requests</h2>
      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Leave Type</th>
              <th>From Date</th>
              <th>To Date</th>
              <th>Status</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>
            {leaves.map((leave) => (
              <tr key={leave._id}>
                <td>{leave.employeeName}</td>
                <td>
                  <span className="badge">{leave.leaveType}</span>
                </td>
                <td>{new Date(leave.fromDate).toLocaleDateString()}</td>
                <td>{new Date(leave.toDate).toLocaleDateString()}</td>
                <td>
                  <span className={`status-badge ${leave.status}`}>{leave.status}</span>
                </td>
                <td>{leave.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default UnifiedDashboard;
