import { NavLink, useLocation } from "react-router-dom";
import AllLeads from "./AllLeads";
import Assign from "./Assign";
import Target from "./Target";

const TABS = [
  { to: "assign", label: "Leads & Clients", icon: "clients" },
  { to: "assign-work", label: "Assign Work", icon: "assign" },
  { to: "process-work", label: "Process Work", icon: "process" },
  { to: "pending-work", label: "Pending Work", icon: "clock" },
  { to: "completed-work", label: "Completed Work", icon: "check" },
  { to: "target", label: "Target", icon: "target" },
];

const ICONS = {
  clients: "M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75",
  assign: "M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11",
  process: "M4 12a8 8 0 0114.9-4M20 4v6h-6M20 12a8 8 0 01-14.9 4M4 20v-6h6",
  clock: "M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z",
  check: "M9 12l2 2 4-4m7 5a9 9 0 11-18 0 9 9 0 0118 0z",
  target: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 17a5 5 0 100-10 5 5 0 000 10zM12 13a1 1 0 100-2 1 1 0 000 2z",
};

function Icon({ name }) {
  return (
    <svg aria-hidden="true" className="h-5 w-5 sm:h-6 sm:w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path d={ICONS[name] || ICONS.records} strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
    </svg>
  );
}

const PAGES = {
  assign: AllLeads,
  "assign-work": Assign,
  "process-work": Assign,
  "pending-work": Assign,
  "completed-work": Assign,
  target: Target,
};

export default function SalesTeamAdminLayout({ activePage = "assign" }) {
  const location = useLocation();
  const ActivePage = PAGES[activePage] || Assign;
  const workBasePath = location.pathname.includes("/work/")
    ? location.pathname.split("/work/")[0] + "/work"
    : location.pathname.replace(/\/$/, "");

  return (
    <div className="min-h-full bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <div className="sticky top-0 z-20 border-b border-gray-200 bg-white shadow-md">
        {/* Navigation Tabs */}
        <nav className="overflow-x-auto">
          <div className="mx-auto flex items-center gap-2 overflow-x-auto px-3 sm:gap-3 sm:px-6 lg:px-8 scrollbar-hide">
            {TABS.map((tab) => (
              <NavLink
                key={tab.to}
                to={`${workBasePath}/${tab.to}`}
                className={({ isActive }) =>
                  `flex min-h-16 items-center gap-2.5 whitespace-nowrap border-b-4 px-4 py-4 text-sm font-bold transition-all duration-200 sm:min-h-20 sm:gap-3 sm:px-5 sm:text-base ${
                    activePage === tab.to
                      ? "border-blue-600 text-blue-600 bg-blue-50"
                      : "border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                  }`
                }
              >
                <span className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg sm:h-10 sm:w-10 ${
                  activePage === tab.to
                    ? "bg-blue-100 text-blue-600"
                    : "bg-gray-200 text-gray-600"
                }`}>
                  <Icon name={tab.icon} />
                </span>
                <span>{tab.label}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <ActivePage view={activePage} />
      </div>
    </div>
  );
}
