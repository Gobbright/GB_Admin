const crypto = require("crypto");
const mongoose = require("mongoose");

const BUCKET_NAME = "gobrightFiles";

function bucket() {
  if (!mongoose.connection.db) throw new Error("MongoDB is not connected.");
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: BUCKET_NAME });
}

function objectId(value) {
  return value instanceof mongoose.Types.ObjectId ? value : new mongoose.Types.ObjectId(value);
}

async function storeBuffer({ buffer, filename, contentType, metadata = {} }) {
  const checksum = crypto.createHash("sha256").update(buffer).digest("hex");
  const uploadStream = bucket().openUploadStream(filename, {
    contentType,
    metadata: { ...metadata, checksum },
  });
  await new Promise((resolve, reject) => {
    uploadStream.once("error", reject);
    uploadStream.once("finish", resolve);
    uploadStream.end(buffer);
  });
  return { id: uploadStream.id, checksum };
}

async function deleteFile(id) {
  if (!id) return;
  try {
    await bucket().delete(objectId(id));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

async function streamFile({ id, res, filename, contentType, fileSize, download = false }) {
  const fileId = objectId(id);
  const range = res.req.headers.range;
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Content-Type", contentType || "application/octet-stream");
  res.setHeader(
    "Content-Disposition",
    `${download ? "attachment" : "inline"}; filename="${String(filename || "file").replace(/"/g, "")}"`,
  );

  if (range && Number.isFinite(fileSize) && fileSize > 0) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match) return res.status(416).end();
    const start = match[1] ? Number(match[1]) : 0;
    const end = match[2] ? Math.min(Number(match[2]), fileSize - 1) : fileSize - 1;
    if (start > end || start >= fileSize) return res.status(416).end();
    res.status(206);
    res.setHeader("Content-Range", `bytes ${start}-${end}/${fileSize}`);
    res.setHeader("Content-Length", end - start + 1);
    const stream = bucket().openDownloadStream(fileId, { start, end: end + 1 });
    stream.on("error", () => {
      if (!res.headersSent) res.status(404).json({ success: false, message: "File binary not found." });
      else res.destroy();
    });
    return stream.pipe(res);
  }

  if (Number.isFinite(fileSize)) res.setHeader("Content-Length", fileSize);
  const stream = bucket().openDownloadStream(fileId);
  stream.on("error", () => {
    if (!res.headersSent) res.status(404).json({ success: false, message: "File binary not found." });
    else res.destroy();
  });
  return stream.pipe(res);
}

module.exports = {
  BUCKET_NAME,
  deleteFile,
  storeBuffer,
  streamFile,
};
