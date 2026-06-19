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
        { label: "Daily Attendance", page: "daily-attendance" },
        { label: "Monthly Attendance", page: "monthly-attendance" },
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
      id: "my-details", label: "My Details", icon: "profile", description: "View your personal and employment details with email verification.",
      items: [
        { label: "My Full Details", target: "/super-admin/workspace/my-details", page: "my-profile" },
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
      id: "notifications", label: "Notifications", icon: "notifications", description: "Work assignments, approvals and updates.",
      items: [
        { label: "All Notifications", page: "notifications" },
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
