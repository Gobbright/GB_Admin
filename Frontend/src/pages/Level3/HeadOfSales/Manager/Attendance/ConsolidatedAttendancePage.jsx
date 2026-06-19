import PersonalAttendancePage from "../../../../Level4/User1/Attendance/PersonalAttendancePage";
import TeamAttendancePage from "../../../../Shared/Features/Attendance/TeamAttendancePage";

/**
 * Consolidated Attendance Page for Manager
 * Replaces: MyAttendancePage, AllAttendancePage, TeamAttendancePage, ManagerAttendancePage
 *
 * @param {string} mode - View mode: "my", "team-all", "team"
 * @param {boolean} overall - Show overall mode instead of today
 * @param {string} initialMode - Initial mode for TeamAttendancePage
 */
export default function ConsolidatedAttendancePage({
  mode = "my",
  overall = false,
  initialMode = undefined
}) {
  // My attendance view
  if (mode === "my") {
    return <PersonalAttendancePage />;
  }

  // Team attendance views
  if (mode === "team-all" || mode === "team") {
    const teamMode = overall ? "overall" : (initialMode || "today");
    return <TeamAttendancePage initialMode={teamMode} />;
  }

  // Default to my attendance
  return <PersonalAttendancePage />;
}
