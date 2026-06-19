const mongoose = require("mongoose");

const workItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    clientName: { type: String, default: "", trim: true, index: true },
    clientId: { type: String, default: "", trim: true },
    assignedTo: { type: String, required: true, trim: true, uppercase: true, index: true },
    assignedToName: { type: String, default: "", trim: true },
    assignedBy: { type: String, required: true, trim: true, uppercase: true },
    assignedByName: { type: String, default: "", trim: true },
    department: { type: String, default: "", trim: true, index: true },
    departmentKey: { type: String, default: "", trim: true, lowercase: true, index: true },
    priority: { type: String, enum: ["low", "medium", "high", "urgent"], default: "medium" },
    status: { type: String, enum: ["assigned", "pending", "in_progress", "completed"], default: "assigned", index: true },
    assignmentType: { type: String, enum: ["work", "target"], default: "work", index: true },
    targetDetails: { type: String, default: "", trim: true },
    dueDate: { type: Date },
    startedAt: { type: Date },
    completedAt: { type: Date },
    completionSummary: { type: String, default: "", trim: true },
    completionPoints: { type: Number, default: 0, min: 0 },
    attachments: { type: [String], default: [] },
  },
  { timestamps: true },
);

workItemSchema.index({ departmentKey: 1, assignmentType: 1, status: 1, createdAt: -1 });
workItemSchema.index({ assignedTo: 1, assignmentType: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model("WorkItem", workItemSchema);
