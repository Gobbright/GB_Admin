import { NAV_ITEMS } from "./navItems";

export default function LeadNavBar({ activeNav, onNavClick, leadCounts }) {
  return (
    <div className="mb-6 flex gap-2 flex-wrap bg-white rounded-lg p-3 shadow-sm border border-[#e8e8e8]">
      {NAV_ITEMS.map((item) => (
        <button
          key={item.id}
          onClick={() => onNavClick(item.id)}
          className={`px-4 py-2 rounded-lg font-black text-sm transition-all ${
            activeNav === item.id
              ? "bg-[#171717] text-white"
              : "bg-[#f0f0f0] text-[#555] hover:bg-[#e0e0e0]"
          }`}
        >
          {item.icon} {item.label}
          {leadCounts[item.id] && (
            <span className="ml-1 text-xs bg-black/20 px-2 py-0.5 rounded-full">
              {leadCounts[item.id]}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
