const mongoose = require("mongoose");

const activityLogSchema = new mongoose.Schema(
  {
    actorId: { type: String, required: true, trim: true, uppercase: true, index: true },
    actorRole: { type: String, enum: ["super_admin", "admin", "employee"], required: true },
    action: { type: String, required: true, trim: true, index: true },
    entityType: { type: String, required: true, trim: true },
    entityId: { type: String, default: "", trim: true },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: { type: String, enum: ["pending", "processing", "approved", "rejected", "completed"], default: "completed", index: true },
    reviewedBy: { type: String, default: "", trim: true, uppercase: true },
    reviewedAt: { type: Date },
    reviewNote: { type: String, default: "", trim: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("ActivityLog", activityLogSchema);
