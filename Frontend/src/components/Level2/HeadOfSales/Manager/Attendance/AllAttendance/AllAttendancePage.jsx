import TeamAttendancePage from "../../../../../Shared/Features/Attendance/TeamAttendancePage";

export default function AllAttendancePage({ overall = false }) {
  return <TeamAttendancePage initialMode={overall ? "overall" : "today"} />;
}
