import { BrowserRouter, Routes, Route } from "react-router-dom";
import AttendancePage  from "./components/Admin/Attendance/AttendancePage";
import AdminPage       from "./components/Admin/Attendance/AdminPage";
import AdminDashboard  from "./components/Admin/AdminDashboard/AdminDashboard";

/* --- Admin Dashboard child pages --- */
import Overview          from "./components/Admin/AdminDashboard/Overview";
import TotalEmployees    from "./components/Admin/AdminDashboard/TotalEmployees/TotalEmployees";
import TodayPresent      from "./components/Admin/AdminDashboard/Attendance/TodayPresent";
import TodayAbsent       from "./components/Admin/AdminDashboard/Attendance/TodayAbsent";
import LeaveRequests     from "./components/Admin/AdminDashboard/LeaveRequests/LeaveRequests";
import MonthlyAttendance from "./components/Admin/AdminDashboard/MonthlyAttendance/MonthlyAttendance";
import QuickReportExport from "./components/Admin/AdminDashboard/QuickReportExport/QuickReportExport";
import EmployeeDetail    from "./components/Admin/AdminDashboard/Employee/EmployeeDetail";
import Report            from "./components/Admin/AdminDashboard/Report/Report";

/* --- Employee Management --- */
import EmployeeManagement from "./components/Admin/AdminDashboard/EmployeeManagement/EmployeeManagement";
import EmployeeForm       from "./components/Admin/AdminDashboard/EmployeeManagement/EmployeeForm";
import EmployeeDocuments  from "./components/Admin/AdminDashboard/EmployeeManagement/EmployeeDocuments";

/* --- Attendance Management --- */
import AttendanceManagement    from "./components/Admin/AdminDashboard/AttendanceManagement/AttendanceManagement";
import DailyAttendance         from "./components/Admin/AdminDashboard/AttendanceManagement/DailyAttendance";
import EmployeeWiseAttendance  from "./components/Admin/AdminDashboard/AttendanceManagement/EmployeeWiseAttendance";
import LateComingReport        from "./components/Admin/AdminDashboard/AttendanceManagement/LateComingReport";

/* --- Leave Management --- */
import LeaveManagement from "./components/Admin/AdminDashboard/LeaveManagement/LeaveManagement";
import LeaveHistory    from "./components/Admin/AdminDashboard/LeaveManagement/LeaveHistory";
import LeaveBalance    from "./components/Admin/AdminDashboard/LeaveManagement/LeaveBalance";

/* --- Reports --- */
import Reports        from "./components/Admin/AdminDashboard/Reports/Reports";
import DailyReport    from "./components/Admin/AdminDashboard/Reports/DailyReport";
import MonthlyReport  from "./components/Admin/AdminDashboard/Reports/MonthlyReport";
import EmployeeReport from "./components/Admin/AdminDashboard/Reports/EmployeeReport";
import LeaveReport    from "./components/Admin/AdminDashboard/Reports/LeaveReport";
import SalaryReport   from "./components/Admin/AdminDashboard/Reports/SalaryReport";

/* --- Salary / Payroll --- */
import Salary           from "./components/Admin/AdminDashboard/Salary/Salary";
import GeneratePayslip  from "./components/Admin/AdminDashboard/Salary/GeneratePayslip";
import SalaryHistory    from "./components/Admin/AdminDashboard/Salary/SalaryHistory";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"           element={<AdminPage />} />
        <Route path="/admin"      element={<AdminPage />} />
        <Route path="/attendance" element={<AttendancePage />} />

        <Route path="/admin/dashboard" element={<AdminDashboard />}>
          <Route index                                        element={<Overview />} />
          <Route path="total-employees"                       element={<TotalEmployees />} />
          <Route path="attendance/present"                    element={<TodayPresent />} />
          <Route path="attendance/absent"                     element={<TodayAbsent />} />
          <Route path="leave-requests"                        element={<LeaveRequests />} />
          <Route path="monthly-attendance"                    element={<MonthlyAttendance />} />
          <Route path="export"                                element={<QuickReportExport />} />
          <Route path="report"                                element={<Report />} />
          <Route path="employee/:employeeId"                  element={<EmployeeDetail />} />

          <Route path="employee-management"                       element={<EmployeeManagement />} />
          <Route path="employee-management/add"                   element={<EmployeeForm />} />
          <Route path="employee-management/edit/:employeeId"      element={<EmployeeForm />} />
          <Route path="employee-management/documents/:employeeId" element={<EmployeeDocuments />} />

          <Route path="attendance-management"                element={<AttendanceManagement />} />
          <Route path="attendance-management/daily"          element={<DailyAttendance />} />
          <Route path="attendance-management/employee-wise"  element={<EmployeeWiseAttendance />} />
          <Route path="attendance-management/late-coming"    element={<LateComingReport />} />

          <Route path="leave-management"         element={<LeaveManagement />} />
          <Route path="leave-management/history" element={<LeaveHistory />} />
          <Route path="leave-management/balance" element={<LeaveBalance />} />

          <Route path="reports"          element={<Reports />} />
          <Route path="reports/daily"    element={<DailyReport />} />
          <Route path="reports/monthly"  element={<MonthlyReport />} />
          <Route path="reports/employee" element={<EmployeeReport />} />
          <Route path="reports/leave"    element={<LeaveReport />} />
          <Route path="reports/salary"   element={<SalaryReport />} />

          <Route path="salary"                  element={<Salary />} />
          <Route path="salary/generate-payslip" element={<GeneratePayslip />} />
          <Route path="salary/history"          element={<SalaryHistory />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
