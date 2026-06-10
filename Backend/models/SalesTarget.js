const mongoose = require("mongoose");

const SalesTargetSchema = new mongoose.Schema(
  {
    employeeId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
    },
    employeeName: {
      type: String,
      required: true,
    },
    targetAmount: {
      type: Number,
      required: true,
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
