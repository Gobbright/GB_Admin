import { getCurrentUser, formatTime } from "../../../utils/codeUtilities";

/**
 * Unified Dashboard Layout Component
 * Used across all user roles (Employee, Manager, Admin, Super Admin)
 */
export default function DashboardLayout({
  greeting = "Welcome",
  summaryCards = [],
  attendanceWidget = null,
  workSection = null,
  additionalSections = [],
  loading = false,
}) {
  const user = getCurrentUser();

  return (
    <div className="min-h-screen bg-[#f7f7f7] p-4 sm:p-6">
      {/* Header with Greeting */}
      <div className="mb-6">
        <h1 className="text-3xl font-black text-[#171717]">
          {greeting}, {user.name || "User"}
        </h1>
        <p className="mt-1 text-sm font-semibold text-[#666]">
          {new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>

      {/* Summary Cards */}
      {summaryCards.length > 0 && (
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {summaryCards.map((card, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm hover:shadow-md transition"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-xs font-bold text-[#999] uppercase flex items-center gap-1">
                    {card.icon && <i className={`fas ${card.icon}`}></i>}
                    {card.label}
                  </p>
                  <p className="mt-2 text-2xl font-black text-[#171717]">
                    {card.value}
                  </p>
                  {card.subtitle && (
                    <p className="mt-1 text-[11px] font-semibold text-[#666]">
                      {card.subtitle}
                    </p>
                  )}
                </div>
                {card.badge && (
                  <span
                    className={`inline-flex rounded-full px-2 py-1 text-xs font-bold ${card.badgeColor || "bg-blue-100 text-blue-700"}`}
                  >
                    {card.badge}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin h-8 w-8 border-4 border-[#e32028] border-t-transparent rounded-full"></div>
        </div>
      )}

      {/* Main Content */}
      {!loading && (
        <div className="space-y-6">
          {/* Attendance Widget */}
          {attendanceWidget}

          {/* Work Section */}
          {workSection}

          {/* Additional Custom Sections */}
          {additionalSections.map((section, idx) => (
            <div key={idx}>{section}</div>
          ))}
        </div>
      )}
    </div>
  );
}
