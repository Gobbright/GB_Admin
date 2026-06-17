import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { adminConfig as managerConfig } from "./components/Level2/HeadOfSales/Manager/config";
import { employeeConfig } from "./components/Level3/ThangaDurai/Employee/config";
import RoleFeaturePage from "./components/Shared/Layout/RoleFeaturePage/RoleFeaturePage";
import { getRoleRouteEntries } from "./components/Shared/Routing/roleRoutes";
import { superAdminConfig } from "./components/Level1/Chairman/SuperAdmin/config";
import ToastContainer from "./components/Shared/UI/Toast";
import GlobalLoadingIndicator from "./components/Shared/UI/GlobalLoadingIndicator";

const AdminPage = lazy(() => import("./components/Level2/Administration/Admin/Auth/AdminPage"));
const AttendancePage = lazy(() => import("./components/Level2/HeadOfSales/Manager/Attendance/AttendancePage"));
const WelcomePage = lazy(() => import("./components/Shared/Auth/WelcomePage/WelcomePage"));
const RoleLogin = lazy(() => import("./components/Shared/Auth/RoleLogin/RoleLogin"));
const ManagerDashboard = lazy(() => import("./pages/ManagerDashboard"));
const EmployeeDashboard = lazy(() => import("./pages/EmployeeDashboard"));
const AssignWorkPage = lazy(() => import("./pages/AssignWorkPage"));
const EmployeeAttendancePage = lazy(() => import("./components/Level3/ThangaDurai/Employee/Attendance/PersonalAttendancePage"));
const EmployeeTeamAttendancePage = lazy(() => import("./components/Level3/ThangaDurai/Employee/Attendance/TeamAttendancePage"));
const EmployeeTaskTrackerPage = lazy(() => import("./components/Level3/ThangaDurai/Employee/Work/TaskTrackerPage"));
const TeamAttendancePage = lazy(() => import("./components/Shared/Features/Attendance/TeamAttendancePage"));
const SuperAdminPeoplePage = lazy(() => import("./components/Level1/Chairman/SuperAdmin/People/SuperAdminPeoplePage"));
const SuperAdminPersonDetailPage = lazy(() => import("./components/Level1/Chairman/SuperAdmin/People/SuperAdminPersonDetailPage"));
const EmployeeLeavePage = lazy(() => import("./components/Level3/ThangaDurai/Employee/Leave/EmployeeLeavePage"));
const EmployeeProfilePage = lazy(() => import("./components/Level3/ThangaDurai/Employee/Profile/EmployeeProfilePage"));
const DepartmentEmployeesPage = lazy(() => import("./components/Level2/HeadOfSales/Manager/Team/DepartmentEmployeesPage"));
const ManagerAllAttendancePage = lazy(() => import("./components/Level2/HeadOfSales/Manager/Attendance/AllAttendance/AllAttendancePage"));
const ManagerMyAttendancePage = lazy(() => import("./components/Level2/HeadOfSales/Manager/Attendance/MyAttendance/MyAttendancePage"));
const ManagerTeamAttendancePage = lazy(() => import("./components/Level2/HeadOfSales/Manager/Attendance/TeamAttendancePage"));
const ManagerWorkManagementPage = lazy(() => import("./components/Level2/HeadOfSales/Manager/Work/WorkManagementPage"));
const ManagerOverallLeadsPage = lazy(() => import("./components/Level2/HeadOfSales/Manager/Work/OverallLeadsPage"));
const ManagerReportManagementPage = lazy(() => import("./components/Level2/HeadOfSales/Manager/Reports/ReportManagementPage"));
const ManagerLeaveRequestsPage = lazy(() => import("./components/Level2/HeadOfSales/Manager/Leave/LeaveRequests/LeaveRequestsPage"));
const ManagerMyLeavePage = lazy(() => import("./components/Level2/HeadOfSales/Manager/Leave/MyLeave/MyLeavePage"));
const TaskTrackerPage = lazy(() => import("./components/Shared/Features/Tasks/TaskTrackerPage"));
const SuperAdminAllWorkPage = lazy(() => import("./components/Level1/Chairman/SuperAdmin/Work/AllWorkPage"));
const CrmDataPage = lazy(() => import("./components/Shared/Features/CRM/CrmDataPage"));
const ReportsTargetsPage = lazy(() => import("./components/Shared/Features/Reports/ReportsTargetsPage"));
const RoleDashboardPage = lazy(() => import("./components/Shared/Features/Dashboard/RoleDashboardPage"));
const SuperAdminSalaryDetailsPage = lazy(() => import("./components/Level1/Chairman/SuperAdmin/Payroll/SuperAdminSalaryDetailsPage"));
const SuperAdminPayslipsPage = lazy(() => import("./components/Level1/Chairman/SuperAdmin/Payroll/SuperAdminPayslipsPage"));
const LeaveRequestsReviewPage = lazy(() => import("./components/Shared/Features/Leave/LeaveRequestsReviewPage"));
const ApprovalRequestsPage = lazy(() => import("./components/Level1/Chairman/SuperAdmin/Approvals/ApprovalRequestsPage"));
const SuperAdminAddEmployeePage = lazy(() => import("./components/Level1/Chairman/SuperAdmin/People/SuperAdminAddEmployeePage"));
const SuperAdminWorkspace = lazy(() => import("./components/Level1/Chairman/SuperAdmin/SuperAdminWorkspace"));
const ManagerWorkspace = lazy(() => import("./components/Level2/HeadOfSales/Manager/ManagerWorkspace"));
const EmployeeWorkspace = lazy(() => import("./components/Level3/ThangaDurai/Employee/EmployeeWorkspace"));
const AllLeadsPage = lazy(() => import("./components/Level2/HeadOfSales/Manager/Work/Work/AllLeads"));
const ManagerAddLeadPage = lazy(() => import("./components/Level2/HeadOfSales/Manager/Work/AddLeadPage"));
const EmployeeAddLeadPage = lazy(() => import("./components/Level3/ThangaDurai/Employee/Work/AddLeadPage"));
const ManagerNewLeadPage = lazy(() => import("./components/Level2/HeadOfSales/Manager/Work/ManagerNewLeadPage"));
const ManagerImportLeadPage = lazy(() => import("./components/Level2/HeadOfSales/Manager/Work/ManagerImportLeadPage"));
const EmployeeNewLeadPage = lazy(() => import("./components/Level3/ThangaDurai/Employee/Work/NewLeadPage"));
const EmployeeImportLeadPage = lazy(() => import("./components/Level3/ThangaDurai/Employee/Work/ImportLeadPage"));
const SalesManagerAddLeadPage = lazy(() => import("./components/Level2/HeadOfSales/Manager/Work/SalesTeam/AddLeadPage"));
const SalesManagerImportLeadPage = lazy(() => import("./components/Level2/HeadOfSales/Manager/Work/SalesTeam/ImportLeadPage"));
const SalesEmployeeAddLeadPage = lazy(() => import("./components/Level3/ThangaDurai/Employee/Work/SalesTeam/AddLeadPage"));
const SalesEmployeeImportLeadPage = lazy(() => import("./components/Level3/ThangaDurai/Employee/Work/SalesTeam/ImportLeadPage"));
const SalesHeadLeadsPage = lazy(() => import("./components/Shared/Features/Sales/SalesHeadLeads"));
const DailyReportsPage = lazy(() => import("./components/Shared/Features/Reports/DailyReportsPage"));
const LastReportPage = lazy(() => import("./components/Shared/Features/Reports/LastReportPage"));
const CrmAllLeadsPage = lazy(() => import("./components/Shared/Features/CRM/CrmAllLeads"));
const SalesEmployeeLeadsPage = lazy(() => import("./components/Level3/ThangaDurai/Employee/Work/SalesEmployeeLeads"));
const SalesEmployeeNewClientPage = lazy(() => import("./components/Level3/ThangaDurai/Employee/Work/SalesEmployeeNewClient"));
const SalesEmployeeTargetLeadsPage = lazy(() => import("./components/Level3/ThangaDurai/Employee/Work/SalesEmployeeTargetLeads"));
const SuperAdminDailyAttendancePage = lazy(() => import("./components/Level1/Chairman/SuperAdmin/Attendance/DailyAttendancePage"));
const VideoLibraryPage = lazy(() => import("./components/Shared/Features/Videos/VideoLibraryPage"));
const NotificationsPage = lazy(() => import("./components/Shared/Features/Notifications/NotificationsPage"));
const AllEmployeesBoxView = lazy(() => import("./components/Level1/Chairman/SuperAdmin/Employees/AllEmployeesBoxView"));
const AllLeadsView = lazy(() => import("./components/Level1/Chairman/SuperAdmin/Work/AllLeadsView"));
const LeaveAndPermissionManagement = lazy(() => import("./components/Level1/Chairman/SuperAdmin/Leave/LeaveAndPermissionManagement"));
const AllEmployeesLeaveView = lazy(() => import("./components/Level1/Chairman/SuperAdmin/Leave/AllEmployeesLeaveView"));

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

function ImportDisabledPage() {
  return (
    <div className="mx-auto max-w-3xl p-4 sm:p-6">
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Import Disabled</p>
        <h1 className="mt-2 text-2xl font-black text-[#171717]">Lead import is disabled</h1>
        <p className="mt-2 text-sm font-semibold leading-6 text-[#666]">
          Add leads from the New Lead form only.
        </p>
      </section>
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
      && (salesIdentity.includes("sales")
        || salesIdentity.includes("crm")
        || salesIdentity.includes("business development")
        || String(activeUser.reportsTo || "").toUpperCase() === "SALES001"
        || String(activeUser.reportsTo || "").toUpperCase() === "CRM001");
    if (page === "employee-dashboard") return <RoleDashboardPage role="employee" />;
    if (page === "manager-dashboard") return <RoleDashboardPage role="manager" />;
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
    if (page === "employee-work-reports") return <EmployeeTaskTrackerPage view="reports" />;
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
    if (page === "super-admin-all-employees-box") return <AllEmployeesBoxView />;
    if (page === "super-admin-all-leads") return <AllLeadsView />;
    if (page === "super-admin-leave-permission") return <LeaveAndPermissionManagement />;
    if (page === "super-admin-all-employees-leave") return <AllEmployeesLeaveView />;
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
    if (page === "last-report") return <LastReportPage />;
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
          <Route index element={<EmployeeDashboard />} />
          <Route path="dashboard" element={<EmployeeDashboard />} />
          <Route path="work/my-all-work" element={<EmployeeTaskTrackerPage view="notifications" />} />
          <Route path="work/assigned-work" element={<EmployeeTaskTrackerPage view="notifications" />} />
          <Route path="work/today-works" element={<EmployeeTaskTrackerPage view="notifications" />} />
          <Route path="work/progress" element={<EmployeeTaskTrackerPage view="progress" />} />
          <Route path="work/follow-up" element={<EmployeeTaskTrackerPage view="follow-up" />} />
          <Route path="work/negotiation" element={<EmployeeTaskTrackerPage view="negotiation" />} />
          <Route path="work/pending" element={<EmployeeTaskTrackerPage view="pending" />} />
          <Route path="work/report" element={<EmployeeTaskTrackerPage view="my-visits" />} />
          <Route path="work/my-visits" element={<EmployeeTaskTrackerPage view="my-visits" />} />
          <Route path="work/completed" element={<EmployeeTaskTrackerPage view="my-visits" />} />
          <Route path="work/close-won" element={<EmployeeTaskTrackerPage view="close-won" />} />
          <Route path="work/close-lost" element={<EmployeeTaskTrackerPage view="close-lost" />} />
          <Route path="work/reports" element={<EmployeeTaskTrackerPage view="reports" />} />
          <Route path="work/other" element={<EmployeeTaskTrackerPage view="other" />} />
          <Route path="work/new-entry" element={<EmployeeTaskTrackerPage view="new-entry" />} />
          <Route path="work/target" element={<EmployeeTaskTrackerPage view="target" />} />
          <Route path="work/my-leads" element={<EmployeeTaskTrackerPage view="my-leads" />} />
          <Route path="work/leads-and-clients" element={<EmployeeTaskTrackerPage view="my-leads" />} />
          <Route path="work/lead-and-client" element={<EmployeeTaskTrackerPage view="my-leads" />} />
          <Route path="work/new-lead" element={<EmployeeNewLeadPage />} />
          <Route path="work/import-lead" element={<ImportDisabledPage />} />
          <Route path="work/sales-team/add-lead" element={<SalesEmployeeAddLeadPage />} />
          <Route path="work/sales-team/import-lead" element={<ImportDisabledPage />} />
          <Route path="leave/leave-history" element={<EmployeeLeavePage mode="history" />} />
        </>
      ) : null}
      {config.role === "admin" ? (
        <>
          <Route index element={<ManagerDashboard />} />
          <Route path="dashboard" element={<ManagerDashboard />} />
          <Route path="work/assign-work-modal" element={<AssignWorkPage />} />
          <Route path="attendance/team-attendance" element={<ManagerTeamAttendancePage />} />
          <Route path="work/add-client" element={<ManagerWorkManagementPage view="add-client" />} />
          <Route path="work/assign" element={<ManagerWorkManagementPage view="assign" />} />
          <Route path="work/leads-and-clients" element={<ManagerWorkManagementPage view="assign" />} />
          <Route path="work/crm-leads" element={<CrmAllLeadsPage />} />
          <Route path="work/dashboard" element={<ManagerWorkManagementPage view="dashboard" />} />
          <Route path="work/assign-work" element={<ManagerWorkManagementPage view="assign-work" />} />
          <Route path="work/assigned-work" element={<ManagerWorkManagementPage view="assigned-work" />} />
          <Route path="work/schedule-meeting" element={<ManagerWorkManagementPage view="schedule-meeting" />} />
          <Route path="work/negotiation" element={<ManagerWorkManagementPage view="negotiation" />} />
          <Route path="work/proposal" element={<ManagerWorkManagementPage view="proposal" />} />
          <Route path="work/won-lost" element={<ManagerWorkManagementPage view="won-lost" />} />
          <Route path="work/process-work" element={<ManagerWorkManagementPage view="process-work" />} />
          <Route path="work/follow-up" element={<ManagerWorkManagementPage view="follow-up" />} />
          <Route path="work/pending-work" element={<ManagerWorkManagementPage view="pending-work" />} />
          <Route path="work/completed-work" element={<ManagerWorkManagementPage view="completed-work" />} />
          <Route path="work/reports" element={<ManagerWorkManagementPage view="reports" />} />
          <Route path="work/target" element={<ManagerWorkManagementPage view="target" />} />
          <Route path="work/new-lead" element={<ManagerNewLeadPage />} />
          <Route path="work/import-lead" element={<ImportDisabledPage />} />
          <Route path="work/sales-team/add-lead" element={<SalesManagerAddLeadPage />} />
          <Route path="work/sales-team/import-lead" element={<ImportDisabledPage />} />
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
