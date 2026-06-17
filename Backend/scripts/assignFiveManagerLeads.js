require("dotenv").config();
const mongoose = require("mongoose");
const Lead = require("../models/Lead");

const ASSIGNEES = [
  { id: "GB2026001", name: "Thanga Durai" },
  { id: "GB2026002", name: "Vignesh" },
];

async function run() {
  await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.MONGODB_DB_NAME });
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const results = [];
  const usedIds = [];

  for (const person of ASSIGNEES) {
    const leads = await Lead.find({
      _id: { $nin: usedIds },
      status: { $nin: ["closed", "lost"] },
    })
      .sort({ updatedAt: -1 })
      .limit(5);
    const ids = leads.map((lead) => lead._id);
    usedIds.push(...ids);

    await Lead.updateMany(
      { _id: { $in: ids } },
      {
        $set: {
          assignedTo: person.id,
          assignedToName: person.name,
          assignedBy: "SALES001",
          assignedByName: "Head of Sales",
          workStatus: "assigned",
          assignedAt: now,
          updatedAt: now,
        },
      },
    );

    const assignedToday = await Lead.countDocuments({
      assignedTo: person.id,
      assignedBy: "SALES001",
      workStatus: "assigned",
      assignedAt: { $gte: start, $lt: end },
    });
    const totalManagerAssigned = await Lead.countDocuments({
      assignedTo: person.id,
      assignedBy: "SALES001",
      workStatus: "assigned",
    });

    results.push({
      employee: person.id,
      name: person.name,
      updated: ids.length,
      assignedToday,
      totalManagerAssigned,
    });
  }

  console.log(JSON.stringify(results, null, 2));
  await mongoose.disconnect();
}

run().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
