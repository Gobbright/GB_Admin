// Request validation utilities

function validateRequired(fields, req) {
  const missing = [];
  fields.forEach(field => {
    if (!req.body[field] && req.body[field] !== 0 && req.body[field] !== false) {
      missing.push(field);
    }
  });
  return missing;
}

function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function validatePhone(phone) {
  const phoneRegex = /^[0-9]{10}$/;
  return phoneRegex.test(String(phone).replace(/\D/g, ""));
}

function validateObjectId(id) {
  return /^[0-9a-fA-F]{24}$/.test(id);
}

function validateEmployeeId(id) {
  return /^[A-Za-z0-9]+$/.test(String(id).trim());
}

function validateDateRange(fromDate, toDate) {
  const from = new Date(fromDate);
  const to = new Date(toDate);
  return from <= to && from.getTime() > 0 && to.getTime() > 0;
}

function sanitizeString(str) {
  return String(str || "").trim().replace(/[<>]/g, "");
}

function normalizeEmployeeId(id) {
  return String(id || "").trim().toUpperCase();
}

function createValidationError(fields) {
  return `Missing required fields: ${fields.join(", ")}`;
}

module.exports = {
  validateRequired,
  validateEmail,
  validatePhone,
  validateObjectId,
  validateEmployeeId,
  validateDateRange,
  sanitizeString,
  normalizeEmployeeId,
  createValidationError,
};
