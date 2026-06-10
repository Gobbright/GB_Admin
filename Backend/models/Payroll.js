const mongoose = require("mongoose");

const payrollSchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, trim: true, uppercase: true, index: true },
    employeeName: { type: String, required: true, trim: true },
    month: { type: String, required: true, trim: true, index: true },
    basicSalary: { type: Number, required: true, min: 0 },
    allowances: { type: Number, default: 0, min: 0 },
    deductions: { type: Number, default: 0, min: 0 },
    netSalary: { type: Number, required: true, min: 0 },
    attendanceDays: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ["draft", "generated", "paid"], default: "draft", index: true },
    paidAt: { type: Date },
  },
  { timestamps: true },
);

payrollSchema.index({ employeeId: 1, month: 1 }, { unique: true });

module.exports = mongoose.model("Payroll", payrollSchema);
