const mongoose = require("mongoose");

const employeeHierarchySchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, unique: true, index: true },
    employeeName: { type: String, required: true },
    role: { type: String, enum: ["senior", "junior"], required: true },
    level: { type: Number, enum: [1, 2, 3, 4, 5], required: true },
    managerId: { type: String, default: "" },
    managerName: { type: String, default: "" },
    reportingTo: { type: String, default: "" },
    subordinates: [
      {
        subordinateId: String,
        subordinateName: String,
        role: String,
        level: Number,
      },
    ],
    department: { type: String, default: "" },
    /* Workflow states */
    creationState: {
      status: { type: String, enum: ["draft", "created"], default: "draft" },
      createdAt: Date,
      createdBy: String,
      approvedAt: Date,
      approvedBy: String,
    },
    rateState: {
      status: { type: String, enum: ["pending", "rated", "approved"], default: "pending" },
      rating: Number,
      ratedBy: String,
      ratedAt: Date,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("EmployeeHierarchy", employeeHierarchySchema);
