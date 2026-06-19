// Logging utility

const LOG_LEVELS = {
  ERROR: "ERROR",
  WARN: "WARN",
  INFO: "INFO",
  DEBUG: "DEBUG",
};

function formatLog(level, message, data = null) {
  const timestamp = new Date().toISOString();
  const dataStr = data ? ` | ${JSON.stringify(data)}` : "";
  return `[${timestamp}] [${level}] ${message}${dataStr}`;
}

function logError(message, error = null, data = null) {
  const errorMsg = error?.message || String(error);
  console.error(formatLog(LOG_LEVELS.ERROR, message, data));
  if (error?.stack) console.error(error.stack);
  return { level: LOG_LEVELS.ERROR, message, error: errorMsg, data };
}

function logWarn(message, data = null) {
  console.warn(formatLog(LOG_LEVELS.WARN, message, data));
  return { level: LOG_LEVELS.WARN, message, data };
}

function logInfo(message, data = null) {
  console.log(formatLog(LOG_LEVELS.INFO, message, data));
  return { level: LOG_LEVELS.INFO, message, data };
}

function logDebug(message, data = null) {
  if (process.env.DEBUG === "true") {
    console.log(formatLog(LOG_LEVELS.DEBUG, message, data));
  }
  return { level: LOG_LEVELS.DEBUG, message, data };
}

// Request/Response logging middleware
function requestLogger(req, res, next) {
  const startTime = Date.now();
  const originalSend = res.send;

  res.send = function(data) {
    const duration = Date.now() - startTime;
    const requestPath = String(req.originalUrl || req.path || "").split("?")[0];
    const logData = {
      method: req.method,
      path: requestPath,
      status: res.statusCode,
      duration: `${duration}ms`,
      userId: req.headers["x-user-id"] || "anonymous",
    };

    if (res.statusCode >= 500) {
      logError(`API Error: ${req.method} ${requestPath}`, null, logData);
    } else if (res.statusCode >= 400) {
      logDebug(`API Client Error: ${req.method} ${requestPath}`, logData);
    } else if (duration > 1000) {
      logWarn(`Slow API: ${req.method} ${requestPath}`, logData);
    } else {
      logDebug(`API Call: ${req.method} ${requestPath}`, logData);
    }

    originalSend.call(this, data);
  };

  next();
}

module.exports = {
  logError,
  logWarn,
  logInfo,
  logDebug,
  requestLogger,
  LOG_LEVELS,
};
