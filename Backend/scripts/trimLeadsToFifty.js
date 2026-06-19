require("dotenv").config();

const fs = require("fs/promises");
const path = require("path");
const mongoose = require("mongoose");
const Lead = require("../models/Lead");

const KEEP_COUNT = 50;

async function main() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing in Backend/.env");
  }

  await mongoose.connect(process.env.MONGODB_URI);

  const totalBefore = await Lead.countDocuments({});
  const keep = await Lead.find({}, { _id: 1 })
    .sort({ createdAt: -1, _id: -1 })
    .limit(KEEP_COUNT)
    .lean();
  const keepIds = keep.map((lead) => lead._id);

  if (totalBefore <= KEEP_COUNT) {
    console.log(JSON.stringify({
      totalBefore,
      kept: totalBefore,
      deleted: 0,
      totalAfter: totalBefore,
      message: "No cleanup needed.",
    }, null, 2));
    return;
  }

  const removeQuery = { _id: { $nin: keepIds } };
  const removing = await Lead.find(removeQuery)
    .sort({ createdAt: -1, _id: -1 })
    .lean();

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupFile = path.join(
    __dirname,
    "..",
    "backups",
    `lead-overlimit-before-delete-${stamp}.json`,
  );

  await fs.mkdir(path.dirname(backupFile), { recursive: true });
  await fs.writeFile(
    backupFile,
    JSON.stringify({
      exportedAt: new Date().toISOString(),
      database: mongoose.connection.db.databaseName,
      totalBefore,
      keepCount: keepIds.length,
      removeCount: removing.length,
      keepRule: "newest 50 by createdAt desc, _id desc",
      data: { leads: removing },
    }, null, 2),
    "utf8",
  );

  const result = await Lead.deleteMany(removeQuery);
  const totalAfter = await Lead.countDocuments({});

  console.log(JSON.stringify({
    totalBefore,
    kept: keepIds.length,
    backupFile,
    plannedRemove: removing.length,
    deleted: result.deletedCount,
    totalAfter,
  }, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {});
  });
