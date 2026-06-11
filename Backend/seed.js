require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Employee = require("./models/Employee");

const employees = [
  // Managers/Admin
  { employeeId: "SALES001", name: "Mr. Sridhar",         position: "Sales Manager",                    password: "sales@123" },
  { employeeId: "IT001",    name: "IT Manager",          position: "IT Manager",                       password: "it@123" },
  { employeeId: "CRE001",   name: "Mr. Dhayala Prakash", position: "Creative Manager",                 password: "creative@123" },
  { employeeId: "DM001",    name: "Digital Marketing Manager", position: "DM Manager",                 password: "dm@123" },
  { employeeId: "CRM001",   name: "CRM Head",            position: "CRM Manager",                      password: "crm@123" },
  { employeeId: "HR001",    name: "HR Demo User",        position: "HR Manager",                       password: "hr@123" },
  { employeeId: "ADMIN-AKILA", name: "Mrs. Akila",       position: "Administrative Officer (AO)",    password: "Akila@Admin2026" },
  // Employees
  { employeeId: "GB2026001", name: "Mr. Thanga Durai",    position: "Managing Director (MD)",          password: "Thanga@GB2026001" },
  { employeeId: "GB2026002", name: "Mr. Vignesh",         position: "Senior IT Executive",            password: "Vignesh@GB2026002" },
  { employeeId: "GB2026003", name: "Mr. Praveen",         position: "Content Creator",                password: "Praveen@GB2026003" },
  { employeeId: "GB2026004", name: "Mr. Bala Ganesan",    position: "Content Creator",                password: "Bala@GB2026004" },
  { employeeId: "GB2026005", name: "Mr. Fradrick",        position: "Full Stack Developer",           password: "Fradrick@GB2026005" },
  { employeeId: "GB2026006", name: "Mr. Anbarasan",       position: "Full Stack Developer",           password: "Anbu@GB2026006" },
  { employeeId: "GB2026007", name: "Demo DM Employee",    position: "DM Employee",                    password: "DemoDM@GB2026007" },
];

async function seedRequiredAccounts({ connect = true, disconnect = true } = {}) {
  if (connect) await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected to MongoDB.");

  for (const emp of employees) {
    const hashed = await bcrypt.hash(emp.password, 10);
    await Employee.findOneAndUpdate(
      { employeeId: emp.employeeId },
      { employeeId: emp.employeeId, name: emp.name, position: emp.position, password: hashed },
      { upsert: true, new: true }
    );
    console.log(`Seeded: ${emp.employeeId} - ${emp.name}`);
  }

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
