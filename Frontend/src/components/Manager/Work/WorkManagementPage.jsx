import SalesTeamAdminLayout from "./Work/Admin";
import TaskTrackerPage from "../../Shared/Features/Tasks/TaskTrackerPage";

function getSalesManagerView(view, mode, assignmentType) {
  if (view === "completed") return "completed-work";
  if (view === "in-progress") return "process-work";
  if (view === "pending") return "pending-work";
  if (view === "dashboard") return "assign";
  if (view === "all") {
    return mode === "assign" && assignmentType === "work" ? "assign-work" : "assign";
  }
  return view || "assign";
}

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
  const activeId = String(activeUser.employeeId || activeUser.userId || "").toUpperCase();
  const managerIdentity = [
    activeUser.position,
    activeUser.designation,
    activeUser.department,
    activeUser.team,
  ].join(" ").toLowerCase();
  const isSalesManager = activeUser.role === "admin"
    && (activeId === "SALES001" || managerIdentity.includes("sales manager"));

  if (isSalesManager) {
    return (
      <SalesTeamAdminLayout
        activePage={getSalesManagerView(view, mode, assignmentType)}
      />
    );
  }

  return (
    <TaskTrackerPage
      mode={mode}
      view={view}
      assignmentType={assignmentType}
      title={title}
    />
  );
}
