const mongoose = require("mongoose");

const level2HRAdminSchema = new mongoose.Schema(
  {
    adminId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    position: { type: String, enum: ["hr_admin", "hr_director", "hr_head"], required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    phone: { type: String, default: "" },
    department: { type: String, default: "HR" },
    level: { type: Number, default: 2 },
    reportingTo: { type: String, default: "Level 1" },

    /* Folder Structure */
    folderPath: { type: String, required: true },
    folderStructure: {
      documents: { path: String, type: String, default: "documents" },
      leaveManagement: { path: String, type: String, default: "leave_management" },
      attendanceRecords: { path: String, type: String, default: "attendance_records" },
      payroll: { path: String, type: String, default: "payroll" },
      policies: { path: String, type: String, default: "policies" },
      reports: { path: String, type: String, default: "reports" },
    },

    /* File Management */
    files: [
      {
        fileId: String,
        fileName: String,
        fileType: String,
        filePath: String,
        size: Number,
        uploadDate: Date,
        lastModified: Date,
        status: { type: String, enum: ["active", "archived"], default: "active" },
      },
    ],

    /* Permissions */
    permissions: {
      canManageLeave: { type: Boolean, default: true },
      canManageAttendance: { type: Boolean, default: true },
      canManagePayroll: { type: Boolean, default: true },
      canApprovePolicies: { type: Boolean, default: false },
      canViewReports: { type: Boolean, default: true },
    },

    /* Status */
    status: { type: String, enum: ["active", "inactive"], default: "active" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Level2HRAdmin", level2HRAdminSchema);
