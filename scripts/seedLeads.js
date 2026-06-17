const mongoose = require("mongoose");
require("dotenv").config();

const Lead = require("../Backend/models/Lead");

const BUSINESS_TYPES = [
  "Website Design",
  "Digital Marketing",
  "E-commerce",
  "Mobile App",
  "SEO",
  "Content Marketing",
  "Graphic Design",
  "Video Production",
  "Branding",
  "Social Media",
];

const CITIES = [
  "Tiruchirappalli",
  "Chennai",
  "Bangalore",
  "Hyderabad",
  "Delhi",
  "Mumbai",
  "Pune",
  "Kolkata",
  "Ahmedabad",
  "Jaipur",
];

const SOURCES = ["Digital", "Self", "Referral"];

const STATUSES = [
  "meeting_scheduled",
  "followup_pending",
  "proposal_sent",
  "negotiation",
  "converted",
  "lost",
];

const SALES_EMPLOYEES = ["GB2026001", "GB2026002"];

function generateLeadData(index) {
  const status = STATUSES[Math.floor(Math.random() * STATUSES.length)];
  const businessType =
    BUSINESS_TYPES[Math.floor(Math.random() * BUSINESS_TYPES.length)];
  const city = CITIES[Math.floor(Math.random() * CITIES.length)];
  const source = SOURCES[Math.floor(Math.random() * SOURCES.length)];
  const isAssigned = Math.random() > 0.3; // 70% assigned
  const assignedTo = isAssigned
    ? SALES_EMPLOYEES[Math.floor(Math.random() * SALES_EMPLOYEES.length)]
    : null;

  const companies = [
    "ABC Technologies",
    "XYZ Solutions",
    "Digital First Ltd",
    "Cloud Innovations",
    "Data Systems Inc",
    "Web Design Studio",
    "Marketing Pro",
    "E-commerce Plus",
    "Mobile First",
    "AI Ventures",
  ];

  const companyName =
    companies[Math.floor(Math.random() * companies.length)] +
    " - " +
    (index + 1);

  return {
    leadName: `Lead ${String(index + 1).padStart(4, "0")}`,
    companyName,
    phone: `${9800000000 + index}`,
    contactPerson: `Contact ${index + 1}`,
    businessType,
    city,
    areaLocality: `Area ${Math.floor(Math.random() * 100) + 1}`,
    address: `Address ${index + 1}, ${city}`,
    requirementDetails: `Requirements for ${companyName} - ${businessType} services needed`,
    status,
    sourceBy: source,
    createdBy: "GB2026001",
    assignedTo: assignedTo || undefined,
    assignedToName: assignedTo === "GB2026001" ? "Thanga Durai" : assignedTo === "GB2026002" ? "Vignesh" : undefined,
    nextMeetingDate: new Date(Date.now() + Math.random() * 30 * 24 * 60 * 60 * 1000),
    followUpStage: Math.floor(Math.random() * 3) + 1,
    lastFollowUpNote: `Follow-up note ${index + 1}`,
    meetingNotes: `Initial discussion for ${businessType}`,
    leadDate: new Date(Date.now() - Math.random() * 60 * 24 * 60 * 60 * 1000),
    createdAt: new Date(Date.now() - Math.random() * 60 * 24 * 60 * 60 * 1000),
    updatedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
  };
}

async function seedLeads(count = 100) {
  try {
    const mongoUri =
      process.env.MONGO_URI ||
      "mongodb+srv://gbadmin:gbadmin123@cluster0.mongodb.net/gbbright?retryWrites=true&w=majority";

    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log("✓ Connected to MongoDB");

    // Generate leads
    const leads = Array.from({ length: count }, (_, i) => generateLeadData(i));

    // Insert leads
    const result = await Lead.insertMany(leads);

    console.log(`✓ Successfully inserted ${result.length} leads`);

    // Log statistics
    const stats = await Lead.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    console.log("\nLead Statistics:");
    console.log("================");
    stats.forEach((stat) => {
      console.log(`${stat._id}: ${stat.count}`);
    });

    const totalAssigned = await Lead.countDocuments({ assignedTo: { $exists: true, $ne: null } });
    const totalUnassigned = await Lead.countDocuments({
      $or: [{ assignedTo: { $exists: false } }, { assignedTo: null }],
    });

    console.log("\nAssignment Statistics:");
    console.log("====================");
    console.log(`Total Assigned: ${totalAssigned}`);
    console.log(`Total Unassigned: ${totalUnassigned}`);
    console.log(`Total Leads: ${totalAssigned + totalUnassigned}`);

    process.exit(0);
  } catch (error) {
    console.error("Error seeding leads:", error.message);
    process.exit(1);
  }
}

async function deleteOldLeads(daysOld = 60) {
  try {
    const mongoUri =
      process.env.MONGO_URI ||
      "mongodb+srv://gbadmin:gbadmin123@cluster0.mongodb.net/gbbright?retryWrites=true&w=majority";

    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log("✓ Connected to MongoDB");

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await Lead.deleteMany({ createdAt: { $lt: cutoffDate } });

    console.log(`✓ Deleted ${result.deletedCount} leads older than ${daysOld} days`);

    const total = await Lead.countDocuments();
    console.log(`✓ Total leads remaining: ${total}`);

    process.exit(0);
  } catch (error) {
    console.error("Error deleting old leads:", error.message);
    process.exit(1);
  }
}

// CLI argument handling
const command = process.argv[2];
const arg = process.argv[3];

if (command === "seed") {
  const count = parseInt(arg, 10) || 100;
  console.log(`\n📊 Seeding ${count} test leads...`);
  seedLeads(count);
} else if (command === "delete-old") {
  const days = parseInt(arg, 10) || 60;
  console.log(`\n🗑️  Deleting leads older than ${days} days...`);
  deleteOldLeads(days);
} else {
  console.log(`
Usage:
  npm run seed:leads [count]           - Add test leads (default: 100)
  npm run delete:old-leads [days]      - Delete leads older than days (default: 60)

Examples:
  npm run seed:leads 100               - Add 100 test leads
  npm run seed:leads 200               - Add 200 test leads
  npm run delete:old-leads 30          - Delete leads older than 30 days
  npm run delete:old-leads 60          - Delete leads older than 60 days
  `);
  process.exit(0);
}
