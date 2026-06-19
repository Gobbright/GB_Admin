/**
 * Shared utilities for SuperAdmin pages
 * Centralized functions to reduce code duplication
 */

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

/**
 * Get auth headers with user session data
 */
export function authHeaders(extra = {}) {
  let user = {};
  try {
    user = JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    user = {};
  }
  return {
    ...extra,
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-name": user.name || "",
    "x-user-role": sessionStorage.getItem("gb_role") || "",
    "x-admin-type": user.adminType || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

/**
 * Format date to locale-specific format
 */
export function formatDate(value) {
  if (!value) return "--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * Format time to locale-specific format
 */
export function formatTime(value) {
  if (!value) return "--:--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--:--";
  return date.toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

/**
 * Calculate minutes between two timestamps
 */
export function minutesBetween(start, end) {
  if (!start || !end) return 0;
  return Math.max(0, Math.round((new Date(end) - new Date(start)) / 60000));
}

/**
 * Format duration in minutes to human-readable string
 */
export function formatDuration(minutes) {
  const safeMinutes = Math.max(0, Math.round(minutes || 0));
  const hours = Math.floor(safeMinutes / 60);
  const mins = safeMinutes % 60;
  return hours ? `${hours}h ${mins}m` : `${mins}m`;
}

/**
 * Get work minutes from attendance record
 */
export function getWorkMinutes(record) {
  if (!record?.inTime) return 0;
  const end = record.outTime || new Date();
  const total = minutesBetween(record.inTime, end);
  return Math.max(0, total - Number(record.totalBreakMinutes || 0) - Number(record.totalLunchMinutes || 0));
}

/**
 * Get today's date in IST (Indian Standard Time)
 */
export function getTodayIST() {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().split("T")[0];
}

/**
 * Status badge color classes
 */
export const statusColors = {
  pending: "bg-yellow-100 text-yellow-800",
  manager_approved: "bg-blue-100 text-blue-800",
  hr_approved: "bg-indigo-100 text-indigo-800",
  admin_approved: "bg-purple-100 text-purple-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
};

/**
 * Role names mapping
 */
export const ROLE_NAMES = {
  1: "Chairman",
  2: "Director/HR/Admin",
  3: "Department Head",
  4: "Employee",
};

/**
 * Get category level for a person
 */
export function categoryFor(person = {}) {
  if (person.role === "super_admin") return 1;
  if (person.role === "admin" && ["admin", "hr", "administrative"].includes(person.adminType || "")) return 2;
  if (person.role === "admin") return 3;
  return person.category || 4;
}

/**
 * Get access label for a person
 */
export function accessLabel(person = {}) {
  if (person.role === "super_admin") return "Super Admin";
  if (person.adminType === "manager") return "Manager";
  if (person.adminType === "hr") return "HR";
  if (person.adminType === "administrative") return "Administrative";
  if (person.adminType === "admin") return "Admin";
  return "Employee";
}

/**
 * Get admin type label
 */
export function adminTypeLabel(value) {
  if (value === "manager") return "Manager";
  if (value === "hr") return "HR";
  if (value === "admin") return "Admin";
  if (value === "administrative") return "Administrative";
  return "Employee";
}

/**
 * Get edit path for a person
 */
export function editPathFor(person = {}) {
  const isManager = person.role === "admin" && person.adminType === "manager";
  return isManager
    ? `/super-admin/workspace/admins/edit-manager/${person.employeeId}`
    : `/super-admin/workspace/employees/edit-employee/${person.employeeId}`;
}

/**
 * Parse JSON response safely, checking for common error patterns
 */
export async function readResponse(response) {
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  const data = await response.json();
  if (data.success === false) {
    throw new Error(data.message || "Request failed");
  }
  return data;
}

/**
 * Get safe API constant (prevents undefined)
 */
export const API_BASE = API;
