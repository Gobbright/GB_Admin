const mongoose = require("mongoose");
require("dotenv").config();

const Lead = require("./models/Lead");

          const dummyLeads = [
  {
    leadId: "LD001",
    leadName: "Techno Solution India",
    companyName: "Techno Solution India Pvt Ltd",
    contactPerson: "Rajesh Kumar",
    email: "rajesh@technosolution.com",
    phone: "+91-98765-43210",
    address: "456 Tech Park, IT Corridor, Bangalore",
    city: "Bangalore",
    state: "Karnataka",
    businessType: "IT Services",
    areaLocality: "Whitefield",
    leadDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
    status: "qualified",
    workStatus: "ready",
    createdBy: "SALES001",
    requirementDetails: "Website redesign and mobile app development",
    sourceBy: "Referral",
  },
  {
    leadId: "LD002",
    leadName: "Digital Marketing Pro",
    companyName: "Digital Marketing Pro Solutions",
    contactPerson: "Priya Sharma",
    email: "priya@digimarkpro.com",
    phone: "+91-97654-32109",
    address: "789 Marketing Hub, MG Road, Pune",
    city: "Pune",
    state: "Maharashtra",
    businessType: "Digital Marketing",
    areaLocality: "Viman Nagar",
    leadDate: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
    status: "contacted",
    workStatus: "ready",
    createdBy: "SALES001",
    requirementDetails: "Social media management and SEO services",
    sourceBy: "Website",
  },
  {
    leadId: "LD003",
    leadName: "E-Commerce Giants Ltd",
    companyName: "E-Commerce Giants Ltd",
    contactPerson: "Amit Patel",
    email: "amit@ecommgiants.com",
    phone: "+91-96543-21098",
    address: "321 Commerce Plaza, MG Road, Mumbai",
    city: "Mumbai",
    state: "Maharashtra",
    businessType: "E-Commerce",
    areaLocality: "Bandra",
    leadDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    status: "new",
    workStatus: "ready",
    createdBy: "SALES001",
    requirementDetails: "Online store setup and payment gateway integration",
    sourceBy: "LinkedIn",
  },
  {
    leadId: "LD004",
    leadName: "Finance Consultants Inc",
    companyName: "Finance Consultants Inc",
    contactPerson: "Vikram Singh",
    email: "vikram@financeconsult.com",
    phone: "+91-95432-10987",
    address: "654 Financial District, Fort, Mumbai",
    city: "Mumbai",
    state: "Maharashtra",
    businessType: "Financial Services",
    areaLocality: "Fort",
    leadDate: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000),
    status: "negotiation",
    workStatus: "assigned",
    createdBy: "SALES001",
    requirementDetails: "Accounting software customization",
    sourceBy: "Referral",
    assignedTo: "SALES001",
    assignedToName: "Sales Manager",
    assignedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
  },
  {
    leadId: "LD005",
    leadName: "Real Estate Dynamics",
    companyName: "Real Estate Dynamics",
    contactPerson: "Neha Gupta",
    email: "neha@realestedyn.com",
    phone: "+91-94321-09876",
    address: "987 Property Lane, Sector 7, Chandigarh",
    city: "Chandigarh",
    state: "Punjab",
    businessType: "Real Estate",
    areaLocality: "Sector 7",
    leadDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    status: "new",
    workStatus: "ready",
    createdBy: "SALES001",
    requirementDetails: "Property listing website development",
    sourceBy: "Direct Call",
  },
  {
    leadId: "LD006",
    leadName: "Healthcare Plus Clinic",
    companyName: "Healthcare Plus Clinic",
    contactPerson: "Dr. Suresh Menon",
    email: "suresh@healthcareplus.com",
    phone: "+91-93210-98765",
    address: "147 Medical Complex, Kochi",
    city: "Kochi",
    state: "Kerala",
    businessType: "Healthcare",
    areaLocality: "Fort Kochi",
    leadDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    status: "contacted",
    workStatus: "ready",
    createdBy: "SALES001",
    requirementDetails: "Patient management system development",
    sourceBy: "Referral",
  },
  {
    leadId: "LD007",
    leadName: "Fashion Retail Store",
    companyName: "Fashion Retail Store",
    contactPerson: "Anjali Desai",
    email: "anjali@fashionretail.com",
    phone: "+91-92109-87654",
    address: "258 Fashion District, Pune",
    city: "Pune",
    state: "Maharashtra",
    businessType: "Retail",
    areaLocality: "Camp",
    leadDate: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
    status: "qualified",
    workStatus: "ready",
    createdBy: "SALES001",
    requirementDetails: "Inventory management and POS system",
    sourceBy: "Google Search",
  },
  {
    leadId: "LD008",
    leadName: "Manufacturing Industries",
    companyName: "Manufacturing Industries Ltd",
    contactPerson: "Rohit Verma",
    email: "rohit@mfgindustries.com",
    phone: "+91-91098-76543",
    address: "369 Industrial Area, Delhi",
    city: "Delhi",
    state: "Delhi",
    businessType: "Manufacturing",
    areaLocality: "Industrial Area",
    leadDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
    status: "closed",
    workStatus: "completed",
    createdBy: "SALES001",
    requirementDetails: "ERP system implementation",
    sourceBy: "Business Expo",
    assignedTo: "SALES001",
    assignedToName: "Sales Manager",
    assignedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
    completedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
  },
  {
    leadId: "LD009",
    leadName: "Education Institute Global",
    companyName: "Education Institute Global",
    contactPerson: "Prof. Meera Nair",
    email: "meera@eduglobal.com",
    phone: "+91-90987-65432",
    address: "741 Campus Road, Bangalore",
    city: "Bangalore",
    state: "Karnataka",
    businessType: "Education",
    areaLocality: "JP Nagar",
    leadDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
    status: "new",
    workStatus: "ready",
    createdBy: "SALES001",
    requirementDetails: "Learning management system (LMS) development",
    sourceBy: "Education Portal",
  },
  {
    leadId: "LD010",
    leadName: "Hospitality Group India",
    companyName: "Hospitality Group India",
    contactPerson: "Ashish Kapoor",
    email: "ashish@hospindia.com",
    phone: "+91-89876-54321",
    address: "852 Resort Road, Goa",
    city: "Goa",
    state: "Goa",
    businessType: "Hospitality",
    areaLocality: "Baga Beach",
    leadDate: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000),
    status: "negotiation",
    workStatus: "in_process",
    createdBy: "SALES001",
    requirementDetails: "Hotel booking and management system",
    sourceBy: "Direct Contact",
    assignedTo: "SALES001",
    assignedToName: "Sales Manager",
    assignedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
  },
];

async function seedLeads() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✓ MongoDB connected");

    // Check existing leads
    const existingCount = await Lead.countDocuments();
    console.log(`Found ${existingCount} existing leads`);

    // Delete only our dummy leads if they exist
    const toDelete = dummyLeads.map((l) => l.leadId);
    const deleteResult = await Lead.deleteMany({ leadId: { $in: toDelete } });
    console.log(`Deleted ${deleteResult.deletedCount} old dummy leads`);

    // Insert new dummy leads
    const result = await Lead.insertMany(dummyLeads);
    console.log(`✓ Added ${result.length} dummy leads`);

    result.forEach((lead) => {
      console.log(`  - ${lead.leadId}: ${lead.leadName} (${lead.status})`);
    });

    await mongoose.disconnect();
    console.log("✓ Database disconnected");
  } catch (error) {
    console.error("Error seeding leads:", error.message);
    process.exit(1);
  }
}

seedLeads();
