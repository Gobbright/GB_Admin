const router = require("express").Router();
const Attendance = require("../models/Attendance");
const Employee = require("../models/Employee");
const UserAccount = require("../models/UserAccount");
const WorkItem = require("../models/WorkItem");
const LeaveRequest = require("../models/LeaveRequest");
const Report = require("../models/Report");

function getTodayIST() {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().split("T")[0];
}

router.get("/summary", async (req, res) => {
  try {
    const { role = "employee", employeeId = "" } = req.query;
    const today = getTodayIST();

    if (role === "employee") {
      const normalizedId = employeeId.toUpperCase().trim();
      const [myAttendanceDays, myAssignedWork, myPendingWork, myCompletedWork] = await Promise.all([
        Attendance.countDocuments({ employeeId: normalizedId, inTime: { $exists: true } }),
        WorkItem.countDocuments({ assignedTo: normalizedId }),
        WorkItem.countDocuments({ assignedTo: normalizedId, status: { $in: ["assigned", "pending", "in_progress"] } }),
        WorkItem.countDocuments({ assignedTo: normalizedId, status: "completed" }),
      ]);
      return res.json({
        success: true,
        summary: { myAttendanceDays, myAssignedWork, myPendingWork, myCompletedWork },
      });
    }

    const [
      totalEmployees,
      totalAdmins,
      presentEmployees,
      absentEmployees,
      pendingLeaves,
      pendingReports,
    ] = await Promise.all([
      Employee.countDocuments({ role: "employee", status: "active" }),
      UserAccount.countDocuments({ role: "admin", adminType: "manager", status: "active" }),
      Attendance.countDocuments({ date: today, inTime: { $exists: true }, isAbsent: false, isLeave: false }),
      Attendance.countDocuments({ date: today, isAbsent: true }),
      LeaveRequest.countDocuments({ status: "pending" }),
      Report.countDocuments({ status: "submitted" }),
    ]);

    return res.json({
      success: true,
      summary: {
        totalEmployees,
        totalAdmins,
        presentEmployees,
        absentEmployees,
        pendingLeaves,
        pendingReports,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
