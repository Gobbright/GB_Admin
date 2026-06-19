export const adminConfig = {
  role: "admin",
  basePath: "/manager/workspace",
  defaultSectionId: "dashboard",
  title: "Sales Manager",
  description: "Sales department - Attendance, work and report management.",
  exitPath: "/admin",
  department: "Sales",
  summaryCards: [
    { key: "totalEmployees", label: "Total Employees", icon: "employees", color: "bg-blue-50 text-blue-600" },
    { key: "totalAdmins", label: "Total Admins", icon: "profile", color: "bg-violet-50 text-violet-600" },
    { key: "pendingLeaves", label: "Pending Leaves", icon: "leave", color: "bg-emerald-50 text-emerald-600" },
    { key: "pendingReports", label: "Pending Reports", icon: "reports", color: "bg-amber-50 text-amber-600" },
  ],
  sections: [
    {
      id: "dashboard", label: "Dashboard", icon: "dashboard", description: "Overview, attendance and today work.",
      page: "manager-dashboard",
      items: [
        { label: "Dashboard", page: "manager-dashboard" },
      ],
    },
    {
      id: "attendance", label: "Attendance", icon: "attendance", description: "My attendance and team attendance records.",
      page: "personal-attendance",
      items: [
        { label: "My Attendance", page: "personal-attendance" },
        { label: "Team Attendance", target: "/manager/workspace/attendance/team-attendance" },
      ],
    },
    {
      id: "work", label: "Work", icon: "work", description: "Assign target, assign work and track lead status.",
      page: "manager-work-assign-work",
      items: [
        { label: "Assign Work (All Leads)", page: "manager-work-assign-work", salesManagerOnly: true },
        { label: "Today Follow-Up Leads", page: "manager-work-today-followup", salesManagerOnly: true },
        { label: "Target", page: "manager-work-target", salesManagerOnly: true },
        { label: "Assign Work", page: "manager-assign-work", hideForSalesManager: true },
        { label: "Assign Target", page: "manager-assign-target", hideForSalesManager: true },
        { label: "Assigned Work", page: "manager-assigned-work", hideForSalesManager: true },
        { label: "In Progress", page: "manager-in-progress-work", hideForSalesManager: true },
        { label: "Pending Work", page: "manager-pending-work", hideForSalesManager: true },
        { label: "Completed Work", page: "manager-completed-work", hideForSalesManager: true },
      ],
    },
    {
      id: "team", label: "Team Members", icon: "employees", description: "View employees from your assigned team.",
      managerOnly: true,
      page: "department-employees",
      items: [
        { label: "Team Members", page: "department-employees" },
      ],
    },
    {
      id: "my-leads",
      label: "My Leads",
      icon: "work",
      description: "Create, assign and review sales or CRM leads.",
      salesManagerOnly: true,
      page: "manager-work-crm-leads",
      items: [
        { label: "My Leads", page: "manager-work-crm-leads", salesManagerOnly: true },
        { label: "Sales Team Leads", page: "manager-work-crm-leads", salesManagerOnly: true },
        { label: "CRM Team Leads", page: "manager-work-crm-leads", salesManagerOnly: true },
        { label: "Add Lead", page: "manager-add-lead", salesManagerOnly: true },
        { label: "Overall Leads", page: "overall-leads", salesManagerOnly: true },
      ],
    },
    {
      id: "leave", label: "Leave Request", icon: "leave", description: "Approve employee leave and manage your leave requests.",
      managerOnly: true,
      items: [
        { label: "Employee Leave Requests", page: "manager-leave-requests" },
        { label: "Employee Leave History", page: "manager-leave-history" },
        { label: "My Leave", page: "leave-apply" },
        { label: "My Leave History", page: "leave-history" },
      ],
    },
    {
      id: "notifications", label: "Notifications", icon: "notifications", description: "Work assignments, approvals and updates.",
      items: [
        { label: "All Notifications", page: "notifications" },
      ],
    },
    {
      id: "my-details", label: "My Details", icon: "profile", description: "Your account and employment details.",
      items: [
        { label: "My Full Details", target: "/manager/workspace/my-details", page: "my-profile" },
      ],
    },
  ],
};
