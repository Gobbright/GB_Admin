const mongoose = require("mongoose");
require("dotenv").config();

const Lead = require("./models/Lead");

const dummyLeads = [
  { leadId: "LEAD001", leadName: "Rajesh Kumar", companyName: "Tech Solutions Ltd", contactPerson: "Rajesh Kumar", email: "rajesh@techsol.com", phone: "9876543210", value: 50000, status: "new", workStatus: "assigned", assignedTo: "GB2026001", assignedToName: "Thanga Durai", createdBy: "SALES001" },
  { leadId: "LEAD002", leadName: "Priya Sharma", companyName: "Digital Innovations", contactPerson: "Priya Sharma", email: "priya@diginno.com", phone: "9876543211", value: 75000, status: "contacted", workStatus: "in_process", assignedTo: "GB2026001", assignedToName: "Thanga Durai", createdBy: "SALES001" },
  { leadId: "LEAD003", leadName: "Amit Patel", companyName: "Enterprise Systems", contactPerson: "Amit Patel", email: "amit@entsys.com", phone: "9876543212", value: 100000, status: "qualified", workStatus: "pending", assignedTo: "GB2026002", assignedToName: "Vignesh", createdBy: "SALES001" },
  { leadId: "LEAD004", leadName: "Neha Singh", companyName: "Cloud Services Inc", contactPerson: "Neha Singh", email: "neha@cloudsvcs.com", phone: "9876543213", value: 120000, status: "new", workStatus: "assigned", assignedTo: "GB2026001", assignedToName: "Thanga Durai", createdBy: "SALES001" },
  { leadId: "LEAD005", leadName: "Vikram Desai", companyName: "Data Analytics Pro", contactPerson: "Vikram Desai", email: "vikram@dataanalyticsph.com", phone: "9876543214", value: 85000, status: "contacted", workStatus: "in_process", assignedTo: "GB2026002", assignedToName: "Vignesh", createdBy: "SALES001" },
  { leadId: "LEAD006", leadName: "Anjali Reddy", companyName: "Mobile Apps Dev", contactPerson: "Anjali Reddy", email: "anjali@mobappsdev.com", phone: "9876543215", value: 95000, status: "qualified", workStatus: "pending", assignedTo: "GB2026001", assignedToName: "Thanga Durai", createdBy: "SALES001" },
  { leadId: "LEAD007", leadName: "Rohan Gupta", companyName: "Business Solutions", contactPerson: "Rohan Gupta", email: "rohan@busissol.com", phone: "9876543216", value: 60000, status: "new", workStatus: "assigned", assignedTo: "GB2026002", assignedToName: "Vignesh", createdBy: "SALES001" },
  { leadId: "LEAD008", leadName: "Divya Nair", companyName: "IT Consulting Hub", contactPerson: "Divya Nair", email: "divya@itconshub.com", phone: "9876543217", value: 110000, status: "negotiation", workStatus: "in_process", assignedTo: "GB2026001", assignedToName: "Thanga Durai", createdBy: "SALES001" },
  { leadId: "LEAD009", leadName: "Suresh Verma", companyName: "Software Factory", contactPerson: "Suresh Verma", email: "suresh@softfactory.com", phone: "9876543218", value: 130000, status: "qualified", workStatus: "completed", assignedTo: "GB2026002", assignedToName: "Vignesh", createdBy: "SALES001" },
  { leadId: "LEAD010", leadName: "Meera Iyer", companyName: "Web Development Co", contactPerson: "Meera Iyer", email: "meera@webdevco.com", phone: "9876543219", value: 70000, status: "contacted", workStatus: "pending", assignedTo: "GB2026001", assignedToName: "Thanga Durai", createdBy: "SALES001" },
  { leadId: "LEAD011", leadName: "Arjun Singh", companyName: "ERP Solutions", contactPerson: "Arjun Singh", email: "arjun@erpsolutions.com", phone: "9876543220", value: 150000, status: "new", workStatus: "assigned", assignedTo: "GB2026001", assignedToName: "Thanga Durai", createdBy: "SALES001" },
  { leadId: "LEAD012", leadName: "Ritika Kapoor", companyName: "UI/UX Studio", contactPerson: "Ritika Kapoor", email: "ritika@uiuxstudio.com", phone: "9876543221", value: 55000, status: "new", workStatus: "assigned", assignedTo: "GB2026002", assignedToName: "Vignesh", createdBy: "SALES001" },
  { leadId: "LEAD013", leadName: "Nikhil Sharma", companyName: "Cloud Infrastructure", contactPerson: "Nikhil Sharma", email: "nikhil@cloudinfrast.com", phone: "9876543222", value: 140000, status: "qualified", workStatus: "in_process", assignedTo: "GB2026001", assignedToName: "Thanga Durai", createdBy: "SALES001" },
  { leadId: "LEAD014", leadName: "Pooja Saxena", companyName: "Digital Marketing", contactPerson: "Pooja Saxena", email: "pooja@digmarkt.com", phone: "9876543223", value: 45000, status: "contacted", workStatus: "pending", assignedTo: "GB2026002", assignedToName: "Vignesh", createdBy: "SALES001" },
  { leadId: "LEAD015", leadName: "Varun Khanna", companyName: "Cybersecurity Plus", contactPerson: "Varun Khanna", email: "varun@cybersecplus.com", phone: "9876543224", value: 125000, status: "negotiation", workStatus: "completed", assignedTo: "GB2026001", assignedToName: "Thanga Durai", createdBy: "SALES001" },
  { leadId: "LEAD016", leadName: "Swati Verma", companyName: "AI Solutions Ltd", contactPerson: "Swati Verma", email: "swati@aisolutions.com", phone: "9876543225", value: 160000, status: "new", workStatus: "assigned", assignedTo: "GB2026002", assignedToName: "Vignesh", createdBy: "SALES001" },
  { leadId: "LEAD017", leadName: "Karan Mittal", companyName: "IoT Innovations", contactPerson: "Karan Mittal", email: "karan@iotinnovations.com", phone: "9876543226", value: 115000, status: "contacted", workStatus: "in_process", assignedTo: "GB2026001", assignedToName: "Thanga Durai", createdBy: "SALES001" },
  { leadId: "LEAD018", leadName: "Aisha Khan", companyName: "Blockchain Tech", contactPerson: "Aisha Khan", email: "aisha@blockchaintech.com", phone: "9876543227", value: 170000, status: "qualified", workStatus: "pending", assignedTo: "GB2026002", assignedToName: "Vignesh", createdBy: "SALES001" },
  { leadId: "LEAD019", leadName: "Deepak Raj", companyName: "Machine Learning Co", contactPerson: "Deepak Raj", email: "deepak@mlco.com", phone: "9876543228", value: 145000, status: "new", workStatus: "completed", assignedTo: "GB2026001", assignedToName: "Thanga Durai", createdBy: "SALES001" },
  { leadId: "LEAD020", leadName: "Sophia Chen", companyName: "Data Science Hub", contactPerson: "Sophia Chen", email: "sophia@datascihub.com", phone: "9876543229", value: 105000, status: "contacted", workStatus: "assigned", assignedTo: "GB2026002", assignedToName: "Vignesh", createdBy: "SALES001" },
];

async function seedLeads() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB");

    await Lead.deleteMany({});
    console.log("Cleared existing leads");

    const created = await Lead.insertMany(dummyLeads);
    console.log(`Created ${created.length} dummy leads with work status data`);

    await mongoose.connection.close();
    console.log("Closed connection");
  } catch (error) {
    console.error("Error:", error.message);
    process.exit(1);
  }
}

seedLeads();
