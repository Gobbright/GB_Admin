const mongoose = require("mongoose");

const userFolderSchema = new mongoose.Schema(
  {
    userFolderId: { type: String, required: true, unique: true },
    employeeId: { type: String, required: true, unique: true, index: true },
    employeeName: { type: String, required: true },
    role: { type: String, enum: ["senior", "junior"], required: true },
    level: { type: Number, enum: [1, 2, 3, 4, 5], required: true },
    folderPath: { type: String, required: true },
    documents: [
      {
        docId: String,
        docName: String,
        docType: String,
        uploadDate: Date,
        status: { type: String, enum: ["active", "archived"], default: "active" },
      },
    ],
    rateState: { type: String, enum: ["draft", "submitted", "approved", "rejected"], default: "draft" },
    createdState: { type: String, enum: ["create", "state", "created"], default: "create" },
    createdBy: { type: String, required: true },
    approvedBy: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("UserFolder", userFolderSchema);
