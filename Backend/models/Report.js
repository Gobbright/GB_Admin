const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, trim: true, uppercase: true, index: true },
    employeeName: { type: String, required: true, trim: true },
    type: { type: String, enum: ["daily", "monthly", "employee", "work_completion", "sales_daily"], required: true, index: true },
    period: { type: String, required: true, trim: true, index: true },
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true, trim: true },
    status: { type: String, enum: ["draft", "submitted", "reviewed"], default: "submitted", index: true },
    reviewedBy: { type: String, default: "", trim: true, uppercase: true },
    reviewedAt: { type: Date },
  },
  { timestamps: true },
);

reportSchema.index({ employeeId: 1, type: 1, period: 1 }, { unique: true });

module.exports = mongoose.model("Report", reportSchema);
