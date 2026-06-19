const express = require("express");
const router = express.Router();
const Level2HRAdmin = require("../models/Level2HRAdmin");
const { createFolderStructure, listFolderContents } = require("../utils/folderUtils");
const authMiddleware = require("../middleware/authMiddleware");

router.post("/create", authMiddleware, async (req, res) => {
  try {
    const { adminId, name, position, email, phone, department } = req.body;

    const folderPath = `/level2/${adminId}`;
    const folderStructure = {
      documents: "documents",
      leaveManagement: "leave_management",
      attendanceRecords: "attendance_records",
      payroll: "payroll",
      policies: "policies",
      reports: "reports",
    };

    await createFolderStructure(folderPath, folderStructure);

    const newAdmin = new Level2HRAdmin({
      adminId,
      name,
      position,
      email,
      phone,
      department,
      folderPath,
      folderStructure,
    });

    await newAdmin.save();
    res.status(201).json(newAdmin);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:adminId", authMiddleware, async (req, res) => {
  try {
    const admin = await Level2HRAdmin.findOne({ adminId: req.params.adminId });
    if (!admin) return res.status(404).json({ error: "Admin not found" });
    res.json(admin);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/", authMiddleware, async (req, res) => {
  try {
    const admins = await Level2HRAdmin.find({ status: "active" });
    res.json(admins);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.patch("/:adminId/update", authMiddleware, async (req, res) => {
  try {
    const admin = await Level2HRAdmin.findOneAndUpdate(
      { adminId: req.params.adminId },
      req.body,
      { new: true }
    );
    res.json(admin);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/:adminId/add-file", authMiddleware, async (req, res) => {
  try {
    const { fileName, fileType, category } = req.body;
    const fileId = `FILE_${Date.now()}`;

    const admin = await Level2HRAdmin.findOneAndUpdate(
      { adminId: req.params.adminId },
      {
        $push: {
          files: {
            fileId,
            fileName,
            fileType,
            category: category || "documents",
            uploadDate: new Date(),
            status: "active",
          },
        },
      },
      { new: true }
    );
    res.json(admin);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:adminId/files", authMiddleware, async (req, res) => {
  try {
    const admin = await Level2HRAdmin.findOne({ adminId: req.params.adminId });
    if (!admin) return res.status(404).json({ error: "Admin not found" });
    res.json(admin.files);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
