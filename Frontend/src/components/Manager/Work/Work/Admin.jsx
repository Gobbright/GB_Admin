import { NavLink, useLocation } from "react-router-dom";
import AddClient from "./Add-client";
import Assign from "./Assign";
import Management from "./Management";
import Records from "./Records";
import Reports from "./Reports";
import SalesDashboard from "./Sales-Dashboard";
import Target from "./Target";

const TABS = [
  { to: "dashboard", label: "Dashboard", icon: "dashboard" },
  { to: "records", label: "Records", icon: "records" },
  { to: "add-client", label: "Add Client", icon: "plus" },
  { to: "target", label: "Target", icon: "target" },
  { to: "assign", label: "Assign", icon: "pin" },
  { to: "reports", label: "Reports", icon: "download" },
  { to: "management", label: "Admin", icon: "settings" },
];

const ICONS = {
  dashboard: "M4 13h6V4H4v9zm10 7h6V4h-6v16zM4 20h6v-4H4v4z",
  records: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  plus: "M12 5v14M5 12h14",
  target: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 17a5 5 0 100-10 5 5 0 000 10zM12 13a1 1 0 100-2 1 1 0 000 2z",
  pin: "M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7z",
  download: "M12 3v12m0 0l-4-4m4 4l4-4M4 21h16",
  settings: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a7.8 7.8 0 00.1-2l2-1.5-2-3.5-2.4 1a7.7 7.7 0 00-1.7-1L15 5h-4l-.4 3a7.7 7.7 0 00-1.7 1l-2.4-1-2 3.5 2 1.5a7.8 7.8 0 000 2l-2 1.5 2 3.5 2.4-1a7.7 7.7 0 001.7 1l.4 3h4l.4-3a7.7 7.7 0 001.7-1l2.4 1 2-3.5-2.1-1.5z",
};

function Icon({ name }) {
  return (
    <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path d={ICONS[name] || ICONS.records} strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
    </svg>
  );
}

const PAGES = {
  dashboard: SalesDashboard,
  records: Records,
  "add-client": AddClient,
  target: Target,
  assign: Assign,
  reports: Reports,
  management: Management,
};

export default function SalesTeamAdminLayout({ activePage = "dashboard" }) {
  const location = useLocation();
  const ActivePage = PAGES[activePage] || SalesDashboard;
  const workBasePath = location.pathname.includes("/work/")
    ? location.pathname.split("/work/")[0] + "/work"
    : location.pathname.replace(/\/$/, "");

  return (
    <div className="min-h-full bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <div className="sticky top-0 z-20 border-b border-gray-200 bg-white shadow-md">
        <div className="mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Work Management</h1>
          <p className="text-sm text-gray-600 mt-1">Manage sales dashboard, records, clients, and targets</p>
        </div>

        {/* Navigation Tabs */}
        <nav className="border-t border-gray-200 overflow-x-auto">
          <div className="mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1 sm:gap-2 overflow-x-auto scrollbar-hide">
            {TABS.map((tab) => (
              <NavLink
                key={tab.to}
                to={`${workBasePath}/${tab.to}`}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3 sm:px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 transition-all duration-200 whitespace-nowrap ${
                    activePage === tab.to
                      ? "border-blue-600 text-blue-600 bg-blue-50"
                      : "border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                  }`
                }
              >
                <span className={`flex h-5 w-5 items-center justify-center rounded-md text-xs flex-shrink-0 ${
                  activePage === tab.to
                    ? "bg-blue-100 text-blue-600"
                    : "bg-gray-200 text-gray-600"
                }`}>
                  <Icon name={tab.icon} />
                </span>
                <span className="hidden sm:inline">{tab.label}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <ActivePage />
      </div>
    </div>
  );
}
