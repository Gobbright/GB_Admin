const mongoose = require("mongoose");

const leaveRequestSchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, trim: true, uppercase: true, index: true },
    employeeName: { type: String, required: true, trim: true },
    department: { type: String, default: "", trim: true, index: true },
    requesterRole: { type: String, enum: ["employee", "admin"], default: "employee", index: true },
    requesterAdminType: { type: String, default: "", trim: true },
    type: { type: String, enum: ["leave", "permission"], default: "leave", index: true },
    leaveType: { type: String, enum: ["sick", "casual", "earned", "unpaid"], default: "casual", trim: true, index: true },
    permissionTime: { type: String, default: "", trim: true },
    fromDate: { type: Date, required: true },
    toDate: { type: Date, required: true },
    reason: { type: String, required: true, trim: true },
    status: { type: String, enum: ["pending", "manager_approved", "hr_approved", "admin_approved", "approved", "rejected"], default: "pending", index: true },
    managerReviewedBy: { type: String, default: "", trim: true, uppercase: true },
    managerReviewedAt: { type: Date },
    managerReviewNote: { type: String, default: "", trim: true },
    hr_approverRole: { type: String, enum: ["hr", "admin"], default: "", trim: true },
    hr_approvedBy: { type: String, default: "", trim: true, uppercase: true },
    hr_approvedAt: { type: Date },
    hr_approveNote: { type: String, default: "", trim: true },
    superAdminReviewedBy: { type: String, default: "", trim: true, uppercase: true },
    superAdminReviewedAt: { type: Date },
  },
  { timestamps: true },
);

module.exports = mongoose.model("LeaveRequest", leaveRequestSchema);
