const mongoose = require("mongoose");

const fileUploadSchema = new mongoose.Schema({
  uploadedBy: { type: String, required: true },
  uploadedByRole: { type: String, enum: ["admin", "super_admin", "manager", "employee"], required: true },
  fileName: { type: String, required: true },
  fileType: { type: String, enum: ["image", "pdf", "excel"], required: true },
  fileSize: { type: Number, required: true },
  filePath: { type: String, required: true },
  fileUrl: { type: String, required: true },
  category: { type: String, enum: ["profile", "lead", "document", "report"], required: true },
  leadId: { type: String },
  relatedTo: { type: String },
  uploadedAt: { type: Date, default: () => new Date(Date.now() + 5.5 * 60 * 60 * 1000) },
  expiresAt: Date,
});

module.exports = mongoose.model("FileUpload", fileUploadSchema);
