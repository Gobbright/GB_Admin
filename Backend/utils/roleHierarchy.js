const level1Users = [
  {
    userId: "GB-SA-001",
    name: "Chairman / Super Admin",
    roleTitle: "Chairman",
    department: "Management",
    category: 1,
    accessLevel: 1,
    access: ["All Modules", "All Reports", "User Management", "Company Settings", "Finance & Payroll", "Approval Authority"],
    componentFolder: "Level1/Chairman",
  },
  {
    userId: "GB-MD-001",
    name: "Managing Director",
    roleTitle: "Managing Director",
    department: "Management",
    category: 2,
    accessLevel: 2,
    access: ["All Modules", "All Reports", "User Management", "Company Settings", "Finance & Payroll", "Approval Authority"],
    componentFolder: "Level1/ManagingDirector",
  },
  {
    userId: "GB-ED-001",
    name: "Executive Director",
    roleTitle: "Executive Director",
    department: "Management",
    category: 2,
    accessLevel: 2,
    access: ["All Modules", "All Reports", "User Management", "Company Settings", "Finance & Payroll", "Approval Authority"],
    componentFolder: "Level1/ExecutiveDirector",
  },
];

const level2Users = [
  { userId: "SALES001", name: "Head of Sales", roleTitle: "Head of Sales", department: "Sales Team", category: 3, accessLevel: 3, componentFolder: "Level2/HeadOfSales" },
  { userId: "CRE001", name: "Creative Head", roleTitle: "Creative Head", department: "Creative Team", category: 3, accessLevel: 3, componentFolder: "Level2/CreativeHead" },
  { userId: "IT001", name: "IT Head", roleTitle: "IT Head", department: "IT Team", category: 3, accessLevel: 3, componentFolder: "Level2/ITHead" },
  { userId: "DM001", name: "Digital Marketing Head", roleTitle: "Digital Marketing Head", department: "Digital Marketing Team", category: 3, accessLevel: 3, componentFolder: "Level2/DigitalMarketingHead" },
  { userId: "CRM001", name: "CRM Head", roleTitle: "CRM Head", department: "CRM Team", category: 3, accessLevel: 3, componentFolder: "Level2/CRMHead" },
  { userId: "HR001", name: "HR", roleTitle: "HR", department: "HR", category: 2, accessLevel: 2, componentFolder: "Level2/HR" },
  { userId: "ADMIN-AKILA", name: "Administration", roleTitle: "Administration", department: "Administration", category: 2, accessLevel: 2, componentFolder: "Level2/Administration" },
].map((user) => ({
  ...user,
  access: ["Department Employees", "Attendance", "Leave Management", "Work Assignment", "Reports", "Team Performance"],
}));

const level3Users = [
  { userId: "GB2026001", name: "Thanga Durai", roleTitle: "Business Development Executive", department: "Sales Team", componentFolder: "Level3/ThangaDurai" },
  { userId: "GB2026002", name: "Vignesh", roleTitle: "Web Developer", department: "IT Team", componentFolder: "Level3/Vignesh" },
  { userId: "GB2026003", name: "Praveen", roleTitle: "Content Creator", department: "Creative Team", componentFolder: "Level3/Praveen" },
  { userId: "GB2026004", name: "Bala Ganesan", roleTitle: "Video Editor", department: "Creative Team", componentFolder: "Level3/BalaGanesan" },
  { userId: "GB2026005", name: "Fradrick", roleTitle: "Graphic Designer", department: "Creative Team", componentFolder: "Level3/Fradrick" },
  { userId: "GB2026006", name: "Anbarasan", roleTitle: "IT Technician", department: "IT Team", componentFolder: "Level3/Anbarasan" },
  { userId: "GB2026007", name: "Social Media Marketer", roleTitle: "Social Media Marketer", department: "Digital Marketing Team", componentFolder: "Level3/DemoDMEmployee" },
  { userId: "GB2026008", name: "CRM Employee", roleTitle: "CRM Employee", department: "CRM Team", componentFolder: "Level3/CRMEmployee" },
  { userId: "GB2026009", name: "Senior Login User", roleTitle: "Senior Employee", department: "Operations", componentFolder: "Level3/SeniorLoginUser" },
  { userId: "GB2026010", name: "Junior Login User", roleTitle: "Junior Employee", department: "Operations", componentFolder: "Level3/JuniorLoginUser" },
  { userId: "GB2026011", name: "Cinematographer", roleTitle: "Cinematographer", department: "Creative Team", componentFolder: "Level3/Cinematographer" },
  { userId: "GB2026012", name: "SEO Executive", roleTitle: "SEO Executive", department: "Digital Marketing Team", componentFolder: "Level3/SEOExecutive" },
  { userId: "GB2026013", name: "Performance Marketer", roleTitle: "Performance Marketer", department: "Digital Marketing Team", componentFolder: "Level3/PerformanceMarketer" },
].map((user) => ({
  ...user,
  category: 4,
  accessLevel: 4,
  access: ["My Profile", "My Attendance", "My Leave", "Assigned Work", "Submit Reports", "Documents & Announcements"],
}));

const topManagementCredentials = {
  "GB-SA-001": {
    passwordEnv: "OWNER_PASSWORD",
    defaultPassword: "GBOwner@2025",
    nameEnv: "OWNER_NAME",
    defaultName: "Chairman / Super Admin",
    position: "Chairman",
  },
  "GB-MD-001": {
    passwordEnv: "MD_PASSWORD",
    defaultPassword: "MD@2026",
    nameEnv: "MD_NAME",
    defaultName: "Managing Director",
    position: "Managing Director",
  },
  "GB-ED-001": {
    passwordEnv: "ED_PASSWORD",
    defaultPassword: "ED@2026",
    nameEnv: "ED_NAME",
    defaultName: "Executive Director",
    position: "Executive Director",
  },
};

function allHierarchyUsers() {
  return [...level1Users, ...level2Users, ...level3Users];
}

module.exports = {
  level1Users,
  level2Users,
  level3Users,
  topManagementCredentials,
  allHierarchyUsers,
};
