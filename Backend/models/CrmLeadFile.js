const mongoose = require("mongoose");

const CrmLeadFileSchema = new mongoose.Schema(
  {
    fileName: {
      type: String,
      required: true,
      trim: true,
    },
    fileType: {
      type: String,
      enum: ["excel", "csv"],
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
    },
    mimeType: {
      type: String,
      default: "application/octet-stream",
    },
    filePath: {
      type: String,
      default: "",
    },
    fileUrl: {
      type: String,
      required: true,
    },
    storageProvider: {
      type: String,
      enum: ["gridfs", "disk"],
      default: "gridfs",
      index: true,
    },
    gridFsId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      index: true,
    },
    checksum: {
      type: String,
      default: "",
      trim: true,
    },
    uploadedBy: {
      type: String,
      required: true,
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CrmLeadFile", CrmLeadFileSchema);
