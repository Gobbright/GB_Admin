const router = require("express").Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const CrmLeadFile = require("../models/CrmLeadFile");
const { readAuthToken } = require("../utils/authToken");

// Ensure uploads/crm-leads directory exists
const uploadsDir = path.join(__dirname, "../uploads/crm-leads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => {
      callback(null, uploadsDir);
    },
    filename: (_req, file, callback) => {
      const timestamp = Date.now();
      const ext = path.extname(file.originalname);
      const name = path.basename(file.originalname, ext);
      callback(null, `${name}-${timestamp}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const validTypes = [
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "text/csv",
    ];
    const validExtensions = /\.(xlsx|xls|csv)$/i;

    const isValidType = validTypes.includes(file.mimetype) || validExtensions.test(file.originalname);
    callback(isValidType ? null : new Error("Only Excel and CSV files allowed"), isValidType);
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

// GET /api/crm-data/leads - Get all uploaded files
router.get("/", async (req, res) => {
  try {
    const actor = authenticate(req, res);
    if (!actor) return;

    const files = await CrmLeadFile.find()
      .sort({ uploadedAt: -1 })
      .lean();

    res.json({
      success: true,
      files: files || [],
    });
  } catch (e) {
    console.error("[CRM Leads] Error fetching files:", e);
    res.status(500).json({
      success: false,
      message: "Failed to fetch files",
      error: e.message,
    });
  }
});

// POST /api/crm-data/leads/upload - Upload new file
router.post("/upload", upload.single("file"), async (req, res) => {
  try {
    const actor = authenticate(req, res);
    if (!actor) return;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file provided",
      });
    }

    const { filename, size, mimetype, originalname } = req.file;
    const fileUrl = `/crm-leads/${filename}`;

    const fileRecord = new CrmLeadFile({
      fileName: originalname,
      fileType: mimetype.includes("csv") ? "csv" : "excel",
      fileSize: size,
      filePath: filename,
      fileUrl,
      uploadedBy: actor.employeeId || actor.userId,
      uploadedAt: new Date(),
    });

    await fileRecord.save();

    res.json({
      success: true,
      message: "File uploaded successfully",
      file: fileRecord,
    });
  } catch (e) {
    console.error("[CRM Leads] Upload error:", e);

    // Delete uploaded file if DB save failed
    if (req.file) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkErr) {
        console.error("[CRM Leads] Failed to delete file:", unlinkErr);
      }
    }

    res.status(500).json({
      success: false,
      message: "Failed to upload file",
      error: e.message,
    });
  }
});

// GET /api/crm-data/leads/download/:id - Download file
router.get("/download/:id", async (req, res) => {
  try {
    const actor = authenticate(req, res);
    if (!actor) return;

    const fileRecord = await CrmLeadFile.findById(req.params.id);
    if (!fileRecord) {
      return res.status(404).json({
        success: false,
        message: "File not found",
      });
    }

    const filePath = path.join(uploadsDir, fileRecord.filePath);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: "File not found on disk",
      });
    }

    res.download(filePath, fileRecord.fileName);
  } catch (e) {
    console.error("[CRM Leads] Download error:", e);
    res.status(500).json({
      success: false,
      message: "Failed to download file",
      error: e.message,
    });
  }
});

// DELETE /api/crm-data/leads/:id - Delete file
router.delete("/:id", async (req, res) => {
  try {
    const actor = authenticate(req, res);
    if (!actor) return;

    const fileRecord = await CrmLeadFile.findById(req.params.id);
    if (!fileRecord) {
      return res.status(404).json({
        success: false,
        message: "File not found",
      });
    }

    // Delete file from disk
    const filePath = path.join(uploadsDir, fileRecord.filePath);
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (unlinkErr) {
        console.error("[CRM Leads] Failed to delete file from disk:", unlinkErr);
      }
    }

    // Delete from database
    await CrmLeadFile.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "File deleted successfully",
    });
  } catch (e) {
    console.error("[CRM Leads] Delete error:", e);
    res.status(500).json({
      success: false,
      message: "Failed to delete file",
      error: e.message,
    });
  }
});

module.exports = router;
