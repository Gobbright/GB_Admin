import { Link, useOutletContext } from "react-router-dom";
import { getItemPath } from "../../Routing/roleRoutes";

const ICONS = {
  activity: "M4 13h4l3-9 4 16 3-7h2",
  attendance: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  dashboard: "M4 13h6V4H4v9zm0 7h6v-4H4v4zm10 0h6v-9h-6v9zm0-16v4h6V4h-6z",
  employees: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75",
  leave: "M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11",
  payroll: "M12 1v22M17 5H9.5a3.5 3.5 0 000 7H14a3.5 3.5 0 010 7H6",
  profile: "M20 21a8 8 0 10-16 0M12 13a4 4 0 100-8 4 4 0 000 8z",
  reports: "M4 19.5V4.5A2.5 2.5 0 016.5 2H20v20H6.5A2.5 2.5 0 014 19.5zm0 0A2.5 2.5 0 016.5 17H20",
  settings: "M12 15.5A3.5 3.5 0 1012 8a3.5 3.5 0 000 7.5zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06-2.12 2.12-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V20h-3v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06-2.12-2.12.06-.06A1.65 1.65 0 007 15a1.65 1.65 0 00-1.51-1H5v-3h.09A1.65 1.65 0 006.6 10a1.65 1.65 0 00-.33-1.82l-.06-.06L8.33 6l.06.06a1.65 1.65 0 001.82.33h.01a1.65 1.65 0 001-1.51V5h3v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06 2.12 2.12-.06.06a1.65 1.65 0 00-.33 1.82v.01a1.65 1.65 0 001.51 1H20v3h-.09A1.65 1.65 0 0019.4 15z",
  work: "M9 7V5a2 2 0 012-2h6a2 2 0 012 2v2m-15 4h18m-16 9h14a2 2 0 002-2V9a2 2 0 00-2-2H6a2 2 0 00-2 2v9a2 2 0 002 2z",
};

function Icon({ name, className = "h-5 w-5" }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path d={ICONS[name] || ICONS.dashboard} strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
    </svg>
  );
}

function valueForCard(summary, key) {
  const value = summary?.[key];
  return Number.isFinite(value) ? value : 0;
}

function userIdFor(user = {}) {
  return user.employeeId || user.userId || "";
}

function isSalesTeamEmployee(user = {}) {
  const userId = String(user.employeeId || user.userId || "").toUpperCase();
  const allowedEmployeeIds = new Set(["GB2026001", "GB2026002", "GB2026008"]);
  const text = [
    user.department,
    user.team,
    user.position,
    user.designation,
    user.reportsTo,
  ].join(" ").toLowerCase();
  return user.role === "employee"
    && (allowedEmployeeIds.has(userId)
      || text.includes("sales")
      || text.includes("crm")
      || String(user.reportsTo || "").toUpperCase() === "SALES001"
      || String(user.reportsTo || "").toUpperCase() === "CRM001");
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

export default function RoleFeaturePage({ config, section, item }) {
  const { summary } = useOutletContext();
  let activeUser = {};
  try {
    activeUser = JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    activeUser = {};
  }
  const activeId = userIdFor(activeUser);
  const isSalesManager = ["SALES001", "CRM001"].includes(activeId);
  const isSalesEmployee = isSalesTeamEmployee(activeUser);
  const canUseVideos = activeUser.role === "super_admin" || isCreativeTeam(activeUser);
  const visibleItems = section.items.filter((feature) => (
    !(feature.ownerOnly && activeUser.role !== "super_admin")
    && !(feature.salesManagerOnly && !isSalesManager)
    && !(feature.hideForSalesManager && isSalesManager)
    && !(feature.salesEmployeeOnly && !isSalesEmployee)
    && !(feature.hideForSalesEmployee && isSalesEmployee)
    && !(feature.creativeOnly && !canUseVideos)
  ));
  const title = item?.label || section.label;
  const description = item?.description || section.description;

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <section className="border-b border-[#e7e7e7] pb-5">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">{config.title}</p>
        <h1 className="mt-1 text-2xl font-black text-[#171717] sm:text-3xl">{title}</h1>
        <p className="mt-1 max-w-2xl text-sm font-medium leading-6 text-[#777]">{description}</p>
      </section>

      {section.id === "overview" && !item ? (
        <section className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {config.summaryCards.map((card) => (
            <article key={card.key} className="rounded-2xl border border-[#ececec] bg-white p-4 shadow-sm">
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.color}`}>
                <Icon name={card.icon} className="h-4 w-4" />
              </span>
              <p className="mt-4 text-2xl font-black">{valueForCard(summary, card.key)}</p>
              <p className="mt-1 text-xs font-bold text-[#666]">{card.label}</p>
            </article>
          ))}
        </section>
      ) : null}

      {!item ? (
        <section className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visibleItems.map((feature) => {
            const href = getItemPath(config, section, feature);
            const isNewTab = feature.target && (feature.label.includes("New Lead") || feature.label.includes("Import Lead"));

            return isNewTab ? (
              <a
                key={feature.label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="group rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-red-200 hover:shadow-md focus:outline-none focus:ring-4 focus:ring-red-100 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-[#e32028]">
                    <Icon name={feature.icon || section.icon} className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-sm font-black">{feature.label}</h2>
                    {feature.description ? <p className="mt-0.5 text-xs font-medium text-[#777]">{feature.description}</p> : null}
                  </div>
                  <svg aria-hidden="true" className="h-4 w-4 text-[#999] transition group-hover:translate-x-1 group-hover:text-[#e32028]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
                  </svg>
                </div>
              </a>
            ) : (
              <Link
                key={feature.label}
                to={href}
                className="group rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-red-200 hover:shadow-md focus:outline-none focus:ring-4 focus:ring-red-100"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-[#e32028]">
                    <Icon name={feature.icon || section.icon} className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-sm font-black">{feature.label}</h2>
                    {feature.description ? <p className="mt-0.5 text-xs font-medium text-[#777]">{feature.description}</p> : null}
                  </div>
                  <svg aria-hidden="true" className="h-4 w-4 text-[#999] transition group-hover:translate-x-1 group-hover:text-[#e32028]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
                  </svg>
                </div>
              </Link>
            );
          })}
        </section>
      ) : (
        <section className="mt-5 rounded-2xl border border-[#e8e8e8] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-red-50 text-[#e32028]">
              <Icon name={item.icon || section.icon} />
            </span>
            <div>
              <h2 className="text-lg font-black text-[#171717]">{item.label}</h2>
              <p className="mt-1 text-sm font-medium leading-6 text-[#666]">
                {item.description || `${item.label} page is connected to the ${section.label} module.`}
              </p>
              <p className="mt-4 inline-flex rounded-lg bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-700">
                Module access enabled
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
