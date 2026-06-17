const mongoose = require("mongoose");

const SalesTargetSchema = new mongoose.Schema(
  {
    employeeId: {
      type: String,
      uppercase: true,
    },
    assigneeId: {
      type: String,
      uppercase: true,
      index: true,
    },
    employeeName: {
      type: String,
      default: "",
    },
    executive: {
      type: String,
      default: "",
      trim: true,
      index: true,
    },
    targetType: {
      type: String,
      enum: [
        "visits",
        "converted",
        "followups",
        "proposals",
        "revenue",
        "leads_qualified",
        "customer_acquisition",
        "retention",
        // Old values for backward compatibility
        "Visits",
        "Converted",
        "Follow-ups",
        "Proposal Sent",
      ],
      default: "converted",
    },
    targetValue: {
      type: Number,
      default: 0,
    },
    fromDate: Date,
    toDate: Date,
    targetAmount: {
      type: Number,
      default: 0,
    },
    month: {
      type: String,
      required: true,
      default: "Current Month",
    },
    year: {
      type: Number,
      default: () => new Date().getFullYear(),
    },
    achievedAmount: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["pending", "in_progress", "completed", "exceeded"],
      default: "pending",
    },
    assignedBy: String,
    assignedAt: Date,
    notes: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("SalesTarget", SalesTargetSchema);
