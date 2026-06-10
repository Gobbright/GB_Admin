const router = require("express").Router();
const SalesTarget = require("../models/SalesTarget");

function getEmployeeId(req) {
  return String(req.headers["x-user-id"] || req.query.employeeId || "").trim().toUpperCase();
}

// Get target for employee
router.get("/:employeeId", async (req, res) => {
  try {
    const employeeId = String(req.params.employeeId || "").trim().toUpperCase();
    const target = await SalesTarget.findOne({ employeeId }).lean();
    
    if (!target) {
      return res.json({ success: false, message: "No target assigned" });
    }

    res.json({ success: true, target });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Get all targets (for manager/admin)
router.get("/", async (req, res) => {
  try {
    const targets = await SalesTarget.find().sort({ createdAt: -1 }).lean();
    res.json({ success: true, targets });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Create or update target (admin only)
router.post("/", async (req, res) => {
  try {
    const { employeeId, employeeName, targetAmount, month, notes } = req.body;

    if (!employeeId || !employeeName || !targetAmount) {
      return res.status(400).json({ 
        success: false, 
        message: "Employee ID, name, and target amount required" 
      });
    }

    const target = await SalesTarget.findOneAndUpdate(
      { employeeId: employeeId.toUpperCase() },
      {
        employeeId: employeeId.toUpperCase(),
        employeeName,
        targetAmount: Number(targetAmount),
        month: month || "Current Month",
        notes,
        assignedAt: new Date(),
        status: "in_progress",
      },
      { upsert: true, new: true }
    );

    res.json({ success: true, target });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Update achieved amount
router.patch("/:employeeId", async (req, res) => {
  try {
    const employeeId = String(req.params.employeeId || "").trim().toUpperCase();
    const { achievedAmount } = req.body;

    const target = await SalesTarget.findOneAndUpdate(
      { employeeId },
      { achievedAmount: Number(achievedAmount) },
      { new: true }
    );

    if (!target) {
      return res.status(404).json({ success: false, message: "Target not found" });
    }

    res.json({ success: true, target });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Delete target
router.delete("/:employeeId", async (req, res) => {
  try {
    const employeeId = String(req.params.employeeId || "").trim().toUpperCase();
    
    await SalesTarget.findOneAndDelete({ employeeId });
    res.json({ success: true, message: "Target deleted" });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

module.exports = router;
