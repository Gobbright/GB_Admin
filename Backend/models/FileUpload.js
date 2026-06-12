const mongoose = require("mongoose");

const fileUploadSchema = new mongoose.Schema({
  uploadedBy: { type: String, required: true },
  uploadedByRole: { type: String, enum: ["admin", "super_admin", "manager", "employee"], required: true },
  fileName: { type: String, required: true },
  fileType: { type: String, enum: ["image", "pdf", "excel", "video", "document"], required: true },
  mimeType: { type: String, default: "application/octet-stream" },
  fileSize: { type: Number, required: true },
  filePath: { type: String, default: "" },
  fileUrl: { type: String, required: true },
  storageProvider: { type: String, enum: ["gridfs", "disk"], default: "gridfs", index: true },
  gridFsId: { type: mongoose.Schema.Types.ObjectId, default: null, index: true },
  checksum: { type: String, default: "", trim: true },
  category: { type: String, enum: ["profile", "lead", "document", "report", "video"], required: true },
  department: { type: String, default: "", trim: true },
  departmentKey: { type: String, default: "", trim: true, lowercase: true, index: true },
  leadId: { type: String },
  relatedTo: { type: String },
  uploadedAt: { type: Date, default: () => new Date(Date.now() + 5.5 * 60 * 60 * 1000) },
  expiresAt: Date,
});

fileUploadSchema.index({ category: 1, departmentKey: 1, uploadedAt: -1 });

module.exports = mongoose.model("FileUpload", fileUploadSchema);
