const fs = require("fs/promises");
const path = require("path");
const mongoose = require("mongoose");

const DEFAULT_BACKUP_FILE = path.join(__dirname, "..", "backups", "default-db-data.json");

async function exportDatabaseToFile(filePath = DEFAULT_BACKUP_FILE) {
  if (mongoose.connection.readyState !== 1) {
    throw new Error("MongoDB is not connected.");
  }

  const db = mongoose.connection.db;
  const collections = await db.listCollections({}, { nameOnly: true }).toArray();
  const data = {};

  for (const collection of collections) {
    const name = collection.name;
    if (name.startsWith("system.")) continue;
    data[name] = await db.collection(name).find({}).toArray();
  }

  const payload = {
    exportedAt: new Date().toISOString(),
    database: db.databaseName,
    collections: Object.fromEntries(
      Object.entries(data).map(([name, records]) => [name, records.length]),
    ),
    data,
  };

  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(payload, null, 2), "utf8");
  return { filePath, payload };
}

module.exports = {
  DEFAULT_BACKUP_FILE,
  exportDatabaseToFile,
};
