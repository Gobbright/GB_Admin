import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { adminConfig as managerConfig } from "./components/Manager/config";
import { employeeConfig } from "./components/Employee/config";
import RoleFeaturePage from "./components/Shared/Layout/RoleFeaturePage/RoleFeaturePage";
import { getRoleRouteEntries } from "./components/Shared/Routing/roleRoutes";
import { superAdminConfig } from "./components/SuperAdmin/config";
import ToastContainer from "./components/Shared/UI/Toast";
import GlobalLoadingIndicator from "./components/Shared/UI/GlobalLoadingIndicator";

const AdminPage = lazy(() => import("./components/Admin/Auth/AdminPage"));
const AttendancePage = lazy(() => import("./components/Manager/Attendance/AttendancePage"));
const WelcomePage = lazy(() => import("./components/Shared/Auth/WelcomePage/WelcomePage"));
const RoleLogin = lazy(() => import("./components/Shared/Auth/RoleLogin/RoleLogin"));
const EmployeeAttendancePage = lazy(() => import("./components/Employee/Attendance/PersonalAttendancePage"));
const EmployeeTeamAttendancePage = lazy(() => import("./components/Employee/Attendance/TeamAttendancePage"));
const EmployeeTaskTrackerPage = lazy(() => import("./components/Employee/Work/TaskTrackerPage"));
const TeamAttendancePage = lazy(() => import("./components/Shared/Features/Attendance/TeamAttendancePage"));
const SuperAdminPeoplePage = lazy(() => import("./components/SuperAdmin/People/SuperAdminPeoplePage"));
const SuperAdminPersonDetailPage = lazy(() => import("./components/SuperAdmin/People/SuperAdminPersonDetailPage"));
const EmployeeLeavePage = lazy(() => import("./components/Employee/Leave/EmployeeLeavePage"));
const EmployeeProfilePage = lazy(() => import("./components/Employee/Profile/EmployeeProfilePage"));
const DepartmentEmployeesPage = lazy(() => import("./components/Manager/Team/DepartmentEmployeesPage"));
const ManagerAllAttendancePage = lazy(() => import("./components/Manager/Attendance/AllAttendance/AllAttendancePage"));
const ManagerMyAttendancePage = lazy(() => import("./components/Manager/Attendance/MyAttendance/MyAttendancePage"));
const ManagerTeamAttendancePage = lazy(() => import("./components/Manager/Attendance/TeamAttendancePage"));
const ManagerWorkManagementPage = lazy(() => import("./components/Manager/Work/WorkManagementPage"));
const ManagerOverallLeadsPage = lazy(() => import("./components/Manager/Work/OverallLeadsPage"));
const ManagerReportManagementPage = lazy(() => import("./components/Manager/Reports/ReportManagementPage"));
const ManagerLeaveRequestsPage = lazy(() => import("./components/Manager/Leave/LeaveRequests/LeaveRequestsPage"));
const ManagerMyLeavePage = lazy(() => import("./components/Manager/Leave/MyLeave/MyLeavePage"));
const TaskTrackerPage = lazy(() => import("./components/Shared/Features/Tasks/TaskTrackerPage"));
const SuperAdminAllWorkPage = lazy(() => import("./components/SuperAdmin/Work/AllWorkPage"));
const CrmDataPage = lazy(() => import("./components/Shared/Features/CRM/CrmDataPage"));
const ReportsTargetsPage = lazy(() => import("./components/Shared/Features/Reports/ReportsTargetsPage"));
const SuperAdminSalaryDetailsPage = lazy(() => import("./components/SuperAdmin/Payroll/SuperAdminSalaryDetailsPage"));
const SuperAdminPayslipsPage = lazy(() => import("./components/SuperAdmin/Payroll/SuperAdminPayslipsPage"));
const LeaveRequestsReviewPage = lazy(() => import("./components/Shared/Features/Leave/LeaveRequestsReviewPage"));
const ApprovalRequestsPage = lazy(() => import("./components/SuperAdmin/Approvals/ApprovalRequestsPage"));
const SuperAdminAddEmployeePage = lazy(() => import("./components/SuperAdmin/People/SuperAdminAddEmployeePage"));
const SuperAdminWorkspace = lazy(() => import("./components/SuperAdmin/SuperAdminWorkspace"));
const ManagerWorkspace = lazy(() => import("./components/Manager/ManagerWorkspace"));
const EmployeeWorkspace = lazy(() => import("./components/Employee/EmployeeWorkspace"));
const AllLeadsPage = lazy(() => import("./components/Manager/Work/Work/AllLeads"));
const ManagerAddLeadPage = lazy(() => import("./components/Manager/Work/AddLeadPage"));
const EmployeeAddLeadPage = lazy(() => import("./components/Employee/Work/AddLeadPage"));
const ManagerNewLeadPage = lazy(() => import("./components/Manager/Work/ManagerNewLeadPage"));
const ManagerImportLeadPage = lazy(() => import("./components/Manager/Work/ManagerImportLeadPage"));
const EmployeeNewLeadPage = lazy(() => import("./components/Employee/Work/NewLeadPage"));
const EmployeeImportLeadPage = lazy(() => import("./components/Employee/Work/ImportLeadPage"));
const SalesManagerAddLeadPage = lazy(() => import("./components/Manager/Work/SalesTeam/AddLeadPage"));
const SalesManagerImportLeadPage = lazy(() => import("./components/Manager/Work/SalesTeam/ImportLeadPage"));
const SalesEmployeeAddLeadPage = lazy(() => import("./components/Employee/Work/SalesTeam/AddLeadPage"));
const SalesEmployeeImportLeadPage = lazy(() => import("./components/Employee/Work/SalesTeam/ImportLeadPage"));
const SalesHeadLeadsPage = lazy(() => import("./components/Shared/Features/Sales/SalesHeadLeads"));
const DailyReportsPage = lazy(() => import("./components/Shared/Features/Reports/DailyReportsPage"));
const CrmAllLeadsPage = lazy(() => import("./components/Shared/Features/CRM/CrmAllLeads"));
const SalesEmployeeLeadsPage = lazy(() => import("./components/Employee/Work/SalesEmployeeLeads"));
const SalesEmployeeNewClientPage = lazy(() => import("./components/Employee/Work/SalesEmployeeNewClient"));
const SalesEmployeeTargetLeadsPage = lazy(() => import("./components/Employee/Work/SalesEmployeeTargetLeads"));
const SuperAdminDailyAttendancePage = lazy(() => import("./components/SuperAdmin/Attendance/DailyAttendancePage"));
const VideoLibraryPage = lazy(() => import("./components/Shared/Features/Videos/VideoLibraryPage"));
const NotificationsPage = lazy(() => import("./components/Shared/Features/Notifications/NotificationsPage"));

const ROLE_WORKSPACES = [
  { config: superAdminConfig, Workspace: SuperAdminWorkspace },
  { config: managerConfig, Workspace: ManagerWorkspace },
  { config: employeeConfig, Workspace: EmployeeWorkspace },
];

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f7f7f7]">
      <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 shadow-lg">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-red-100 border-t-[#e32028]" />
        <span className="text-sm font-black text-[#171717]">Loading...</span>
      </div>
    </div>
  );
}

function createRoleRoute({ config, Workspace }) {
  const entries = getRoleRouteEntries(config);
  function renderRolePage(section, item) {
    const page = item?.page || (!item && section.page);
    let activeUser = {};
    try {
      activeUser = JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      activeUser = {};
    }
    const salesIdentity = [
      activeUser.department,
      activeUser.team,
      activeUser.position,
      activeUser.designation,
      activeUser.reportsTo,
    ].join(" ").toLowerCase();
    const isSalesEmployee = activeUser.role === "employee"
      && (salesIdentity.includes("sales") || String(activeUser.reportsTo || "").toUpperCase() === "SALES001");
    if (page === "personal-attendance") {
      return config.role === "admin" ? <ManagerMyAttendancePage /> : <EmployeeAttendancePage />;
    }
    if (page === "team-attendance") {
      if (config.role === "admin") return <ManagerAllAttendancePage />;
      if (config.role === "employee") return <EmployeeTeamAttendancePage />;
      return <TeamAttendancePage />;
    }
    if (page === "team-attendance-overall") {
      return config.role === "admin"
        ? <ManagerAllAttendancePage overall />
        : <TeamAttendancePage initialMode="overall" />;
    }
    if (page === "department-employees") return <DepartmentEmployeesPage />;
    if (page === "manager-details") return <DepartmentEmployeesPage managersOnly />;
    if (page === "task-tracker" || page === "employee-assigned-work" || page === "employee-work-notifications") return <EmployeeTaskTrackerPage view="notifications" />;
    if (page === "employee-completed-work" || page === "employee-work-my-visits") return <EmployeeTaskTrackerPage view="my-visits" />;
    if (page === "employee-work-progress") return <EmployeeTaskTrackerPage view="progress" />;
    if (page === "employee-work-follow-up") return <EmployeeTaskTrackerPage view="follow-up" />;
    if (page === "employee-work-pending") return <EmployeeTaskTrackerPage view="pending" />;
    if (page === "employee-work-new-entry") return <EmployeeTaskTrackerPage view="new-entry" />;
    if (page === "employee-work-target") return <EmployeeTaskTrackerPage view="target" />;
    if (page === "employee-add-lead") return <EmployeeAddLeadPage />;
    if (page === "manager-add-client") {
      return <ManagerWorkManagementPage view="add-client" />;
    }
    if (page === "manager-add-lead") return <ManagerAddLeadPage />;
    if (page === "manager-assign-work") {
      return <ManagerWorkManagementPage mode="assign" assignmentType="work" title="Assign Employee Work" />;
    }
    if (page === "manager-assign-target") {
      return <ManagerWorkManagementPage mode="assign" assignmentType="target" title="Assign Employee Target" />;
    }
    if (page === "manager-assigned-work") {
      return <ManagerWorkManagementPage mode="view" view="assigned" assignmentType="all" title="Assigned Team Work" />;
    }
    if (page === "manager-in-progress-work") {
      return <ManagerWorkManagementPage mode="view" view="in-progress" assignmentType="all" title="Team Work In Progress" />;
    }
    if (page === "manager-pending-work") {
      return <ManagerWorkManagementPage mode="view" view="pending" assignmentType="all" title="Pending Team Work" />;
    }
    if (page === "manager-completed-work") {
      return <ManagerWorkManagementPage mode="view" view="completed" assignmentType="all" title="Completed Team Work" />;
    }
    if (page === "manager-work-dashboard") return <ManagerWorkManagementPage view="dashboard" />;
    if (page === "manager-work-records") return <ManagerWorkManagementPage view="records" />;
    if (page === "manager-work-add-client") return <ManagerWorkManagementPage view="add-client" />;
    if (page === "manager-work-target") return <ManagerWorkManagementPage view="target" />;
    if (page === "manager-work-assign") return <ManagerWorkManagementPage view="assign" />;
    if (page === "manager-work-crm-leads") return <CrmAllLeadsPage />;
    if (page === "manager-work-assign-work") return <ManagerWorkManagementPage view="assign-work" />;
    if (page === "manager-work-assigned-work") return <ManagerWorkManagementPage view="assigned-work" />;
    if (page === "manager-work-process-work") return <ManagerWorkManagementPage view="process-work" />;
    if (page === "manager-work-follow-up") return <ManagerWorkManagementPage view="follow-up" />;
    if (page === "manager-work-pending-work") return <ManagerWorkManagementPage view="pending-work" />;
    if (page === "manager-work-completed-work") return <ManagerWorkManagementPage view="completed-work" />;
    if (page === "manager-work-pending") return <ManagerWorkManagementPage view="pending" />;
    if (page === "manager-work-reports" || page === "manager-completed-work") return <ManagerWorkManagementPage view="reports" />;
    if (page === "manager-work-management") return <ManagerWorkManagementPage view="management" />;
    if (page === "overall-leads") return <ManagerOverallLeadsPage />;
    if (page === "super-admin-all-work") return <SuperAdminAllWorkPage />;
    if (page === "super-admin-assign-work") {
      return <TaskTrackerPage mode="assign" assignmentType="work" title="Assign Work to Manager or Employee" />;
    }
    if (page === "super-admin-assign-target") {
      return <TaskTrackerPage mode="assign" assignmentType="target" title="Assign Target to Manager or Employee" />;
    }
    if (page === "super-admin-assigned-work") return <SuperAdminAllWorkPage view="assigned" />;
    if (page === "super-admin-in-progress-work") return <SuperAdminAllWorkPage view="in-progress" />;
    if (page === "super-admin-completed-work") return <SuperAdminAllWorkPage view="completed" />;
    if (page === "crm-sales-data") return <CrmDataPage />;
    if (page === "assign-task") {
      return config.role === "admin" ? <ManagerWorkManagementPage /> : <TaskTrackerPage mode="assign" />;
    }
    if (page === "daily-report") {
      return config.role === "admin" ? <ManagerReportManagementPage type="daily" /> : <ReportsTargetsPage type="daily" />;
    }
    if (page === "monthly-report") {
      return config.role === "admin" ? <ManagerReportManagementPage type="monthly" /> : <ReportsTargetsPage type="monthly" />;
    }
    if (page === "employee-report") {
      return config.role === "admin" ? <ManagerReportManagementPage type="employee" /> : <ReportsTargetsPage type="employee" />;
    }
    if (page === "all-reports") return <ReportsTargetsPage type="all" />;
    if (page === "employee-target") {
      return config.role === "admin" ? <ManagerReportManagementPage type="target" /> : <ReportsTargetsPage type="target" />;
    }
    if (page === "super-admin-all-users") return <SuperAdminPeoplePage type="all" basePath={config.basePath} />;
    if (page === "super-admin-employees") return <SuperAdminPeoplePage type="employees" basePath={config.basePath} />;
    if (page === "super-admin-admins") return <SuperAdminPeoplePage type="admins" basePath={config.basePath} />;
    if (page === "leave-apply") {
      return config.role === "admin" ? <ManagerMyLeavePage mode="apply" /> : <EmployeeLeavePage mode="apply" />;
    }
    if (page === "leave-history") {
      return config.role === "admin" ? <ManagerMyLeavePage mode="history" /> : <EmployeeLeavePage mode="history" />;
    }
    if (page === "permission-request") {
      return config.role === "admin" ? <ManagerMyLeavePage mode="permission" /> : <EmployeeLeavePage mode="permission" />;
    }
    if (page === "employee-profile") return <EmployeeProfilePage />;
    if (page === "super-admin-salary-details") return <SuperAdminSalaryDetailsPage />;
    if (page === "super-admin-payslips") return <SuperAdminPayslipsPage />;
    if (page === "super-admin-add-employee") return <SuperAdminAddEmployeePage />;
    if (page === "super-admin-add-manager") return <SuperAdminAddEmployeePage accountType="manager" />;
    if (page === "manager-leave-requests") return <ManagerLeaveRequestsPage />;
    if (page === "manager-permission-requests") return <ManagerLeaveRequestsPage filterType="permission" />;
    if (page === "manager-leave-history") return <ManagerLeaveRequestsPage history />;
    if (page === "manager-permission-history") return <ManagerLeaveRequestsPage history filterType="permission" />;
    if (page === "super-admin-all-leaves") return <LeaveRequestsReviewPage scope="super_admin" viewMode="history" />;
    if (page === "super-admin-leave-requests") return <LeaveRequestsReviewPage scope="super_admin" filterStatus="pending" />;
    if (page === "super-admin-approved-leaves") return <LeaveRequestsReviewPage scope="super_admin" filterStatus="approved" />;
    if (page === "super-admin-rejected-leaves") return <LeaveRequestsReviewPage scope="super_admin" filterStatus="rejected" />;
    if (page === "super-admin-permission-requests") return <LeaveRequestsReviewPage scope="super_admin" filterType="permission" />;
    if (page === "approval-requests") return <ApprovalRequestsPage />;
    if (page === "all-leads") {
      return config.role === "admin" ? <ManagerOverallLeadsPage /> : <AllLeadsPage />;
    }
    if (page === "sales-head-leads") return <SalesHeadLeadsPage />;
    if (page === "sales-employee-new-client") {
      return <SalesEmployeeNewClientPage />;
    }
    if (page === "employee-my-leads") {
      return <SalesEmployeeLeadsPage />;
    }
    if (page === "sales-employee-leads") {
      return <EmployeeTaskTrackerPage view="my-leads" />;
    }
    if (page === "sales-employee-target-leads") {
      return <SalesEmployeeTargetLeadsPage />;
    }
    if (page === "daily-report") return <DailyReportsPage />;
    if (page === "crm-all-leads") return <CrmAllLeadsPage />;
    if (page === "videos") return <VideoLibraryPage scope={config.role} />;
    if (page === "notifications") return <NotificationsPage />;
    return <RoleFeaturePage config={config} section={section} item={item} />;
  }

  return (
    <Route key={config.role} path={config.basePath} element={<Workspace />}>
      {config.role === "super_admin" ? (
        <>
          <Route path="attendance/daily-attendance" element={<SuperAdminDailyAttendancePage />} />
          <Route path="payroll/payslips" element={<SuperAdminPayslipsPage />} />
          <Route path="employees/edit-employee/:employeeId" element={<SuperAdminAddEmployeePage mode="edit" />} />
          <Route path="admins/edit-manager/:employeeId" element={<SuperAdminAddEmployeePage accountType="manager" mode="edit" />} />
        </>
      ) : null}
      {config.role === "employee" ? (
        <>
          <Route path="work/my-all-work" element={<EmployeeTaskTrackerPage view="notifications" />} />
          <Route path="work/assigned-work" element={<EmployeeTaskTrackerPage view="notifications" />} />
          <Route path="work/today-works" element={<EmployeeTaskTrackerPage view="notifications" />} />
          <Route path="work/progress" element={<EmployeeTaskTrackerPage view="progress" />} />
          <Route path="work/follow-up" element={<EmployeeTaskTrackerPage view="follow-up" />} />
          <Route path="work/pending" element={<EmployeeTaskTrackerPage view="pending" />} />
          <Route path="work/report" element={<EmployeeTaskTrackerPage view="my-visits" />} />
          <Route path="work/my-visits" element={<EmployeeTaskTrackerPage view="my-visits" />} />
          <Route path="work/completed" element={<EmployeeTaskTrackerPage view="my-visits" />} />
          <Route path="work/close-won" element={<EmployeeTaskTrackerPage view="close-won" />} />
          <Route path="work/close-lost" element={<EmployeeTaskTrackerPage view="close-lost" />} />
          <Route path="work/reports" element={<EmployeeTaskTrackerPage view="reports" />} />
          <Route path="work/new-entry" element={<EmployeeTaskTrackerPage view="new-entry" />} />
          <Route path="work/target" element={<EmployeeTaskTrackerPage view="target" />} />
          <Route path="work/my-leads" element={<EmployeeTaskTrackerPage view="my-leads" />} />
          <Route path="work/leads-and-clients" element={<EmployeeTaskTrackerPage view="my-leads" />} />
          <Route path="work/lead-and-client" element={<EmployeeTaskTrackerPage view="my-leads" />} />
          <Route path="work/new-lead" element={<EmployeeNewLeadPage />} />
          <Route path="work/import-lead" element={<EmployeeImportLeadPage />} />
          <Route path="work/sales-team/add-lead" element={<SalesEmployeeAddLeadPage />} />
          <Route path="work/sales-team/import-lead" element={<SalesEmployeeImportLeadPage />} />
          <Route path="leave/leave-history" element={<EmployeeLeavePage mode="history" />} />
        </>
      ) : null}
      {config.role === "admin" ? (
        <>
          <Route path="attendance/team-attendance" element={<ManagerTeamAttendancePage />} />
          <Route path="work/add-client" element={<ManagerWorkManagementPage view="add-client" />} />
          <Route path="work/assign" element={<ManagerWorkManagementPage view="assign" />} />
          <Route path="work/leads-and-clients" element={<ManagerWorkManagementPage view="assign" />} />
          <Route path="work/crm-leads" element={<CrmAllLeadsPage />} />
          <Route path="work/assign-work" element={<ManagerWorkManagementPage view="assign-work" />} />
          <Route path="work/assigned-work" element={<ManagerWorkManagementPage view="assigned-work" />} />
          <Route path="work/process-work" element={<ManagerWorkManagementPage view="process-work" />} />
          <Route path="work/follow-up" element={<ManagerWorkManagementPage view="follow-up" />} />
          <Route path="work/pending-work" element={<ManagerWorkManagementPage view="pending-work" />} />
          <Route path="work/completed-work" element={<ManagerWorkManagementPage view="completed-work" />} />
          <Route path="work/reports" element={<ManagerWorkManagementPage view="reports" />} />
          <Route path="work/target" element={<ManagerWorkManagementPage view="target" />} />
          <Route path="work/new-lead" element={<ManagerNewLeadPage />} />
          <Route path="work/import-lead" element={<ManagerImportLeadPage />} />
          <Route path="work/sales-team/add-lead" element={<SalesManagerAddLeadPage />} />
          <Route path="work/sales-team/import-lead" element={<SalesManagerImportLeadPage />} />
          <Route path="leave/leave-history" element={<ManagerMyLeavePage mode="history" />} />
        </>
      ) : null}
      {entries.map(({ item, key, path, section }) => (
        path === null ? (
          <Route
            key={key}
            index
            element={renderRolePage(section)}
          />
        ) : (
          <Route
            key={key}
            path={path}
            element={renderRolePage(section, item)}
          />
        )
      ))}
    </Route>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastContainer />
      <GlobalLoadingIndicator />
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/login/:role" element={<RoleLogin />} />
          <Route path="/role-login" element={<Navigate to="/" replace />} />
          <Route path="/super-admin/person/:employeeId" element={<SuperAdminPersonDetailPage />} />

          {ROLE_WORKSPACES.map(createRoleRoute)}

          <Route path="/admin" element={<AdminPage />} />
          <Route path="/attendance" element={<AttendancePage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
