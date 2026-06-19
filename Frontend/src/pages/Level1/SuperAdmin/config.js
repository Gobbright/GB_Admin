function items(labels, options = {}) {
  return labels.map((label) => ({ label, ...options }));
}

export const superAdminConfig = {
  role: "super_admin",
  basePath: "/super-admin/workspace",
  title: "Super Admin (Owner)",
  description: "Complete company, people, work and salary control.",
  summaryCards: [
    { key: "totalEmployees", label: "Total Employees", icon: "employees", color: "bg-blue-50 text-blue-600" },
    { key: "totalAdmins", label: "Total Admins", icon: "profile", color: "bg-violet-50 text-violet-600" },
    { key: "presentEmployees", label: "Present Employees", icon: "attendance", color: "bg-emerald-50 text-emerald-600" },
    { key: "pendingLeaves", label: "Pending Leaves", icon: "leave", color: "bg-amber-50 text-amber-600" },
  ],
  sections: [
    {
      id: "overview", label: "Overview", icon: "dashboard", description: "Company-wide operational summary.",
      items: [
        { label: "All Users", page: "super-admin-all-users" },
        ...items(["Total Employees", "Total Admins"]),
        ...items(["Present Employees", "Absent Employees"], { page: "team-attendance" }),
        ...items(["Pending Leaves", "Pending Reports"]),
      ],
    },
    {
      id: "attendance", label: "Attendance", icon: "attendance", description: "All employee attendance monitoring across organization.",
      items: [
        { label: "Daily Attendance", target: "/super-admin/workspace/attendance/daily-attendance" },
        { label: "Today Attendance Report", page: "today-attendance-report" },
        { label: "Monthly Attendance Report", page: "monthly-attendance-report" },
        { label: "Overall Day View", page: "team-attendance-overall" },
      ],
    },
    {
      id: "my-attendance", label: "My Attendance", icon: "attendance", description: "Mark your own in time, break, lunch and out time.",
      delegatedOnly: true,
      page: "personal-attendance",
      items: [
        { label: "Mark My Attendance", page: "personal-attendance" },
      ],
    },
    {
      id: "my-details", label: "My Details", icon: "profile", description: "View your personal and employment details.",
      delegatedOnly: true,
      page: "employee-profile",
      items: [
        { label: "My Full Details", page: "employee-profile" },
      ],
    },
    {
      id: "employees", label: "All Employees", icon: "employees", description: "View all employees organized by role level.",
      page: "super-admin-all-employees-box",
      items: [
        { label: "All Employees (By Role)", page: "super-admin-all-employees-box" },
        { label: "All Users", page: "super-admin-all-users" },
        { label: "Add Employee", page: "super-admin-add-employee" },
      ],
    },
    {
      id: "work", label: "All Work", icon: "work", description: "Company-wide assigned and completed work.",
      page: "super-admin-all-work",
      items: [
        { label: "Assign Work", page: "super-admin-assign-work", ownerOnly: true },
        { label: "Assign Sales Manager Work", page: "super-admin-assign-sales-manager-work", ownerOnly: true },
        { label: "Assign BDE Employee Work", page: "super-admin-assign-bde-work", ownerOnly: true },
        { label: "Assign Target", page: "super-admin-assign-target", ownerOnly: true },
        { label: "All Work", page: "super-admin-all-work" },
        { label: "Today All Employee Work", page: "super-admin-today-work" },
        { label: "Assigned Work", page: "super-admin-assigned-work" },
        { label: "In Progress", page: "super-admin-in-progress-work" },
        { label: "Completed Work", page: "super-admin-completed-work" },
      ],
    },
    {
      id: "reports", label: "Daily Reports", icon: "reports", description: "Daily employee work reports and date-wise submissions.",
      page: "daily-report",
      items: [
        { label: "Submit Daily Report", page: "daily-report" },
        { label: "All Daily Reports", page: "all-reports" },
        { label: "Today All Employee Work", page: "super-admin-today-work" },
      ],
    },
    {
      id: "my-leads",
      label: "Leads Assign",
      icon: "work",
      description: "Assign sales leads and review employee lead updates.",
      page: "super-admin-assign-lead-work",
      items: [
        { label: "Leads Assign", page: "super-admin-assign-lead-work", ownerOnly: true },
        { label: "Assigned Leads List", page: "super-admin-assigned-leads-list" },
        { label: "Employee Status Report", page: "super-admin-lead-status-reports" },
        { label: "All Leads", page: "super-admin-all-leads" },
        { label: "Sales Team Leads", page: "super-admin-all-leads" },
        { label: "CRM Team Leads", page: "super-admin-all-leads" },
      ],
    },
    {
      id: "videos", label: "Videos", icon: "reports", description: "Upload and view company videos.",
      page: "videos",
      items: [
        { label: "Videos", page: "videos" },
      ],
    },
    {
      id: "leave", label: "Leave & Permission", icon: "leave", description: "Manage leave and permission requests by type.",
      page: "super-admin-leave-permission",
      items: [
        { label: "Leave & Permission Management", page: "super-admin-leave-permission" },
        { label: "All Employees Leave", page: "super-admin-all-employees-leave" },
      ],
    },
    {
      id: "payroll", label: "Salary", icon: "payroll", description: "Overall salary data, employee salary details and payslips.",
      items: [
        { label: "Salary Details", target: "/super-admin/workspace/payroll/salary-details", page: "super-admin-salary-details" },
        { label: "Payslips", target: "/super-admin/workspace/payroll/payslips", page: "super-admin-payslips" },
      ],
    },
    {
      id: "others", label: "Others", icon: "settings", description: "Company configuration and audit controls.",
      items: [
        ...items(["Company Settings", "Department Management", "Role Management", "Activity Logs"]),
      ],
    },
  ],
};
