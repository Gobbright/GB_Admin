import SalesTeamEmployeeLayout from "./Work/SalesTeamEmployeeLayout";
import TaskTracker from "../../Shared/Features/Tasks/TaskTrackerPage";

const VIEW_TO_PAGE = {
  notifications: "notifications",
  "follow-up": "follow-up",
  pending: "pending",
  "my-visits": "my-visits",
  "new-entry": "new-entry",
  target: "target",
  "my-leads": "my-leads",
};

export default function TaskTrackerPage({ view = "assigned" }) {
  let activeUser = {};
  try {
    activeUser = JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    activeUser = {};
  }
  const salesIdentity = [
    activeUser.department,
    activeUser.team,
    activeUser.position,
    activeUser.designation,
    activeUser.reportsTo,
  ].join(" ").toLowerCase();
  const isSalesEmployee = activeUser.role === "employee"
    && (salesIdentity.includes("sales") || String(activeUser.reportsTo || "").toUpperCase() === "SALES001");

  if (isSalesEmployee && VIEW_TO_PAGE[view]) {
    return <SalesTeamEmployeeLayout activePage={VIEW_TO_PAGE[view]} />;
  }

  return <TaskTracker mode="mine" view={view === "completed" ? "completed" : "assigned"} assignmentType="all" />;
}
