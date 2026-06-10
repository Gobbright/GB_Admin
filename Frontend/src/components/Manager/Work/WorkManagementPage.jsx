import SalesTeamAdminLayout from "./Work/Admin";
import TaskTrackerPage from "../../Shared/Features/Tasks/TaskTrackerPage";

export default function WorkManagementPage({
  mode = "assign",
  view = "all",
  assignmentType = "work",
  title,
}) {
  let activeUser = {};
  try {
    activeUser = JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    activeUser = {};
  }
  const activeId = activeUser.employeeId || activeUser.userId || "";
  const isSalesManager = activeId === "SALES001";

  // Always show SalesTeamAdminLayout for sales managers
  if (isSalesManager) {
    return <SalesTeamAdminLayout activePage={view || "assign"} />;
  }

  // For non-sales managers, show TaskTrackerPage for regular work management
  return (
    <TaskTrackerPage
      mode={mode}
      view={view}
      assignmentType={assignmentType}
      title={title}
    />
  );
}
