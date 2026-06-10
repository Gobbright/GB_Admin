require("dotenv").config();
const mongoose = require("mongoose");
const { exportDatabaseToFile } = require("../utils/databaseBackup");

async function main() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing in Backend/.env");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const { filePath, payload } = await exportDatabaseToFile();
  await mongoose.disconnect();

  console.log(`Database exported: ${filePath}`);
  console.log(`Collections: ${Object.keys(payload.collections).length}`);
  console.log(`Records: ${Object.values(payload.collections).reduce((sum, count) => sum + count, 0)}`);
}

main().catch(async (error) => {
  console.error(error.message);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore disconnect errors during failed export
  }
  process.exit(1);
});
