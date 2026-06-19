const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-key-change-in-production";

function verifyToken(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1] || req.session?.gb_auth_token;

  if (!token) {
    return res.status(401).json({ success: false, message: "No token provided" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    console.log("[AUTH] Token verified for user:", decoded.userId);
    next();
  } catch (err) {
    console.log("[AUTH] Token verification failed:", err.message);
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }
    next();
  };
}

// Support both `require("authMiddleware")` and named destructuring imports.
module.exports = verifyToken;
module.exports.verifyToken = verifyToken;
module.exports.requireRole = requireRole;
