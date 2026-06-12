const router = require("express").Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const CrmLeadFile = require("../models/CrmLeadFile");
const { readAuthToken } = require("../utils/authToken");
const { deleteFile, storeBuffer, streamFile } = require("../utils/gridFsStorage");

const uploadsDir = path.join(__dirname, "../uploads/crm-leads");
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const valid = /\.(xlsx|xls|csv)$/i.test(file.originalname);
    callback(valid ? null : new Error("Only Excel and CSV files are allowed."), valid);
  },
});

function authenticate(req, res) {
  const actor = readAuthToken(req);
  if (!actor) {
    res.status(401).json({ success: false, message: "Please sign in again." });
    return null;
  }
  return actor;
}

async function findFile(identifier) {
  const query = [];
  if (mongoose.isValidObjectId(identifier)) query.push({ _id: identifier }, { gridFsId: identifier });
  return CrmLeadFile.findOne({ $or: query });
}

router.get("/", async (req, res) => {
  try {
    if (!authenticate(req, res)) return;
    const files = await CrmLeadFile.find().sort({ uploadedAt: -1 }).lean();
    return res.json({ success: true, files });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.post("/upload", (req, res) => {
  upload.single("file")(req, res, async (uploadError) => {
    let storedFile = null;
    try {
      if (uploadError) {
        const status = uploadError.code === "LIMIT_FILE_SIZE" ? 413 : 400;
        return res.status(status).json({
          success: false,
          message: uploadError.code === "LIMIT_FILE_SIZE" ? "File size must be 20MB or less." : uploadError.message,
        });
      }
      const actor = authenticate(req, res);
      if (!actor) return;
      if (!req.file) return res.status(400).json({ success: false, message: "No file provided." });

      storedFile = await storeBuffer({
        buffer: req.file.buffer,
        filename: req.file.originalname,
        contentType: req.file.mimetype,
        metadata: {
          category: "crm-leads",
          uploadedBy: actor.employeeId || actor.userId,
        },
      });
      const record = await CrmLeadFile.create({
        fileName: req.file.originalname,
        fileType: /\.csv$/i.test(req.file.originalname) ? "csv" : "excel",
        fileSize: req.file.size,
        mimeType: req.file.mimetype || "application/octet-stream",
        filePath: "",
        fileUrl: `/api/crm-data/leads/download/${storedFile.id}`,
        storageProvider: "gridfs",
        gridFsId: storedFile.id,
        checksum: storedFile.checksum,
        uploadedBy: actor.employeeId || actor.userId,
        uploadedAt: new Date(),
      });
      return res.status(201).json({ success: true, message: "File uploaded successfully.", file: record });
    } catch (error) {
      if (storedFile?.id) await deleteFile(storedFile.id).catch(() => {});
      return res.status(500).json({ success: false, message: error.message });
    }
  });
});

router.get("/download/:id", async (req, res) => {
  try {
    if (!authenticate(req, res)) return;
    const record = await findFile(req.params.id);
    if (!record) return res.status(404).json({ success: false, message: "File not found." });
    if (record.storageProvider === "gridfs" && record.gridFsId) {
      return streamFile({
        id: record.gridFsId,
        res,
        filename: record.fileName,
        contentType: record.mimeType,
        fileSize: record.fileSize,
        download: true,
      });
    }
    const filePath = path.resolve(uploadsDir, record.filePath);
    if (!filePath.startsWith(path.resolve(uploadsDir)) || !fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: "File binary not found." });
    }
    return res.download(filePath, record.fileName);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const actor = authenticate(req, res);
    if (!actor) return;
    const record = await CrmLeadFile.findById(req.params.id);
    if (!record) return res.status(404).json({ success: false, message: "File not found." });
    const actorId = String(actor.employeeId || actor.userId || "").toUpperCase();
    if (actor.role !== "super_admin" && String(record.uploadedBy).toUpperCase() !== actorId) {
      return res.status(403).json({ success: false, message: "You can delete only files uploaded by you." });
    }
    if (record.storageProvider === "gridfs" && record.gridFsId) {
      await deleteFile(record.gridFsId);
    } else if (record.filePath) {
      const filePath = path.resolve(uploadsDir, record.filePath);
      if (filePath.startsWith(`${path.resolve(uploadsDir)}${path.sep}`) && fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    await record.deleteOne();
    return res.json({ success: true, message: "File deleted successfully." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
