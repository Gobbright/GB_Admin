const router = require("express").Router();
const bcrypt = require("bcryptjs");
const Employee = require("../models/Employee");
const UserAccount = require("../models/UserAccount");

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
    if (normalizedId === "GB-SA-001") {
      if (password !== (process.env.OWNER_PASSWORD || "GBOwner@2025")) {
        return res.status(401).json({ success: false, message: "Incorrect password." });
      }
      return res.json({
        success: true,
        user: {
          employeeId: "GB-SA-001",
          userId: "GB-SA-001",
          name: process.env.OWNER_NAME || "Super Admin",
          position: "Owner",
          role: "super_admin",
          adminType: "",
          category: 1,
          department: "Management",
          team: "Management",
        },
        authToken: "token_GB-SA-001",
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
      category: savedAccount?.category || (role === "admin" ? (adminType === "manager" ? 2 : 1) : 3),
      department: employee.department || savedAccount?.department || "",
      team: savedAccount?.team || employee.department || "",
      reportsTo: savedAccount?.reportsTo || "",
      profileImage: savedAccount?.profileImage || "",
    };

    return res.json({
      success: true,
      user,
      authToken: "token_" + employee.employeeId,
    });
  } catch (err) {
    console.error("role-login error:", err);
    return res.status(500).json({ success: false, message: "Server error." });
  }
});

module.exports = router;
