# Component Structure

## Role folders

- `SuperAdmin/` - owner pages for people, payroll, approvals, and the Super Admin workspace.
- `Admin/` - the standalone admin login page.
- `Manager/` - every manager-facing page is grouped by feature.
- `Employee/` - every employee-facing page is grouped by feature.

## Manager folders

- `Manager/Attendance/AllAttendance/` - daily and overall employee attendance.
- `Manager/Attendance/MyAttendance/` - the manager's own attendance.
- `Manager/Work/` - assign work/targets and track assigned, in-progress, and completed team work.
- `Manager/Reports/` - daily, monthly, employee, and target reports.
- `Manager/Leave/LeaveRequests/` - employee leave request review and history.
- `Manager/Leave/MyLeave/` - manager leave application, history, and permission.
- `Manager/Team/` - manager team member details.
- `Manager/Common/` - helpers used only by manager attendance pages.

## Employee folders

- `Employee/Attendance/` - personal and team attendance pages.
- `Employee/Work/` - assigned work, progress actions, completed work, and completion summaries.
- `Employee/Leave/` - leave application, history, and permission.
- `Employee/Profile/` - employee personal and contact details.

HR and Administrative accounts use delegated Super Admin workspace access. Their UI
is not duplicated in separate folders because the permissions and pages are shared.

## Shared folder

- `Shared/Auth/` - welcome page and role-based login.
- `Shared/Layout/` - reusable workspace shell, header, and generic feature page.
- `Shared/Routing/` - route helper functions.
- `Shared/Data/` - common profile image data.
- `Shared/Features/` - internal reusable implementations used by role pages.
  Routes should normally import the page from `Manager/`, `Employee/`, or
  `SuperAdmin/`, not directly from this folder.
- `Shared/Features/CRM/` - CRM Head Excel import, MongoDB table view, Sales Head transfer,
  and Super Admin/Admin/HR read-only access.

## Where new code goes

1. Put role-specific code inside that role's feature folder.
2. Put code in `Shared/` only when two or more roles use the same implementation.
3. Use descriptive feature names instead of generic names such as `Shared.jsx`.
