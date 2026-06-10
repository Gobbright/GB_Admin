const router = require("express").Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const FileUpload = require("../models/FileUpload");
const Lead = require("../models/Lead");

const uploadsDir = path.join(__dirname, "../uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const category = req.body.category || "document";
    const categoryDir = path.join(uploadsDir, category);
    if (!fs.existsSync(categoryDir)) fs.mkdirSync(categoryDir, { recursive: true });
    cb(null, categoryDir);
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const originalName = file.originalname.replace(/\s+/g, "_");
    cb(null, `${timestamp}_${originalName}`);
  },
});

const fileFilter = (req, file, cb) => {
  const { category } = req.body;

  if (category === "profile") {
    const allowed = /\.(jpg|jpeg|png|gif)$/i;
    if (!allowed.test(file.originalname)) {
      return cb(new Error("Only image files allowed for profile"));
    }
  } else if (category === "lead" || category === "document") {
    const allowed = /\.(pdf|xlsx|xls|csv|doc|docx|jpg|jpeg|png|gif|webp)$/i;
    if (!allowed.test(file.originalname)) {
      return cb(new Error("Only image, PDF and Excel/Office files allowed"));
    }
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

// Upload file
router.post("/", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "No file provided" });

    const { category, relatedTo, leadId } = req.body;
    const uploadedBy = req.headers["x-user-id"];
    const uploadedByRole = req.headers["x-user-role"];

    if (!uploadedBy) return res.status(401).json({ success: false, message: "User ID required" });

    const fileExtension = path.extname(req.file.originalname).toLowerCase();
    let fileType = "document";
    if (/\.(jpg|jpeg|png|gif)$/i.test(fileExtension)) fileType = "image";
    else if (/\.pdf$/i.test(fileExtension)) fileType = "pdf";
    else if (/\.(xlsx|xls|csv)$/i.test(fileExtension)) fileType = "excel";

    const fileRecord = await FileUpload.create({
      uploadedBy,
      uploadedByRole,
      fileName: req.file.originalname,
      fileType,
      fileSize: req.file.size,
      filePath: req.file.path,
      fileUrl: `/api/uploads/download/${req.file.filename}`,
      category,
      relatedTo,
      leadId,
    });

    if (leadId && category === "lead") {
      await Lead.findByIdAndUpdate(leadId, { $push: { files: fileRecord._id } });
    }

    res.json({ success: true, file: fileRecord });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Download file
router.get("/download/:filename", async (req, res) => {
  try {
    const { filename } = req.params;
    const findFile = (dir) => {
      const files = fs.readdirSync(dir);
      for (const file of files) {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);
        if (stat.isDirectory()) {
          const found = findFile(filePath);
          if (found) return found;
        } else if (file === filename) {
          return filePath;
        }
      }
      return null;
    };

    const filePath = findFile(uploadsDir);
    if (!filePath) return res.status(404).json({ success: false, message: "File not found" });
    res.download(filePath);
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Get file by ID
router.get("/:id", async (req, res) => {
  try {
    const file = await FileUpload.findById(req.params.id);
    if (!file) return res.status(404).json({ success: false, message: "File not found" });
    res.json({ success: true, file });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// List files by category
router.get("/category/:category", async (req, res) => {
  try {
    const { category } = req.params;
    const files = await FileUpload.find({ category }).sort({ uploadedAt: -1 });
    res.json({ success: true, files });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Delete file
router.delete("/:id", async (req, res) => {
  try {
    const file = await FileUpload.findByIdAndDelete(req.params.id);
    if (!file) return res.status(404).json({ success: false, message: "File not found" });

    if (fs.existsSync(file.filePath)) {
      fs.unlinkSync(file.filePath);
    }

    res.json({ success: true, message: "File deleted" });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

module.exports = router;
