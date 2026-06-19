const fs = require("fs").promises;
const path = require("path");

const SAFE_BASE_PATH = path.resolve(__dirname, "../uploads");

const FOLDER_STRUCTURE = {
  // Level 1: Chairman
  level1: {
    path: "/level1/chairman",
    name: "Chairman - Level 1",
    description: "Super Admin / Owner - All system management",
    subfolders: {
      approvals: "Approvals & Decisions",
      reports: "Executive Reports",
      policies: "Company Policies",
      compliance: "Compliance & Legal",
    },
  },

  // Level 2: HR Admin/Director
  level2: {
    path: "/level2/hr_admin",
    name: "HR Admin & Directors - Level 2",
    description: "Human Resources - Leave, Attendance, Payroll",
    subfolders: {
      leave_management: "Leave Requests & Approvals",
      attendance: "Attendance Records",
      payroll: "Payroll & Salary",
      policies: "HR Policies",
      recruitment: "Recruitment & Onboarding",
      training: "Training & Development",
    },
  },

  // Level 3: Department Heads
  level3: {
    path: "/level3/department_heads",
    name: "Department Heads - Level 3",
    description: "All Department Heads - Team Management",
    subfolders: {
      team_performance: "Team Performance & KPIs",
      work_assignments: "Work Assignments",
      leave_approvals: "Leave Approvals",
      reports: "Department Reports",
      documents: "Department Documents",
      budgets: "Budget & Resources",
    },
  },

  // Level 4: Senior Employees
  level4: {
    path: "/level4/senior_employees",
    name: "Senior Employees - Level 4",
    description: "All Senior Level Employees",
    subfolders: {
      documents: "Personal Documents",
      projects: "Projects & Assignments",
      performance: "Performance Reviews",
      leaves: "Leave Records",
      training: "Training & Certifications",
    },
  },

  // Level 5: Junior Employees
  level5: {
    path: "/level5/junior_employees",
    name: "Junior Employees - Level 5",
    description: "All Junior Level Employees",
    subfolders: {
      documents: "Personal Documents",
      onboarding: "Onboarding Materials",
      assignments: "Task Assignments",
      leaves: "Leave Records",
      learning: "Learning Materials",
    },
  },

  // Shared Folders (8 folders)
  shared: {
    path: "/shared",
    name: "Shared Resources",
    description: "Shared by all levels",
    folders: [
      { name: "templates", desc: "Document Templates" },
      { name: "guidelines", desc: "Company Guidelines" },
      { name: "announcements", desc: "Company Announcements" },
      { name: "tools", desc: "Useful Tools & Resources" },
      { name: "training_materials", desc: "Training Materials" },
      { name: "compliance", desc: "Compliance Documents" },
      { name: "archives", desc: "Archives & Old Files" },
      { name: "common_data", desc: "Common Data & References" },
    ],
  },

  // Leads Folder
  leads: {
    path: "/leads",
    name: "Leads Management",
    description: "All Lead Related Files",
    subfolders: {
      active_leads: "Active Leads",
      assigned_leads: "Assigned Leads",
      lead_pipeline: "Lead Pipeline",
      won_leads: "Won Leads",
      lost_leads: "Lost Leads",
      lead_reports: "Lead Reports",
      lead_data: "Lead Data & Analytics",
    },
  },
};

const validatePath = (targetPath) => {
  const fullPath = path.resolve(SAFE_BASE_PATH, targetPath);
  if (!fullPath.startsWith(SAFE_BASE_PATH)) {
    throw new Error("Invalid path - security violation");
  }
  return fullPath;
};

const createFolderWithMetadata = async (folderPath, metadata) => {
  try {
    const fullPath = validatePath(folderPath);
    await fs.mkdir(fullPath, { recursive: true });

    // Create metadata file
    const metadataFile = path.join(fullPath, ".folder_metadata.json");
    const metadataContent = {
      path: folderPath,
      created_at: new Date().toISOString(),
      ...metadata,
      subfolders: metadata.subfolders || metadata.folders || [],
    };

    await fs.writeFile(metadataFile, JSON.stringify(metadataContent, null, 2));
    return { success: true, path: folderPath };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

const createLevelStructure = async (level, config) => {
  try {
    console.log(`\n📁 Creating ${config.name}...`);

    // Create main level folder
    const levelPath = validatePath(config.path);
    await fs.mkdir(levelPath, { recursive: true });

    // Create metadata for level folder
    const levelMetadata = {
      name: config.name,
      description: config.description,
      level: level,
      created_at: new Date().toISOString(),
    };

    const metadataFile = path.join(levelPath, ".folder_metadata.json");
    await fs.writeFile(metadataFile, JSON.stringify(levelMetadata, null, 2));

    // Create subfolders
    if (config.subfolders) {
      for (const [folderKey, folderDesc] of Object.entries(config.subfolders)) {
        const subfolderPath = path.join(levelPath, folderKey);
        await fs.mkdir(subfolderPath, { recursive: true });

        // Create metadata for subfolder
        const subfolderMetadata = {
          name: folderDesc,
          parent_level: level,
          folder_key: folderKey,
          created_at: new Date().toISOString(),
        };

        const subMetadataFile = path.join(subfolderPath, ".folder_metadata.json");
        await fs.writeFile(subMetadataFile, JSON.stringify(subfolderMetadata, null, 2));

        console.log(`  ✓ ${folderDesc} (${folderKey})`);
      }
    }

    return { success: true, level: level, folders_created: Object.keys(config.subfolders || {}).length };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

const createSharedFolders = async () => {
  try {
    console.log(`\n📁 Creating 8 Shared Folders...`);

    const sharedPath = validatePath(FOLDER_STRUCTURE.shared.path);
    await fs.mkdir(sharedPath, { recursive: true });

    // Create shared folder metadata
    const sharedMetadata = {
      name: FOLDER_STRUCTURE.shared.name,
      description: FOLDER_STRUCTURE.shared.description,
      access_level: "all",
      total_folders: FOLDER_STRUCTURE.shared.folders.length,
      created_at: new Date().toISOString(),
    };

    const metadataFile = path.join(sharedPath, ".folder_metadata.json");
    await fs.writeFile(metadataFile, JSON.stringify(sharedMetadata, null, 2));

    // Create 8 shared folders
    for (const folder of FOLDER_STRUCTURE.shared.folders) {
      const folderPath = path.join(sharedPath, folder.name);
      await fs.mkdir(folderPath, { recursive: true });

      const folderMetadata = {
        name: folder.desc,
        folder_key: folder.name,
        access_level: "shared",
        created_at: new Date().toISOString(),
      };

      const folderMetadataFile = path.join(folderPath, ".folder_metadata.json");
      await fs.writeFile(folderMetadataFile, JSON.stringify(folderMetadata, null, 2));

      console.log(`  ✓ ${folder.desc} (${folder.name})`);
    }

    return { success: true, folders_created: FOLDER_STRUCTURE.shared.folders.length };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

const createLeadsFolders = async () => {
  try {
    console.log(`\n📁 Creating Leads Folder Structure...`);

    const leadsPath = validatePath(FOLDER_STRUCTURE.leads.path);
    await fs.mkdir(leadsPath, { recursive: true });

    // Create leads metadata
    const leadsMetadata = {
      name: FOLDER_STRUCTURE.leads.name,
      description: FOLDER_STRUCTURE.leads.description,
      created_at: new Date().toISOString(),
    };

    const metadataFile = path.join(leadsPath, ".folder_metadata.json");
    await fs.writeFile(metadataFile, JSON.stringify(leadsMetadata, null, 2));

    // Create subfolders for leads
    for (const [folderKey, folderDesc] of Object.entries(FOLDER_STRUCTURE.leads.subfolders)) {
      const subfolderPath = path.join(leadsPath, folderKey);
      await fs.mkdir(subfolderPath, { recursive: true });

      const subfolderMetadata = {
        name: folderDesc,
        folder_key: folderKey,
        created_at: new Date().toISOString(),
      };

      const subMetadataFile = path.join(subfolderPath, ".folder_metadata.json");
      await fs.writeFile(subMetadataFile, JSON.stringify(subfolderMetadata, null, 2));

      console.log(`  ✓ ${folderDesc} (${folderKey})`);
    }

    return { success: true, folders_created: Object.keys(FOLDER_STRUCTURE.leads.subfolders).length };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

const createCompleteStructure = async () => {
  try {
    console.log("\n╔════════════════════════════════════════════════════════╗");
    console.log("║  Creating Complete Folder Structure                   ║");
    console.log("╚════════════════════════════════════════════════════════╝");

    // Create Level 1
    const level1Result = await createLevelStructure(1, FOLDER_STRUCTURE.level1);
    console.log(level1Result.success ? `✅ Level 1 created (${level1Result.folders_created} folders)` : `❌ Level 1 failed: ${level1Result.error}`);

    // Create Level 2
    const level2Result = await createLevelStructure(2, FOLDER_STRUCTURE.level2);
    console.log(level2Result.success ? `✅ Level 2 created (${level2Result.folders_created} folders)` : `❌ Level 2 failed: ${level2Result.error}`);

    // Create Level 3
    const level3Result = await createLevelStructure(3, FOLDER_STRUCTURE.level3);
    console.log(level3Result.success ? `✅ Level 3 created (${level3Result.folders_created} folders)` : `❌ Level 3 failed: ${level3Result.error}`);

    // Create Level 4
    const level4Result = await createLevelStructure(4, FOLDER_STRUCTURE.level4);
    console.log(level4Result.success ? `✅ Level 4 created (${level4Result.folders_created} folders)` : `❌ Level 4 failed: ${level4Result.error}`);

    // Create Level 5
    const level5Result = await createLevelStructure(5, FOLDER_STRUCTURE.level5);
    console.log(level5Result.success ? `✅ Level 5 created (${level5Result.folders_created} folders)` : `❌ Level 5 failed: ${level5Result.error}`);

    // Create Shared Folders
    const sharedResult = await createSharedFolders();
    console.log(sharedResult.success ? `✅ 8 Shared folders created` : `❌ Shared failed: ${sharedResult.error}`);

    // Create Leads Folder
    const leadsResult = await createLeadsFolders();
    console.log(leadsResult.success ? `✅ Leads folder created (${leadsResult.folders_created} subfolders)` : `❌ Leads failed: ${leadsResult.error}`);

    console.log("\n╔════════════════════════════════════════════════════════╗");
    console.log("║  ✅ FOLDER STRUCTURE CREATED SUCCESSFULLY             ║");
    console.log("╚════════════════════════════════════════════════════════╝\n");

    // Print summary
    console.log("📊 SUMMARY:");
    console.log("  Level 1 (Chairman): 4 folders");
    console.log("  Level 2 (HR Admin): 6 folders");
    console.log("  Level 3 (Dept Heads): 6 folders");
    console.log("  Level 4 (Senior): 5 folders");
    console.log("  Level 5 (Junior): 5 folders");
    console.log("  Shared Folders: 8 folders");
    console.log("  Leads: 7 folders");
    console.log("  ━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("  TOTAL: 41 folders created\n");

  } catch (error) {
    console.error("Error creating structure:", error.message);
  }
};

// Export for use
module.exports = {
  createCompleteStructure,
  createLevelStructure,
  createSharedFolders,
  createLeadsFolders,
  createFolderWithMetadata,
  FOLDER_STRUCTURE,
};

// Run if called directly
if (require.main === module) {
  createCompleteStructure();
}
