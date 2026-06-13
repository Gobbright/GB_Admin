export const employeeConfig = {
  role: "employee",
  basePath: "/employee/workspace",
  defaultSectionId: "attendance",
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
      id: "attendance", label: "Attendance", icon: "attendance", description: "Check in, break, lunch, check out and monthly attendance.",
      page: "personal-attendance",
      items: [
        { label: "Check In", page: "personal-attendance" },
        { label: "Check Out", page: "personal-attendance" },
        { label: "Monthly Attendance" },
        { label: "Team Attendance", page: "team-attendance" },
      ],
    },
    {
      id: "my-leads", label: "My Leads", icon: "work", description: "Create and manage your leads.",
      salesEmployeeOnly: true,
      page: "employee-my-leads",
      items: [
        { label: "New Lead", target: "/employee/workspace/work/new-lead", salesEmployeeOnly: true },
        { label: "Import Lead", target: "/employee/workspace/work/import-lead", salesEmployeeOnly: true },
        { label: "My All Leads", page: "employee-my-leads", salesEmployeeOnly: true },
      ],
    },
    {
      id: "work", label: "My Work", icon: "work", description: "View assigned, pending and completed work.",
      page: "employee-work-notifications",
      items: [
        { label: "Assigned Work", page: "employee-assigned-work", hideForSalesEmployee: true },
        { label: "Progress", page: "employee-work-follow-up", hideForSalesEmployee: true },
        { label: "Pending", page: "employee-work-pending", hideForSalesEmployee: true },
        { label: "Completed", page: "employee-completed-work", hideForSalesEmployee: true },
        { label: "Target", page: "employee-work-target", hideForSalesEmployee: true },
      ],
    },
    {
      id: "notifications", label: "Notifications", icon: "notifications", description: "View assigned work, follow-up and leave updates.",
      page: "notifications",
      items: [],
    },
    {
      id: "leave", label: "Leave", icon: "leave", description: "Apply for leave or permission and review history.",
      page: "leave-history",
      items: [
        { label: "Apply Leave", page: "leave-apply" },
        { label: "Leave / Permission History", page: "leave-history" },
        { label: "Permission Request", page: "permission-request" },
      ],
    },
    {
      id: "profile", label: "Profile", icon: "profile", description: "Personal and contact information.",
      page: "employee-profile",
      items: [
        { label: "Personal Details", page: "employee-profile" },
        { label: "Contact Details", page: "employee-profile" },
      ],
    },
    {
      id: "videos", label: "Videos", icon: "reports", description: "Upload and view work videos.", creativeOnly: true,
      page: "videos",
      items: [
        { label: "Videos", page: "videos", creativeOnly: true },
      ],
    },
  ],
};
