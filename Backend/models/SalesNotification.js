const mongoose = require("mongoose");

const salesNotificationSchema = new mongoose.Schema(
  {
    executive: { type: String, required: true, enum: ["Thangadurai", "Vignesh"], index: true },
    visitId: { type: String, default: "", index: true },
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
