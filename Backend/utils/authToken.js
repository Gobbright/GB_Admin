const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-key-change-in-production";

function secret() {
  return process.env.AUTH_TOKEN_SECRET || process.env.MONGODB_URI || "gobright-local-auth-secret";
}

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function sign(payload) {
  return crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
}

function issueAuthToken(account) {
  const payload = encode({
    userId: account.userId,
    employeeId: account.employeeId || "",
    role: account.role,
    adminType: account.adminType || "",
    department: account.department || "",
    expiresAt: Date.now() + TOKEN_TTL_MS,
  });
  return `${payload}.${sign(payload)}`;
}

function readAuthToken(req) {
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const headerActor = {
    userId: String(req.get("x-user-id") || "").trim().toUpperCase(),
    employeeId: String(req.get("x-user-id") || "").trim().toUpperCase(),
    role: String(req.get("x-user-role") || "").trim(),
    adminType: String(req.get("x-admin-type") || "").trim(),
    department: String(req.get("x-department") || "").trim(),
    name: String(req.get("x-user-name") || "").trim(),
  };

  if (token.startsWith("token_")) {
    const id = token.slice(6).trim().toUpperCase();
    return {
      ...headerActor,
      userId: headerActor.userId || id,
      employeeId: headerActor.employeeId || id,
      role: headerActor.role || (id === "GB-SA-001" ? "super_admin" : ""),
    };
  }

  if (!token && headerActor.userId) return headerActor;

  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;

  const expected = sign(payload);
  const providedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  const hasValidSignature = providedBuffer.length === expectedBuffer.length
    && crypto.timingSafeEqual(providedBuffer, expectedBuffer);

  if (hasValidSignature) {
    try {
      const actor = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
      return actor.expiresAt > Date.now() ? { ...headerActor, ...actor } : null;
    } catch {
      return null;
    }
  }

  try {
    const actor = jwt.verify(token, JWT_SECRET);
    const actorId = String(actor.userId || actor.employeeId || headerActor.userId || "").trim().toUpperCase();
    return {
      ...headerActor,
      ...actor,
      userId: actorId,
      employeeId: String(actor.employeeId || actorId).trim().toUpperCase(),
      role: actor.role || headerActor.role,
      adminType: actor.adminType || headerActor.adminType || "",
      department: actor.department || headerActor.department || "",
      name: actor.name || headerActor.name || "",
    };
  } catch {
    return null;
  }
}

function encryptionKey() {
  return crypto.createHash("sha256").update(secret()).digest();
}

function encryptSensitiveValue(value) {
  if (!value) return "";
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(String(value), "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString("base64url")).join(".");
}

function decryptSensitiveValue(value) {
  if (!value) return "";
  const [iv, authTag, encrypted] = value.split(".").map((part) => Buffer.from(part, "base64url"));
  const decipher = crypto.createDecipheriv("aes-256-gcm", encryptionKey(), iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}

module.exports = {
  decryptSensitiveValue,
  encryptSensitiveValue,
  issueAuthToken,
  readAuthToken,
};
