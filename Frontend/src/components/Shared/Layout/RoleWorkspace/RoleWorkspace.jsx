import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { getItemPath, getSectionPath } from "../../Routing/roleRoutes";
import WorkspaceHeader from "../WorkspaceHeader/WorkspaceHeader";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

const ICONS = {
  activity: "M4 13h4l3-9 4 16 3-7h2",
  attendance: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  dashboard: "M4 13h6V4H4v9zm0 7h6v-4H4v4zm10 0h6v-9h-6v9zm0-16v4h6V4h-6z",
  employees: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75",
  leave: "M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11",
  payroll: "M12 1v22M17 5H9.5a3.5 3.5 0 000 7H14a3.5 3.5 0 010 7H6",
  profile: "M20 21a8 8 0 10-16 0M12 13a4 4 0 100-8 4 4 0 000 8z",
  notifications: "M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0a3 3 0 01-6 0",
  reports: "M4 19.5V4.5A2.5 2.5 0 016.5 2H20v20H6.5A2.5 2.5 0 014 19.5zm0 0A2.5 2.5 0 016.5 17H20",
  settings: "M12 15.5A3.5 3.5 0 1012 8a3.5 3.5 0 000 7.5zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06-2.12 2.12-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V20h-3v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06-2.12-2.12.06-.06A1.65 1.65 0 007 15a1.65 1.65 0 00-1.51-1H5v-3h.09A1.65 1.65 0 006.6 10a1.65 1.65 0 00-.33-1.82l-.06-.06L8.33 6l.06.06a1.65 1.65 0 001.82.33h.01a1.65 1.65 0 001-1.51V5h3v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06 2.12 2.12-.06.06a1.65 1.65 0 00-.33 1.82v.01a1.65 1.65 0 001.51 1H20v3h-.09A1.65 1.65 0 0019.4 15z",
  work: "M9 7V5a2 2 0 012-2h6a2 2 0 012 2v2m-15 4h18m-16 9h14a2 2 0 002-2V9a2 2 0 00-2-2H6a2 2 0 00-2 2v9a2 2 0 002 2z",
};

function Icon({ name }) {
  return (
    <svg aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path d={ICONS[name] || ICONS.dashboard} strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
    </svg>
  );
}

function isCreativeTeam(user = {}) {
  return [
    user.department,
    user.team,
    user.position,
    user.designation,
    user.reportsTo,
  ].join(" ").toLowerCase().includes("creative");
}

function isSalesEmployee(user = {}) {
  const identity = [
    user.department,
    user.team,
    user.position,
    user.designation,
    user.reportsTo,
  ].join(" ").toLowerCase();
  return user.role === "employee"
    && (identity.includes("sales")
      || identity.includes("crm")
      || identity.includes("business development")
      || String(user.reportsTo || "").toUpperCase() === "SALES001"
      || String(user.reportsTo || "").toUpperCase() === "CRM001");
}

function canShowFeature(feature = {}, context = {}) {
  return (
    !(feature.ownerOnly && context.activeUser.role !== "super_admin")
    && !(feature.salesManagerOnly && !context.isSalesManager)
    && !(feature.hideForSalesManager && context.isSalesManager)
    && !(feature.salesEmployeeOnly && !context.hasSalesEmployeeAccess)
    && !(feature.hideForSalesEmployee && context.hasSalesEmployeeAccess)
    && !(feature.creativeOnly && !context.canUseVideos)
  );
}

function authHeaders(user = {}) {
  return {
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-name": user.name || "",
    "x-user-role": sessionStorage.getItem("gb_role") || user.role || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

function dateKey(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-CA");
}

function readSyntheticIds() {
  try {
    return new Set(JSON.parse(localStorage.getItem("gb_read_synthetic_notifications") || "[]"));
  } catch {
    return new Set();
  }
}

function isExternalAssignedLead(lead, employeeId = "") {
  const assignedBy = String(lead.assignedBy || "").trim().toUpperCase();
  const currentEmployee = String(employeeId || "").trim().toUpperCase();
  const source = `${lead.assignedBy || ""} ${lead.createdBy || ""} ${lead.createdByName || ""} ${lead.assignedByName || ""}`.toLowerCase();
  return source.includes("super") || source.includes("crm") || source.includes("manager") || (assignedBy && assignedBy !== currentEmployee);
}

function syntheticUnreadCount(leads = [], employeeId = "") {
  const today = new Date().toLocaleDateString("en-CA");
  const readIds = readSyntheticIds();
  return leads.reduce((count, lead) => {
    const workId = `work-${lead._id}`;
    const followId = `follow-${lead._id}`;
    const assignedToday = lead.workStatus === "assigned"
      && dateKey(lead.assignedAt || lead.leadDate || lead.createdAt || lead.updatedAt) === today
      && isExternalAssignedLead(lead, employeeId)
      && !readIds.has(workId);
    const followToday = lead.workStatus === "follow_up"
      && dateKey(lead.nextMeetingDate || lead.followUpDate || lead.updatedAt) === today
      && !readIds.has(followId);
    return count + (assignedToday ? 1 : 0) + (followToday ? 1 : 0);
  }, 0);
}

export default function RoleWorkspace({ config }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [summary, setSummary] = useState(null);
  const [notificationCount, setNotificationCount] = useState(0);
  const [activeUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });
  const roleTitle = activeUser.adminType
    ? `${activeUser.adminType === "hr" ? "HR" : activeUser.adminType[0].toUpperCase() + activeUser.adminType.slice(1)} - ${activeUser.name}`
    : config.title;
  const isManager = activeUser.adminType === "manager";
  const isSalesManager = ["SALES001", "CRM001"].includes(activeUser.employeeId || activeUser.userId);
  const hasFullAdminAccess = activeUser.role === "admin"
    && ["admin", "hr", "administrative"].includes(activeUser.adminType || "");
  const hasSuperAdminWorkspaceAccess = activeUser.role === "super_admin" || hasFullAdminAccess;
  const isDelegatedCategoryOne = activeUser.role === "admin"
    && ["hr", "administrative"].includes(activeUser.adminType || "");
  const canUseVideos = activeUser.role === "super_admin" || isCreativeTeam(activeUser);
  const hasSalesEmployeeAccess = isSalesEmployee(activeUser);
  const visibleSections = config.sections.filter((section) => (
    !(section.hideForManagers && isManager)
    && !(section.fullAdminOnly && !hasFullAdminAccess)
    && !(section.managerOnly && !isManager)
    && !(section.salesManagerOnly && !isSalesManager)
    && !(section.salesEmployeeOnly && !hasSalesEmployeeAccess)
    && !(section.hideForSalesEmployee && hasSalesEmployeeAccess)
    && !(section.crmSalesOnly && !["CRM001", "SALES001"].includes(activeUser.employeeId || activeUser.userId))
    && !(section.delegatedOnly && !isDelegatedCategoryOne)
    && !(section.approvalAccessOnly && activeUser.role !== "super_admin" && !isDelegatedCategoryOne)
    && !(section.creativeOnly && !canUseVideos)
  ));
  const visibilityContext = {
    activeUser,
    canUseVideos,
    hasSalesEmployeeAccess,
    isSalesManager,
  };

  function visibleItemsFor(section) {
    return (section.items || []).filter((item) => canShowFeature(item, visibilityContext));
  }

  function isPathActive(path) {
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  }

  function isSectionPathActive(section) {
    const path = getSectionPath(config, section);
    return section.id === (config.defaultSectionId || "overview")
      ? location.pathname === path
      : isPathActive(path);
  }

  useEffect(() => {
    const activeRole = sessionStorage.getItem("gb_role");
    const roleAllowed = activeRole === config.role
      || (config.role === "super_admin" && hasSuperAdminWorkspaceAccess);
    if (!roleAllowed) navigate("/", { replace: true });
  }, [config.role, hasSuperAdminWorkspaceAccess, navigate]);

  useEffect(() => {
    if (!config.sections.some((section) => section.id === "overview")) {
      setSummary({});
      return undefined;
    }
    const controller = new AbortController();
    const employeeId = sessionStorage.getItem("gb_employee_id") || "";
    const params = new URLSearchParams({ role: config.role });
    if (employeeId) params.set("employeeId", employeeId);
    fetch(`${API}/portal/summary?${params}`, { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => setSummary(data.summary || {}))
      .catch(() => setSummary({}));
    return () => controller.abort();
  }, [config.role]);

  useEffect(() => {
    if (config.role !== "employee") {
      setNotificationCount(0);
      return undefined;
    }
    let active = true;
    const headers = authHeaders(activeUser);
    const employeeId = headers["x-user-id"];
    async function loadNotificationCount() {
      try {
        const [notificationData, leadData] = await Promise.all([
          fetch(`${API}/notifications`, { headers }).then((response) => response.json()).catch(() => ({ success: false })),
          employeeId
            ? fetch(`${API}/leads?employeeId=${encodeURIComponent(employeeId)}`, { headers }).then((response) => response.json()).catch(() => ({ success: false }))
            : Promise.resolve({ success: false }),
        ]);
        if (!active) return;
        const storedCount = notificationData.success
          ? (notificationData.notifications || []).filter((item) => !item.read).length
          : 0;
        const workCount = leadData.success ? syntheticUnreadCount(leadData.leads || [], employeeId) : 0;
        setNotificationCount(storedCount + workCount);
      } catch {
        if (active) setNotificationCount(0);
      }
    }
    loadNotificationCount();
    const timer = window.setInterval(loadNotificationCount, 30000);
    window.addEventListener("gb-notifications-changed", loadNotificationCount);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("gb-notifications-changed", loadNotificationCount);
    };
  }, [activeUser, config.role]);

  const activeSection = visibleSections.find((section) => (
    visibleItemsFor(section).some((item) => isPathActive(getItemPath(config, section, item)))
  )) || visibleSections.find(isSectionPathActive) || visibleSections[0] || config.sections[0];

  function handleLogout() {
    sessionStorage.removeItem("gb_role");
    sessionStorage.removeItem("gb_user");
    sessionStorage.removeItem("gb_employee_id");
    sessionStorage.removeItem("gb_category");
    sessionStorage.removeItem("gb_auth_token");
    if (config.role === "super_admin") sessionStorage.removeItem("gb_admin");
    navigate("/");
  }

  return (
    <div className="h-[100dvh] max-w-full overflow-hidden bg-[#f7f7f7] text-[#171717]">
      {menuOpen ? (
        <button type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)} className="fixed inset-0 z-30 bg-black/40 lg:hidden" />
      ) : null}

      <aside className={`fixed inset-y-0 left-0 z-40 flex w-72 max-w-[88vw] flex-col border-r border-red-100 bg-white transition-transform lg:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="border-b border-red-100 px-5 py-5">
          <p className="text-lg font-black text-[#e32028]">GoBright</p>
          <p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] text-[#666]">{roleTitle}</p>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {visibleSections.map((section) => (
            <NavLink
              key={section.id}
              to={getSectionPath(config, section)}
              end={section.id === (config.defaultSectionId || "overview")}
              onClick={() => setMenuOpen(false)}
              className={() => `flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold transition ${activeSection.id === section.id ? "bg-[#e32028] text-white shadow-lg shadow-red-200" : "text-[#555] hover:bg-red-50 hover:text-[#171717]"}`}
            >
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${activeSection.id === section.id ? "bg-white/20" : "bg-red-50 text-[#e32028]"}`}>
                <Icon name={section.icon} />
              </span>
              <span className="min-w-0 flex-1 truncate">{section.label}</span>
              {section.id === "notifications" && notificationCount > 0 ? (
                <span className={`ml-auto rounded-full px-2 py-0.5 text-[0.65rem] font-black ${activeSection.id === section.id ? "bg-white text-[#e32028]" : "bg-[#e32028] text-white"}`}>
                  {notificationCount}
                </span>
              ) : null}
            </NavLink>
          ))}
        </nav>
      </aside>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-red-100 bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-10px_35px_rgba(17,17,17,0.08)] backdrop-blur lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {visibleSections.slice(0, 5).map((section) => (
            <NavLink
              key={section.id}
              to={getSectionPath(config, section)}
              end={section.id === (config.defaultSectionId || "overview")}
              aria-label={section.label}
              title={section.label}
              className={() => `flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 transition ${
                activeSection.id === section.id
                  ? "bg-[#e32028] text-white shadow-md shadow-red-200"
                  : "text-[#777] hover:bg-red-50 hover:text-[#e32028]"
              }`}
            >
              <span className="relative">
                <Icon name={section.icon} />
                {section.id === "notifications" && notificationCount > 0 ? (
                  <span className="absolute -right-2 -top-2 min-w-4 rounded-full bg-[#e32028] px-1 text-center text-[0.55rem] font-black leading-4 text-white ring-1 ring-white">
                    {notificationCount > 9 ? "9+" : notificationCount}
                  </span>
                ) : null}
              </span>
              <span className="max-w-full truncate text-[0.58rem] font-bold leading-none">{section.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      <main className="flex h-[100dvh] min-w-0 max-w-full flex-col overflow-hidden pb-20 lg:pl-72 lg:pb-0">
        <WorkspaceHeader
          activeSection={activeSection}
          activeUser={activeUser}
          config={config}
          onLogout={handleLogout}
          onOpenMenu={() => setMenuOpen(true)}
          summary={summary}
        />

        <div className="min-h-0 max-w-full flex-1 overflow-x-hidden overflow-y-auto overscroll-contain">
          <Outlet context={{ summary }} />
        </div>
      </main>
    </div>
  );
}
