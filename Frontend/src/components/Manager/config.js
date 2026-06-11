export const adminConfig = {
  role: "admin",
  basePath: "/manager/workspace",
  title: "Manager / HR / Admin",
  description: "Attendance, work and report management.",
  exitPath: "/admin",
  summaryCards: [
    { key: "totalEmployees", label: "Total Employees", icon: "employees", color: "bg-blue-50 text-blue-600" },
    { key: "totalAdmins", label: "Total Admins", icon: "profile", color: "bg-violet-50 text-violet-600" },
    { key: "pendingLeaves", label: "Pending Leaves", icon: "leave", color: "bg-emerald-50 text-emerald-600" },
    { key: "pendingReports", label: "Pending Reports", icon: "reports", color: "bg-amber-50 text-amber-600" },
  ],
  sections: [
    {
      id: "overview", label: "Overview", icon: "dashboard", description: "Team and pending work summary.",
      items: ["Total Employees", "Total Admins", "Pending Leaves", "Pending Reports"].map((label) => ({ label })),
    },
    {
      id: "attendance", label: "Attendance", icon: "attendance", description: "Team attendance and daily records.",
      items: [
        { label: "My Attendance", page: "personal-attendance" },
        { label: "Team Attendance", target: "/manager/workspace/attendance/team-attendance" },
      ],
    },
    {
      id: "team", label: "My Team Members", icon: "employees", description: "View employees from your assigned team.",
      managerOnly: true,
      page: "department-employees",
      items: [
        { label: "My Team Members", page: "department-employees" },
      ],
    },
    {
      id: "work", label: "Work Management", icon: "work", description: "Assign and track employee work.",
      page: "manager-work-dashboard",
      items: [
        { label: "Assign Work", page: "manager-assign-work", hideForSalesManager: true },
        { label: "Assign Target", page: "manager-assign-target", hideForSalesManager: true },
        { label: "Assigned Work", page: "manager-assigned-work", hideForSalesManager: true },
        { label: "In Progress", page: "manager-in-progress-work", hideForSalesManager: true },
        { label: "Completed Work", page: "manager-completed-work", hideForSalesManager: true },
        { label: "Leads & Clients", page: "manager-work-assign", salesManagerOnly: true },
        { label: "Assign Work", page: "manager-work-assign-work", salesManagerOnly: true },
        { label: "Process Work", page: "manager-work-process-work", salesManagerOnly: true },
        { label: "Pending Work", page: "manager-work-pending-work", salesManagerOnly: true },
        { label: "Completed Work", page: "manager-work-completed-work", salesManagerOnly: true },
        { label: "Target", page: "manager-work-target", salesManagerOnly: true },
      ],
    },
    {
      id: "reports", label: "Reports", icon: "reports", description: "Create and view reports.",
      items: [
        { label: "Create Report", page: "daily-report" },
        { label: "Monthly Report", page: "monthly-report" },
      ],
    },
    {
      id: "overall-leads",
      label: "Overall Leads",
      icon: "work",
      description: "View and manage all team member assigned leads.",
      salesManagerOnly: true,
      page: "overall-leads",
      items: [
        { label: "Overall Leads", page: "overall-leads" },
      ],
    },
    {
      id: "leave", label: "Leave", icon: "leave", description: "Approve employee leave and apply for your own leave.",
      managerOnly: true,
      items: [
        { label: "Employee Leave Requests", page: "manager-leave-requests" },
        { label: "All Request History", page: "manager-leave-history" },
        { label: "Apply Leave", page: "leave-apply" },
        { label: "Leave History", page: "leave-history" },
        { label: "Permission Request", page: "permission-request" },
      ],
    },
    {
      id: "my-leave", label: "Leave", icon: "leave", description: "Apply for leave or permission and view your request history.",
      hideForManagers: true,
      items: [
        { label: "Apply Leave", page: "leave-apply" },
        { label: "Leave History", page: "leave-history" },
        { label: "Permission Request", page: "permission-request" },
      ],
    },
    {
      id: "my-details", label: "My Details", icon: "profile", description: "Your account and employment details.",
      items: [
        { label: "My Full Details", page: "employee-profile" },
      ],
    },
    {
      id: "others", label: "Others", icon: "activity", description: "Administrative activity history.",
      items: [
        { label: "Company Settings" },
        { label: "Department Management" },
        { label: "Role Management" },
        { label: "Activity Logs" },
      ],
    },
  ],
};
