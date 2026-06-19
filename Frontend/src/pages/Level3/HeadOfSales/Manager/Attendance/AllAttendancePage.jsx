import TeamAttendancePage from "../../../../pages/Shared/Features/Attendance/TeamAttendancePage";

export default function AllAttendancePage({ overall = false }) {
  return <TeamAttendancePage initialMode={overall ? "overall" : "today"} />;
}
