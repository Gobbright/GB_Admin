const mongoose = require("mongoose");

const crmDataRowSchema = new mongoose.Schema(
  {
    batchId: { type: mongoose.Schema.Types.ObjectId, ref: "CrmImportBatch", required: true, index: true },
    rowNumber: { type: Number, required: true },
    values: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

crmDataRowSchema.index({ batchId: 1, rowNumber: 1 }, { unique: true });

module.exports = mongoose.model("CrmDataRow", crmDataRowSchema);
