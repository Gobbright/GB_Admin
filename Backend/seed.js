require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Employee = require("./models/Employee");
const UserAccount = require("./models/UserAccount");
const { allHierarchyUsers, topManagementCredentials } = require("./utils/roleHierarchy");
const { writeCredentialsFile } = require("./utils/credentialsFile");

const employees = [
  // Managers/Admin
  { employeeId: "SALES001", name: "Head of Sales", position: "Head of Sales", department: "Sales Team", password: "sales@123" },
  { employeeId: "IT001", name: "IT Head", position: "IT Head", department: "IT Team", password: "it@123" },
  { employeeId: "CRE001", name: "Creative Head", position: "Creative Head", department: "Creative Team", password: "creative@123" },
  { employeeId: "DM001", name: "Digital Marketing Head", position: "Digital Marketing Head", department: "Digital Marketing Team", password: "dm@123" },
  { employeeId: "CRM001", name: "CRM Head", position: "CRM Head", department: "CRM Team", password: "crm@123" },
  { employeeId: "HR001", name: "HR", position: "HR", department: "HR", password: "hr@123" },
  { employeeId: "ADMIN-AKILA", name: "Administration", position: "Administration", department: "Administration", password: "Akila@Admin2026" },
  // Employees
  { employeeId: "GB2026001", name: "Thanga Durai", position: "Business Development Executive", department: "Sales Team", password: "Thanga@GB2026001", phone: "+91-9876543210", bde: "Thanga Durai" },
  { employeeId: "GB2026002", name: "Vignesh", position: "Business Development Executive", department: "Sales Team", password: "Vignesh@GB2026002", phone: "+91-9876543211", bde: "Vignesh" },
  { employeeId: "GB2026003", name: "Praveen", position: "Content Creator", department: "Creative Team", password: "Praveen@GB2026003" },
  { employeeId: "GB2026004", name: "Bala Ganesan", position: "Video Editor", department: "Creative Team", password: "Bala@GB2026004" },
  { employeeId: "GB2026005", name: "Fradrick", position: "Graphic Designer", department: "Creative Team", password: "Fradrick@GB2026005" },
  { employeeId: "GB2026006", name: "Anbarasan", position: "IT Technician", department: "IT Team", password: "Anbu@GB2026006" },
  { employeeId: "GB2026007", name: "Social Media Marketer", position: "Social Media Marketer", department: "Digital Marketing Team", password: "DemoDM@GB2026007" },
  { employeeId: "GB2026008", name: "CRM Employee", position: "CRM Employee", department: "CRM Team", password: "CrmEmp@GB2026008" },
  { employeeId: "GB2026009", name: "Senior Login User", position: "Senior Employee", department: "Operations", password: "Senior@GB2026009" },
  { employeeId: "GB2026010", name: "Junior Login User", position: "Junior Employee", department: "Operations", password: "Junior@GB2026010" },
  { employeeId: "GB2026011", name: "Cinematographer", position: "Cinematographer", department: "Creative Team", password: "Cinema@GB2026011" },
  { employeeId: "GB2026012", name: "SEO Executive", position: "SEO Executive", department: "Digital Marketing Team", password: "SEO@GB2026012" },
  { employeeId: "GB2026013", name: "Performance Marketer", position: "Performance Marketer", department: "Digital Marketing Team", password: "Performance@GB2026013" },
];

const passwordByUserId = new Map([
  ...Object.entries(topManagementCredentials).map(([userId, credential]) => [
    userId,
    process.env[credential.passwordEnv] || credential.defaultPassword,
  ]),
  ...employees.map((employee) => [employee.employeeId, employee.password]),
]);

const hierarchyByUserId = new Map(allHierarchyUsers().map((user) => [user.userId, user]));

function accountFields(userId, employee = {}) {
  const hierarchy = hierarchyByUserId.get(userId) || {};
  const managerIds = ["SALES001", "IT001", "CRE001", "DM001", "CRM001"];
  const isTopManagement = topManagementCredentials[userId];
  const adminType = userId === "HR001"
    ? "hr"
    : userId === "ADMIN-AKILA"
      ? "administrative"
      : managerIds.includes(userId)
        ? "manager"
        : "";
  return {
    userId,
    employeeId: isTopManagement ? "" : userId,
    name: hierarchy.name || employee.name,
    password: "",
    role: isTopManagement ? "super_admin" : adminType ? "admin" : "employee",
    adminType,
    category: hierarchy.category || (isTopManagement ? 1 : adminType ? adminType === "manager" ? 3 : 2 : 4),
    department: hierarchy.department || employee.department || "",
    team: hierarchy.department || employee.department || "",
    folder: hierarchy.componentFolder || "",
    reportsTo: adminType || isTopManagement ? "" : "SALES001",
    permissions: hierarchy.access || [],
    status: "active",
  };
}

async function seedRequiredAccounts({ connect = true, disconnect = true } = {}) {
  if (connect) await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected to MongoDB.");

  for (const emp of employees) {
    const hashed = await bcrypt.hash(emp.password, 10);
    await Employee.findOneAndUpdate(
      { employeeId: emp.employeeId },
      {
        employeeId: emp.employeeId,
        name: emp.name,
        position: emp.position,
        designation: emp.position,
        department: emp.department,
        phone: emp.phone || "",
        bde: emp.bde || "",
        password: hashed,
        status: "active",
      },
      { upsert: true, new: true }
    );
    await UserAccount.findOneAndUpdate(
      { userId: emp.employeeId },
      { ...accountFields(emp.employeeId, emp), password: hashed },
      { upsert: true, new: true }
    );
    console.log(`Seeded: ${emp.employeeId} - ${emp.name}`);
  }

  for (const [userId, credential] of Object.entries(topManagementCredentials)) {
    const password = process.env[credential.passwordEnv] || credential.defaultPassword;
    const hashed = await bcrypt.hash(password, 10);
    await UserAccount.findOneAndUpdate(
      { userId },
      { ...accountFields(userId), password: hashed },
      { upsert: true, new: true }
    );
    console.log(`Seeded: ${userId} - ${credential.defaultName}`);
  }

  const groupForCategory = (category, title, users) => ({
    title,
    users: users.map((user) => ({
      label: user.name,
      userId: user.userId,
      password: passwordByUserId.get(user.userId) || "",
    })),
  });
  const hierarchyUsers = allHierarchyUsers();
  await writeCredentialsFile([
    groupForCategory(1, "LEVEL 1 - CHAIRMAN", hierarchyUsers.filter((user) => user.category === 1)),
    groupForCategory(2, "LEVEL 2 - DIRECTORS / HR / ADMINISTRATION", hierarchyUsers.filter((user) => user.category === 2)),
    groupForCategory(3, "LEVEL 3 - DEPARTMENT HEADS", hierarchyUsers.filter((user) => user.category === 3)),
    groupForCategory(4, "LEVEL 4 - EMPLOYEES", hierarchyUsers.filter((user) => user.category === 4)),
  ]);

  console.log("\nAll employees seeded successfully.");
  if (disconnect) await mongoose.disconnect();
}

module.exports = { seedRequiredAccounts };

// Run directly if called as a script
if (require.main === module) {
  seedRequiredAccounts().catch((err) => {
    console.error("Seed failed:", err.message);
    process.exit(1);
  });
}
