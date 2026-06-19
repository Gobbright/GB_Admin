const mongoose = require("mongoose");

const leaveStatusSchema = new mongoose.Schema(
  {
    leaveId: { type: String, required: true, unique: true, index: true },
    employeeId: { type: String, required: true, index: true },
    employeeName: { type: String, required: true },
    leaveType: { type: String, enum: ["sick", "casual", "earned", "unpaid"], required: true },
    fromDate: { type: Date, required: true },
    toDate: { type: Date, required: true },
    reason: { type: String, required: true },
    department: { type: String, default: "" },

    /* Leave Status States (1-5) */
    statusLevel: {
      type: Number,
      enum: [1, 2, 3, 4, 5],
      default: 1,
      index: true,
      description: {
        1: "Draft/Initial",
        2: "Submitted to Manager",
        3: "Manager Reviewed",
        4: "HR Approved",
        5: "Final Approved"
      }
    },

    /* State Details at each level */
    states: [
      {
        level: Number,
        status: String,
        submittedAt: Date,
        submittedBy: String,
        reviewedAt: Date,
        reviewedBy: String,
        approvedAt: Date,
        approvedBy: String,
        notes: String,
        action: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
      },
    ],

    /* Timeline tracking */
    timeline: [
      {
        level: Number,
        action: String,
        actionBy: String,
        actionAt: Date,
        notes: String,
      },
    ],

    /* Final Status */
    overallStatus: {
      type: String,
      enum: ["draft", "submitted", "under_review", "approved", "rejected", "cancelled"],
      default: "draft",
      index: true,
    },

    /* Manager Info */
    managerId: { type: String, default: "" },
    managerName: { type: String, default: "" },
    managerApprovedAt: Date,
    managerNotes: { type: String, default: "" },

    /* HR Info */
    hrApprovedAt: Date,
    hrApprovedBy: { type: String, default: "" },
    hrNotes: { type: String, default: "" },

    /* Rejection details */
    rejectedAt: Date,
    rejectedBy: { type: String, default: "" },
    rejectionReason: { type: String, default: "" },

    /* Additional tracking */
    numberOfDays: { type: Number, default: 0 },
    isApproved: { type: Boolean, default: false },
    approvalDate: Date,
  },
  { timestamps: true }
);

leaveStatusSchema.pre("save", function (next) {
  const fromDate = new Date(this.fromDate);
  const toDate = new Date(this.toDate);
  this.numberOfDays = Math.ceil((toDate - fromDate) / (1000 * 60 * 60 * 24)) + 1;
  next();
});

module.exports = mongoose.model("LeaveStatus", leaveStatusSchema);
