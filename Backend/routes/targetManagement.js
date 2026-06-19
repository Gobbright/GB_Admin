const router = require("express").Router();
const SalesTarget = require("../models/SalesTarget");
const {
  getEnglishName,
  getFormattedTargetType,
  getTargetTypeOptions,
  isValidTargetType,
} = require("../utils/targetTypeConfig");

/**
 * Manager/Super Admin sets target for employee
 * Automatically displays English name for target type
 */
router.post("/set", async (req, res) => {
  try {
    const { employeeId, targetType, targetAmount, month = "Current Month", notes } = req.body;
    const managerId = String(req.headers["x-user-id"] || "").toUpperCase();

    if (!employeeId || !targetType || !targetAmount) {
      return res.status(400).json({
        success: false,
        message: "employeeId, targetType, and targetAmount are required",
      });
    }

    // Validate target type
    if (!isValidTargetType(targetType)) {
      return res.status(400).json({
        success: false,
        message: `Invalid target type: ${targetType}`,
      });
    }

    // Get English name automatically
    const englishName = getEnglishName(targetType);

    // Create or update target
    let target = await SalesTarget.findOne({
      employeeId: String(employeeId).toUpperCase(),
      month,
    });

    if (!target) {
      target = new SalesTarget({
        employeeId: String(employeeId).toUpperCase(),
        targetType,
        targetAmount,
        month,
        status: "pending",
        assignedBy: managerId,
        assignedAt: new Date(),
        notes: notes || `Target: ${englishName}`,
      });
    } else {
      target.targetType = targetType;
      target.targetAmount = targetAmount;
      target.status = "pending";
      target.assignedBy = managerId;
      target.assignedAt = new Date();
      target.notes = notes || `Target: ${englishName}`;
    }

    await target.save();
    console.log(`[TARGET] ${englishName} set for ${employeeId}: ₹${targetAmount}`);

    res.json({
      success: true,
      message: "Target set successfully",
      target: {
        id: target._id,
        employeeId: target.employeeId,
        targetType: target.targetType,
        targetTypeName: englishName, // ✅ Automatic English name
        targetAmount: target.targetAmount,
        month: target.month,
        status: target.status,
        assignedAt: target.assignedAt,
      },
    });
  } catch (error) {
    console.error("[TARGET SET ERROR]", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * Get target for employee (with English name)
 */
router.get("/get/:employeeId/:month", async (req, res) => {
  try {
    const { employeeId, month } = req.params;

    const target = await SalesTarget.findOne({
      employeeId: String(employeeId).toUpperCase(),
      month: month || "Current Month",
    });

    if (!target) {
      return res.json({
        success: true,
        target: null,
        message: "No target set",
      });
    }

    res.json({
      success: true,
      target: {
        id: target._id,
        employeeId: target.employeeId,
        targetType: target.targetType,
        targetTypeName: getEnglishName(target.targetType), // ✅ Automatic
        targetAmount: target.targetAmount,
        achievedAmount: target.achievedAmount || 0,
        month: target.month,
        status: target.status,
        progress: target.targetAmount ? `${((target.achievedAmount || 0) / target.targetAmount * 100).toFixed(1)}%` : "0%",
      },
    });
  } catch (error) {
    console.error("[TARGET GET ERROR]", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * Get all available target types with English names
 */
router.get("/types/list", (req, res) => {
  try {
    const options = getTargetTypeOptions();

    res.json({
      success: true,
      targetTypes: options,
      message: "All target types",
    });
  } catch (error) {
    console.error("[TARGET TYPES ERROR]", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * Get target type details
 */
router.get("/types/:typeId", (req, res) => {
  try {
    const { typeId } = req.params;
    const type = getFormattedTargetType(typeId);

    if (!type) {
      return res.status(404).json({
        success: false,
        message: `Target type not found: ${typeId}`,
      });
    }

    res.json({
      success: true,
      targetType: type,
    });
  } catch (error) {
    console.error("[TARGET TYPE DETAIL ERROR]", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * Update target achievement
 */
router.patch("/achievement/:targetId", async (req, res) => {
  try {
    const { achievedAmount } = req.body;

    if (achievedAmount === undefined) {
      return res.status(400).json({
        success: false,
        message: "achievedAmount is required",
      });
    }

    const target = await SalesTarget.findById(req.params.targetId);
    if (!target) {
      return res.status(404).json({
        success: false,
        message: "Target not found",
      });
    }

    target.achievedAmount = achievedAmount;
    target.status = achievedAmount >= target.targetAmount ? "completed" : "in_progress";
    await target.save();

    console.log(`[TARGET] Achievement updated: ${target.employeeId} - ${getEnglishName(target.targetType)}`);

    res.json({
      success: true,
      target: {
        id: target._id,
        achievedAmount: target.achievedAmount,
        targetAmount: target.targetAmount,
        progress: `${((target.achievedAmount / target.targetAmount) * 100).toFixed(1)}%`,
        status: target.status,
      },
    });
  } catch (error) {
    console.error("[TARGET ACHIEVEMENT ERROR]", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * Get all targets for Manager/Super Admin dashboard
 */
router.get("/manager/dashboard", async (req, res) => {
  try {
    const managerId = String(req.headers["x-user-id"] || "").toUpperCase();
    const month = req.query.month || "Current Month";

    const targets = await SalesTarget.find({
      assignedBy: managerId,
      month,
    }).sort({ createdAt: -1 });

    const formatted = targets.map(t => ({
      id: t._id,
      employeeId: t.employeeId,
      employeeName: t.employeeName || t.employeeId,
      targetType: t.targetType,
      targetTypeName: getEnglishName(t.targetType), // ✅ Automatic
      targetAmount: t.targetAmount,
      achievedAmount: t.achievedAmount || 0,
      progress: `${((t.achievedAmount || 0) / t.targetAmount * 100).toFixed(1)}%`,
      status: t.status,
      month: t.month,
    }));

    res.json({
      success: true,
      month,
      totalTargets: formatted.length,
      targets: formatted,
    });
  } catch (error) {
    console.error("[MANAGER DASHBOARD ERROR]", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * Get all targets (simplified - for AssignWorkPage)
 */
router.get("/", async (req, res) => {
  try {
    const managerId = String(req.headers["x-user-id"] || "").toUpperCase();

    const targets = await SalesTarget.find({
      assignedBy: managerId,
    }).sort({ createdAt: -1 }).lean();

    const formatted = targets.map(t => ({
      _id: t._id,
      id: t._id,
      employeeId: t.employeeId,
      employeeName: t.employeeName || t.employeeId,
      targetCount: t.targetAmount || 10,
      pricePerWon: t.notes ? parseInt(t.notes) : 5000,
      targetType: t.targetType,
      targetAmount: t.targetAmount,
      status: t.status,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
    }));

    res.json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    console.error("[TARGET GET ERROR]", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * Get target for specific employee
 */
router.get("/employee/:employeeId", async (req, res) => {
  try {
    const { employeeId } = req.params;

    const target = await SalesTarget.findOne({
      employeeId: String(employeeId).toUpperCase(),
    }).lean();

    res.json({
      success: true,
      data: target || null,
    });
  } catch (error) {
    console.error("[TARGET GET EMPLOYEE ERROR]", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
