export const employeeConfig = {
  role: "employee",
  basePath: "/employee/workspace",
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
      id: "overview", label: "Dashboard", icon: "dashboard", description: "Personal work and attendance summary.",
      items: ["My Attendance", "Task Tracker"].map((label) => ({ label })),
    },
    {
      id: "work", label: "My Work", icon: "work", description: "View assigned, pending and completed work.",
      page: "employee-work-notifications",
      items: [
        { label: "Assigned Work", page: "employee-assigned-work", hideForSalesEmployee: true },
        { label: "Completed Work", page: "employee-completed-work", hideForSalesEmployee: true },
        { label: "Notifications", page: "employee-work-notifications", salesEmployeeOnly: true },
        { label: "Follow-Ups", slug: "follow-up", page: "employee-work-follow-up", salesEmployeeOnly: true },
        { label: "My Visits", page: "employee-work-my-visits", salesEmployeeOnly: true },
        { label: "New Entry", page: "employee-work-new-entry", salesEmployeeOnly: true },
        { label: "Target", page: "employee-work-target", salesEmployeeOnly: true },
      ],
    },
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
      id: "leave", label: "Leave", icon: "leave", description: "Apply for leave or permission and review history.",
      items: [
        { label: "Apply Leave", page: "leave-apply" },
        { label: "Leave History", page: "leave-history" },
        { label: "Permission Request", page: "permission-request" },
      ],
    },
    {
      id: "leads", label: "Leads", icon: "work", description: "Manage your sales leads and upload/export data.",
      salesEmployeeOnly: true,
      page: "sales-employee-leads",
      items: [
        { label: "My Leads", page: "sales-employee-leads" },
        { label: "Upload Leads", page: "sales-employee-upload-leads" },
        { label: "Export Leads", page: "sales-employee-export-leads" },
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
  ],
};
