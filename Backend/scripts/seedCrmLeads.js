require("dotenv").config();

const mongoose = require("mongoose");
const Lead = require("../models/Lead");

const now = Date.now();
const crmLeads = [
  ["CRM-DIGITAL-001", "Digital Lead One", "Digital Campaign Client", "Arun", "9876502001", "Chennai", "digital"],
  ["CRM-WEBSITE-001", "Website Lead One", "Website Enquiry Client", "Bala", "9876502002", "Coimbatore", "website"],
  ["CRM-GOOGLE-001", "Google Ads Lead One", "Google Ads Client", "Chitra", "9876502003", "Madurai", "google_ads"],
  ["CRM-EMPLOYEE-001", "Other Employee Lead One", "Referral Client", "Devi", "9876502004", "Trichy", "other_employee"],
  ["CRM-ADD-MORE-001", "Add More Lead One", "Extra Lead Client", "Ezhil", "9876502005", "Salem", "add_more"],
];

async function seedCrmLeads() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) throw new Error("MONGODB_URI or MONGO_URI is required");
  await mongoose.connect(uri);

  for (const [leadId, leadName, companyName, contactPerson, phone, city, leadCategory] of crmLeads) {
    await Lead.updateOne(
      { leadId },
      {
        $set: {
          leadName,
          companyName,
          contactPerson,
          phone,
          city,
          leadCategory,
          requirementDetails: `${leadName} requirement`,
          status: "new",
          workStatus: "ready",
          sourceBy: "CRM",
          importSource: "CRM seed",
          createdBy: "CRM001",
          updatedAt: new Date(now),
        },
        $setOnInsert: {
          leadId,
          createdAt: new Date(now),
        },
      },
      { upsert: true },
    );
  }

  const count = await Lead.countDocuments({ leadId: /^CRM-/ });
  console.log(JSON.stringify({ success: true, crmLeadCount: count }));
  await mongoose.disconnect();
}

seedCrmLeads().catch(async (error) => {
  console.error(error.message);
  try {
    await mongoose.disconnect();
  } catch {}
  process.exit(1);
});
