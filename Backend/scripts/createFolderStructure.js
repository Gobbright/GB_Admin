#!/usr/bin/env node

const path = require("path");
const folderManager = require("../utils/folderStructureManager");

async function main() {
  console.log("\n═══════════════════════════════════════════════════════════");
  console.log("  GB_Admin Folder Structure Setup");
  console.log("═══════════════════════════════════════════════════════════\n");

  console.log("📂 Creating organized folder structure with metadata...\n");

  try {
    await folderManager.createCompleteStructure();

    console.log("✅ All folders created successfully!");
    console.log("✅ Metadata files added to all folders!");
    console.log("\n🎯 Structure Ready for Use:");
    console.log("  - Level 1: Chairman");
    console.log("  - Level 2: HR Admin & Directors");
    console.log("  - Level 3: Department Heads");
    console.log("  - Level 4: Senior Employees");
    console.log("  - Level 5: Junior Employees");
    console.log("  - Shared: 8 common folders");
    console.log("  - Leads: Separate lead management");

    process.exit(0);
  } catch (error) {
    console.error("❌ Error creating folder structure:", error.message);
    process.exit(1);
  }
}

main();
