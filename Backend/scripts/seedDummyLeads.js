require("dotenv").config();
const mongoose = require("mongoose");
const Lead = require("../models/Lead");

const dummyLeads = [
  ["DUMMY-LEAD-001", "Arun Textiles", "Arun Kumar", "arun.textiles@example.com", "9876501001", "Chennai", "Textile bulk order enquiry", 45000],
  ["DUMMY-LEAD-002", "Bright Foods", "Meena Raj", "meena@brightfoods.example", "9876501002", "Coimbatore", "Website and digital marketing", 65000],
  ["DUMMY-LEAD-003", "Classic Mobiles", "Suresh Babu", "suresh@classicmobiles.example", "9876501003", "Madurai", "Lead generation campaign", 38000],
  ["DUMMY-LEAD-004", "Delta Builders", "Karthik S", "karthik@deltabuilders.example", "9876501004", "Trichy", "CRM setup requirement", 120000],
  ["DUMMY-LEAD-005", "Elite Academy", "Priya N", "priya@eliteacademy.example", "9876501005", "Salem", "Admission campaign", 52000],
  ["DUMMY-LEAD-006", "Fresh Mart", "Ramesh P", "ramesh@freshmart.example", "9876501006", "Erode", "Store branding and ads", 30000],
  ["DUMMY-LEAD-007", "Green Solar", "Vikram R", "vikram@greensolar.example", "9876501007", "Tirunelveli", "B2B lead follow-up", 85000],
  ["DUMMY-LEAD-008", "Happy Homes", "Lavanya K", "lavanya@happyhomes.example", "9876501008", "Vellore", "Property leads campaign", 95000],
  ["DUMMY-LEAD-009", "Icon Interiors", "Naveen M", "naveen@iconinteriors.example", "9876501009", "Thanjavur", "Interior design promotion", 42000],
  ["DUMMY-LEAD-010", "Jupiter Travels", "Divya S", "divya@jupitertravels.example", "9876501010", "Pondicherry", "Travel package campaign", 58000],
];

async function seedDummyLeads() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required.");
  await mongoose.connect(process.env.MONGODB_URI);

  const now = new Date();
  let upserted = 0;
  for (const [leadId, companyName, contactPerson, email, phone, city, requirementDetails, value] of dummyLeads) {
    const result = await Lead.updateOne(
      { leadId },
      {
        $setOnInsert: {
          leadId,
          leadName: companyName,
          companyName,
          contactPerson,
          email,
          phone,
          contactNumber2: "",
          address: `${city}, Tamil Nadu`,
          city,
          state: "Tamil Nadu",
          businessType: "Demo Business",
          areaLocality: city,
          leadDate: now,
          status: "new",
          workStatus: "ready",
          requirementDetails,
          sourceBy: "Dummy Seed",
          value,
          createdBy: "SALES001",
          importSource: "Dummy Seed",
        },
      },
      { upsert: true },
    );
    upserted += result.upsertedCount || 0;
  }

  const total = await Lead.countDocuments({ leadId: /^DUMMY-LEAD-/ });
  console.log(`Dummy leads ready. Inserted now: ${upserted}. Total dummy leads: ${total}.`);
  await mongoose.disconnect();
}

seedDummyLeads().catch(async (error) => {
  console.error("Dummy lead seed failed:", error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
