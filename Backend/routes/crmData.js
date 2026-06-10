const router = require("express").Router();
const multer = require("multer");
const ExcelJS = require("exceljs");
const CrmImportBatch = require("../models/CrmImportBatch");
const CrmDataRow = require("../models/CrmDataRow");
const { readAuthToken } = require("../utils/authToken");

const CRM_HEAD_ID = "CRM001";
const SALES_HEAD_ID = "SALES001";
const MAX_ROWS = 5000;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const valid = /\.xlsx$/i.test(file.originalname);
    callback(valid ? null : new Error("Upload an .xlsx Excel file."), valid);
  },
});

function actorId(actor = {}) {
  return String(actor.employeeId || actor.userId || "").trim().toUpperCase();
}

function isFullViewer(actor = {}) {
  return actor.role === "super_admin"
    || (actor.role === "admin" && ["admin", "hr", "administrative"].includes(actor.adminType || ""));
}

function authenticate(req, res) {
  const actor = readAuthToken(req);
  if (!actor) {
    res.status(401).json({ success: false, message: "Please sign in again." });
    return null;
  }
  return actor;
}

function canViewBatch(actor, batch) {
  const id = actorId(actor);
  return isFullViewer(actor)
    || id === batch.uploadedBy
    || (id === SALES_HEAD_ID && batch.status === "sent_to_sales" && batch.sentTo === SALES_HEAD_ID);
}

function cleanHeader(value, index, used) {
  const base = (String(value || "").trim() || `Column ${index + 1}`).replace(/[.$]/g, "_");
  let name = base;
  let count = 2;
  while (used.has(name)) {
    name = `${base} ${count}`;
    count += 1;
  }
  used.add(name);
  return name;
}

router.get("/batches", async (req, res) => {
  try {
    const actor = authenticate(req, res);
    if (!actor) return;
    const id = actorId(actor);
    const filter = isFullViewer(actor)
      ? {}
      : id === CRM_HEAD_ID
        ? { uploadedBy: CRM_HEAD_ID }
        : id === SALES_HEAD_ID
          ? { status: "sent_to_sales", sentTo: SALES_HEAD_ID }
          : null;
    if (!filter) return res.status(403).json({ success: false, message: "CRM data access denied." });
    const batches = await CrmImportBatch.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    return res.json({ success: true, batches });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/batches/:id/rows", async (req, res) => {
  try {
    const actor = authenticate(req, res);
    if (!actor) return;
    const batch = await CrmImportBatch.findById(req.params.id).lean();
    if (!batch) return res.status(404).json({ success: false, message: "Import batch not found." });
    if (!canViewBatch(actor, batch)) {
      return res.status(403).json({ success: false, message: "CRM data access denied." });
    }
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(500, Math.max(25, Number(req.query.limit) || 100));
    const rows = await CrmDataRow.find({ batchId: batch._id })
      .sort({ rowNumber: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    return res.json({
      success: true,
      batch,
      rows,
      pagination: { page, limit, total: batch.rowCount, pages: Math.ceil(batch.rowCount / limit) },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.post("/upload", upload.single("file"), async (req, res) => {
  let batch;
  try {
    const actor = authenticate(req, res);
    if (!actor) return;
    if (actorId(actor) !== CRM_HEAD_ID) {
      return res.status(403).json({ success: false, message: "Only CRM Head can upload CRM Excel data." });
    }
    if (!req.file) return res.status(400).json({ success: false, message: "Select an Excel or CSV file." });

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);
    const worksheet = workbook.worksheets[0];
    if (!worksheet || worksheet.rowCount < 2) {
      return res.status(400).json({ success: false, message: "The file must contain a header and at least one data row." });
    }

    const used = new Set();
    const columnCount = worksheet.columnCount;
    const columns = Array.from(
      { length: columnCount },
      (_, index) => cleanHeader(worksheet.getRow(1).getCell(index + 1).text, index, used),
    );
    const dataRows = Array.from(
      { length: Math.max(0, worksheet.rowCount - 1) },
      (_, index) => Array.from(
        { length: columnCount },
        (_unused, columnIndex) => worksheet.getRow(index + 2).getCell(columnIndex + 1).text,
      ),
    )
      .filter((row) => row.some((value) => String(value || "").trim()))
      .slice(0, MAX_ROWS);
    if (!dataRows.length) {
      return res.status(400).json({ success: false, message: "No data rows found." });
    }

    batch = await CrmImportBatch.create({
      fileName: req.file.originalname,
      sheetName: worksheet.name,
      columns,
      rowCount: dataRows.length,
      uploadedBy: CRM_HEAD_ID,
    });
    await CrmDataRow.insertMany(dataRows.map((row, index) => ({
      batchId: batch._id,
      rowNumber: index + 2,
      values: Object.fromEntries(columns.map((column, columnIndex) => [column, row[columnIndex] ?? ""])),
    })));
    return res.status(201).json({ success: true, batch });
  } catch (error) {
    if (batch?._id) {
      await Promise.all([
        CrmDataRow.deleteMany({ batchId: batch._id }),
        CrmImportBatch.findByIdAndDelete(batch._id),
      ]);
    }
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/batches/:id/send-sales", async (req, res) => {
  try {
    const actor = authenticate(req, res);
    if (!actor) return;
    if (actorId(actor) !== CRM_HEAD_ID) {
      return res.status(403).json({ success: false, message: "Only CRM Head can send data to Sales Head." });
    }
    const batch = await CrmImportBatch.findOneAndUpdate(
      { _id: req.params.id, uploadedBy: CRM_HEAD_ID },
      { status: "sent_to_sales", sentTo: SALES_HEAD_ID, sentAt: new Date() },
      { new: true },
    );
    if (!batch) return res.status(404).json({ success: false, message: "Import batch not found." });
    return res.json({ success: true, batch });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.use((error, _req, res, _next) => {
  return res.status(400).json({ success: false, message: error.message });
});

module.exports = router;
