import { NavLink, useLocation } from "react-router-dom";
import SalesTeamEmployeeLayout from "./Work/SalesTeamEmployeeLayout";
import TaskTracker from "../../../../pages/Shared/Features/Tasks/TaskTrackerPage";
import DailyReportsPage from "../../../../pages/Shared/Features/Reports/DailyReportsPage";

const DEPARTMENT_TABS = [
  { view: "assigned", path: "assigned-work", label: "Assigned Work", icon: "list" },
  { view: "follow-up", path: "progress", label: "Progress", icon: "progress" },
  { view: "pending", path: "pending", label: "Pending", icon: "clock" },
  { view: "completed", path: "completed", label: "Completed", icon: "report" },
  { view: "target", path: "target", label: "Target", icon: "target" },
  { view: "reports", path: "reports", label: "Daily Report", icon: "report" },
];

const ICONS = {
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  progress: "M4 12a8 8 0 0114.9-4M20 4v6h-6M20 12a8 8 0 01-14.9 4M4 20v-6h6",
  clock: "M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z",
  report: "M4 19.5V4.5A2.5 2.5 0 016.5 2H20v20H6.5A2.5 2.5 0 014 19.5zm4-12h8M8 11h8M8 14.5h5",
  target: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 17a5 5 0 100-10 5 5 0 000 10zM12 13a1 1 0 100-2 1 1 0 000 2z",
};

function Icon({ name }) {
  return (
    <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path d={ICONS[name] || ICONS.list} strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
    </svg>
  );
}

function departmentName(identity) {
  if (identity.includes("creative")) return "Creative Team";
  if (identity.includes("digital") && identity.includes("market")) return "Digital Marketing Team";
  if (/(^|\s)it(\s|$)/.test(identity) || identity.includes("information technology")) return "IT Team";
  return "";
}

const VIEW_TO_PAGE = {
  notifications: "today-work",
  progress: "progress",
  "follow-up": "follow-up",
  pending: "pending",
  "my-visits": "other",
  "new-entry": "new-entry",
  target: "target",
  other: "other",
  negotiation: "other",
  "my-leads": "my-leads",
  "close-won": "other",
  "close-lost": "other",
  reports: "reports",
};

export default function TaskTrackerPage({ view = "assigned" }) {
  const location = useLocation();
  let activeUser = {};
  try {
    activeUser = JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    activeUser = {};
  }
  const identity = [
    activeUser.department,
    activeUser.team,
    activeUser.position,
    activeUser.designation,
    activeUser.reportsTo,
  ].join(" ").toLowerCase();
  const activeEmployeeId = String(activeUser.employeeId || activeUser.userId || "").toUpperCase();
  const leadAllowedEmployeeIds = new Set(["GB2026001", "GB2026008"]);
  const isSalesEmployee = activeUser.role === "employee"
    && (leadAllowedEmployeeIds.has(activeEmployeeId)
      || identity.includes("sales")
      || identity.includes("crm")
      || String(activeUser.reportsTo || "").toUpperCase() === "SALES001"
      || String(activeUser.reportsTo || "").toUpperCase() === "CRM001");
  const teamName = departmentName(identity);
  const usesDepartmentWorkLayout = activeUser.role === "employee" && Boolean(teamName);

  if (!isSalesEmployee && ["my-leads", "new-entry"].includes(view)) {
    return <TaskTracker mode="mine" view="assigned" assignmentType="all" />;
  }

  if (view === "reports" && !isSalesEmployee) {
    return <DailyReportsPage />;
  }

  if (isSalesEmployee && VIEW_TO_PAGE[view]) {
    return <SalesTeamEmployeeLayout activePage={VIEW_TO_PAGE[view]} />;
  }

  let content;
  if (view === "target") {
    content = <TaskTracker mode="mine" view="active" assignmentType="target" title="My Target" />;
  } else {
    const taskView = view === "notifications"
      ? "today"
      : view === "completed" || view === "my-visits"
      ? "completed"
      : view === "follow-up"
        ? "in-progress"
        : view === "pending"
          ? "pending"
          : "assigned";

    content = <TaskTracker mode="mine" view={taskView} assignmentType="all" />;
  }

  if (!usesDepartmentWorkLayout) return content;

  const workBasePath = location.pathname.includes("/work/")
    ? location.pathname.split("/work/")[0] + "/work"
    : "/employee/workspace/work";
  const activeTabView = view === "my-visits" ? "completed" : view;
  const pageTitle = DEPARTMENT_TABS.find((tab) => tab.view === activeTabView)?.label || "Assigned Work";

  return (
    <div className="min-h-full bg-[#f7f7f7]">
      <section className="border-b border-[#eeeeee] bg-white px-4 py-4 md:px-6">
        <div className="mx-auto flex max-w-7xl items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">{teamName} Work</p>
            <h1 className="mt-1 text-2xl font-black text-[#171717]">{pageTitle}</h1>
            <p className="mt-1 text-sm font-semibold text-[#666]">Manager assigned work for {activeUser.name || "employee"}.</p>
          </div>
        </div>
      </section>

      <nav className="sticky top-0 z-20 flex items-center gap-3 overflow-x-auto border-b border-[#eeeeee] bg-white px-4 md:px-6">
        {DEPARTMENT_TABS.map((tab) => (
          <NavLink
            key={tab.view}
            to={`${workBasePath}/${tab.path}`}
            className={() => `-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 py-3 text-sm font-black transition-colors ${
              activeTabView === tab.view
                ? "border-[#e32028] text-[#e32028]"
                : "border-transparent text-[#666] hover:text-[#171717]"
            }`}
          >
            <span className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg ${
              activeTabView === tab.view ? "bg-red-50 text-[#e32028]" : "bg-[#f2f2f2] text-[#777]"
            }`}>
              <Icon name={tab.icon} />
            </span>
            {tab.label}
          </NavLink>
        ))}
      </nav>
      {content}
    </div>
  );
}
