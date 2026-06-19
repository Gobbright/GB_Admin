const express = require("express");
const router = express.Router();
const folderManager = require("../utils/folderStructureManager");
const folderUtils = require("../utils/folderUtils");
const authMiddleware = require("../middleware/authMiddleware");

// Create complete folder structure
router.post("/create-structure", authMiddleware, async (req, res) => {
  try {
    console.log("Creating folder structure...");

    const level1 = await folderManager.createLevelStructure(1, folderManager.FOLDER_STRUCTURE.level1);
    const level2 = await folderManager.createLevelStructure(2, folderManager.FOLDER_STRUCTURE.level2);
    const level3 = await folderManager.createLevelStructure(3, folderManager.FOLDER_STRUCTURE.level3);
    const level4 = await folderManager.createLevelStructure(4, folderManager.FOLDER_STRUCTURE.level4);
    const level5 = await folderManager.createLevelStructure(5, folderManager.FOLDER_STRUCTURE.level5);
    const shared = await folderManager.createSharedFolders();
    const leads = await folderManager.createLeadsFolders();

    const results = {
      level1,
      level2,
      level3,
      level4,
      level5,
      shared,
      leads,
      summary: {
        total_levels: 5,
        shared_folders: 8,
        total_folders: 41,
        all_success: level1.success && level2.success && level3.success && level4.success && level5.success && shared.success && leads.success,
      },
    };

    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get folder structure info
router.get("/structure-info", authMiddleware, async (req, res) => {
  try {
    const info = {
      levels: {
        1: folderManager.FOLDER_STRUCTURE.level1,
        2: folderManager.FOLDER_STRUCTURE.level2,
        3: folderManager.FOLDER_STRUCTURE.level3,
        4: folderManager.FOLDER_STRUCTURE.level4,
        5: folderManager.FOLDER_STRUCTURE.level5,
      },
      shared: folderManager.FOLDER_STRUCTURE.shared,
      leads: folderManager.FOLDER_STRUCTURE.leads,
    };

    res.json(info);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Safe move folder from one location to another
router.post("/safe-move", authMiddleware, async (req, res) => {
  try {
    const { sourcePath, destPath, folderName } = req.body;

    if (!sourcePath || !destPath) {
      return res.status(400).json({ error: "sourcePath and destPath required" });
    }

    console.log(`Moving folder: ${sourcePath} → ${destPath}`);

    // First verify source exists
    const sourceExists = await folderUtils.pathExists(sourcePath);
    if (!sourceExists) {
      return res.status(404).json({ error: "Source folder not found" });
    }

    // Copy to destination (safe operation)
    const copyResult = await folderUtils.copyFolder(sourcePath, destPath);
    if (!copyResult.success) {
      return res.status(400).json({ error: copyResult.error });
    }

    // Verify copy was successful
    const destExists = await folderUtils.pathExists(destPath);
    if (!destExists) {
      return res.status(400).json({ error: "Copy verification failed" });
    }

    // Delete source (only after successful copy)
    const deleteResult = await folderUtils.deleteFolder(sourcePath, true);
    if (!deleteResult.success) {
      return res.status(400).json({ error: deleteResult.error });
    }

    res.json({
      success: true,
      message: `Safely moved ${folderName || "folder"} from ${sourcePath} to ${destPath}`,
      sourcePath,
      destPath,
      timestamp: new Date(),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// List folder contents with metadata
router.get("/contents/:folderLevel", authMiddleware, async (req, res) => {
  try {
    const { folderLevel } = req.params;
    const levelConfig = folderManager.FOLDER_STRUCTURE[`level${folderLevel}`];

    if (!levelConfig) {
      return res.status(404).json({ error: "Level not found" });
    }

    const contents = await folderUtils.listFolderContents(levelConfig.path);

    res.json({
      level: folderLevel,
      name: levelConfig.name,
      description: levelConfig.description,
      path: levelConfig.path,
      subfolders: levelConfig.subfolders,
      contents: contents.contents,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get folder size and usage
router.get("/size/:folderLevel", authMiddleware, async (req, res) => {
  try {
    const { folderLevel } = req.params;
    const levelConfig = folderManager.FOLDER_STRUCTURE[`level${folderLevel}`];

    if (!levelConfig) {
      return res.status(404).json({ error: "Level not found" });
    }

    const sizeInfo = await folderUtils.getFolderSize(levelConfig.path);

    res.json({
      level: folderLevel,
      name: levelConfig.name,
      path: levelConfig.path,
      ...sizeInfo,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
