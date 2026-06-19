import { PROFILE_PHOTOS } from "../Data/profilePhotos";
import { resolveAssetUrl } from "../Data/assetUrl";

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

function getRoleLabel(user = {}) {
  const category = user.category ? `Category ${user.category} · ` : "";
  if (user.role === "super_admin") return `${category}Owner · Super Admin`;
  if (user.adminType) {
    const type = user.adminType === "hr"
      ? "HR"
      : user.adminType[0].toUpperCase() + user.adminType.slice(1);
    return `${category}${type} · Management`;
  }
  return `${category}${user.designation || "Employee"}`;
}

export default function ProfileCard({ user = {} }) {
  const displayName = user.name || "GoBright User";
  const roleLabel = getRoleLabel(user);
  const photo = resolveAssetUrl(user.profileImage || PROFILE_PHOTOS[user.employeeId || user.userId]);
  const initials = getInitials(displayName);
  const userId = user.userId || user.employeeId || "GB-OWNER";

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-red-100 bg-red-50 p-4">
      <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#171717] text-sm font-black text-white">
        {photo ? <img src={photo} alt={`${displayName} profile`} className="h-full w-full object-cover" /> : initials}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-black text-[#171717]">{displayName}</p>
        <p className="mt-0.5 truncate text-xs font-semibold text-[#666]">{roleLabel}</p>
        <p className="mt-1 text-[0.68rem] font-bold text-[#777]">{userId}</p>
      </div>
    </div>
  );
}
