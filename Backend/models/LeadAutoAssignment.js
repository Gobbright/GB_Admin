const mongoose = require("mongoose");

const leadAutoAssignmentSchema = new mongoose.Schema(
  {
    assignmentId: { type: String, required: true, unique: true, index: true },
    leadId: { type: String, required: true, index: true },
    leadName: { type: String, required: true },
    leadSource: { type: String, default: "" },

    /* Meeting Information */
    nextMeetingDate: { type: Date, required: true, index: true },
    meetingTime: { type: String, default: "" },
    meetingLocation: { type: String, default: "" },
    meetingNotes: { type: String, default: "" },

    /* Auto-Assignment Details */
    assignedToEmployeeId: { type: String, required: true, index: true },
    assignedToEmployeeName: { type: String, required: true },
    assignedToRole: { type: String, default: "sales_employee" },
    assignedAt: { type: Date, default: new Date() },

    /* Manager Information */
    managerId: { type: String, required: true, index: true },
    managerName: { type: String, required: true },
    departmentName: { type: String, default: "Sales" },

    /* Assignment Status */
    status: {
      type: String,
      enum: ["assigned", "in_progress", "completed", "rescheduled", "cancelled"],
      default: "assigned",
      index: true,
    },

    /* Lead Status */
    leadStatus: {
      type: String,
      enum: ["new", "contacted", "qualified", "proposal", "won", "lost"],
      default: "new",
    },

    /* Assignment Tracking */
    assignmentQueue: [
      {
        position: Number,
        employeeId: String,
        employeeName: String,
        assignedTime: Date,
        status: { type: String, enum: ["pending", "assigned", "skipped"] },
        reason: String,
      },
    ],

    /* Meeting Updates */
    meetingHistory: [
      {
        meetingDate: Date,
        meetingTime: String,
        attendees: [String],
        notes: String,
        outcome: String,
        completedAt: Date,
      },
    ],

    /* Notifications */
    notificationsSent: [
      {
        employeeId: String,
        notificationType: String,
        sentAt: Date,
        read: { type: Boolean, default: false },
      },
    ],

    /* Auto-Assignment Rules Applied */
    assignmentRules: {
      basedOnAvailability: { type: Boolean, default: true },
      basedOnExperience: { type: Boolean, default: false },
      basedOnCapacity: { type: Boolean, default: true },
      roundRobin: { type: Boolean, default: true },
    },

    /* Performance Metrics */
    metrics: {
      responseTime: Number, // minutes to respond
      meetingCompleted: { type: Boolean, default: false },
      leadConverted: { type: Boolean, default: false },
      customerSatisfaction: Number, // 1-5 rating
    },

    /* Additional Fields */
    customerName: { type: String, default: "" },
    customerEmail: { type: String, default: "" },
    customerPhone: { type: String, default: "" },
    leadValue: { type: Number, default: 0 },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
      index: true,
    },

    /* Reassignment Tracking */
    reassignments: [
      {
        fromEmployeeId: String,
        toEmployeeId: String,
        reason: String,
        reassignedAt: Date,
      },
    ],

    /* Notes & Comments */
    internalNotes: String,
    managerComments: String,
  },
  { timestamps: true }
);

// Auto-assign when next meeting date is updated
leadAutoAssignmentSchema.pre("save", async function (next) {
  if (this.isNew && this.nextMeetingDate) {
    // Trigger auto-assignment
    this.assignmentId = `ASSIGN_${this.leadId}_${Date.now()}`;
  }
  next();
});

module.exports = mongoose.model("LeadAutoAssignment", leadAutoAssignmentSchema);
