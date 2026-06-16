// Standardized API responses

function successResponse(data = null, message = "Success", status = 200) {
  return {
    status,
    body: {
      success: true,
      message,
      data,
      timestamp: new Date().toISOString(),
    },
  };
}

function errorResponse(message = "Error", status = 400, error = null, details = null) {
  return {
    status,
    body: {
      success: false,
      message,
      error: error?.message || error,
      details,
      timestamp: new Date().toISOString(),
    },
  };
}

function validationError(fields = [], status = 400) {
  const message = Array.isArray(fields)
    ? `Validation failed: ${fields.join(", ")} required`
    : `Validation failed: ${fields}`;
  return errorResponse(message, status);
}

function unauthorized(message = "Unauthorized", status = 401) {
  return errorResponse(message, status);
}

function forbidden(message = "Access denied", status = 403) {
  return errorResponse(message, status);
}

function notFound(resource = "Resource", status = 404) {
  return errorResponse(`${resource} not found`, status);
}

function conflict(message = "Conflict", status = 409) {
  return errorResponse(message, status);
}

function serverError(error, message = "Internal server error", status = 500) {
  return errorResponse(
    message,
    status,
    error,
    process.env.NODE_ENV === "production" ? undefined : { stack: error?.stack }
  );
}

// Response wrapper middleware
function sendResponse(res, response) {
  const { status, body } = response;
  return res.status(status).json(body);
}

module.exports = {
  successResponse,
  errorResponse,
  validationError,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  serverError,
  sendResponse,
};
