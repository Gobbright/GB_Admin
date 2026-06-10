const AVATAR_COLORS = [
  "#FF6B6B", "#4ECDC4", "#45B7D1", "#FFA07A", "#98D8C8",
  "#F7DC6F", "#BB8FCE", "#85C1E2", "#F8B88B", "#52C9AC",
];

function getColorForLetter(letter) {
  if (!letter) return AVATAR_COLORS[0];
  const charCode = letter.toUpperCase().charCodeAt(0);
  return AVATAR_COLORS[charCode % AVATAR_COLORS.length];
}

export default function Avatar3D({ name = "User", size = "md", className = "" }) {
  const initial = (name || "U").substring(0, 1).toUpperCase();
  const bgColor = getColorForLetter(initial);

  const sizeClasses = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-12 w-12 text-base",
    xl: "h-16 w-16 text-lg",
    "2xl": "h-20 w-20 text-2xl",
  };

  return (
    <div
      className={`flex items-center justify-center rounded-full font-bold text-white select-none shadow-md transition-transform hover:scale-105 ${
        sizeClasses[size]
      } ${className}`}
      style={{
        background: `linear-gradient(135deg, ${bgColor} 0%, ${adjustBrightness(bgColor, -20)} 100%)`,
        boxShadow: `0 4px 12px ${bgColor}40, inset -1px -1px 3px rgba(0,0,0,0.1), inset 1px 1px 3px rgba(255,255,255,0.2)`,
      }}
    >
      {initial}
    </div>
  );
}

function adjustBrightness(color, percent) {
  const num = parseInt(color.slice(1), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) + amt;
  const G = (num >> 8 & 0x00FF) + amt;
  const B = (num & 0x0000FF) + amt;
  return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
    (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
    (B < 255 ? B < 1 ? 0 : B : 255))
    .toString(16).slice(1);
}
