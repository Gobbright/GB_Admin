const mongoose = require("mongoose");

const leaveRequestSchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, trim: true, uppercase: true, index: true },
    employeeName: { type: String, required: true, trim: true },
    department: { type: String, default: "", trim: true, index: true },
    requesterRole: { type: String, enum: ["employee", "admin"], default: "employee", index: true },
    requesterAdminType: { type: String, default: "", trim: true },
    type: { type: String, enum: ["leave", "permission"], default: "leave", index: true },
    leaveType: { type: String, default: "common", trim: true },
    permissionTime: { type: String, default: "", trim: true },
    fromDate: { type: Date, required: true },
    toDate: { type: Date, required: true },
    reason: { type: String, required: true, trim: true },
    status: { type: String, enum: ["pending", "manager_approved", "approved", "rejected"], default: "pending", index: true },
    reviewedBy: { type: String, default: "", trim: true, uppercase: true },
    reviewedAt: { type: Date },
    reviewNote: { type: String, default: "", trim: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("LeaveRequest", leaveRequestSchema);
