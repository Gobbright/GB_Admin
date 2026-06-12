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
      id: "employees", label: "All Employee Details", icon: "employees", description: "Employee identity, contact and joining records.",
      page: "super-admin-employees",
      items: [
        { label: "All Users", page: "super-admin-all-users" },
        { label: "Add Employee", page: "super-admin-add-employee" },
        { label: "Edit Employee", target: "/super-admin/workspace/employees/edit-employee", page: "super-admin-employees" },
        ...items(["Employee List", "Employee Profile", "Contact Details", "Joining Details"], { page: "super-admin-employees" }),
      ],
    },
    {
      id: "admins", label: "Manager Details", icon: "profile", description: "Category 2 manager account information.",
      page: "super-admin-admins",
      items: [
        { label: "Add Manager", page: "super-admin-add-manager" },
        { label: "Edit Manager", target: "/super-admin/workspace/admins/edit-manager", page: "super-admin-admins" },
        ...items(["Manager Details"], { page: "super-admin-admins" }),
      ],
    },
    {
      id: "work", label: "All Work", icon: "work", description: "Company-wide assigned and completed work.",
      page: "super-admin-all-work",
      items: [
        { label: "Assign Work", page: "super-admin-assign-work", ownerOnly: true },
        { label: "Assign Target", page: "super-admin-assign-target", ownerOnly: true },
        { label: "All Work", page: "super-admin-all-work" },
        { label: "Assigned Work", page: "super-admin-assigned-work" },
        { label: "In Progress", page: "super-admin-in-progress-work" },
        { label: "Completed Work", page: "super-admin-completed-work" },
      ],
    },
    {
      id: "reports", label: "All Reports", icon: "reports", description: "Company-wide daily, monthly and employee reporting.",
      page: "all-reports",
      items: [
        { label: "All Reports", page: "all-reports" },
        { label: "Daily Reports", page: "daily-report" },
        { label: "Monthly Reports", page: "monthly-report" },
        { label: "Employee Reports", page: "employee-report" },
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
      id: "crm-data",
      label: "CRM / Sales Data",
      icon: "reports",
      description: "View CRM imports and data sent to Sales Head.",
      page: "crm-sales-data",
      items: [
        { label: "All CRM Imports", page: "crm-sales-data" },
      ],
    },
    {
      id: "leave", label: "Leave", icon: "leave", description: "Leave and permission request decisions.",
      items: [
        { label: "All Request History", page: "super-admin-all-leaves" },
        { label: "Leave Requests", page: "super-admin-leave-requests" },
        { label: "Approved Leaves", page: "super-admin-approved-leaves" },
        { label: "Rejected Leaves", page: "super-admin-rejected-leaves" },
        { label: "Permission Requests", page: "super-admin-permission-requests" },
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
      id: "hr-administrative-approval",
      label: "HR Administrative Approval",
      icon: "activity",
      description: "Review HR and Administrative employee changes, or track requests waiting for Super Admin.",
      approvalAccessOnly: true,
      page: "approval-requests",
      items: [
        { label: "Approval Requests", page: "approval-requests" },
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
