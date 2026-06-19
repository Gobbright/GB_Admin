const express = require("express");
const router = express.Router();
const EmployeeHierarchy = require("../models/EmployeeHierarchy");
const Employee = require("../models/Employee");
const authMiddleware = require("../middleware/authMiddleware");

// Get all employees by role (senior/junior)
router.get("/by-role/:role", authMiddleware, async (req, res) => {
  try {
    const { role } = req.params;
    if (!["senior", "junior"].includes(role)) {
      return res.status(400).json({ error: "Invalid role" });
    }
    const employees = await EmployeeHierarchy.find({ role });
    res.json(employees);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get employees by level (1-5)
router.get("/by-level/:level", authMiddleware, async (req, res) => {
  try {
    const { level } = req.params;
    const levelNum = parseInt(level);
    if (![1, 2, 3, 4, 5].includes(levelNum)) {
      return res.status(400).json({ error: "Invalid level" });
    }
    const employees = await EmployeeHierarchy.find({ level: levelNum });
    res.json(employees);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get manager and subordinates for an employee
router.get("/:employeeId/hierarchy", authMiddleware, async (req, res) => {
  try {
    const { employeeId } = req.params;
    const hierarchy = await EmployeeHierarchy.findOne({ employeeId });
    if (!hierarchy) {
      return res.status(404).json({ error: "Employee not found" });
    }
    res.json(hierarchy);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create employee with hierarchy
router.post("/create", authMiddleware, async (req, res) => {
  try {
    const { employeeId, employeeName, role, level, managerId, department } = req.body;

    if (!["senior", "junior"].includes(role)) {
      return res.status(400).json({ error: "Invalid role. Must be 'senior' or 'junior'" });
    }
    if (![1, 2, 3, 4, 5].includes(level)) {
      return res.status(400).json({ error: "Invalid level. Must be 1-5" });
    }

    const newHierarchy = new EmployeeHierarchy({
      employeeId,
      employeeName,
      role,
      level,
      managerId: managerId || "",
      managerName: managerId ? await getManagerName(managerId) : "",
      reportingTo: managerId || "Self",
      subordinates: [],
      department,
      creationState: {
        status: "draft",
        createdBy: req.user?.id || "system",
        createdAt: new Date(),
      },
    });

    await newHierarchy.save();

    // Update Employee model with role and level
    await Employee.findOneAndUpdate(
      { employeeId },
      { role, level, userFolderId: generateUserFolderId(employeeId, role, level) },
      { new: true }
    );

    res.status(201).json(newHierarchy);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Approve creation state (Super Admin)
router.patch("/:employeeId/approve-creation", authMiddleware, async (req, res) => {
  try {
    const { employeeId } = req.params;
    const hierarchy = await EmployeeHierarchy.findOneAndUpdate(
      { employeeId },
      {
        "creationState.status": "created",
        "creationState.approvedAt": new Date(),
        "creationState.approvedBy": req.user?.id || "admin",
      },
      { new: true }
    );
    res.json(hierarchy);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Rate employee (Manager/Admin)
router.patch("/:employeeId/rate", authMiddleware, async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { rating } = req.body;

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: "Rating must be between 1 and 5" });
    }

    const hierarchy = await EmployeeHierarchy.findOneAndUpdate(
      { employeeId },
      {
        "rateState.status": "rated",
        "rateState.rating": rating,
        "rateState.ratedBy": req.user?.id || "admin",
        "rateState.ratedAt": new Date(),
      },
      { new: true }
    );
    res.json(hierarchy);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Assign subordinate to manager
router.patch("/:managerId/assign-subordinate", authMiddleware, async (req, res) => {
  try {
    const { managerId } = req.params;
    const { subordinateId, subordinateName, role, level } = req.body;

    const manager = await EmployeeHierarchy.findOneAndUpdate(
      { employeeId: managerId },
      {
        $push: {
          subordinates: { subordinateId, subordinateName, role, level },
        },
      },
      { new: true }
    );

    // Update subordinate's manager info
    await EmployeeHierarchy.findOneAndUpdate(
      { employeeId: subordinateId },
      {
        managerId,
        managerName: manager.employeeName,
        reportingTo: managerId,
      }
    );

    res.json(manager);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get employees by manager
router.get("/:managerId/team", authMiddleware, async (req, res) => {
  try {
    const { managerId } = req.params;
    const manager = await EmployeeHierarchy.findOne({ employeeId: managerId });
    if (!manager) {
      return res.status(404).json({ error: "Manager not found" });
    }
    res.json(manager.subordinates);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

async function getManagerName(managerId) {
  try {
    const manager = await EmployeeHierarchy.findOne({ employeeId: managerId });
    return manager ? manager.employeeName : "Unknown";
  } catch {
    return "Unknown";
  }
}

function generateUserFolderId(employeeId, role, level) {
  return `${employeeId}_${role}_L${level}_${Date.now()}`;
}

module.exports = router;
