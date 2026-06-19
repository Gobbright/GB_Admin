const express = require("express");
const router = express.Router();
const Level3Manager = require("../models/Level3Manager");
const { createFolderStructure, moveFolder } = require("../utils/folderUtils");
const authMiddleware = require("../middleware/authMiddleware");

router.post("/create", authMiddleware, async (req, res) => {
  try {
    const { managerId, name, position, email, phone, department, reportingTo, teamMembers } = req.body;

    const folderPath = `/level3/${managerId}`;
    const folderStructure = {
      teamPerformance: "team_performance",
      leadManagement: "lead_management",
      workAssignments: "work_assignments",
      salesReports: "sales_reports",
      leaveApprovals: "leave_approvals",
      teamDocuments: "team_documents",
      performanceReviews: "performance_reviews",
    };

    await createFolderStructure(folderPath, folderStructure);

    const newManager = new Level3Manager({
      managerId,
      name,
      position,
      email,
      phone,
      department,
      reportingTo,
      folderPath,
      folderStructure,
      teamMembers: teamMembers || [],
      teamSize: teamMembers?.length || 0,
    });

    await newManager.save();
    res.status(201).json(newManager);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:managerId", authMiddleware, async (req, res) => {
  try {
    const manager = await Level3Manager.findOne({ managerId: req.params.managerId });
    if (!manager) return res.status(404).json({ error: "Manager not found" });
    res.json(manager);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/", authMiddleware, async (req, res) => {
  try {
    const managers = await Level3Manager.find({ status: "active" });
    res.json(managers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/department/:department", authMiddleware, async (req, res) => {
  try {
    const managers = await Level3Manager.find({
      department: req.params.department,
      status: "active"
    });
    res.json(managers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.patch("/:managerId/update", authMiddleware, async (req, res) => {
  try {
    const manager = await Level3Manager.findOneAndUpdate(
      { managerId: req.params.managerId },
      req.body,
      { new: true }
    );
    res.json(manager);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/:managerId/add-member", authMiddleware, async (req, res) => {
  try {
    const { memberId, memberName, role, level } = req.body;

    const manager = await Level3Manager.findOneAndUpdate(
      { managerId: req.params.managerId },
      {
        $push: { teamMembers: { memberId, memberName, role, level } },
        $inc: { teamSize: 1 },
      },
      { new: true }
    );
    res.json(manager);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:managerId/team", authMiddleware, async (req, res) => {
  try {
    const manager = await Level3Manager.findOne({ managerId: req.params.managerId });
    if (!manager) return res.status(404).json({ error: "Manager not found" });
    res.json({
      managerId: manager.managerId,
      managerName: manager.name,
      teamSize: manager.teamSize,
      teamMembers: manager.teamMembers,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/:managerId/add-file", authMiddleware, async (req, res) => {
  try {
    const { fileName, fileType, category } = req.body;
    const fileId = `FILE_${Date.now()}`;

    const manager = await Level3Manager.findOneAndUpdate(
      { managerId: req.params.managerId },
      {
        $push: {
          files: {
            fileId,
            fileName,
            fileType,
            category: category || "general",
            uploadDate: new Date(),
            uploadedBy: req.user?.id || "system",
            status: "active",
          },
        },
      },
      { new: true }
    );
    res.json(manager);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:managerId/files/:category", authMiddleware, async (req, res) => {
  try {
    const manager = await Level3Manager.findOne({ managerId: req.params.managerId });
    if (!manager) return res.status(404).json({ error: "Manager not found" });

    const files = manager.files.filter((f) => f.category === req.params.category);
    res.json(files);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/:managerId/move-folder", authMiddleware, async (req, res) => {
  try {
    const { sourceFolder, destFolder } = req.body;
    const sourcePath = `/level3/${req.params.managerId}/${sourceFolder}`;
    const destPath = `/level3/${req.params.managerId}/${destFolder}`;

    const result = await moveFolder(sourcePath, destPath);
    if (result.success) {
      res.json({ success: true, message: `Moved ${sourceFolder} to ${destFolder}` });
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
