const mongoose = require("mongoose");

const leaveTypeSchema = new mongoose.Schema(
  {
    leaveTypeId: { type: String, required: true, unique: true },
    leaveTypeName: { type: String, enum: ["sick", "casual", "earned", "unpaid"], required: true, unique: true },
    description: { type: String, default: "" },
    maxDaysPerYear: { type: Number, required: true },
    rolloverDays: { type: Number, default: 0 },
    requiresApproval: { type: Boolean, default: true },
    applicableLevels: [{ type: Number, enum: [1, 2, 3, 4, 5] }],
    applicableRoles: [{ type: String, enum: ["senior", "junior"] }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("LeaveType", leaveTypeSchema);
