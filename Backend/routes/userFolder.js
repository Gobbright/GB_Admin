const express = require("express");
const router = express.Router();
const UserFolder = require("../models/UserFolder");
const Employee = require("../models/Employee");
const authMiddleware = require("../middleware/authMiddleware");

// Create user folder (Super Admin)
router.post("/create", authMiddleware, async (req, res) => {
  try {
    const { employeeId, employeeName, role, level } = req.body;

    if (!["senior", "junior"].includes(role)) {
      return res.status(400).json({ error: "Invalid role" });
    }
    if (![1, 2, 3, 4, 5].includes(level)) {
      return res.status(400).json({ error: "Invalid level" });
    }

    const userFolderId = generateUserFolderId(employeeId, role, level);
    const folderPath = `/users/${employeeId}/${role}/level_${level}`;

    const newUserFolder = new UserFolder({
      userFolderId,
      employeeId,
      employeeName,
      role,
      level,
      folderPath,
      documents: [],
      createdBy: req.user?.id || "system",
      createdState: "create",
    });

    await newUserFolder.save();

    // Link folder to employee
    await Employee.findOneAndUpdate(
      { employeeId },
      { userFolderId },
      { new: true }
    );

    res.status(201).json(newUserFolder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user folder
router.get("/:employeeId", authMiddleware, async (req, res) => {
  try {
    const { employeeId } = req.params;
    const userFolder = await UserFolder.findOne({ employeeId });
    if (!userFolder) {
      return res.status(404).json({ error: "User folder not found" });
    }
    res.json(userFolder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get folders by role
router.get("/role/:role", authMiddleware, async (req, res) => {
  try {
    const { role } = req.params;
    if (!["senior", "junior"].includes(role)) {
      return res.status(400).json({ error: "Invalid role" });
    }
    const folders = await UserFolder.find({ role });
    res.json(folders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get folders by level
router.get("/level/:level", authMiddleware, async (req, res) => {
  try {
    const { level } = req.params;
    const levelNum = parseInt(level);
    if (![1, 2, 3, 4, 5].includes(levelNum)) {
      return res.status(400).json({ error: "Invalid level" });
    }
    const folders = await UserFolder.find({ level: levelNum });
    res.json(folders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update creation state
router.patch("/:employeeId/state", authMiddleware, async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { state } = req.body;

    if (!["create", "state", "created"].includes(state)) {
      return res.status(400).json({ error: "Invalid state" });
    }

    const userFolder = await UserFolder.findOneAndUpdate(
      { employeeId },
      { createdState: state },
      { new: true }
    );

    res.json(userFolder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update rate state
router.patch("/:employeeId/rate-state", authMiddleware, async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { rateState } = req.body;

    if (!["draft", "submitted", "approved", "rejected"].includes(rateState)) {
      return res.status(400).json({ error: "Invalid rate state" });
    }

    const userFolder = await UserFolder.findOneAndUpdate(
      { employeeId },
      {
        rateState,
        approvedBy: rateState === "approved" ? req.user?.id || "admin" : "",
      },
      { new: true }
    );

    res.json(userFolder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add document to folder
router.post("/:employeeId/add-document", authMiddleware, async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { docName, docType } = req.body;

    const userFolder = await UserFolder.findOneAndUpdate(
      { employeeId },
      {
        $push: {
          documents: {
            docId: generateDocId(),
            docName,
            docType,
            uploadDate: new Date(),
            status: "active",
          },
        },
      },
      { new: true }
    );

    res.json(userFolder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Archive document
router.patch("/:employeeId/archive-document/:docId", authMiddleware, async (req, res) => {
  try {
    const { employeeId, docId } = req.params;

    const userFolder = await UserFolder.findOneAndUpdate(
      { employeeId, "documents.docId": docId },
      { $set: { "documents.$.status": "archived" } },
      { new: true }
    );

    res.json(userFolder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

function generateUserFolderId(employeeId, role, level) {
  return `${employeeId}_${role}_L${level}_${Date.now()}`;
}

function generateDocId() {
  return `DOC_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

module.exports = router;
