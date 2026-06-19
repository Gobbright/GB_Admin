const router = require("express").Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const FileUpload = require("../models/FileUpload");
const Lead = require("../models/Lead");
const { readAuthToken } = require("../utils/authToken");
const { deleteFile, storeBuffer, streamFile } = require("../utils/gridFsStorage");

const uploadsDir = path.join(__dirname, "../uploads");
const MAX_FILE_SIZE = 100 * 1024 * 1024;

function departmentKey(value = "") {
  const normalized = String(value).trim().toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (normalized.includes("creative")) return "creative";
  if (normalized.includes("digital") && normalized.includes("market")) return "digital-marketing";
  if (normalized === "it" || normalized.includes("information technology") || normalized.includes("it team")) return "it";
  return normalized.replace(/\s+/g, "-");
}

function fileTypeFor(file = {}) {
  const extension = path.extname(file.originalname || "").toLowerCase();
  if (String(file.mimetype || "").startsWith("image/") || /\.(jpg|jpeg|png|gif|webp)$/i.test(extension)) return "image";
  if (extension === ".pdf") return "pdf";
  if (/\.(xlsx|xls|csv)$/i.test(extension)) return "excel";
  if (String(file.mimetype || "").startsWith("video/") || /\.(mp4|webm|mov|m4v)$/i.test(extension)) return "video";
  return "document";
}

function allowedForCategory(category, file) {
  const extension = path.extname(file.originalname || "").toLowerCase();
  if (category === "profile") return /\.(jpg|jpeg|png|gif|webp)$/i.test(extension);
  if (category === "video") return /\.(mp4|webm|mov|m4v)$/i.test(extension);
  if (["lead", "document", "report"].includes(category)) {
    return /\.(pdf|xlsx|xls|csv|doc|docx|jpg|jpeg|png|gif|webp)$/i.test(extension);
  }
  return false;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
});

function actorFor(req, res) {
  const actor = readAuthToken(req);
  if (!actor) {
    res.status(401).json({ success: false, message: "Please sign in again." });
    return null;
  }
  return actor;
}

async function findRecord(identifier) {
  const query = [];
  if (mongoose.isValidObjectId(identifier)) {
    query.push({ _id: identifier }, { gridFsId: identifier });
  }
  const escaped = String(identifier).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  query.push({ filePath: { $regex: `${escaped}$` } });
  return FileUpload.findOne({ $or: query });
}

router.post("/", (req, res) => {
  upload.single("file")(req, res, async (uploadError) => {
    let storedFile = null;
    try {
      if (uploadError) {
        const status = uploadError.code === "LIMIT_FILE_SIZE" ? 413 : 400;
        const message = uploadError.code === "LIMIT_FILE_SIZE"
          ? "File size must be 100MB or less."
          : uploadError.message;
        return res.status(status).json({ success: false, message });
      }
      if (!req.file) return res.status(400).json({ success: false, message: "No file provided." });

      const actor = actorFor(req, res);
      if (!actor) return;
      const category = req.body.category || (fileTypeFor(req.file) === "video" ? "video" : "document");
      if (!allowedForCategory(category, req.file)) {
        return res.status(400).json({ success: false, message: `File type is not allowed for ${category}.` });
      }
      if (category === "video" && actor.role !== "super_admin" && departmentKey(actor.department) !== "creative") {
        return res.status(403).json({ success: false, message: "Only Creative team and Super Admin can upload videos." });
      }

      const uploadedBy = String(actor.employeeId || actor.userId || "").toUpperCase();
      storedFile = await storeBuffer({
        buffer: req.file.buffer,
        filename: req.file.originalname,
        contentType: req.file.mimetype,
        metadata: {
          category,
          uploadedBy,
          departmentKey: departmentKey(actor.department),
        },
      });

      const fileRecord = await FileUpload.create({
        uploadedBy,
        uploadedByRole: actor.role,
        fileName: req.file.originalname,
        fileType: fileTypeFor(req.file),
        mimeType: req.file.mimetype || "application/octet-stream",
        fileSize: req.file.size,
        filePath: "",
        fileUrl: `/api/uploads/view/${storedFile.id}`,
        storageProvider: "gridfs",
        gridFsId: storedFile.id,
        checksum: storedFile.checksum,
        category,
        department: actor.department || "",
        departmentKey: departmentKey(actor.department),
        relatedTo: req.body.relatedTo,
        leadId: req.body.leadId,
      });

      if (req.body.leadId && category === "lead") {
        await Lead.findByIdAndUpdate(req.body.leadId, { $addToSet: { files: fileRecord._id } });
      }
      return res.status(201).json({ success: true, file: fileRecord });
    } catch (error) {
      if (storedFile?.id) await deleteFile(storedFile.id).catch(() => {});
      return res.status(500).json({ success: false, message: error.message });
    }
  });
});

router.get("/download/:identifier", async (req, res) => {
  try {
    const file = await findRecord(req.params.identifier);
    if (!file) return res.status(404).json({ success: false, message: "File not found." });
    if (file.storageProvider === "gridfs" && file.gridFsId) {
      return streamFile({
        id: file.gridFsId,
        res,
        filename: file.fileName,
        contentType: file.mimeType,
        fileSize: file.fileSize,
        download: true,
      });
    }
    const resolvedPath = path.resolve(file.filePath);
    if (!resolvedPath.startsWith(path.resolve(uploadsDir)) || !fs.existsSync(resolvedPath)) {
      return res.status(404).json({ success: false, message: "File binary not found." });
    }
    return res.download(resolvedPath, file.fileName);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/view/:identifier", async (req, res) => {
  try {
    const file = await findRecord(req.params.identifier);
    if (!file) return res.status(404).json({ success: false, message: "File not found." });
    if (file.storageProvider === "gridfs" && file.gridFsId) {
      return streamFile({
        id: file.gridFsId,
        res,
        filename: file.fileName,
        contentType: file.mimeType,
        fileSize: file.fileSize,
      });
    }
    const resolvedPath = path.resolve(file.filePath);
    if (!resolvedPath.startsWith(path.resolve(uploadsDir)) || !fs.existsSync(resolvedPath)) {
      return res.status(404).json({ success: false, message: "File binary not found." });
    }
    return res.sendFile(resolvedPath);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/category/:category", async (req, res) => {
  try {
    const actor = actorFor(req, res);
    if (!actor) return;
    const { category } = req.params;
    if (category === "video" && actor.role !== "super_admin" && departmentKey(actor.department) !== "creative") {
      return res.status(403).json({ success: false, message: "Only Creative team and Super Admin can view videos." });
    }
    const filter = { category };
    if (category === "video" && actor.role !== "super_admin") {
      filter.$or = [
        { departmentKey: departmentKey(actor.department) },
        { departmentKey: "" },
        { departmentKey: { $exists: false } },
      ];
    }
    const files = await FileUpload.find(filter).sort({ uploadedAt: -1 });
    return res.json({ success: true, files });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const actor = actorFor(req, res);
    if (!actor) return;
    const file = await FileUpload.findById(req.params.id);
    if (!file) return res.status(404).json({ success: false, message: "File not found." });
    return res.json({ success: true, file });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const actor = actorFor(req, res);
    if (!actor) return;
    const file = await FileUpload.findById(req.params.id);
    if (!file) return res.status(404).json({ success: false, message: "File not found." });
    const actorId = String(actor.employeeId || actor.userId || "").toUpperCase();
    if (actor.role !== "super_admin" && String(file.uploadedBy).toUpperCase() !== actorId) {
      return res.status(403).json({ success: false, message: "You can delete only files uploaded by you." });
    }

    if (file.storageProvider === "gridfs" && file.gridFsId) {
      await deleteFile(file.gridFsId);
    } else if (file.filePath) {
      const resolvedPath = path.resolve(file.filePath);
      if (resolvedPath.startsWith(`${path.resolve(uploadsDir)}${path.sep}`) && fs.existsSync(resolvedPath)) {
        fs.unlinkSync(resolvedPath);
      }
    }
    if (file.leadId) await Lead.findByIdAndUpdate(file.leadId, { $pull: { files: file._id } });
    await file.deleteOne();
    return res.json({ success: true, message: "File deleted." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * POST /api/uploads/profile-photo
 * Upload profile photo for employee profile
 */
router.post("/profile-photo", (req, res) => {
  upload.single("file")(req, res, async (uploadError) => {
    try {
      if (uploadError) {
        const status = uploadError.code === "LIMIT_FILE_SIZE" ? 413 : 400;
        const message = uploadError.code === "LIMIT_FILE_SIZE"
          ? "File size must be 2MB or less."
          : uploadError.message;
        return res.status(status).json({ success: false, message });
      }

      if (!req.file) {
        return res.status(400).json({ success: false, message: "No file provided." });
      }

      const actor = actorFor(req, res);
      if (!actor) return;

      // Validate file type
      if (!allowedForCategory("profile", req.file)) {
        return res.status(400).json({
          success: false,
          message: "Only JPG and PNG files are allowed for profile photos.",
        });
      }

      // Validate file size (2MB max for profile photos)
      if (req.file.size > 2 * 1024 * 1024) {
        return res.status(413).json({
          success: false,
          message: "File size must be 2MB or less.",
        });
      }

      // Store file and create record
      const gridFsId = await storeBuffer(req.file.buffer, {
        filename: req.file.originalname,
        contentType: req.file.mimetype,
        metadata: {
          uploadedBy: actor.employeeId || actor.userId,
          uploadedAt: new Date(),
          category: "profile",
          type: "profile-photo",
        },
      });

      const filePath = `profile-photos/${actor.employeeId || actor.userId}/${req.file.originalname}`;

      const fileRecord = new FileUpload({
        filePath,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        fileSize: req.file.size,
        fileType: "image",
        gridFsId,
        uploadedBy: actor.employeeId || actor.userId,
        category: "profile",
        department: departmentKey(actor.department),
      });

      await fileRecord.save();

      // Update employee profile photo URL
      const Employee = require("../models/Employee");
      const photoUrl = `/api/uploads/${fileRecord._id}`;

      await Employee.findOneAndUpdate(
        { employeeId: actor.employeeId || actor.userId },
        { profilePhotoUrl: photoUrl },
        { new: true }
      );

      return res.status(200).json({
        success: true,
        message: "Profile photo uploaded successfully.",
        url: photoUrl,
        fileId: fileRecord._id,
      });
    } catch (error) {
      console.error("Profile photo upload error:", error);
      return res.status(500).json({
        success: false,
        message: error.message || "Failed to upload profile photo.",
      });
    }
  });
});

module.exports = router;
