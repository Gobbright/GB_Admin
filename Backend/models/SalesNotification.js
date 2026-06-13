const mongoose = require("mongoose");

const salesNotificationSchema = new mongoose.Schema(
  {
    recipientId: { type: String, default: "", trim: true, uppercase: true, index: true },
    recipientRole: { type: String, enum: ["", "super_admin", "admin", "employee"], default: "", index: true },
    senderId: { type: String, default: "", trim: true, uppercase: true },
    type: {
      type: String,
      enum: ["general", "work_assigned", "work_completed", "report_submitted", "approval_requested", "lead_assigned", "leave_submitted", "leave_manager_approved", "leave_approved", "leave_rejected", "follow_up_due"],
      default: "general",
      index: true,
    },
    executive: { type: String, default: "", trim: true, index: true },
    visitId: { type: String, default: "", index: true },
    link: { type: String, default: "", trim: true },
    title: { type: String, required: true, trim: true },
    message: { type: String, default: "", trim: true },
    clientName: { type: String, default: "", trim: true },
    areaLocality: { type: String, default: "", trim: true },
    date: { type: String, default: "" },
    read: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("SalesNotification", salesNotificationSchema);
