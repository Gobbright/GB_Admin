const express = require("express");
const router = express.Router();
const LeaveStatus = require("../models/LeaveStatus");
const authMiddleware = require("../middleware/authMiddleware");

// Create leave request (Level 1 - Draft)
router.post("/create", authMiddleware, async (req, res) => {
  try {
    const { employeeId, employeeName, leaveType, fromDate, toDate, reason, department, managerId } = req.body;

    const leaveId = `LEAVE_${employeeId}_${Date.now()}`;

    const newLeave = new LeaveStatus({
      leaveId,
      employeeId,
      employeeName,
      leaveType,
      fromDate,
      toDate,
      reason,
      department,
      managerId: managerId || "",
      statusLevel: 1,
      overallStatus: "draft",
      states: [
        {
          level: 1,
          status: "draft",
          submittedAt: new Date(),
          submittedBy: employeeId,
          action: "pending",
        },
      ],
      timeline: [
        {
          level: 1,
          action: "created",
          actionBy: employeeId,
          actionAt: new Date(),
          notes: "Leave request created",
        },
      ],
    });

    await newLeave.save();
    res.status(201).json(newLeave);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get leaves by status level
router.get("/level/:statusLevel", authMiddleware, async (req, res) => {
  try {
    const { statusLevel } = req.params;
    const level = parseInt(statusLevel);

    if (![1, 2, 3, 4, 5].includes(level)) {
      return res.status(400).json({ error: "Invalid level (1-5)" });
    }

    const leaves = await LeaveStatus.find({ statusLevel: level });
    res.json(leaves);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get leaves by overall status
router.get("/status/:status", authMiddleware, async (req, res) => {
  try {
    const { status } = req.params;
    const leaves = await LeaveStatus.find({ overallStatus: status });
    res.json(leaves);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get leave by ID
router.get("/:leaveId", authMiddleware, async (req, res) => {
  try {
    const leave = await LeaveStatus.findOne({ leaveId: req.params.leaveId });
    if (!leave) return res.status(404).json({ error: "Leave not found" });
    res.json(leave);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Submit to manager (Level 1 → Level 2)
router.patch("/:leaveId/submit-to-manager", authMiddleware, async (req, res) => {
  try {
    const { leaveId } = req.params;
    const { notes } = req.body;

    const leave = await LeaveStatus.findOneAndUpdate(
      { leaveId },
      {
        statusLevel: 2,
        overallStatus: "submitted",
        $push: {
          states: {
            level: 2,
            status: "submitted",
            submittedAt: new Date(),
            submittedBy: req.user?.id || "system",
            notes: notes || "Submitted to manager",
            action: "pending",
          },
          timeline: {
            level: 2,
            action: "submitted_to_manager",
            actionBy: req.user?.id || "system",
            actionAt: new Date(),
            notes: notes || "Submitted to manager for review",
          },
        },
      },
      { new: true }
    );

    res.json(leave);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Manager Review (Level 2 → Level 3)
router.patch("/:leaveId/manager-review", authMiddleware, async (req, res) => {
  try {
    const { leaveId } = req.params;
    const { action, notes } = req.body;

    if (!["approved", "rejected"].includes(action)) {
      return res.status(400).json({ error: "Action must be approved or rejected" });
    }

    const leave = await LeaveStatus.findOneAndUpdate(
      { leaveId },
      {
        statusLevel: action === "approved" ? 3 : 2,
        overallStatus: action === "approved" ? "under_review" : "submitted",
        managerApprovedAt: action === "approved" ? new Date() : undefined,
        managerName: req.user?.name || "Manager",
        managerNotes: notes || "",
        $push: {
          states: {
            level: 3,
            status: `manager_${action}`,
            reviewedAt: new Date(),
            reviewedBy: req.user?.id || "manager",
            notes: notes || `Manager ${action}`,
            action: action,
          },
          timeline: {
            level: 3,
            action: `manager_${action}`,
            actionBy: req.user?.id || "manager",
            actionAt: new Date(),
            notes: notes || `Manager ${action} the leave request`,
          },
        },
      },
      { new: true }
    );

    res.json(leave);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// HR Review & Approval (Level 3 → Level 4)
router.patch("/:leaveId/hr-review", authMiddleware, async (req, res) => {
  try {
    const { leaveId } = req.params;
    const { action, notes } = req.body;

    if (!["approved", "rejected"].includes(action)) {
      return res.status(400).json({ error: "Action must be approved or rejected" });
    }

    const leave = await LeaveStatus.findOneAndUpdate(
      { leaveId },
      {
        statusLevel: action === "approved" ? 4 : 3,
        overallStatus: action === "approved" ? "approved" : "under_review",
        hrApprovedAt: action === "approved" ? new Date() : undefined,
        hrApprovedBy: req.user?.id || "hr_admin",
        hrNotes: notes || "",
        isApproved: action === "approved",
        $push: {
          states: {
            level: 4,
            status: `hr_${action}`,
            reviewedAt: new Date(),
            reviewedBy: req.user?.id || "hr_admin",
            notes: notes || `HR ${action}`,
            action: action,
          },
          timeline: {
            level: 4,
            action: `hr_${action}`,
            actionBy: req.user?.id || "hr_admin",
            actionAt: new Date(),
            notes: notes || `HR ${action} the leave request`,
          },
        },
      },
      { new: true }
    );

    res.json(leave);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Final Approval (Level 4 → Level 5)
router.patch("/:leaveId/final-approve", authMiddleware, async (req, res) => {
  try {
    const { leaveId } = req.params;
    const { notes } = req.body;

    const leave = await LeaveStatus.findOneAndUpdate(
      { leaveId },
      {
        statusLevel: 5,
        overallStatus: "approved",
        isApproved: true,
        approvalDate: new Date(),
        $push: {
          states: {
            level: 5,
            status: "final_approved",
            approvedAt: new Date(),
            approvedBy: req.user?.id || "super_admin",
            notes: notes || "Final approval",
            action: "approved",
          },
          timeline: {
            level: 5,
            action: "final_approved",
            actionBy: req.user?.id || "super_admin",
            actionAt: new Date(),
            notes: notes || "Leave request finally approved",
          },
        },
      },
      { new: true }
    );

    res.json(leave);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reject leave at any level
router.patch("/:leaveId/reject", authMiddleware, async (req, res) => {
  try {
    const { leaveId } = req.params;
    const { reason, notes } = req.body;

    const leave = await LeaveStatus.findOneAndUpdate(
      { leaveId },
      {
        overallStatus: "rejected",
        rejectedAt: new Date(),
        rejectedBy: req.user?.id || "system",
        rejectionReason: reason || "No reason provided",
        isApproved: false,
        $push: {
          timeline: {
            level: leave?.statusLevel || 2,
            action: "rejected",
            actionBy: req.user?.id || "system",
            actionAt: new Date(),
            notes: notes || reason || "Leave request rejected",
          },
        },
      },
      { new: true }
    );

    res.json(leave);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all leaves for employee
router.get("/employee/:employeeId/all", authMiddleware, async (req, res) => {
  try {
    const leaves = await LeaveStatus.find({ employeeId: req.params.employeeId });
    res.json(leaves);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get summary statistics
router.get("/stats/summary", authMiddleware, async (req, res) => {
  try {
    const stats = await LeaveStatus.aggregate([
      {
        $group: {
          _id: "$statusLevel",
          count: { $sum: 1 },
          status: { $first: "$overallStatus" },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const overallStats = await LeaveStatus.aggregate([
      {
        $group: {
          _id: "$overallStatus",
          count: { $sum: 1 },
        },
      },
    ]);

    res.json({ byLevel: stats, byStatus: overallStats });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
