const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const Employee = require("../models/Employee");
const EmailOtp = require("../models/EmailOtp");
const UserAccount = require("../models/UserAccount");
const { sendOtpEmail } = require("../utils/emailService");
const { allHierarchyUsers, topManagementCredentials } = require("../utils/roleHierarchy");

const hierarchyByUserId = new Map(allHierarchyUsers().map((user) => [user.userId, user]));
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-key-change-in-production";

function normalizeUserId(value = "") {
  return String(value || "").trim().toUpperCase();
}

function normalizeEmail(value = "") {
  return String(value || "").trim().toLowerCase();
}

function validEmail(value = "") {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

async function findEmailAccount(userId) {
  const normalizedId = normalizeUserId(userId);
  const [employee, account] = await Promise.all([
    Employee.findOne({ employeeId: normalizedId }).lean(),
    UserAccount.findOne({
      $or: [{ employeeId: normalizedId }, { userId: normalizedId }],
    }).lean(),
  ]);
  const source = employee || account;
  if (!source) {
    const hierarchyUser = hierarchyByUserId.get(normalizedId);
    if (!hierarchyUser || hierarchyUser.category > 2) return null;
    return {
      userId: normalizedId,
      name: normalizedId === "GB-SA-001"
        ? process.env.OWNER_NAME || hierarchyUser.name
        : hierarchyUser.name,
      hierarchyUser,
      employee: null,
      account: null,
    };
  }
  return {
    userId: normalizedId,
    name: source.name || normalizedId,
    employee,
    account,
  };
}

router.post("/email/request-otp", async (req, res) => {
  try {
    const userId = normalizeUserId(req.body.userId);
    const email = normalizeEmail(req.body.email);
    const emailType = ["personal", "office"].includes(req.body.emailType) ? req.body.emailType : "primary";
    if (!userId || !validEmail(email)) {
      return res.status(400).json({ success: false, message: "Valid user ID and email are required." });
    }

    const account = await findEmailAccount(userId);
    if (!account) {
      return res.status(404).json({ success: false, message: "User ID not found." });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const otpHash = await bcrypt.hash(otp, 10);
    await EmailOtp.findOneAndUpdate(
      { userId, emailType, purpose: "email_verify", verifiedAt: { $exists: false } },
      {
        $set: {
          userId,
          email,
          emailType,
          otpHash,
          purpose: "email_verify",
          attempts: 0,
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    const sent = await sendOtpEmail({ to: email, name: account.name, otp });
    if (!sent) return res.status(500).json({ success: false, message: "OTP email could not be sent." });
    return res.json({ success: true, message: "OTP sent to your email." });
  } catch (err) {
    console.error("email request otp error:", err);
    return res.status(500).json({ success: false, message: "Server error." });
  }
});

router.post("/email/verify-otp", async (req, res) => {
  try {
    const userId = normalizeUserId(req.body.userId);
    const email = normalizeEmail(req.body.email);
    const emailType = ["personal", "office"].includes(req.body.emailType) ? req.body.emailType : "primary";
    const otp = String(req.body.otp || "").trim();
    if (!userId || !validEmail(email) || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ success: false, message: "User ID, email and 6 digit OTP are required." });
    }

    const record = await EmailOtp.findOne({
      userId,
      email,
      emailType,
      purpose: "email_verify",
      verifiedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });
    if (!record) {
      return res.status(400).json({ success: false, message: "OTP expired or not found." });
    }
    if (record.attempts >= 5) {
      return res.status(429).json({ success: false, message: "Too many OTP attempts. Request a new OTP." });
    }
    const valid = await bcrypt.compare(otp, record.otpHash);
    if (!valid) {
      record.attempts += 1;
      await record.save();
      return res.status(400).json({ success: false, message: "Incorrect OTP." });
    }

    const account = await findEmailAccount(userId);
    if (!account) {
      return res.status(404).json({ success: false, message: "User ID not found." });
    }
    const update = emailType === "personal"
      ? { personalEmail: email, personalEmailVerified: true, email, emailVerified: true }
      : emailType === "office"
        ? { officeEmail: email, officeEmailVerified: true }
        : { email, emailVerified: true };
    const hierarchyUser = hierarchyByUserId.get(userId);
    const accountUpdate = {
      ...update,
      userId,
      employeeId: userId,
      name: account.name,
      role: hierarchyUser?.userId === "GB-SA-001" ? "super_admin" : "admin",
      adminType: "",
      category: hierarchyUser?.category || 1,
      department: hierarchyUser?.department || "Management",
      team: hierarchyUser?.department || "Management",
      folder: hierarchyUser?.componentFolder || "Level1/Chairman",
      status: "active",
    };
    if (!(await UserAccount.exists({ $or: [{ employeeId: userId }, { userId }] }))) {
      accountUpdate.password = await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 10);
    }
    await Promise.all([
      Employee.findOneAndUpdate({ employeeId: userId }, { $set: update }),
      UserAccount.findOneAndUpdate(
        { $or: [{ employeeId: userId }, { userId }] },
        { $set: accountUpdate },
        { upsert: Boolean(hierarchyUser), setDefaultsOnInsert: true },
      ),
    ]);
    record.verifiedAt = new Date();
    await record.save();
    return res.json({ success: true, message: "Email verified and saved.", user: { userId, email, name: account.name } });
  } catch (err) {
    console.error("email verify otp error:", err);
    return res.status(500).json({ success: false, message: "Server error." });
  }
});

router.get("/email/verification-status/:userId", async (req, res) => {
  try {
    const userId = normalizeUserId(req.params.userId);
    if (!userId) {
      return res.status(400).json({ success: false, message: "User ID is required." });
    }

    const account = await findEmailAccount(userId);
    if (!account) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const employee = account.employee || {};
    const userAccount = account.account || {};
    const data = employee || userAccount || {};

    const verification = {
      email: data.email || data.personalEmail || "",
      isVerified: data.emailVerified || data.personalEmailVerified || false,
      verifiedAt: data.emailVerifiedAt || null,
    };

    return res.json({ success: true, verification });
  } catch (err) {
    console.error("email verification status error:", err);
    return res.status(500).json({ success: false, message: "Server error." });
  }
});

router.post("/employee-login", async (req, res) => {
  try {
    const { employeeId, password } = req.body;
    if (!employeeId || !password)
      return res.status(400).json({ success: false, message: "Employee ID and password are required." });

    const employee = await Employee.findOne({ employeeId: employeeId.toUpperCase().trim() });
    if (!employee)
      return res.status(401).json({ success: false, message: "Incorrect password." });

    const isValid = await bcrypt.compare(password, employee.password);
    if (!isValid)
      return res.status(401).json({ success: false, message: "Incorrect password." });

    return res.json({
      success: true,
      employee: {
        employeeId: employee.employeeId,
        name: employee.name,
        position: employee.position,
      },
    });
  } catch (err) {
    console.error("employee-login error:", err);
    return res.status(500).json({ success: false, message: "Server error." });
  }
});

router.post("/add-employee", async (req, res) => {
  try {
    const { employeeId, name, position, password } = req.body;
    if (!employeeId || !name || !position || !password)
      return res.status(400).json({ success: false, message: "All fields are required." });

    const existing = await Employee.findOne({ employeeId: employeeId.toUpperCase().trim() });
    if (existing)
      return res.status(400).json({ success: false, message: "Employee ID already exists." });

    const hashed = await bcrypt.hash(password, 10);
    const emp = new Employee({
      employeeId: employeeId.toUpperCase().trim(),
      name:       name.trim(),
      position:   position.trim(),
      password:   hashed,
    });
    await emp.save();
    return res.json({ success: true, employee: { employeeId: emp.employeeId, name: emp.name, position: emp.position } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post("/owner-login", (req, res) => {
  const { name, password } = req.body;
  if (!name || !password)
    return res.status(400).json({ success: false, message: "Name and password are required." });

  const nameMatch = name.trim().toLowerCase() === (process.env.OWNER_NAME || "admin").toLowerCase();
  const passMatch = password.trim() === (process.env.OWNER_PASSWORD || "GBOwner@2025");

  if (nameMatch && passMatch)
    return res.json({ success: true, ownerName: process.env.OWNER_NAME || "Admin" });

  return res.status(401).json({ success: false, message: "Invalid name or password." });
});

router.post("/role-login", async (req, res) => {
  try {
    const { userId, password } = req.body;
    if (!userId || !password)
      return res.status(400).json({ success: false, message: "User ID and password are required." });

    const normalizedId = userId.toUpperCase().trim();
    const topManagementAccount = topManagementCredentials[normalizedId];
    if (topManagementAccount) {
      const hierarchyUser = hierarchyByUserId.get(normalizedId);
      const expectedPassword = process.env[topManagementAccount.passwordEnv] || topManagementAccount.defaultPassword;
      if (password !== expectedPassword) {
        return res.status(401).json({ success: false, message: "Incorrect password." });
      }
      const displayName = normalizedId === "GB-SA-001"
        ? "Chairman / Super Admin"
        : process.env[topManagementAccount.nameEnv] || topManagementAccount.defaultName;
      const token = jwt.sign(
        {
          userId: normalizedId,
          role: "super_admin",
          name: displayName,
          category: hierarchyUser?.category || 1,
        },
        JWT_SECRET,
        { expiresIn: "24h" }
      );
      console.log("[AUTH] Super admin login:", normalizedId, "JWT generated");
      return res.json({
        success: true,
        user: {
          employeeId: normalizedId,
          userId: normalizedId,
          name: displayName,
          position: topManagementAccount.position,
          role: "super_admin",
          adminType: "",
          category: hierarchyUser?.category || 1,
          department: "Management",
          team: "Management",
          folder: hierarchyUser?.componentFolder || "Level1/Chairman",
        },
        authToken: token,
      });
    }

    const employee = await Employee.findOne({ employeeId: normalizedId });
    if (!employee)
      return res.status(401).json({ success: false, message: "Incorrect password." });

    const isValid = await bcrypt.compare(password, employee.password);
    if (!isValid)
      return res.status(401).json({ success: false, message: "Incorrect password." });

    const accountId = employee.employeeId.toUpperCase();
    const savedAccount = await UserAccount.findOne({ employeeId: accountId }).lean();
    const managerIds = ["SALES001", "IT001", "CRE001", "DM001", "CRM001"];
    const fallbackAdminType = accountId === "HR001"
      ? "hr"
      : accountId === "ADMIN-AKILA"
        ? "administrative"
        : managerIds.includes(accountId)
          ? "manager"
          : "";
    const adminType = savedAccount?.adminType ?? fallbackAdminType;
    const role = savedAccount?.role || (adminType ? "admin" : "employee");

    const user = {
      employeeId: employee.employeeId,
      userId: savedAccount?.userId || employee.employeeId,
      name: savedAccount?.name || employee.name,
      position: employee.position,
      designation: employee.designation || employee.position || "",
      email: savedAccount?.email || employee.email || "",
      emailVerified: Boolean(savedAccount?.emailVerified || employee.emailVerified),
      personalEmail: savedAccount?.personalEmail || employee.personalEmail || "",
      personalEmailVerified: Boolean(savedAccount?.personalEmailVerified || employee.personalEmailVerified),
      officeEmail: savedAccount?.officeEmail || employee.officeEmail || "",
      officeEmailVerified: Boolean(savedAccount?.officeEmailVerified || employee.officeEmailVerified),
      role,
      adminType,
      category: savedAccount?.category || hierarchyByUserId.get(accountId)?.category || (role === "admin" ? (adminType === "manager" ? 3 : 2) : 4),
      department: employee.department || savedAccount?.department || "",
      team: savedAccount?.team || employee.department || "",
      reportsTo: savedAccount?.reportsTo || "",
      profileImage: savedAccount?.profileImage || "",
      folder: savedAccount?.folder || hierarchyByUserId.get(accountId)?.componentFolder || "",
    };

    const token = jwt.sign(
      {
        userId: user.userId,
        role: user.role,
        adminType: user.adminType,
        name: user.name,
        category: user.category,
      },
      JWT_SECRET,
      { expiresIn: "24h" }
    );
    console.log("[AUTH]", user.role, "login:", accountId, "JWT generated");

    return res.json({
      success: true,
      user,
      authToken: token,
    });
  } catch (err) {
    console.error("role-login error:", err);
    return res.status(500).json({ success: false, message: "Server error." });
  }
});

module.exports = router;
