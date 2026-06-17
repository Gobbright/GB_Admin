/**
 * Target Type Configuration System
 * Manages all target types with automatic English naming
 * Used by Manager, Super Admin, and Department Heads
 */

const TARGET_TYPES = {
  visits: {
    id: "visits",
    englishName: "Client Visits",
    description: "Number of client visits/meetings",
    category: "activity",
    unit: "visits",
    icon: "📍",
  },
  converted: {
    id: "converted",
    englishName: "Deals Converted",
    description: "Successfully closed deals",
    category: "conversion",
    unit: "deals",
    icon: "✅",
  },
  followups: {
    id: "followups",
    englishName: "Follow-up Calls",
    description: "Follow-up calls made",
    category: "activity",
    unit: "calls",
    icon: "📞",
  },
  proposals: {
    id: "proposals",
    englishName: "Proposals Sent",
    description: "Proposals sent to clients",
    category: "activity",
    unit: "proposals",
    icon: "📄",
  },
  revenue: {
    id: "revenue",
    englishName: "Revenue Generated",
    description: "Total revenue/sales amount",
    category: "revenue",
    unit: "₹",
    icon: "💰",
  },
  leads_qualified: {
    id: "leads_qualified",
    englishName: "Leads Qualified",
    description: "Qualified leads generated",
    category: "lead",
    unit: "leads",
    icon: "🎯",
  },
  customer_acquisition: {
    id: "customer_acquisition",
    englishName: "New Customers",
    description: "New customer accounts acquired",
    category: "customer",
    unit: "customers",
    icon: "👥",
  },
  retention: {
    id: "retention",
    englishName: "Customer Retention",
    description: "Existing customers retained",
    category: "customer",
    unit: "customers",
    icon: "🔄",
  },
};

/**
 * Get target type configuration by ID
 * @param {string} typeId - Target type ID (lowercase)
 * @returns {object} Target type configuration with English name
 */
function getTargetType(typeId) {
  const normalized = String(typeId || "").toLowerCase().trim();
  return TARGET_TYPES[normalized] || null;
}

/**
 * Get English name for target type
 * @param {string} typeId - Target type ID
 * @returns {string} English name (e.g., "Client Visits")
 */
function getEnglishName(typeId) {
  const type = getTargetType(typeId);
  return type ? type.englishName : typeId || "Unknown";
}

/**
 * Get all available target types
 * @returns {array} Array of target type objects
 */
function getAllTargetTypes() {
  return Object.values(TARGET_TYPES);
}

/**
 * Get target types by category
 * @param {string} category - Category (activity, conversion, revenue, etc.)
 * @returns {array} Filtered target types
 */
function getTargetTypesByCategory(category) {
  return Object.values(TARGET_TYPES).filter(t => t.category === category);
}

/**
 * Validate if target type exists
 * @param {string} typeId - Target type ID
 * @returns {boolean} True if valid
 */
function isValidTargetType(typeId) {
  return getTargetType(typeId) !== null;
}

/**
 * Get target type with formatted display
 * Used for Manager/Super Admin UI
 * @param {string} typeId - Target type ID
 * @returns {object} Formatted target type for display
 */
function getFormattedTargetType(typeId) {
  const type = getTargetType(typeId);
  if (!type) return null;

  return {
    id: type.id,
    name: type.englishName,
    description: type.description,
    icon: type.icon,
    unit: type.unit,
    category: type.category,
  };
}

/**
 * Format target value with unit
 * @param {number} value - Target value
 * @param {string} typeId - Target type ID
 * @returns {string} Formatted value with unit
 */
function formatTargetValue(value, typeId) {
  const type = getTargetType(typeId);
  if (!type) return value;

  const unit = type.unit === "₹" ? `₹${value}` : `${value} ${type.unit}`;
  return unit;
}

/**
 * Get target types for dropdown/select
 * Returns array of {value, label} for frontend
 * @returns {array} Target type options
 */
function getTargetTypeOptions() {
  return Object.values(TARGET_TYPES).map(t => ({
    value: t.id,
    label: `${t.icon} ${t.englishName}`,
    description: t.description,
  }));
}

module.exports = {
  TARGET_TYPES,
  getTargetType,
  getEnglishName,
  getAllTargetTypes,
  getTargetTypesByCategory,
  isValidTargetType,
  getFormattedTargetType,
  formatTargetValue,
  getTargetTypeOptions,
};
