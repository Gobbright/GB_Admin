import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getSectionPath } from "../../Routing/roleRoutes";
import { PROFILE_PHOTOS } from "../../Data/profilePhotos";

const BELL_PATH = "M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 00-4-5.7V5a2 2 0 10-4 0v.3A6 6 0 006 11v3.2a2 2 0 01-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9";
const LOGOUT_PATH = "M17 16l4-4m0 0-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1";

function HeaderIcon({ path, className = "h-5 w-5" }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path d={path} strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
    </svg>
  );
}

function getInitials(name = "GoBright User") {
  return name
    .replace(/^(mr|mrs|ms|dr)\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function getRoleLabel(user, config) {
  const category = user.category ? `Category ${user.category} · ` : "";
  if (user.role === "super_admin") return `${category}Owner · Super Admin`;
  if (user.adminType) {
    const type = user.adminType === "hr"
      ? "HR"
      : user.adminType[0].toUpperCase() + user.adminType.slice(1);
    return `${category}${type} · Management`;
  }
  return `${category}${config.title}`;
}

function getNotifications(config, summary) {
  const data = summary || {};

  if (config.role === "employee") {
    return [
      {
        id: "pending-work",
        section: "work",
        count: Number(data.myPendingWork || 0),
        title: "Pending work",
        message: "Tasks waiting for your action.",
        color: "bg-amber-50 text-amber-600",
      },
      {
        id: "assigned-work",
        section: "work",
        count: Number(data.myAssignedWork || 0),
        title: "Assigned work",
        message: "Total tasks assigned to you.",
        color: "bg-blue-50 text-blue-600",
      },
      {
        id: "completed-work",
        section: "work",
        count: Number(data.myCompletedWork || 0),
        title: "Completed work",
        message: "Tasks you have completed.",
        color: "bg-violet-50 text-violet-600",
      },
    ];
  }

  return [
    {
      id: "pending-leaves",
      section: "leave",
      count: Number(data.pendingLeaves || 0),
      title: "Pending leave requests",
      message: "Leave requests waiting for review.",
      color: "bg-amber-50 text-amber-600",
    },
    {
      id: "pending-reports",
      section: "reports",
      count: Number(data.pendingReports || 0),
      title: "Pending reports",
      message: "Submitted reports ready to review.",
      color: "bg-blue-50 text-blue-600",
    },
    {
      id: "absent-employees",
      section: "attendance",
      count: Number(data.absentEmployees || 0),
      title: "Employees absent today",
      message: "View today's attendance details.",
      color: "bg-red-50 text-[#e32028]",
    },
  ];
}

function getVisibleSections(config, activeUser) {
  return config.sections.filter((section) => (
    !(config.role === "admin" && activeUser.adminType === "manager" && section.id === "employees")
    && !(section.managerOnly && activeUser.adminType !== "manager")
  ));
}

export default function WorkspaceHeader({
  activeSection,
  activeUser,
  config,
  onLogout,
  onOpenMenu,
  summary,
}) {
  const navigate = useNavigate();
  const controlsRef = useRef(null);
  const [openPanel, setOpenPanel] = useState(null);
  const [notificationsRead, setNotificationsRead] = useState(false);
  const notifications = useMemo(() => getNotifications(config, summary), [config, summary]);
  const totalNotifications = notifications.reduce((total, item) => total + item.count, 0);
  const displayName = activeUser.name || config.title;
  const roleLabel = getRoleLabel(activeUser, config);
  const photo = activeUser.profileImage || PROFILE_PHOTOS[activeUser.employeeId || activeUser.userId];
  const initials = getInitials(displayName);

  useEffect(() => {
    function closePanels(event) {
      if (event.key === "Escape") {
        setOpenPanel(null);
        return;
      }
      if (event.type === "pointerdown" && controlsRef.current && !controlsRef.current.contains(event.target)) {
        setOpenPanel(null);
      }
    }

    document.addEventListener("pointerdown", closePanels);
    document.addEventListener("keydown", closePanels);
    return () => {
      document.removeEventListener("pointerdown", closePanels);
      document.removeEventListener("keydown", closePanels);
    };
  }, []);

  function togglePanel(panel) {
    setOpenPanel((current) => current === panel ? null : panel);
    if (panel === "notifications") setNotificationsRead(true);
  }

  function openNotification(sectionId) {
    const visibleSections = getVisibleSections(config, activeUser);
    const section = visibleSections.find((item) => item.id === sectionId) || visibleSections[0] || config.sections[0];
    setOpenPanel(null);
    navigate(getSectionPath(config, section));
  }

  return (
    <header className="sticky top-0 z-20 flex min-h-14 items-center gap-2 border-b border-red-100 bg-white px-2.5 sm:h-16 sm:gap-3 sm:px-6">
      <button
        type="button"
        aria-label="Open navigation"
        onClick={onOpenMenu}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-[#e32028] sm:h-11 sm:w-11 sm:rounded-xl lg:hidden"
      >
        <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" strokeWidth={2} />
        </svg>
      </button>

      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-black sm:text-lg">{activeSection.label}</p>
        <p className="hidden truncate text-xs font-medium text-[#777] sm:block">{config.description}</p>
      </div>

      <div ref={controlsRef} className="relative flex shrink-0 items-center gap-2">
        <button
          type="button"
          aria-label="Open notifications"
          aria-expanded={openPanel === "notifications"}
          onClick={() => togglePanel("notifications")}
          className={`relative flex h-10 w-10 items-center justify-center rounded-lg border transition sm:h-11 sm:w-11 sm:rounded-xl ${
            openPanel === "notifications"
              ? "border-red-200 bg-[#e32028] text-white"
              : "border-[#ececec] bg-[#f8f8f8] text-[#555] hover:border-red-200 hover:bg-red-50 hover:text-[#e32028]"
          }`}
        >
          <HeaderIcon path={BELL_PATH} />
          {!notificationsRead && totalNotifications > 0 ? (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-[#e32028] px-1 text-[0.6rem] font-black leading-none text-white">
              {totalNotifications > 9 ? "9+" : totalNotifications}
            </span>
          ) : null}
        </button>

        <button
          type="button"
          aria-label="Open profile"
          aria-expanded={openPanel === "profile"}
          onClick={() => togglePanel("profile")}
          className={`flex h-10 items-center gap-2 rounded-lg border p-1 pr-1 transition sm:h-11 sm:rounded-xl sm:pr-3 ${
            openPanel === "profile" ? "border-red-200 bg-red-50" : "border-[#ececec] bg-white hover:border-red-200"
          }`}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-md bg-[#171717] text-xs font-black text-white sm:h-9 sm:w-9 sm:rounded-lg">
            {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : initials}
          </span>
          <span className="hidden max-w-40 min-w-0 text-left sm:block">
            <span className="block truncate text-xs font-black text-[#171717]">{displayName}</span>
            <span className="block truncate text-[0.62rem] font-bold text-[#777]">{roleLabel}</span>
          </span>
          <svg aria-hidden="true" className="hidden h-4 w-4 text-[#777] sm:block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
          </svg>
        </button>

        {openPanel === "notifications" ? (
          <section className="absolute right-0 top-[3.25rem] w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-[#e8e8e8] bg-white shadow-[0_20px_55px_rgba(17,17,17,0.16)]">
            <div className="flex items-center justify-between border-b border-[#eeeeee] px-4 py-3.5">
              <div>
                <p className="text-sm font-black text-[#171717]">Notifications</p>
                <p className="text-[0.68rem] font-semibold text-[#777]">Workspace updates</p>
              </div>
              <span className="rounded-full bg-red-50 px-2.5 py-1 text-[0.65rem] font-black text-[#e32028]">
                {totalNotifications} total
              </span>
            </div>

            <div className="p-2">
              {notifications.map((notification) => (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => openNotification(notification.section)}
                  className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition hover:bg-[#f7f7f7]"
                >
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-black ${notification.color}`}>
                    {notification.count}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-black text-[#222]">{notification.title}</span>
                    <span className="mt-0.5 block truncate text-[0.68rem] font-medium text-[#777]">{notification.message}</span>
                  </span>
                  <span className="text-lg text-[#aaa]">›</span>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {openPanel === "profile" ? (
          <section className="absolute right-0 top-[3.25rem] w-[min(19rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-[#e8e8e8] bg-white shadow-[0_20px_55px_rgba(17,17,17,0.16)]">
            <div className="flex items-center gap-3 border-b border-red-100 bg-red-50/70 p-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#171717] text-base font-black text-white shadow-md">
                {photo ? <img src={photo} alt={`${displayName} profile`} className="h-full w-full object-cover" /> : initials}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-black text-[#171717]">{displayName}</span>
                <span className="mt-0.5 block truncate text-xs font-semibold text-[#666]">{roleLabel}</span>
                <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[0.62rem] font-black text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Active
                </span>
              </span>
            </div>

            <div className="p-2">
              <div className="mb-1 rounded-xl bg-[#f7f7f7] px-3 py-2.5">
                <p className="text-[0.62rem] font-black uppercase tracking-[0.12em] text-[#888]">User ID</p>
                <p className="mt-0.5 truncate text-xs font-bold text-[#333]">{activeUser.userId || activeUser.employeeId || "GB-OWNER"}</p>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-xs font-black text-[#e32028] transition hover:bg-red-50"
              >
                <HeaderIcon path={LOGOUT_PATH} className="h-4 w-4" />
                Logout
              </button>
            </div>
          </section>
        ) : null}
      </div>
    </header>
  );
}
