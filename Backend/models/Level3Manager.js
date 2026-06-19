const mongoose = require("mongoose");

const level3ManagerSchema = new mongoose.Schema(
  {
    managerId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    position: { type: String, enum: ["team_lead", "manager", "head"], required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    phone: { type: String, default: "" },
    department: { type: String, required: true, index: true },
    level: { type: Number, default: 3 },
    reportingTo: { type: String, required: true },

    /* Team Management */
    teamSize: { type: Number, default: 0 },
    teamMembers: [
      {
        memberId: String,
        memberName: String,
        role: String,
        level: Number,
      },
    ],

    /* Folder Structure */
    folderPath: { type: String, required: true },
    folderStructure: {
      teamPerformance: { path: String, type: String, default: "team_performance" },
      leadManagement: { path: String, type: String, default: "lead_management" },
      workAssignments: { path: String, type: String, default: "work_assignments" },
      salesReports: { path: String, type: String, default: "sales_reports" },
      leaveApprovals: { path: String, type: String, default: "leave_approvals" },
      teamDocuments: { path: String, type: String, default: "team_documents" },
      performanceReviews: { path: String, type: String, default: "performance_reviews" },
    },

    /* File Management */
    files: [
      {
        fileId: String,
        fileName: String,
        fileType: String,
        filePath: String,
        category: { type: String, enum: ["performance", "leads", "work", "sales", "leave", "general", "reviews"] },
        size: Number,
        uploadDate: Date,
        lastModified: Date,
        uploadedBy: String,
        status: { type: String, enum: ["active", "archived"], default: "active" },
      },
    ],

    /* Permissions */
    permissions: {
      canApproveLeave: { type: Boolean, default: true },
      canAssignWork: { type: Boolean, default: true },
      canManageLeads: { type: Boolean, default: true },
      canAccessReports: { type: Boolean, default: true },
      canReviewPerformance: { type: Boolean, default: true },
      canManageBudget: { type: Boolean, default: false },
    },

    /* Performance Tracking */
    targets: {
      leadsTarget: { type: Number, default: 0 },
      salesTarget: { type: Number, default: 0 },
      conversionTarget: { type: Number, default: 0 },
    },

    /* Status */
    status: { type: String, enum: ["active", "inactive"], default: "active" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Level3Manager", level3ManagerSchema);
