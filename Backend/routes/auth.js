const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Employee = require("../models/Employee");
const UserAccount = require("../models/UserAccount");
const { allHierarchyUsers, topManagementCredentials } = require("../utils/roleHierarchy");

const hierarchyByUserId = new Map(allHierarchyUsers().map((user) => [user.userId, user]));
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-key-change-in-production";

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
