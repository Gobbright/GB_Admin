import { useEffect, useMemo, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import AllLeads from "./AllLeads";
import Assign from "./Assign";
import Target from "./Target";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";
const TABS = [
  { to: "assign", label: "Leads", icon: "clients", countKey: "total" },
  { to: "assign-work", label: "Assign Work", icon: "assign", countKey: "unassigned" },
  { to: "assigned-work", label: "Assigned", icon: "list", countKey: "assigned" },
  { to: "process-work", label: "Progress", icon: "process", countKey: "process" },
  { to: "follow-up", label: "Follow-up", icon: "follow", countKey: "followUp" },
  { to: "pending-work", label: "Pending Work", icon: "clock", countKey: "pending" },
  { to: "completed-work", label: "Completed", icon: "check", countKey: "completed" },
  { to: "reports", label: "Reports", icon: "report" },
  { to: "target", label: "Targets", icon: "target" },
];

const ICONS = {
  clients: "M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75",
  assign: "M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  process: "M4 12a8 8 0 0114.9-4M20 4v6h-6M20 12a8 8 0 01-14.9 4M4 20v-6h6",
  follow: "M7 8h10M7 12h7M7 16h4M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z",
  clock: "M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z",
  check: "M9 12l2 2 4-4m7 5a9 9 0 11-18 0 9 9 0 0118 0z",
  report: "M4 19.5V4.5A2.5 2.5 0 016.5 2H20v20H6.5A2.5 2.5 0 014 19.5zm4-12h8M8 11h8M8 14.5h5",
  target: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 17a5 5 0 100-10 5 5 0 000 10zM12 13a1 1 0 100-2 1 1 0 000 2z",
};

function Icon({ name }) {
  return (
    <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path d={ICONS[name] || ICONS.records} strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
    </svg>
  );
}

const PAGES = {
  assign: AllLeads,
  "assign-work": Assign,
  "assigned-work": Assign,
  "process-work": Assign,
  "follow-up": Assign,
  "pending-work": Assign,
  "completed-work": Assign,
  reports: Assign,
  target: Target,
};

function getUser() {
  try {
    return JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    return {};
  }
}

function authHeaders() {
  const user = getUser();
  return {
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-role": sessionStorage.getItem("gb_role") || "",
    "x-admin-type": user.adminType || "",
    "x-department": user.department || "",
    "x-user-name": user.name || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

export default function SalesTeamAdminLayout({ activePage = "assign" }) {
  const location = useLocation();
  const ActivePage = PAGES[activePage] || Assign;
  const [leads, setLeads] = useState([]);
  const workBasePath = location.pathname.includes("/work/")
    ? location.pathname.split("/work/")[0] + "/work"
    : location.pathname.replace(/\/$/, "");

  useEffect(() => {
    let alive = true;
    function loadCounts() {
      fetch(`${API}/leads`, { headers: authHeaders() })
        .then((response) => response.json())
        .then((data) => {
          if (alive && data.success) setLeads(data.leads || []);
        })
        .catch(() => {
          if (alive) setLeads([]);
        });
    }
    loadCounts();
    window.addEventListener("gb-sales-work-updated", loadCounts);
    return () => {
      alive = false;
      window.removeEventListener("gb-sales-work-updated", loadCounts);
    };
  }, [activePage]);

  const counts = useMemo(() => ({
    total: leads.length,
    unassigned: leads.filter((lead) => !lead.assignedTo).length,
    assigned: leads.filter((lead) => lead.workStatus === "assigned").length,
    process: leads.filter((lead) => lead.workStatus === "in_process").length,
    followUp: leads.filter((lead) => lead.workStatus === "follow_up").length,
    pending: leads.filter((lead) => lead.workStatus === "pending").length,
    completed: leads.filter((lead) => lead.workStatus === "completed" || lead.status === "closed").length,
  }), [leads]);

  return (
    <div className="min-h-full bg-[#f7f7f7] text-[#171717]">
      <div className="sticky top-0 z-20 border-b border-[#eeeeee] bg-white">
        <nav className="overflow-x-auto px-3 sm:px-4 md:px-6">
          <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto sm:gap-2">
            {TABS.map((tab) => (
              <NavLink
                key={tab.to}
                to={`${workBasePath}/${tab.to}`}
                className={() =>
                  `-mb-px flex items-center gap-1 whitespace-nowrap border-b-2 py-2 text-xs sm:gap-2 sm:py-3 sm:text-sm font-black transition-colors ${
                    activePage === tab.to
                      ? "border-[#e32028] text-[#e32028]"
                      : "border-transparent text-[#666] hover:text-[#171717]"
                  }`
                }
              >
                <span className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-lg text-[10px] sm:h-6 sm:w-6 sm:text-xs ${
                  activePage === tab.to
                    ? "bg-red-50 text-[#e32028]"
                    : "bg-[#f2f2f2] text-[#777]"
                }`}>
                  <Icon name={tab.icon} />
                </span>
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="inline sm:hidden text-[10px]">{tab.label.split(" ")[0]}</span>
                {tab.countKey ? (
                  <span className={`rounded-full px-1.5 py-0 text-[9px] sm:px-2 sm:py-0.5 sm:text-[10px] font-black leading-none ${
                    activePage === tab.to ? "bg-[#e32028] text-white" : "bg-[#eeeeee] text-[#555]"
                  }`}>
                    {counts[tab.countKey] || 0}
                  </span>
                ) : null}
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
