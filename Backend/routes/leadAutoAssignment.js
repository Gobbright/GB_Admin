const express = require("express");
const router = express.Router();
const LeadAutoAssignment = require("../models/LeadAutoAssignment");
const Lead = require("../models/Lead");
const Employee = require("../models/Employee");
const authMiddleware = require("../middleware/authMiddleware");

// Auto-assign lead when next meeting date is set
router.post("/auto-assign", authMiddleware, async (req, res) => {
  try {
    const {
      leadId,
      leadName,
      nextMeetingDate,
      meetingTime,
      managerId,
      managerName,
      departmentName,
    } = req.body;

    if (!leadId || !nextMeetingDate || !managerId) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Get available sales employees
    const salesEmployees = await Employee.find({
      department: departmentName || "Sales",
      status: "active",
    }).limit(10);

    if (salesEmployees.length === 0) {
      return res.status(404).json({ error: "No available sales employees" });
    }

    // Round-robin assignment - assign to next available employee
    const assignedEmployee = await getNextAvailableEmployee(salesEmployees);

    const assignmentId = `ASSIGN_${leadId}_${Date.now()}`;

    const newAssignment = new LeadAutoAssignment({
      assignmentId,
      leadId,
      leadName,
      nextMeetingDate,
      meetingTime: meetingTime || "",
      assignedToEmployeeId: assignedEmployee.employeeId,
      assignedToEmployeeName: assignedEmployee.name,
      managerId,
      managerName,
      departmentName: departmentName || "Sales",
      status: "assigned",
      assignmentQueue: salesEmployees.map((emp, idx) => ({
        position: idx + 1,
        employeeId: emp.employeeId,
        employeeName: emp.name,
        assignedTime: new Date(),
        status: idx === 0 ? "assigned" : "pending",
      })),
    });

    await newAssignment.save();

    // Send notification to assigned employee
    await sendNotificationToEmployee(assignedEmployee.employeeId, {
      type: "lead_auto_assigned",
      leadName,
      nextMeetingDate,
      managerId,
    });

    res.status(201).json({
      success: true,
      message: `Lead auto-assigned to ${assignedEmployee.name}`,
      assignment: newAssignment,
      assignedTo: {
        employeeId: assignedEmployee.employeeId,
        employeeName: assignedEmployee.name,
        nextMeetingDate,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get auto-assigned leads for manager view
router.get("/manager/:managerId/assigned", authMiddleware, async (req, res) => {
  try {
    const { managerId } = req.params;
    const { status, priority, dateRange } = req.query;

    const query = { managerId };

    if (status) query.status = status;
    if (priority) query.priority = priority;

    if (dateRange) {
      const [startDate, endDate] = dateRange.split(",");
      query.nextMeetingDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    const assignments = await LeadAutoAssignment.find(query).sort({
      nextMeetingDate: 1,
    });

    const summary = {
      total: assignments.length,
      byStatus: {
        assigned: assignments.filter((a) => a.status === "assigned").length,
        in_progress: assignments.filter((a) => a.status === "in_progress")
          .length,
        completed: assignments.filter((a) => a.status === "completed").length,
      },
      byEmployee: {},
    };

    // Group by employee
    assignments.forEach((assign) => {
      if (!summary.byEmployee[assign.assignedToEmployeeName]) {
        summary.byEmployee[assign.assignedToEmployeeName] = 0;
      }
      summary.byEmployee[assign.assignedToEmployeeName]++;
    });

    res.json({
      assignments,
      summary,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get auto-assigned leads for specific employee
router.get("/employee/:employeeId/assigned", authMiddleware, async (req, res) => {
  try {
    const { employeeId } = req.params;

    const assignments = await LeadAutoAssignment.find({
      assignedToEmployeeId: employeeId,
      status: { $in: ["assigned", "in_progress"] },
    }).sort({ nextMeetingDate: 1 });

    const upcomingMeetings = assignments.filter(
      (a) => new Date(a.nextMeetingDate) > new Date()
    );

    const overdueMeetings = assignments.filter(
      (a) => new Date(a.nextMeetingDate) <= new Date()
    );

    res.json({
      assignments,
      upcomingMeetings: upcomingMeetings.length,
      overdueMeetings: overdueMeetings.length,
      totalAssigned: assignments.length,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update assignment status
router.patch("/:assignmentId/update-status", authMiddleware, async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const { status, meetingOutcome, notes } = req.body;

    const validStatuses = ["assigned", "in_progress", "completed", "rescheduled", "cancelled"];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const assignment = await LeadAutoAssignment.findOneAndUpdate(
      { assignmentId },
      {
        status,
        internalNotes: notes || "",
        ...(status === "completed" && {
          "metrics.meetingCompleted": true,
          meetingHistory: [
            {
              meetingDate: new Date(),
              outcome: meetingOutcome || "",
              completedAt: new Date(),
            },
          ],
        }),
      },
      { new: true }
    );

    if (!assignment) {
      return res.status(404).json({ error: "Assignment not found" });
    }

    res.json(assignment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reassign lead to different employee
router.post("/:assignmentId/reassign", authMiddleware, async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const { newEmployeeId, newEmployeeName, reason } = req.body;

    const assignment = await LeadAutoAssignment.findOne({ assignmentId });

    if (!assignment) {
      return res.status(404).json({ error: "Assignment not found" });
    }

    // Record reassignment
    assignment.reassignments.push({
      fromEmployeeId: assignment.assignedToEmployeeId,
      toEmployeeId: newEmployeeId,
      reason,
      reassignedAt: new Date(),
    });

    assignment.assignedToEmployeeId = newEmployeeId;
    assignment.assignedToEmployeeName = newEmployeeName;

    await assignment.save();

    res.json({
      success: true,
      message: `Lead reassigned to ${newEmployeeName}`,
      assignment,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get assignment statistics
router.get("/stats/dashboard", authMiddleware, async (req, res) => {
  try {
    const stats = await LeadAutoAssignment.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    const byPriority = await LeadAutoAssignment.aggregate([
      {
        $group: {
          _id: "$priority",
          count: { $sum: 1 },
        },
      },
    ]);

    const byEmployee = await LeadAutoAssignment.aggregate([
      {
        $group: {
          _id: "$assignedToEmployeeName",
          count: { $sum: 1 },
        },
      },
    ]);

    res.json({
      byStatus: stats,
      byPriority,
      byEmployee,
      totalAssignments: await LeadAutoAssignment.countDocuments(),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Helper function to get next available employee (round-robin)
async function getNextAvailableEmployee(employees) {
  if (!employees || employees.length === 0) {
    throw new Error("No employees available");
  }

  // Get current load for each employee
  const employeeLoads = await Promise.all(
    employees.map(async (emp) => {
      const count = await LeadAutoAssignment.countDocuments({
        assignedToEmployeeId: emp.employeeId,
        status: { $in: ["assigned", "in_progress"] },
      });
      return { ...emp.toObject(), currentLoad: count };
    })
  );

  // Return employee with least load
  return employeeLoads.reduce((prev, current) =>
    prev.currentLoad <= current.currentLoad ? prev : current
  );
}

// Helper function to send notification
async function sendNotificationToEmployee(employeeId, notificationData) {
  // This would integrate with your notification system
  // For now, just log it
  console.log(
    `Notification sent to ${employeeId}:`,
    notificationData
  );
  return true;
}

module.exports = router;
