const router = require("express").Router();
const SalesTarget = require("../models/SalesTarget");

function getEmployeeId(req) {
  return String(req.headers["x-user-id"] || req.query.employeeId || "").trim().toUpperCase();
}

function monthRange(monthValue = "") {
  const month = /^\d{4}-\d{2}$/.test(String(monthValue)) ? String(monthValue) : new Date().toISOString().slice(0, 7);
  const [yearText, monthText] = month.split("-");
  const year = Number(yearText);
  const monthIndex = Number(monthText) - 1;
  const fromDate = new Date(Date.UTC(year, monthIndex, 1)).toISOString().slice(0, 10);
  const toDate = new Date(Date.UTC(year, monthIndex + 1, 0)).toISOString().slice(0, 10);
  return { month, year, fromDate, toDate };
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
    const range = monthRange(month);

    if (!employeeId || !employeeName || !targetAmount) {
      return res.status(400).json({ 
        success: false, 
        message: "Employee ID, name, and target amount required" 
      });
    }

    const target = await SalesTarget.findOneAndUpdate(
      { employeeId: employeeId.toUpperCase(), targetType: "Converted", month: range.month },
      {
        employeeId: employeeId.toUpperCase(),
        assigneeId: employeeId.toUpperCase(),
        employeeName,
        executive: employeeName,
        targetType: "Converted",
        targetValue: Number(targetAmount),
        targetAmount: Number(targetAmount),
        month: range.month,
        year: range.year,
        fromDate: range.fromDate,
        toDate: range.toDate,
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
