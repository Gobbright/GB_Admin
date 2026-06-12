const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";
const API_ORIGIN = API.replace(/\/api\/?$/, "");

export function resolveAssetUrl(value = "") {
  if (!value || /^(data:|blob:|https?:\/\/)/i.test(value)) return value;
  return `${API_ORIGIN}${value.startsWith("/") ? value : `/${value}`}`;
}

export function downloadAssetUrl(value = "") {
  return resolveAssetUrl(value.replace("/view/", "/download/"));
}
