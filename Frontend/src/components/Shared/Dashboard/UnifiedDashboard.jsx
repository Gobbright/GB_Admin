import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { showErrorToast } from "../UI/Toast";
import AttendanceWidget from "./AttendanceWidget";
import WorkWidget from "./WorkWidget";
import LeaveCounterWidget from "./LeaveCounterWidget";

/**
 * Unified Dashboard Component
 * Works for Employee, Manager, and Super Admin roles
 * Customizes based on user role
 */
export default function UnifiedDashboard({ userRole = "employee" }) {
  const navigate = useNavigate();
  const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

  // State Management
  const [loading, setLoading] = useState(false);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [todayWork, setTodayWork] = useState([]);
  const [pendingLeaveCount, setPendingLeaveCount] = useState(0);
  const [stats, setStats] = useState({});

  // Get current user
  const user = JSON.parse(sessionStorage.getItem("gb_user") || "{}");
  const employeeId = user.employeeId || user.userId || "";
  const userEmail = user.email || "";

  // Auth headers
  function getAuthHeaders() {
    return {
      "x-user-id": employeeId,
      "x-user-role": sessionStorage.getItem("gb_role") || "",
      "x-user-name": user.name || "",
      Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
    };
  }

  // Helper functions
  function dateKey(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-CA");
  }

  function todayKey() {
    return new Date().toLocaleDateString("en-CA");
  }

  function normalizeWorkItem(work = {}) {
    let targetDetails = work.targetDetails || null;
    if (typeof targetDetails === "string" && targetDetails.trim()) {
      try {
        targetDetails = JSON.parse(targetDetails);
      } catch {
        targetDetails = { value: targetDetails };
      }
    }
    return {
      ...work,
      id: work.id || work._id,
      itemType: work.itemType || "work",
      targetDetails,
    };
  }

  function normalizeLeadItem(lead = {}) {
    return {
      ...lead,
      id: `lead-${lead._id}`,
      itemType: "lead",
      title: lead.leadName || lead.companyName || "Assigned lead",
      description: [
        lead.companyName,
        lead.phone,
        lead.city,
        lead.requirementDetails,
      ]
        .filter(Boolean)
        .join(" | "),
      priority: "medium",
      status: lead.workStatus || lead.status || "assigned",
      createdAt: lead.assignedAt || lead.createdAt || lead.leadDate,
      dueDate: lead.assignedAt || lead.leadDate || lead.createdAt,
      targetDetails: null,
    };
  }

  function isTodayWork(work = {}) {
    const today = todayKey();
    return [work.dueDate, work.createdAt, work.updatedAt].some(
      (value) => dateKey(value) === today
    );
  }

  function isTodayAssignedLead(lead = {}, empId = "") {
    const currentId = String(empId || "").toUpperCase();
    const assignedTo = String(lead.assignedTo || "").toUpperCase();
    const today = todayKey();
    return (
      assignedTo === currentId &&
      lead.workStatus === "assigned" &&
      [lead.assignedAt, lead.leadDate, lead.createdAt, lead.updatedAt].some(
        (value) => dateKey(value) === today
      )
    );
  }

  function uniqueWorkItems(items = []) {
    const seen = new Set();
    return items.filter((work) => {
      const id = String(work.id || work._id || "").trim();
      if (!id || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }

  // Load dashboard data based on role
  useEffect(() => {
    if (!employeeId) {
      showErrorToast("Employee ID not found");
      return;
    }

    loadDashboardData();
  }, [employeeId, userRole]);

  async function loadDashboardData() {
    setLoading(true);
    try {
      const headers = getAuthHeaders();

      if (userRole === "super_admin") {
        // Super Admin: Load all employees data
        await loadSuperAdminData(headers);
      } else if (userRole === "manager" || userRole === "hr_admin") {
        // Manager/HR: Load team data
        await loadManagerData(headers);
      } else {
        // Employee: Load personal data
        await loadEmployeeData(headers);
      }
    } catch (error) {
      console.error("Error loading dashboard:", error);
      showErrorToast("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }

  async function loadEmployeeData(headers) {
    try {
      const results = await Promise.all([
        fetch(`${API}/attendance/today/${employeeId}`, { headers }),
        fetch(`${API}/work/assigned/today/${employeeId}`, { headers }),
        fetch(`${API}/resources/work?assignmentType=work`, { headers }),
        fetch(`${API}/leads?employeeId=${encodeURIComponent(employeeId)}`, { headers }),
        fetch(`${API}/leaveStatus/employee/${employeeId}/all`, { headers }).catch(() => ({ json: async () => ({ leaves: [] }) })),
      ]);

      const [
        todayAttendRes,
        workRes,
        resourceWorkRes,
        leadRes,
        leaveRes,
      ] = await Promise.all(results.map((r) => r.json?.() || Promise.resolve({})));

      setTodayAttendance(todayAttendRes?.record || todayAttendRes?.attendance || null);

      // Combine and normalize work items
      const todayWorkItems = uniqueWorkItems([
        ...(workRes?.workItems || []).map(normalizeWorkItem),
        ...((resourceWorkRes?.records || [])
          .map(normalizeWorkItem)
          .filter(isTodayWork)),
        ...((leadRes?.leads || [])
          .filter((lead) => isTodayAssignedLead(lead, employeeId))
          .map(normalizeLeadItem)),
      ]).sort(
        (a, b) =>
          new Date(b.createdAt || b.updatedAt || b.dueDate || 0) -
          new Date(a.createdAt || a.updatedAt || a.dueDate || 0)
      );

      setTodayWork(todayWorkItems);

      // Count pending leaves
      const pendingLeaves = (leaveRes?.leaves || []).filter(
        (l) => l.status === "pending"
      ) || [];
      setPendingLeaveCount(pendingLeaves.length);

      setStats({
        totalTasks: todayWorkItems.length,
        completedTasks: todayWorkItems.filter((t) => t.status === "completed")
          .length,
        pendingLeaves: pendingLeaves.length,
      });
    } catch (error) {
      console.error("Error loading employee data:", error);
      throw error;
    }
  }

  async function loadManagerData(headers) {
    try {
      const results = await Promise.all([
        fetch(`${API}/attendance/today/${employeeId}`, { headers }),
        fetch(`${API}/work/assigned/today/${employeeId}`, { headers }),
        fetch(`${API}/work/manager/assigned`, { headers }),
        fetch(`${API}/leaveStatus/level/2`, { headers }).catch(() => ({ json: async () => ({ leaves: [] }) })),
        fetch(`${API}/attendance/daily`, { headers }),
      ]);

      const [
        todayAttendRes,
        workRes,
        managerWorkRes,
        leaveRes,
        attendanceRes,
      ] = await Promise.all(results.map((r) => r.json?.() || Promise.resolve({})));

      setTodayAttendance(todayAttendRes?.record || todayAttendRes?.attendance || null);

      // Manager's own work
      const todayWorkItems = uniqueWorkItems(
        (workRes?.workItems || []).map(normalizeWorkItem)
      );
      setTodayWork(todayWorkItems);

      // Count pending leaves for team (by status)
      try {
        const pendingLeaveRes = await fetch(`${API}/leaveStatus/status/pending`, { headers });
        const pendingLeaveData = await pendingLeaveRes.json();
        const pendingLeaves = Array.isArray(pendingLeaveData) ? pendingLeaveData : (pendingLeaveData.leaves || []);
        setPendingLeaveCount(pendingLeaves.length);

        setStats({
          teamMembers: attendanceRes?.totalCount || 0,
          presentToday: (attendanceRes?.records || []).filter((a) => a.status === "present").length,
          totalTasks: (workRes?.workItems || []).length,
          pendingLeaves: pendingLeaves.length,
          workAssignedByMe: (managerWorkRes?.workItems || []).length,
        });
      } catch (leaveError) {
        console.warn("Could not fetch pending leaves:", leaveError);
        setStats({
          teamMembers: attendanceRes?.totalCount || 0,
          presentToday: (attendanceRes?.records || []).filter((a) => a.status === "present").length,
          totalTasks: (workRes?.workItems || []).length,
          pendingLeaves: 0,
          workAssignedByMe: (managerWorkRes?.workItems || []).length,
        });
      }
    } catch (error) {
      console.error("Error loading manager data:", error);
      throw error;
    }
  }

  async function loadSuperAdminData(headers) {
    try {
      const results = await Promise.all([
        fetch(`${API}/attendance/today/${employeeId}`, { headers }),
        fetch(`${API}/attendance/daily`, { headers }),
        fetch(`${API}/work/assigned/today/${employeeId}`, { headers }),
        fetch(`${API}/employees`, { headers }),
      ]);

      const [
        todayAttendRes,
        attendanceRes,
        workRes,
        employeesRes,
      ] = await Promise.all(results.map((r) => r.json()));

      setTodayAttendance(todayAttendRes?.record || todayAttendRes?.attendance || null);

      // Super admin's own work
      const todayWorkItems = uniqueWorkItems(
        (workRes?.workItems || []).map(normalizeWorkItem)
      );
      setTodayWork(todayWorkItems);

      // Count pending leaves company-wide
      try {
        const pendingLeaveRes = await fetch(`${API}/leaveStatus/status/pending`, { headers });
        const pendingLeaveData = await pendingLeaveRes.json();
        const pendingLeaves = Array.isArray(pendingLeaveData) ? pendingLeaveData : (pendingLeaveData.leaves || []);
        setPendingLeaveCount(pendingLeaves.length);

        const presentToday = (attendanceRes?.records || []).filter(
          (a) => a.status === "present"
        ).length;
        const totalEmployees = (employeesRes?.employees || []).length;

        setStats({
          totalEmployees: totalEmployees,
          presentToday: presentToday,
          absentToday: totalEmployees - presentToday,
          totalTasks: (workRes?.workItems || []).length,
          pendingLeaves: pendingLeaves.length,
        });
      } catch (leaveError) {
        console.warn("Could not fetch pending leaves:", leaveError);
        const presentToday = (attendanceRes?.records || []).filter(
          (a) => a.status === "present"
        ).length;
        const totalEmployees = (employeesRes?.employees || []).length;

        setStats({
          totalEmployees: totalEmployees,
          presentToday: presentToday,
          absentToday: totalEmployees - presentToday,
          totalTasks: (workRes?.workItems || []).length,
          pendingLeaves: 0,
        });
      }
    } catch (error) {
      console.error("Error loading super admin data:", error);
      throw error;
    }
  }

  // Helper to get summary cards based on role
  function getSummaryCards() {
    if (userRole === "super_admin") {
      return [
        {
          label: "Total Employees",
          value: stats.totalEmployees || 0,
          icon: "fa-users",
          subtitle: "Across organization",
        },
        {
          label: "Present Today",
          value: stats.presentToday || 0,
          icon: "fa-check-circle",
          subtitle: "Checked in",
          badgeColor: "bg-emerald-100 text-emerald-700",
        },
        {
          label: "Pending Leaves",
          value: stats.pendingLeaves || 0,
          icon: "fa-calendar-times",
          subtitle: "Awaiting approval",
          badgeColor: "bg-orange-100 text-orange-700",
        },
        {
          label: "Reports",
          value: stats.totalTasks || 0,
          icon: "fa-chart-bar",
          subtitle: "To review",
        },
      ];
    } else if (userRole === "manager" || userRole === "hr_admin") {
      return [
        {
          label: "Team Members",
          value: stats.teamMembers || 0,
          icon: "fa-users",
          subtitle: "In your team",
        },
        {
          label: "Present Today",
          value: stats.presentToday || 0,
          icon: "fa-check-circle",
          subtitle: "Team attendance",
          badgeColor: "bg-emerald-100 text-emerald-700",
        },
        {
          label: "Pending Leaves",
          value: stats.pendingLeaves || 0,
          icon: "fa-calendar-times",
          subtitle: "Team requests",
          badgeColor: "bg-orange-100 text-orange-700",
        },
        {
          label: "Work Assigned",
          value: stats.workAssignedByMe || 0,
          icon: "fa-tasks",
          subtitle: "By you",
        },
      ];
    } else {
      // Employee
      return [
        {
          label: "Today's Tasks",
          value: stats.totalTasks || 0,
          icon: "fa-tasks",
          subtitle: "Assigned",
        },
        {
          label: "Completed",
          value: stats.completedTasks || 0,
          icon: "fa-check-circle",
          subtitle: "Today",
          badgeColor: "bg-emerald-100 text-emerald-700",
        },
        {
          label: "Pending Leaves",
          value: stats.pendingLeaves || 0,
          icon: "fa-calendar-times",
          subtitle: "Requests",
          badgeColor: "bg-orange-100 text-orange-700",
        },
        {
          label: "Work Priority",
          value: "High",
          icon: "fa-fire",
          subtitle: "Focus area",
        },
      ];
    }
  }

  const summaryCards = getSummaryCards();

  return (
    <div className="min-h-screen bg-[#f7f7f7] p-4 sm:p-6">
      {/* Header with Greeting */}
      <div className="mb-6">
        <h1 className="text-3xl font-black text-[#171717]">
          Welcome, {user.name || "User"}
        </h1>
        <p className="mt-1 text-sm font-semibold text-[#666]">
          {userEmail && <span>{userEmail} | </span>}
          {new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>

      {/* Summary Cards */}
      {summaryCards.length > 0 && (
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {summaryCards.map((card, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm hover:shadow-md transition"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-xs font-bold text-[#999] uppercase flex items-center gap-1">
                    {card.icon && <i className={`fas ${card.icon}`}></i>}
                    {card.label}
                  </p>
                  <p className="mt-2 text-2xl font-black text-[#171717]">
                    {loading ? "-" : card.value}
                  </p>
                  {card.subtitle && (
                    <p className="mt-1 text-[11px] font-semibold text-[#666]">
                      {card.subtitle}
                    </p>
                  )}
                </div>
                {card.badge && (
                  <span
                    className={`inline-flex rounded-full px-2 py-1 text-xs font-bold ${
                      card.badgeColor || "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {card.badge}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin h-8 w-8 border-4 border-[#e32028] border-t-transparent rounded-full"></div>
        </div>
      )}

      {/* Main Content */}
      {!loading && (
        <div className="space-y-6">
          {/* Attendance Widget */}
          <AttendanceWidget
            todayAttendance={todayAttendance}
            onAttendanceUpdate={(record) => setTodayAttendance(record)}
            loading={loading}
            allowCheckOut={true}
          />

          {/* Work Widget */}
          {(todayWork.length > 0 || !loading) && (
            <WorkWidget
              todayWork={todayWork}
              onViewWork={() => {
                if (userRole === "super_admin") {
                  navigate("/super-admin/workspace/work");
                } else if (userRole === "manager" || userRole === "hr_admin") {
                  navigate("/manager/workspace/work");
                } else {
                  navigate("/employee/workspace/work");
                }
              }}
              loading={loading}
              maxItems={4}
            />
          )}

          {/* Leave Counter Widget */}
          <LeaveCounterWidget
            pendingLeaveCount={pendingLeaveCount}
            onViewLeaves={() => {
              if (userRole === "super_admin") {
                navigate("/super-admin/workspace/leaves");
              } else if (userRole === "manager" || userRole === "hr_admin") {
                navigate("/manager/workspace/leaves");
              } else {
                navigate("/employee/workspace/leaves");
              }
            }}
            loading={loading}
          />

          {/* Quick Actions Section */}
          {userRole !== "employee" && (
            <div className="rounded-2xl border border-[#e8e8e8] bg-white p-6 shadow-sm">
              <h2 className="text-lg font-black text-[#171717] mb-4">
                <i className="fas fa-bolt mr-2 text-[#e32028]"></i>Quick Actions
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
                {userRole === "super_admin" && (
                  <>
                    <button
                      onClick={() => navigate("/super-admin/workspace/employees")}
                      className="rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 px-4 py-3 text-sm font-black text-white transition hover:from-blue-600 hover:to-blue-700 flex items-center justify-center gap-2"
                    >
                      <i className="fas fa-users"></i> All Employees
                    </button>
                    <button
                      onClick={() => navigate("/super-admin/workspace/attendance")}
                      className="rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 px-4 py-3 text-sm font-black text-white transition hover:from-emerald-600 hover:to-emerald-700 flex items-center justify-center gap-2"
                    >
                      <i className="fas fa-calendar-check"></i> Attendance
                    </button>
                    <button
                      onClick={() => navigate("/super-admin/workspace/work")}
                      className="rounded-lg bg-gradient-to-br from-purple-500 to-purple-600 px-4 py-3 text-sm font-black text-white transition hover:from-purple-600 hover:to-purple-700 flex items-center justify-center gap-2"
                    >
                      <i className="fas fa-tasks"></i> All Work
                    </button>
                    <button
                      onClick={() => navigate("/super-admin/workspace/reports")}
                      className="rounded-lg bg-gradient-to-br from-orange-500 to-orange-600 px-4 py-3 text-sm font-black text-white transition hover:from-orange-600 hover:to-orange-700 flex items-center justify-center gap-2"
                    >
                      <i className="fas fa-chart-bar"></i> Reports
                    </button>
                  </>
                )}

                {(userRole === "manager" || userRole === "hr_admin") && (
                  <>
                    <button
                      onClick={() => navigate("/manager/workspace/attendance")}
                      className="rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 px-4 py-3 text-sm font-black text-white transition hover:from-emerald-600 hover:to-emerald-700 flex items-center justify-center gap-2"
                    >
                      <i className="fas fa-calendar-check"></i> Attendance
                    </button>
                    <button
                      onClick={() => navigate("/manager/workspace/work")}
                      className="rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 px-4 py-3 text-sm font-black text-white transition hover:from-blue-600 hover:to-blue-700 flex items-center justify-center gap-2"
                    >
                      <i className="fas fa-tasks"></i> Assign Work
                    </button>
                    <button
                      onClick={() => navigate("/manager/workspace/leaves")}
                      className="rounded-lg bg-gradient-to-br from-orange-500 to-orange-600 px-4 py-3 text-sm font-black text-white transition hover:from-orange-600 hover:to-orange-700 flex items-center justify-center gap-2"
                    >
                      <i className="fas fa-calendar-times"></i> Leaves
                    </button>
                    <button
                      onClick={() => navigate("/manager/workspace/reports")}
                      className="rounded-lg bg-gradient-to-br from-purple-500 to-purple-600 px-4 py-3 text-sm font-black text-white transition hover:from-purple-600 hover:to-purple-700 flex items-center justify-center gap-2"
                    >
                      <i className="fas fa-file-alt"></i> Reports
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
