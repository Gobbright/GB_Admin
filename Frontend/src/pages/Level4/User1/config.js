export const employeeConfig = {
  role: "employee",
  basePath: "/employee/workspace",
  defaultSectionId: "dashboard",
  title: "Employee",
  description: "Personal attendance, task tracking, leave and profile.",
  exitPath: "/attendance",
  summaryCards: [
    { key: "myAttendanceDays", label: "Attendance Days", icon: "attendance", color: "bg-emerald-50 text-emerald-600" },
    { key: "myAssignedWork", label: "Assigned Work", icon: "work", color: "bg-blue-50 text-blue-600" },
    { key: "myPendingWork", label: "Pending Work", icon: "work", color: "bg-amber-50 text-amber-600" },
    { key: "myCompletedWork", label: "Completed Work", icon: "work", color: "bg-violet-50 text-violet-600" },
  ],
  sections: [
    {
      id: "dashboard", label: "Dashboard", icon: "dashboard", description: "Overview, attendance and today work.",
      page: "employee-dashboard",
      items: [
        { label: "Overview", page: "employee-dashboard" },
      ],
    },
    {
      id: "attendance", label: "Attendance", icon: "attendance", description: "Check in, break, lunch, check out and monthly attendance.",
      page: "personal-attendance",
      items: [
        { label: "My Attendance", page: "personal-attendance" },
      ],
    },
    {
      id: "work", label: "My Work", icon: "work", description: "View today's assigned work, targets and reports.",
      page: "employee-work-notifications",
      items: [
        { label: "Today Work", page: "employee-work-notifications" },
        { label: "Target", page: "employee-work-target" },
        { label: "Daily Report Submit", page: "employee-work-reports" },
        { label: "Other", target: "/employee/workspace/work/other" },
      ],
    },
    {
      id: "my-leads", label: "My Leads", icon: "work", description: "Create and manage your leads.",
      salesEmployeeOnly: true,
      page: "employee-my-leads",
      items: [
        { label: "New Lead", target: "/employee/workspace/work/new-lead", salesEmployeeOnly: true },
        { label: "My All Leads", page: "employee-my-leads", salesEmployeeOnly: true },
      ],
    },
    {
      id: "leave", label: "Leave Request", icon: "leave", description: "Apply for leave or permission and review history.",
      page: "leave-history",
      items: [
        { label: "Apply Leave", page: "leave-apply" },
        { label: "Leave / Permission History", page: "leave-history" },
        { label: "Permission Request", page: "permission-request" },
      ],
    },
    {
      id: "profile", label: "My Details", icon: "profile", description: "Personal and contact information.",
      items: [
        { label: "My Full Details", target: "/employee/workspace/my-details", page: "my-profile" },
      ],
    },
    {
      id: "notifications", label: "Notifications", icon: "notifications", description: "Assigned work, approvals and updates.",
      page: "notifications",
      items: [
        { label: "All Notifications", page: "notifications" },
      ],
    },
  ],
};
