import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { adminConfig as managerConfig } from "./pages/Level3/HeadOfSales/Manager/config";
import { employeeConfig } from "./pages/Level4/User1/config";
import RoleFeaturePage from "./components/Shared/Layout/RoleFeaturePage/RoleFeaturePage";
import { getRoleRouteEntries } from "./components/Shared/Routing/roleRoutes";
import { superAdminConfig } from "./pages/Level1/SuperAdmin/config";
import ToastContainer from "./components/Shared/UI/Toast";
import GlobalLoadingIndicator from "./components/Shared/UI/GlobalLoadingIndicator";

const AdminPage = lazy(() => import("./pages/Level2/Administration/Admin/Auth/AdminPage"));
const WelcomePage = lazy(() => import("./components/Shared/Auth/WelcomePage/WelcomePage"));
const RoleLogin = lazy(() => import("./components/Shared/Auth/RoleLogin/RoleLogin"));
const ManagerDashboard = lazy(() => import("./pages/Level3/HeadOfSales/Manager/ManagerDashboard"));
const EmployeeDashboard = lazy(() => import("./pages/EmployeeDashboard"));
const SuperAdminDashboard = lazy(() => import("./pages/Level1/SuperAdmin/SuperAdminDashboard"));
const AssignWorkPageModal = lazy(() => import("./pages/AssignWorkPage"));
const ManagerAssignWorkPage = lazy(() => import("./pages/Level3/HeadOfSales/Manager/Work/AssignWorkPage"));
const EmployeeAttendancePage = lazy(() => import("./pages/Level4/User1/Attendance/PersonalAttendancePage"));
const EmployeeTeamAttendancePage = lazy(() => import("./pages/Level4/User1/Attendance/TeamAttendancePage"));
const EmployeeTaskTrackerPage = lazy(() => import("./pages/Level4/User1/Work/TaskTrackerPage"));
const TeamAttendancePage = lazy(() => import("./pages/Shared/Features/Attendance/TeamAttendancePage"));
const SuperAdminPeoplePage = lazy(() => import("./pages/Level1/SuperAdmin/People/SuperAdminPeoplePage"));
const SuperAdminPersonDetailPage = lazy(() => import("./pages/Level1/SuperAdmin/People/SuperAdminPersonDetailPage"));
const SuperAdminDetailsPage = lazy(() => import("./pages/Level1/SuperAdmin/People/SuperAdminDetailsPage"));
const EmployeeLeavePage = lazy(() => import("./pages/Level4/User1/Leave/EmployeeLeavePage"));
const EmployeeProfilePage = lazy(() => import("./pages/Level4/User1/Profile/EmployeeProfilePage"));
const DepartmentEmployeesPage = lazy(() => import("./pages/Level3/HeadOfSales/Manager/Team/DepartmentEmployeesPage"));
const ManagerAttendancePage = lazy(() => import("./pages/Level3/HeadOfSales/Manager/Attendance/ConsolidatedAttendancePage"));
const ManagerWorkManagementPage = lazy(() => import("./pages/Level3/HeadOfSales/Manager/Work/WorkManagementPage"));
const ManagerOverallLeadsPage = lazy(() => import("./pages/Level3/HeadOfSales/Manager/Work/OverallLeadsPage"));
const ManagerReportManagementPage = lazy(() => import("./pages/Level3/HeadOfSales/Manager/Reports/ReportManagementPage"));
const ManagerLeaveRequestsPage = lazy(() => import("./pages/Level3/HeadOfSales/Manager/Leave/LeaveRequestsPage"));
const ManagerMyLeavePage = lazy(() => import("./pages/Level3/HeadOfSales/Manager/Leave/MyLeavePage"));
const TaskTrackerPage = lazy(() => import("./pages/Shared/Features/Tasks/TaskTrackerPage"));
const SuperAdminAllWorkPage = lazy(() => import("./pages/Level1/SuperAdmin/Work/AllWorkPage"));
const CrmDataPage = lazy(() => import("./pages/Shared/Features/CRM/CrmDataPage"));
const ReportsTargetsPage = lazy(() => import("./pages/Shared/Features/Reports/ReportsTargetsPage"));
const RoleDashboardPage = lazy(() => import("./pages/Shared/Features/Dashboard/RoleDashboardPage"));
const SuperAdminSalaryDetailsPage = lazy(() => import("./pages/Level1/SuperAdmin/Payroll/SuperAdminSalaryDetailsPage"));
const SuperAdminPayslipsPage = lazy(() => import("./pages/Level1/SuperAdmin/Payroll/SuperAdminPayslipsPage"));
const LeaveRequestsReviewPage = lazy(() => import("./pages/Shared/Features/Leave/LeaveRequestsReviewPage"));
const ApprovalRequestsPage = lazy(() => import("./pages/Level1/SuperAdmin/Approvals/ApprovalRequestsPage"));
const SuperAdminAddEmployeePage = lazy(() => import("./pages/Level1/SuperAdmin/People/SuperAdminAddEmployeePage"));
const SuperAdminWorkspace = lazy(() => import("./pages/Level1/SuperAdmin/SuperAdminWorkspace"));
const ManagerWorkspace = lazy(() => import("./pages/Level3/HeadOfSales/Manager/ManagerWorkspace"));
const EmployeeWorkspace = lazy(() => import("./pages/Level4/User1/EmployeeWorkspace"));
const AllLeadsPage = lazy(() => import("./pages/Level3/HeadOfSales/Manager/Work/Subfeatures/AllLeads"));
const ManagerAddLeadPage = lazy(() => import("./pages/Level3/HeadOfSales/Manager/Work/LeadPages/AddLeadPage"));
const EmployeeAddLeadPage = lazy(() => import("./pages/Level4/User1/Work/AddLeadPage"));
const ManagerNewLeadPage = lazy(() => import("./pages/Level3/HeadOfSales/Manager/Work/LeadPages/ManagerNewLeadPage"));
const ManagerImportLeadPage = lazy(() => import("./pages/Level3/HeadOfSales/Manager/Work/LeadPages/ManagerImportLeadPage"));
const EmployeeNewLeadPage = lazy(() => import("./pages/Level4/User1/Work/NewLeadPage"));
const EmployeeImportLeadPage = lazy(() => import("./pages/Level4/User1/Work/ImportLeadPage"));
const SalesManagerAddLeadPage = lazy(() => import("./pages/Level3/HeadOfSales/Manager/Work/SalesTeam/AddLeadPage"));
const SalesManagerImportLeadPage = lazy(() => import("./pages/Level3/HeadOfSales/Manager/Work/SalesTeam/ImportLeadPage"));
const SalesEmployeeAddLeadPage = lazy(() => import("./pages/Level4/User1/Work/SalesTeam/AddLeadPage"));
const SalesEmployeeImportLeadPage = lazy(() => import("./pages/Level4/User1/Work/SalesTeam/ImportLeadPage"));
const SalesHeadLeadsPage = lazy(() => import("./pages/Shared/Features/Sales/SalesHeadLeads"));
const DailyReportsPage = lazy(() => import("./pages/Shared/Features/Reports/DailyReportsPage"));
const LastReportPage = lazy(() => import("./pages/Shared/Features/Reports/LastReportPage"));
const CrmAllLeadsPage = lazy(() => import("./pages/Shared/Features/CRM/CrmAllLeads"));
const SalesEmployeeLeadsPage = lazy(() => import("./pages/Level4/User1/Work/SalesEmployeeLeads"));
const SalesEmployeeNewClientPage = lazy(() => import("./pages/Level4/User1/Work/SalesEmployeeNewClient"));
const SalesEmployeeTargetLeadsPage = lazy(() => import("./pages/Level4/User1/Work/SalesEmployeeTargetLeads"));
const SuperAdminDailyAttendancePage = lazy(() => import("./pages/Level1/SuperAdmin/Attendance/DailyAttendancePage"));
const VideoLibraryPage = lazy(() => import("./pages/Shared/Features/Videos/VideoLibraryPage"));
const NotificationsPage = lazy(() => import("./pages/Shared/Features/Notifications/NotificationsPage"));
const AllEmployeesBoxView = lazy(() => import("./pages/Level1/SuperAdmin/Employees/AllEmployeesBoxView"));
const AllLeadsView = lazy(() => import("./pages/Level1/SuperAdmin/Work/AllLeadsView"));
const LeadAssignmentPage = lazy(() => import("./pages/Lead/LeadAssignment/LeadAssignmentPage"));
const LeaveAndPermissionManagement = lazy(() => import("./pages/Level1/SuperAdmin/Leave/LeaveAndPermissionManagement"));
const AllEmployeesLeaveView = lazy(() => import("./pages/Level1/SuperAdmin/Leave/AllEmployeesLeaveView"));
const ManagerLeaveApprovalPage = lazy(() => import("./pages/Level3/HeadOfSales/Manager/Leave/ManagerLeaveApprovalPage"));
const HRLeaveApprovalPage = lazy(() => import("./pages/Level2/HR/Leave/HRLeaveApprovalPage"));
const AdministrativeLeaveApprovalPage = lazy(() => import("./pages/Level2/Administrative/Leave/AdministrativeLeaveApprovalPage"));
const TodayAttendanceReport = lazy(() => import("./pages/Level1/SuperAdmin/Attendance/TodayAttendanceReport"));
const MonthlyAttendanceReport = lazy(() => import("./pages/Level1/SuperAdmin/Attendance/MonthlyAttendanceReport"));
const HREmployeeListPage = lazy(() => import("./pages/Level2/HR/Employees/HREmployeeListPage"));
const AdminEmployeeListPage = lazy(() => import("./pages/Level2/Administration/Employees/AdminEmployeeListPage"));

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

function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f7f7] p-4 text-[#171717]">
      <section className="w-full max-w-xl rounded-3xl border border-red-100 bg-white p-6 text-center shadow-[0_20px_60px_rgba(17,24,39,0.1)] sm:p-8">
        <p className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-2xl font-black text-[#e32028]">404</p>
        <h1 className="mt-5 text-2xl font-black sm:text-3xl">Page not found</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm font-semibold leading-6 text-[#666]">
          This link is not available. Valid dashboard links will open normally after refresh.
        </p>
        <a
          href="/"
          className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-[#e32028] px-5 text-sm font-black text-white transition hover:bg-[#c91d24]"
        >
          Go to Login
        </a>
      </section>
    </main>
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
    const activeEmployeeId = String(activeUser.employeeId || activeUser.userId || "").toUpperCase();
    const leadAllowedEmployeeIds = new Set(["GB2026001", "GB2026008"]);
    const isSalesEmployee = activeUser.role === "employee"
      && (leadAllowedEmployeeIds.has(activeEmployeeId)
        || salesIdentity.includes("sales")
        || salesIdentity.includes("crm")
        || String(activeUser.reportsTo || "").toUpperCase() === "SALES001"
        || String(activeUser.reportsTo || "").toUpperCase() === "CRM001");
    if (page === "employee-dashboard") return <RoleDashboardPage role="employee" />;
    if (page === "manager-dashboard") return <RoleDashboardPage role="manager" />;
    if (page === "personal-attendance") {
      return config.role === "admin" ? <ManagerAttendancePage mode="my" /> : <EmployeeAttendancePage />;
    }
    if (page === "team-attendance") {
      if (config.role === "admin") return <ManagerAttendancePage mode="team-all" />;
      if (config.role === "employee") return <EmployeeTeamAttendancePage />;
      return <TeamAttendancePage />;
    }
    if (page === "team-attendance-overall") {
      return config.role === "admin"
        ? <ManagerAttendancePage mode="team-all" overall />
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
    if (page === "manager-work-today-followup") return <ManagerWorkManagementPage view="today-followup" />;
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
    if (page === "super-admin-assign-sales-manager-work") {
      return <TaskTrackerPage mode="assign" assignmentType="work" targetScope="sales-managers" title="Assign Work to Sales Manager" />;
    }
    if (page === "super-admin-assign-bde-work") {
      return <TaskTrackerPage mode="assign" assignmentType="work" targetScope="bde-employees" title="Assign Work to BDE Employee" />;
    }
    if (page === "super-admin-assign-target") {
      return <TaskTrackerPage mode="assign" assignmentType="target" title="Assign Target to Manager or Employee" />;
    }
    if (page === "super-admin-today-work") {
      return <TaskTrackerPage mode="view" view="today" assignmentType="all" title="Today All Employee Work" />;
    }
    if (page === "super-admin-assigned-work") return <SuperAdminAllWorkPage view="assigned" />;
    if (page === "super-admin-in-progress-work") return <SuperAdminAllWorkPage view="in-progress" />;
    if (page === "super-admin-completed-work") return <SuperAdminAllWorkPage view="completed" />;
    if (page === "super-admin-all-employees-box") return <AllEmployeesBoxView />;
    if (page === "super-admin-all-leads") return <AllLeadsView />;
    if (page === "super-admin-assign-lead-work") return <LeadAssignmentPage statusFilter="assignable" />;
    if (page === "super-admin-assigned-leads-list") return <LeadAssignmentPage statusFilter="assigned" />;
    if (page === "super-admin-lead-status-reports") return <LeadAssignmentPage statusFilter="report" />;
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
    if (page === "today-attendance-report") return <TodayAttendanceReport />;
    if (page === "monthly-attendance-report") return <MonthlyAttendanceReport />;
    if (page === "hr-employees") return <HREmployeeListPage />;
    if (page === "admin-employees") return <AdminEmployeeListPage />;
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
    if (page === "super-admin-person-detail") {
      return <SuperAdminDetailsPage />;
    }
    if (page === "manager-leave-requests") return <ManagerLeaveApprovalPage />;
    if (page === "manager-permission-requests") return <ManagerLeaveApprovalPage />;
    if (page === "manager-leave-history") return <ManagerLeaveRequestsPage history />;
    if (page === "manager-permission-history") return <ManagerLeaveRequestsPage history filterType="permission" />;
    if (page === "hr-leave-approval") return <HRLeaveApprovalPage />;
    if (page === "admin-leave-approval") return <AdministrativeLeaveApprovalPage />;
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
      return isSalesEmployee ? <SalesEmployeeLeadsPage /> : <EmployeeTaskTrackerPage view="notifications" />;
    }
    if (page === "sales-employee-leads") {
      return isSalesEmployee ? <EmployeeTaskTrackerPage view="my-leads" /> : <EmployeeTaskTrackerPage view="notifications" />;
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

  let routeUser = {};
  try {
    routeUser = JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    routeUser = {};
  }
  const routeIdentity = [
    routeUser.department,
    routeUser.team,
    routeUser.position,
    routeUser.designation,
    routeUser.reportsTo,
  ].join(" ").toLowerCase();
  const routeEmployeeId = String(routeUser.employeeId || routeUser.userId || "").toUpperCase();
  const routeSalesIds = new Set(["GB2026001", "GB2026008"]);
  const routeIsSalesEmployee = routeUser.role === "employee"
    && (routeSalesIds.has(routeEmployeeId)
      || routeIdentity.includes("sales")
      || routeIdentity.includes("crm")
      || String(routeUser.reportsTo || "").toUpperCase() === "SALES001"
      || String(routeUser.reportsTo || "").toUpperCase() === "CRM001");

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
          <Route path="work/new-lead" element={routeIsSalesEmployee ? <EmployeeNewLeadPage /> : <EmployeeTaskTrackerPage view="notifications" />} />
          <Route path="work/import-lead" element={<ImportDisabledPage />} />
          <Route path="work/sales-team/add-lead" element={routeIsSalesEmployee ? <SalesEmployeeAddLeadPage /> : <EmployeeTaskTrackerPage view="notifications" />} />
          <Route path="work/sales-team/import-lead" element={<ImportDisabledPage />} />
          <Route path="leave/leave-history" element={<EmployeeLeavePage mode="history" />} />
        </>
      ) : null}
      {config.role === "admin" ? (
        <>
          <Route index element={<ManagerDashboard />} />
          <Route path="dashboard" element={<ManagerDashboard />} />
          <Route path="work/assign-work-modal" element={<AssignWorkPageModal />} />
          <Route path="work/assign-work" element={<ManagerAssignWorkPage />} />
          <Route path="attendance/team-attendance" element={<ManagerAttendancePage />} />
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
          <Route path="/super-admin/dashboard" element={<SuperAdminDashboard />} />
          <Route path="/super-admin/person/:employeeId" element={<SuperAdminPersonDetailPage />} />
          <Route path="/super-admin/workspace/my-details" element={<SuperAdminDetailsPage />} />
          <Route path="/manager/workspace/my-details" element={<EmployeeProfilePage />} />
          <Route path="/employee/workspace/my-details" element={<EmployeeProfilePage />} />

          {ROLE_WORKSPACES.map(createRoleRoute)}

          <Route path="/admin" element={<AdminPage />} />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
