/**
 * Shared utility functions for the GB Admin application
 * Reduces code duplication across pages and components
 */

/**
 * Format date to Indian locale
 * @param {string|Date} value - Date value to format
 * @returns {string} Formatted date string
 */
export function formatDate(value) {
  if (!value) return "Not provided";
  try {
    return new Date(value).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  } catch {
    return "Invalid date";
  }
}

/**
 * Format time to 24-hour format (HH:MM)
 * @param {string|Date} value - Time value to format
 * @returns {string} Formatted time string
 */
export function formatTime(value) {
  if (!value) return "--:--";
  try {
    return new Date(value).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "--:--";
  }
}

/**
 * Format currency to Indian Rupees
 * @param {number} amount - Amount to format
 * @returns {string} Formatted currency string
 */
export function formatMoney(amount) {
  if (!amount && amount !== 0) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Get status badge color classes based on status
 * @param {string} status - Status value
 * @returns {string} Tailwind CSS classes for badge styling
 */
export function statusBadgeColor(status) {
  const statusMap = {
    active: "bg-emerald-100 text-emerald-700",
    inactive: "bg-red-100 text-red-700",
    present: "bg-emerald-100 text-emerald-700",
    absent: "bg-red-100 text-red-700",
    approved: "bg-emerald-100 text-emerald-700",
    rejected: "bg-red-100 text-red-700",
    pending: "bg-amber-100 text-amber-700",
    completed: "bg-emerald-100 text-emerald-700",
    "in-progress": "bg-blue-100 text-blue-700",
    assigned: "bg-blue-100 text-blue-700",
    overdue: "bg-red-100 text-red-700",
    verified: "bg-emerald-100 text-emerald-700",
    "not-verified": "bg-amber-100 text-amber-700",
  };
  return statusMap[status?.toLowerCase()] || "bg-gray-100 text-gray-700";
}

/**
 * Get user initials from name
 * @param {string} name - Full name
 * @returns {string} User initials (max 2 characters)
 */
export function getUserInitials(name) {
  if (!name) return "?";
  const parts = name.trim().split(" ");
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Upload file to backend with validation
 * @param {File} file - File object to upload
 * @param {Object} options - Upload options
 * @param {string} options.endpoint - API endpoint for upload
 * @param {string[]} options.allowedTypes - Allowed MIME types
 * @param {number} options.maxSize - Max file size in bytes
 * @param {Object} options.headers - Additional headers (including auth)
 * @returns {Promise<Object>} Upload result with url and error
 */
export async function uploadFile(file, options = {}) {
  const {
    endpoint = "/api/uploads/profile-photo",
    allowedTypes = ["image/jpeg", "image/png"],
    maxSize = 2 * 1024 * 1024, // 2MB default
    headers = {},
  } = options;

  // Validation
  if (!file) {
    return { success: false, error: "No file selected" };
  }

  if (!allowedTypes.includes(file.type)) {
    return {
      success: false,
      error: `File type not allowed. Allowed types: ${allowedTypes.join(", ")}`,
    };
  }

  if (file.size > maxSize) {
    return {
      success: false,
      error: `File size exceeds ${maxSize / (1024 * 1024)}MB limit`,
    };
  }

  try {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(endpoint, {
      method: "POST",
      body: formData,
      headers,
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      return {
        success: false,
        error: data.message || "Upload failed",
      };
    }

    return {
      success: true,
      url: data.url,
      data: data,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message || "Upload error",
    };
  }
}

/**
 * Get Font Awesome icon class for common status values
 * @param {string} type - Icon type (status, action, etc.)
 * @param {string} value - Status/action value
 * @returns {string} Font Awesome icon class
 */
export function getIconClass(type, value) {
  const icons = {
    status: {
      active: "fas fa-check-circle text-emerald-600",
      inactive: "fas fa-times-circle text-red-600",
      present: "fas fa-check-circle text-emerald-600",
      absent: "fas fa-times-circle text-red-600",
      approved: "fas fa-check-circle text-emerald-600",
      rejected: "fas fa-times-circle text-red-600",
      pending: "fas fa-clock text-amber-600",
      completed: "fas fa-check-circle text-emerald-600",
      "in-progress": "fas fa-spinner text-blue-600",
      verified: "fas fa-check-circle text-emerald-600",
      "not-verified": "fas fa-exclamation-circle text-amber-600",
    },
    action: {
      edit: "fas fa-edit text-blue-600",
      delete: "fas fa-trash text-red-600",
      view: "fas fa-eye text-gray-600",
      download: "fas fa-download text-gray-600",
      upload: "fas fa-upload text-gray-600",
      send: "fas fa-paper-plane text-blue-600",
      print: "fas fa-print text-gray-600",
      close: "fas fa-times text-gray-600",
    },
    section: {
      profile: "fas fa-user text-gray-600",
      attendance: "fas fa-clipboard-list text-gray-600",
      work: "fas fa-briefcase text-gray-600",
      leave: "fas fa-calendar-alt text-gray-600",
      email: "fas fa-envelope text-gray-600",
      settings: "fas fa-cog text-gray-600",
      dashboard: "fas fa-home text-gray-600",
      reports: "fas fa-chart-bar text-gray-600",
    },
  };

  return icons[type]?.[value?.toLowerCase()] || "fas fa-circle text-gray-600";
}

/**
 * Fetch with authentication headers
 * @param {string} url - API endpoint URL
 * @param {Object} options - Fetch options
 * @returns {Promise<any>} JSON response
 */
export async function fetchWithAuth(url, options = {}) {
  const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

  let user = {};
  try {
    user = JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    user = {};
  }

  const headers = {
    "Content-Type": "application/json",
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-role": sessionStorage.getItem("gb_role") || "",
    "x-admin-type": user.adminType || "",
    "x-user-name": user.name || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
    ...options.headers,
  };

  try {
    const response = await fetch(`${API}${url}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    throw error;
  }
}

/**
 * Convert file size to human readable format
 * @param {number} bytes - File size in bytes
 * @returns {string} Human readable file size
 */
export function formatFileSize(bytes) {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
}

/**
 * Debounce function for search and input handling
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
export function debounce(func, wait = 300) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Check if user has specific role
 * @param {string} requiredRole - Role to check
 * @returns {boolean} Has role
 */
export function hasRole(requiredRole) {
  try {
    const user = JSON.parse(sessionStorage.getItem("gb_user")) || {};
    return user.role === requiredRole;
  } catch {
    return false;
  }
}

/**
 * Get user from session storage
 * @returns {Object} User object
 */
export function getCurrentUser() {
  try {
    return JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    return {};
  }
}

/**
 * Get auth headers for API requests
 * @returns {Object} Auth headers object
 */
export function getAuthHeaders() {
  const user = getCurrentUser();
  return {
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-role": sessionStorage.getItem("gb_role") || "",
    "x-admin-type": user.adminType || "",
    "x-user-name": user.name || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}
