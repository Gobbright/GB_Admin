const mongoose = require("mongoose");
require("dotenv").config();

const LeaveRequest = require("../models/LeaveRequest");
const LeaveStatus = require("../models/LeaveStatus");

async function migrateLeaves() {
  try {
    console.log("🔄 Starting leave migration from LeaveRequest to LeaveStatus...\n");

    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✓ Connected to MongoDB\n");

    // Get all existing leave requests
    const oldLeaves = await LeaveRequest.find();
    console.log(`Found ${oldLeaves.length} leave requests to migrate\n`);

    if (oldLeaves.length === 0) {
      console.log("No leaves to migrate.");
      await mongoose.disconnect();
      return;
    }

    // Migrate each leave
    let successCount = 0;
    let errorCount = 0;

    for (const oldLeave of oldLeaves) {
      try {
        const leaveId = `LEAVE_${oldLeave.employeeId}_${Date.now()}`;

        // Determine status level based on old status
        let statusLevel = 1; // default to draft
        let overallStatus = "draft";

        if (oldLeave.status === "manager_approved") {
          statusLevel = 3;
          overallStatus = "under_review";
        } else if (oldLeave.status === "approved") {
          statusLevel = 5;
          overallStatus = "approved";
        } else if (oldLeave.status === "rejected") {
          statusLevel = 2;
          overallStatus = "rejected";
        } else if (oldLeave.status === "pending") {
          statusLevel = 2;
          overallStatus = "submitted";
        }

        // Create new LeaveStatus record
        const newLeave = new LeaveStatus({
          leaveId,
          employeeId: oldLeave.employeeId,
          employeeName: oldLeave.employeeName,
          leaveType: oldLeave.leaveType || "casual",
          fromDate: oldLeave.fromDate,
          toDate: oldLeave.toDate,
          reason: oldLeave.reason,
          department: oldLeave.department,
          statusLevel,
          overallStatus,
          managerId: "",
          managerName: "",
          states: [
            {
              level: statusLevel,
              status: overallStatus,
              submittedAt: oldLeave.createdAt || new Date(),
              submittedBy: oldLeave.employeeId,
              reviewedAt: oldLeave.reviewedAt,
              reviewedBy: oldLeave.reviewedBy,
              notes: oldLeave.reviewNote,
              action: overallStatus === "approved" ? "approved" : "pending",
            },
          ],
          timeline: [
            {
              level: statusLevel,
              action: overallStatus,
              actionBy: oldLeave.reviewedBy || oldLeave.employeeId,
              actionAt: oldLeave.reviewedAt || oldLeave.createdAt,
              notes: `Migrated from old leave system - Original status: ${oldLeave.status}`,
            },
          ],
          isApproved: overallStatus === "approved",
          approvalDate: overallStatus === "approved" ? oldLeave.reviewedAt : undefined,
        });

        await newLeave.save();
        successCount++;

        console.log(`✓ Migrated: ${oldLeave.employeeName} (${oldLeave.leaveType})`);
      } catch (error) {
        errorCount++;
        console.error(`✗ Error migrating ${oldLeave.employeeName}:`, error.message);
      }
    }

    console.log(`\n✅ Migration Complete!`);
    console.log(`   Successful: ${successCount}`);
    console.log(`   Failed: ${errorCount}`);

    // Display summary statistics
    const stats = await LeaveStatus.aggregate([
      {
        $group: {
          _id: "$overallStatus",
          count: { $sum: 1 },
        },
      },
    ]);

    console.log("\n📊 Leave Status Summary:");
    stats.forEach((stat) => {
      console.log(`   ${stat._id}: ${stat.count}`);
    });

    await mongoose.disconnect();
    console.log("\n✓ Disconnected from MongoDB");
  } catch (error) {
    console.error("❌ Migration failed:", error.message);
    process.exit(1);
  }
}

// Run migration
migrateLeaves();
