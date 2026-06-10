const mongoose = require("mongoose");

const crmImportBatchSchema = new mongoose.Schema(
  {
    fileName: { type: String, required: true, trim: true },
    sheetName: { type: String, default: "", trim: true },
    columns: { type: [String], default: [] },
    rowCount: { type: Number, default: 0 },
    uploadedBy: { type: String, required: true, trim: true, uppercase: true, index: true },
    status: { type: String, enum: ["imported", "sent_to_sales"], default: "imported", index: true },
    sentTo: { type: String, default: "", trim: true, uppercase: true, index: true },
    sentAt: { type: Date },
  },
  { timestamps: true },
);

module.exports = mongoose.model("CrmImportBatch", crmImportBatchSchema);
