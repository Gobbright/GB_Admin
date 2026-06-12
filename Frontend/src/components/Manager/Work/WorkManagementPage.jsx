import { NavLink, useLocation } from "react-router-dom";
import SalesTeamAdminLayout from "./Work/Admin";
import TaskTrackerPage from "../../Shared/Features/Tasks/TaskTrackerPage";

const DEPARTMENT_TABS = [
  { to: "add-client", label: "Add Client", icon: "clients" },
  { to: "assign-work", label: "Assign Work", icon: "assign" },
  { to: "assigned-work", label: "Assigned Work", icon: "list" },
  { to: "process-work", label: "Progress", icon: "process" },
  { to: "pending-work", label: "Pending", icon: "clock" },
  { to: "completed-work", label: "Completed", icon: "check" },
  { to: "target", label: "Target", icon: "target" },
];

const ICONS = {
  clients: "M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75",
  assign: "M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  process: "M4 12a8 8 0 0114.9-4M20 4v6h-6M20 12a8 8 0 01-14.9 4M4 20v-6h6",
  clock: "M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z",
  check: "M9 12l2 2 4-4m7 5a9 9 0 11-18 0 9 9 0 0118 0z",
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
  return "Department";
}

function getSalesManagerView(view, mode, assignmentType) {
  if (view === "completed") return "completed-work";
  if (view === "in-progress") return "process-work";
  if (view === "follow-up") return "follow-up";
  if (view === "pending") return "pending-work";
  if (view === "dashboard") return "assign";
  if (view === "all") {
    return mode === "assign" && assignmentType === "work" ? "assign-work" : "assign";
  }
  return view || "assign";
}

function getCreativeManagerProps(view, mode, assignmentType, title) {
  if (view === "add-client" || view === "assign" || view === "dashboard" || view === "all") {
    return {
      mode: "assign",
      view: "assigned",
      assignmentType: "work",
      title: view === "add-client" ? "Clients" : title || "Assign Employee Work",
      clientOnly: view === "add-client",
    };
  }
  if (view === "assign-work") {
    return { mode: "assign", view: "assigned", assignmentType: "work", title: title || "Assign Employee Work" };
  }
  if (view === "assigned-work") {
    return { mode: "view", view: "assigned", assignmentType: "all", title: title || "Assigned Team Work" };
  }
  if (view === "process-work" || view === "in-progress") {
    return { mode: "view", view: "in-progress", assignmentType: "all", title: title || "Team Work In Progress" };
  }
  if (view === "pending-work" || view === "pending") {
    return { mode: "view", view: "pending", assignmentType: "all", title: title || "Pending Team Work" };
  }
  if (view === "completed-work" || view === "completed") {
    return { mode: "view", view: "completed", assignmentType: "all", title: title || "Completed Team Work" };
  }
  if (view === "target" || assignmentType === "target") {
    return { mode: "assign", view: "assigned", assignmentType: "target", title: title || "Assign Employee Target" };
  }
  return { mode, view, assignmentType, title };
}

export default function WorkManagementPage({
  mode = "assign",
  view = "all",
  assignmentType = "work",
  title,
}) {
  const location = useLocation();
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
    && (["SALES001", "CRM001"].includes(activeId) || managerIdentity.includes("sales manager"));

  if (isSalesManager) {
    return (
      <SalesTeamAdminLayout
        activePage={getSalesManagerView(view, mode, assignmentType)}
      />
    );
  }

  const workBasePath = location.pathname.includes("/work/")
    ? location.pathname.split("/work/")[0] + "/work"
    : "/manager/workspace/work";
  const normalizedView = view === "dashboard" || view === "all" || view === "assign" ? "add-client" : view;
  const trackerProps = getCreativeManagerProps(view, mode, assignmentType, title);
  const teamName = departmentName(managerIdentity);
  const activeTab = DEPARTMENT_TABS.find((tab) => tab.to === normalizedView);

  return (
    <div className="min-h-full bg-[#f7f7f7]">
      <section className="border-b border-[#eeeeee] bg-white px-4 py-4 md:px-6">
        <div className="mx-auto flex max-w-7xl items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">{teamName} Work</p>
            <h1 className="mt-1 text-2xl font-black text-[#171717]">{activeTab?.label || "Work Management"}</h1>
            <p className="mt-1 text-sm font-semibold text-[#666]">Assign and track work for your department employees.</p>
          </div>
        </div>
      </section>
      <div className="sticky top-0 z-20 border-b border-[#eeeeee] bg-white">
        <nav className="overflow-x-auto px-4 md:px-6">
          <div className="mx-auto flex max-w-7xl items-center gap-3 overflow-x-auto">
            {DEPARTMENT_TABS.map((tab) => (
              <NavLink
                key={tab.to}
                to={`${workBasePath}/${tab.to}`}
                className={() =>
                  `-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 py-3 text-sm font-black transition-colors ${
                    normalizedView === tab.to
                      ? "border-[#e32028] text-[#e32028]"
                      : "border-transparent text-[#666] hover:text-[#171717]"
                  }`
                }
              >
                <span className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg text-xs ${
                  normalizedView === tab.to
                    ? "bg-red-50 text-[#e32028]"
                    : "bg-[#f2f2f2] text-[#777]"
                }`}>
                  <Icon name={tab.icon} />
                </span>
                <span>{tab.label}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
      <TaskTrackerPage {...trackerProps} />
    </div>
  );
}
