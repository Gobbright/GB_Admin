import { useEffect, useMemo, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import AllLeads from "./AllLeads";
import Assign from "./Assign";
import Target from "./Target";
import WonLostPage from "../LeadPages/WonLostPage";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";
const TABS = [
  { to: "target", label: "Target", icon: "target", countKey: null },
  { to: "assign-work", label: "Assign Work", icon: "assign", countKey: "total" },
  { to: "today-followup", label: "Today Follow-Up", icon: "follow", countKey: "todayFollowup" },
  { to: "won-lost", label: "Won / Lost", icon: "check-circle", countKey: "wonLost" },
  { to: "reports", label: "Reports", icon: "chart", countKey: null },
];

const ICONS = {
  dashboard: "M4 13h6V4H4v9zm0 7h6v-4H4v4zm10 0h6v-9h-6v9zm0-16v4h6V4h-6z",
  clients: "M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75",
  assign: "M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  process: "M4 12a8 8 0 0114.9-4M20 4v6h-6M20 12a8 8 0 01-14.9 4M4 20v-6h6",
  follow: "M7 8h10M7 12h7M7 16h4M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z",
  clock: "M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z",
  check: "M9 12l2 2 4-4m7 5a9 9 0 11-18 0 9 9 0 0118 0z",
  "check-circle": "M9 12l2 2 4-4m7 5a9 9 0 11-18 0 9 9 0 0118 0z",
  "x-circle": "M10 14l2.5-2.5m0 0l2.5 2.5m-2.5-2.5v5m-5-5v5m7-5a9 9 0 11-18 0 9 9 0 0118 0z",
  report: "M4 19.5V4.5A2.5 2.5 0 016.5 2H20v20H6.5A2.5 2.5 0 014 19.5zm4-12h8M8 11h8M8 14.5h5",
  chart: "M12 8v8m0 0v4m0-4h-4m4 0h4M3 12a9 9 0 1118 0 9 9 0 01-18 0z",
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
  target: Target,
  "assign-work": Assign,
  "today-followup": Assign,
  "won-lost": WonLostPage,
  reports: Assign,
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

export default function SalesTeamAdminLayout({ activePage = "assign-work" }) {
  const location = useLocation();
  const ActivePage = PAGES[activePage] || PAGES["assign-work"] || Assign;
  const [leads, setLeads] = useState([]);
  const [lastFetch, setLastFetch] = useState(0);
  const workBasePath = location.pathname.includes("/work/")
    ? location.pathname.split("/work/")[0] + "/work"
    : location.pathname.replace(/\/$/, "");

  useEffect(() => {
    let alive = true;
    let timeout = null;

    function loadCounts() {
      const now = Date.now();
      if (now - lastFetch < 5000) return;

      setLastFetch(now);
      const controller = new AbortController();

      fetch(`${API}/leads`, {
        headers: authHeaders(),
        signal: controller.signal
      })
        .then((response) => response.json())
        .then((data) => {
          if (alive && data.success) {
            setLeads(data.leads || []);
          }
        })
        .catch((err) => {
          if (err.name !== 'AbortError' && alive) {
            setLeads([]);
          }
        });

      return () => controller.abort();
    }

    loadCounts();
    const handleUpdate = () => {
      timeout = setTimeout(loadCounts, 100);
    };

    window.addEventListener("gb-sales-work-updated", handleUpdate);
    return () => {
      alive = false;
      clearTimeout(timeout);
      window.removeEventListener("gb-sales-work-updated", handleUpdate);
    };
  }, [lastFetch]);

  const counts = useMemo(() => {
    const isNotCompleted = (lead) => !["converted", "closed", "lost"].includes(String(lead.status || "").toLowerCase()) && lead.workStatus !== "completed";
    const isCompleted = (lead) => ["converted", "closed", "lost"].includes(String(lead.status || "").toLowerCase()) || lead.workStatus === "completed";
    const today = new Date().toLocaleDateString("en-CA");
    const dateKey = (value) => {
      if (!value) return "";
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-CA");
    };
    const isTodayFollowup = (lead) => (
      (String(lead.status || "").toLowerCase() === "followup_pending" || lead.workStatus === "follow_up")
      && dateKey(lead.nextMeetingDate || lead.followUpDate || lead.updatedAt) === today
    );

    return {
      total: leads.filter(isNotCompleted).length,
      unassigned: leads.filter((lead) => !lead.assignedTo && isNotCompleted(lead)).length,
      assigned: leads.filter((lead) => lead.assignedTo && isNotCompleted(lead)).length,
      scheduleMeeting: leads.filter((lead) => ["meeting_scheduled", "contacted", "qualified", "new", ""].includes(String(lead.status || "").toLowerCase())).length,
      negotiation: leads.filter((lead) => String(lead.status || "").toLowerCase() === "negotiation").length,
      proposal: leads.filter((lead) => String(lead.status || "").toLowerCase() === "proposal_sent").length,
      todayFollowup: leads.filter(isTodayFollowup).length,
      wonLost: leads.filter(isCompleted).length,
    };
  }, [leads]);

  return (
    <div className="min-h-full bg-[#f7f7f7] text-[#171717]">
      <div className="sticky top-0 z-20 bg-gradient-to-r from-white to-[#f9f9f9] border-b-2 border-[#e32028] animate-fade-down shadow-md">
        <nav className="overflow-x-auto px-4 sm:px-6 md:px-8">
          <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto sm:gap-3">
            {TABS.map((tab, index) => (
              <NavLink
                key={tab.to}
                to={`${workBasePath}/${tab.to}`}
                className={() =>
                  `-mb-px flex items-center gap-2 whitespace-nowrap border-b-3 px-3 sm:px-4 py-3.5 sm:py-4 text-xs sm:text-sm font-bold transition-all animate-fade-up hover:bg-[#f5f5f5] rounded-t-lg ${
                    activePage === tab.to
                      ? "border-[#e32028] text-[#e32028] bg-white shadow-sm"
                      : "border-transparent text-[#888] hover:text-[#171717]"
                  }`
                }
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <span className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded text-[10px] transition-colors ${
                  activePage === tab.to
                    ? "bg-red-50 text-[#e32028]"
                    : "bg-[#f0f0f0] text-[#aaa]"
                }`}>
                  <Icon name={tab.icon} />
                </span>
                <span className="hidden sm:inline text-sm">{tab.label}</span>
                <span className="inline sm:hidden text-xs">{tab.label.split(" ")[0]}</span>
                {tab.countKey ? (
                  <span className={`rounded-full px-2 py-0.5 text-[10px] sm:px-2.5 sm:py-0.5 sm:text-xs font-bold leading-none transition-colors ${
                    activePage === tab.to ? "bg-[#e32028] text-white shadow-sm" : "bg-[#f0f0f0] text-[#777]"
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
        <ActivePage view={activePage} counts={counts} />
      </div>
    </div>
  );
}
