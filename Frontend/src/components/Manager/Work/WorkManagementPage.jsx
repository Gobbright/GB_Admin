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
  const salesViews = ["dashboard", "leads", "target", "assign", "pending", "reports"];

  if (!isSalesManager && salesViews.includes(view)) {
    return (
      <TaskTrackerPage
        mode="assign"
        view="all"
        assignmentType="work"
        title="Assign Employee Work"
      />
    );
  }

  if (!isSalesManager || !salesViews.includes(view)) {
    return (
      <TaskTrackerPage
        mode={mode}
        view={view}
        assignmentType={assignmentType}
        title={title}
      />
    );
  }

  const page = view === "all" ? "dashboard" : view;
  return <SalesTeamAdminLayout activePage={page} />;
}
