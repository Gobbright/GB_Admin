const router = require("express").Router();
const multer = require("multer");
const ExcelJS = require("exceljs");
const PDFDocument = require("pdfkit");
const Lead = require("../models/Lead");
const FileUpload = require("../models/FileUpload");
const Report = require("../models/Report");
const SalesNotification = require("../models/SalesNotification");
const SalesTarget = require("../models/SalesTarget");
const UserAccount = require("../models/UserAccount");
const Sequence = require("../models/Sequence");
const { createNotification, findReportingManager, notifyRole } = require("../utils/notifications");
const { sendLeadAssignedEmail, sendLeadStatusUpdateEmail, sendSalesDailyReportEmail } = require("../utils/emailService");
const {
  getLeadVisibilityFilter,
  canViewLead,
  canUpdateLead,
  canReassignLead,
  canSetNextMeetingDate,
  getLeadsDueForFollowUp,
} = require("../utils/leadAccessControl");

function verifiedEmailRecipients(account = {}) {
  return [...new Set([
    account.emailVerified ? account.email : "",
    account.personalEmailVerified ? account.personalEmail : "",
    account.officeEmailVerified ? account.officeEmail : "",
  ].map((email) => String(email || "").trim().toLowerCase()).filter(Boolean))];
}

async function superAdminEmailRecipients() {
  const accounts = await UserAccount.find({ role: "super_admin", status: "active" })
    .select("name email emailVerified personalEmail personalEmailVerified officeEmail officeEmailVerified")
    .lean();
  const verified = accounts.flatMap(verifiedEmailRecipients);
  const envEmail = String(process.env.OWNER_EMAIL || process.env.SUPER_ADMIN_EMAIL || "").trim().toLowerCase();
  return {
    name: accounts[0]?.name || process.env.OWNER_NAME || "Super Admin",
    recipients: [...new Set([...verified, envEmail].filter(Boolean))],
  };
}

function todayKey() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

function leadStatusSummary(leads = []) {
  return leads.reduce((summary, lead) => {
    const key = String(lead.workStatus || "ready").toLowerCase();
    summary.total += 1;
    summary[key] = (summary[key] || 0) + 1;
    return summary;
  }, { total: 0, ready: 0, assigned: 0, in_process: 0, follow_up: 0, pending: 0, report: 0, completed: 0 });
}

function salesDailyReportContent({ employeeName, employeeId, summary, changedLead }) {
  return [
    `Sales Executive: ${employeeName || employeeId}`,
    `Employee ID: ${employeeId}`,
    `Date: ${todayKey()}`,
    "",
    "Lead Status Summary:",
    `Total: ${summary.total || 0}`,
    `Ready: ${summary.ready || 0}`,
    `Assigned: ${summary.assigned || 0}`,
    `In Progress: ${summary.in_process || 0}`,
    `Follow-up: ${summary.follow_up || 0}`,
    `Pending: ${summary.pending || 0}`,
    `Report: ${summary.report || 0}`,
    `Completed: ${summary.completed || 0}`,
    "",
    "Last Updated Lead:",
    `Lead: ${changedLead.leadName || changedLead.companyName || "-"}`,
    `Status: ${changedLead.workStatus || changedLead.status || "-"}`,
    `Notes: ${changedLead.lastFollowUpNote || changedLead.meetingNotes || "-"}`,
  ].join("\n");
}

async function saveAndSendSalesDailyReport({ lead, actor, actorName }) {
  const employeeId = String(lead.assignedTo || actor || "").trim().toUpperCase();
  if (!employeeId) return;
  const [assignedLeads, manager, employee] = await Promise.all([
    Lead.find({ assignedTo: employeeId }).select("leadName companyName status workStatus lastFollowUpNote meetingNotes").lean(),
    findReportingManager(employeeId).then((managerId) => managerId || "SALES001").then((managerId) => managerId
      ? UserAccount.findOne({ $or: [{ employeeId: managerId }, { userId: managerId }], status: "active" }).lean()
      : null),
    UserAccount.findOne({ $or: [{ employeeId }, { userId: employeeId }] }).select("name").lean(),
  ]);
  const summary = leadStatusSummary(assignedLeads);
  const employeeName = actorName || employee?.name || lead.assignedToName || employeeId;
  const period = todayKey();
  const content = salesDailyReportContent({ employeeName, employeeId, summary, changedLead: lead });
  await Report.findOneAndUpdate(
    { employeeId, type: "sales_daily", period },
    {
      $set: {
        employeeId,
        employeeName,
        type: "sales_daily",
        period,
        title: `Sales Daily Report - ${employeeName}`,
        content,
        status: "submitted",
        reviewedBy: manager?.employeeId || manager?.userId || "",
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  const recipients = verifiedEmailRecipients(manager);
  if (recipients.length) {
    await sendSalesDailyReportEmail({
      to: recipients,
      managerName: manager?.name || "Manager",
      employeeName,
      employeeId,
      reportDate: period,
      summary,
      changedLead: lead,
      content,
    }).catch(() => null);
  }
}

const MAX_IMPORT_ROWS = 5000;
const SALES_EMPLOYEES = {
  GB2026001: "Thanga Durai",
  GB2026002: "Vignesh",
};
const CRM_CATEGORIES = ["digital", "website", "google_ads", "other_employee", "add_more", "general"];
const LEAD_STATUS_OPTIONS = ["meeting_scheduled", "followup_pending", "proposal_sent", "negotiation", "converted", "lost"];
const LEAD_STATUS_MESSAGE = "Lead status must be Meeting Scheduled, Follow-up Pending, Proposal Sent, Negotiation, Converted, or Lost.";
const IMPORT_LEAD_STATUS_OPTIONS = ["meeting_scheduled", "followup_pending", "proposal_sent", "negotiation", "converted", "lost"];
const IMPORT_LEAD_STATUS_MESSAGE = "Import lead status must be one of: Meeting Scheduled, Follow-up Pending, Proposal Sent, Negotiation, Converted, or Lost.";
const IMPORT_TEMPLATE_COLUMNS = [
  ["S.No", "1"],
  ["Date", new Date().toISOString().slice(0, 10)],
  ["Company Name", "ABC Company"],
  ["Client Person 1", "Ramesh"],
  ["Client Person 2", ""],
  ["Contact Number 1", "9876543210"],
  ["Contact Number 2", ""],
  ["Business Type", "Retail"],
  ["City", "Tiruchirappalli"],
  ["Area", "Thillai Nagar"],
  ["Address / Google Map Live Location", "https://www.google.com/maps?q=10.7905,78.7047"],
  ["Requirement", "Website and digital marketing"],
  ["Meeting Notes", "Initial discussion completed"],
  ["Next Meeting Date", "2026-06-15"],
  ["Lead Status", "meeting_scheduled"],
  ["Reason", ""],
  ["Source By", "Self"],
  ["Mail 1", "client@example.com"],
  ["Mail 2", ""],
  ["Photo 1", ""],
  ["Photo 2", ""],
];
const MANAGER_IMPORT_TEMPLATE_COLUMNS = [
  ...IMPORT_TEMPLATE_COLUMNS.slice(0, 2),
  ["Sales Executive", "Thanga Durai"],
  ...IMPORT_TEMPLATE_COLUMNS.slice(2),
];
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const valid = /\.xlsx$/i.test(file.originalname);
    callback(valid ? null : new Error("Please upload an .xlsx Excel file."), valid);
  },
});

async function reserveLeadIds(count, session) {
  if (!count) return [];
  const sequence = await Sequence.findOneAndUpdate(
    { key: "lead" },
    { $inc: { value: count } },
    { upsert: true, new: true, setDefaultsOnInsert: true, session },
  );
  const firstValue = sequence.value - count + 1;
  return Array.from(
    { length: count },
    (_, index) => `LEAD${String(firstValue + index).padStart(6, "0")}`,
  );
}

async function generateLeadId(session) {
  return (await reserveLeadIds(1, session))[0];
}

function getCreatedBy(req) {
  return String(req.headers["x-user-id"] || req.body?.createdBy || "").trim().toUpperCase();
}

function getActorRole(req) {
  return String(req.headers["x-user-role"] || "").trim().toLowerCase();
}

function requireSuperAdminExport(req, res) {
  if (getActorRole(req) === "super_admin") return false;
  res.status(403).json({ success: false, message: "Only Chairman / Super Admin can export leads." });
  return true;
}

async function salesAssignees() {
  const accounts = await UserAccount.find({
    role: "employee",
    status: "active",
    $or: [
      { department: /sales/i },
      { team: /sales/i },
      { position: /sales/i },
    ],
  }).select("employeeId userId name email emailVerified personalEmail personalEmailVerified officeEmail officeEmailVerified department team position").sort({ name: 1 }).lean();
  const rows = accounts.map((account) => ({
    id: String(account.employeeId || account.userId || "").toUpperCase(),
    name: account.name || account.employeeId || account.userId,
    department: account.department || "",
    team: account.team || "",
    position: account.position || "",
    email: account.email || "",
    emailVerified: Boolean(account.emailVerified),
    personalEmail: account.personalEmail || "",
    personalEmailVerified: Boolean(account.personalEmailVerified),
    officeEmail: account.officeEmail || "",
    officeEmailVerified: Boolean(account.officeEmailVerified),
  })).filter((account) => account.id);
  if (rows.length) return rows;
  return Object.entries(SALES_EMPLOYEES).map(([id, name]) => ({ id, name, email: "" }));
}

async function resolveSalesAssignee(value, name = "") {
  const requested = String(value || "").trim().toUpperCase();
  const requestedName = String(name || value || "").trim().toLowerCase();
  const assignees = await salesAssignees();
  return assignees.find((account) => account.id === requested)
    || assignees.find((account) => account.name.toLowerCase() === requestedName)
    || null;
}

async function attachCreatorNames(leads) {
  const creatorIds = [...new Set(
    leads.map((lead) => String(lead.createdBy || "").trim().toUpperCase()).filter(Boolean),
  )];
  if (!creatorIds.length) return leads;

  const accounts = await UserAccount.find({
    $or: [
      { employeeId: { $in: creatorIds } },
      { userId: { $in: creatorIds } },
    ],
  }).select("employeeId userId name").lean();
  const namesById = new Map();
  accounts.forEach((account) => {
    if (account.employeeId) namesById.set(String(account.employeeId).toUpperCase(), account.name);
    if (account.userId) namesById.set(String(account.userId).toUpperCase(), account.name);
  });

  return leads.map((lead) => ({
    ...lead,
    createdByName: namesById.get(String(lead.createdBy || "").toUpperCase()) || lead.createdBy || "Unknown",
  }));
}

function buildLeadWorkbook(leads) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Leads");
  worksheet.columns = [
    { header: "S.No", key: "sno", width: 8 },
    { header: "Date", key: "leadDate", width: 12 },
    { header: "Sales Executive", key: "assignedToName", width: 20 },
    { header: "Client Name", key: "leadName", width: 24 },
    { header: "Contact Person", key: "contactPerson", width: 20 },
    { header: "Additional Contact", key: "additionalContactName", width: 20 },
    { header: "Additional Number", key: "additionalContactNumber", width: 18 },
    { header: "Contact Number", key: "phone", width: 16 },
    { header: "Business Type", key: "businessType", width: 18 },
    { header: "Business Name", key: "companyName", width: 24 },
    { header: "City", key: "city", width: 14 },
    { header: "Address", key: "address", width: 30 },
    { header: "Requirement", key: "requirementDetails", width: 32 },
    { header: "Meeting Date", key: "nextMeetingDate", width: 14 },
    { header: "Meeting Notes", key: "meetingNotes", width: 28 },
    { header: "Next Meeting Date", key: "nextMeetingDate", width: 14 },
    { header: "Next Meeting Notes", key: "lastFollowUpNote", width: 28 },
    { header: "Lead Status", key: "status", width: 14 },
    { header: "Source By", key: "sourceBy", width: 16 },
    { header: "Mail", key: "email", width: 24 },
    { header: "Google Map", key: "googleMapUrl", width: 32 },
    { header: "Photo", key: "profilePhoto", width: 18 },
  ];

  leads.forEach((lead, index) => worksheet.addRow({
    sno: index + 1,
    leadDate: lead.leadDate ? String(lead.leadDate).slice(0, 10) : "",
    assignedToName: lead.assignedToName || SALES_EMPLOYEES[lead.assignedTo] || lead.assignedTo || "",
    leadName: lead.leadName || "",
    contactPerson: lead.contactPerson || "",
    additionalContactName: lead.additionalContactName || "",
    additionalContactNumber: lead.additionalContactNumber || "",
    phone: lead.phone || "",
    businessType: lead.businessType || "",
    companyName: lead.companyName || "",
    city: lead.city || "",
    address: lead.address || "",
    requirementDetails: lead.requirementDetails || "",
    nextMeetingDate: lead.nextMeetingDate ? String(lead.nextMeetingDate).slice(0, 10) : "",
    meetingNotes: lead.meetingNotes || "",
    lastFollowUpNote: lead.lastFollowUpNote || "",
    status: lead.status || "",
    sourceBy: lead.sourceBy || "",
    email: lead.email || "",
    googleMapUrl: lead.googleMapUrl || "",
    profilePhoto: lead.profilePhoto || "",
  }));

  const headerRow = worksheet.getRow(1);
  headerRow.height = 26;
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE32028" } };
  headerRow.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  headerRow.eachCell((cell) => {
    cell.border = {
      top: { style: "thin", color: { argb: "FFB91C1C" } },
      left: { style: "thin", color: { argb: "FFB91C1C" } },
      bottom: { style: "thin", color: { argb: "FFB91C1C" } },
      right: { style: "thin", color: { argb: "FFB91C1C" } },
    };
  });

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    row.height = 24;
    row.eachCell((cell) => {
      cell.alignment = { vertical: "middle", wrapText: true };
      cell.border = {
        top: { style: "thin", color: { argb: "FFE5E7EB" } },
        left: { style: "thin", color: { argb: "FFE5E7EB" } },
        bottom: { style: "thin", color: { argb: "FFE5E7EB" } },
        right: { style: "thin", color: { argb: "FFE5E7EB" } },
      };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: rowNumber % 2 === 0 ? "FFFFF7ED" : "FFFFFFFF" },
      };
    });
    const statusCell = row.getCell("R");
    const status = String(statusCell.value || "").toLowerCase();
    const colors = status === "closed"
      ? { fill: "FFD1FAE5", font: "FF047857" }
      : status === "lost"
        ? { fill: "FFFEE2E2", font: "FFB91C1C" }
        : status === "qualified" || status === "negotiation"
          ? { fill: "FFFEF3C7", font: "FFB45309" }
          : { fill: "FFDBEAFE", font: "FF1D4ED8" };
    statusCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: colors.fill } };
    statusCell.font = { bold: true, color: { argb: colors.font } };
    statusCell.alignment = { vertical: "middle", horizontal: "center" };
  });

  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: worksheet.columnCount },
  };
  worksheet.views = [{ state: "frozen", ySplit: 1 }];
  worksheet.pageSetup = { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
  worksheet.properties.defaultRowHeight = 22;
  return workbook;
}

async function sendLeadWorkbook(res, leads, filename = "sales-leads.xlsx") {
  const workbook = buildLeadWorkbook(leads);
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename="${filename.replace(/[^a-zA-Z0-9._-]/g, "-")}"`);
  await workbook.xlsx.write(res);
  res.end();
}

async function refreshCompletedTargetsForLead(lead) {
  const employeeId = String(lead.assignedTo || "").toUpperCase();
  if (!employeeId) return;
  const completedDate = new Date(lead.completedAt || lead.updatedAt || Date.now());
  if (Number.isNaN(completedDate.getTime())) return;
  const dateKey = completedDate.toISOString().slice(0, 10);
  const targets = await SalesTarget.find({
    employeeId,
    targetType: "Converted",
    fromDate: { $lte: dateKey },
    toDate: { $gte: dateKey },
  });
  await Promise.all(targets.map(async (target) => {
    const from = new Date(target.fromDate);
    const to = new Date(target.toDate);
    to.setHours(23, 59, 59, 999);
    const count = await Lead.countDocuments({
      assignedTo: employeeId,
      workStatus: "completed",
      completedAt: { $gte: from, $lte: to },
    });
    target.achievedAmount = count;
    target.status = count >= Number(target.targetValue || 0)
      ? count > Number(target.targetValue || 0) ? "exceeded" : "completed"
      : count > 0 ? "in_progress" : "pending";
    await target.save();
  }));
}

function isLeadManager(req) {
  const actor = getCreatedBy(req).toUpperCase();
  const role = getActorRole(req);
  return actor === "SALES001" || role === "super_admin";
}

async function notifyLeadOutcome({ lead, actor, action, note }) {
  const employeeId = String(lead.assignedTo || actor || "").toUpperCase();
  const managerId = await findReportingManager(employeeId) || "SALES001";
  const clientName = lead.leadName || "Lead";
  const baseNotification = {
    senderId: actor,
    clientName,
    areaLocality: lead.areaLocality || lead.city || "",
    visitId: String(lead._id),
    link: "/manager/workspace/work/assigned-work",
  };

  if (action === "converted") {
    const message = `${clientName} marked Converted.${note ? ` Next move: ${note}` : ""}`;
    await Promise.all([
      managerId ? createNotification({
        ...baseNotification,
        recipientId: managerId,
        recipientRole: "admin",
        type: "work_completed",
        title: "Converted submitted",
        message,
      }).catch(() => null) : null,
      createNotification({
        ...baseNotification,
        recipientRole: "super_admin",
        type: "work_completed",
        title: "Converted submitted",
        message,
        link: "/super-admin/workspace/work",
      }).catch(() => null),
    ]);
  }

  if (action === "lost") {
    const message = `${clientName} marked Lost. Response: ${note || lead.meetingNotes || lead.lastFollowUpNote || "-"}`;
    await Promise.all([
      managerId ? createNotification({
      ...baseNotification,
      recipientId: managerId,
      recipientRole: "admin",
      type: "general",
      title: "Lost reason submitted",
        message,
      }).catch(() => null) : null,
      createNotification({
        ...baseNotification,
        recipientRole: "super_admin",
        type: "general",
        title: "Lost reason submitted",
        message,
        link: "/super-admin/workspace/work",
      }).catch(() => null),
    ]);
  }
}

function normalizeStatus(value) {
  const status = String(value || "").trim().toLowerCase();
  if (status.startsWith("follow_up_") || status.startsWith("followup_") || status === "follow_up" || status === "followup") {
    return "followup_pending";
  }
  const aliases = {
    "meeting scheduled": "meeting_scheduled",
    "follow-up pending": "followup_pending",
    "followup pending": "followup_pending",
    "proposal sent": "proposal_sent",
    "quotation sent": "proposal_sent",
    "proposal / quotation sent": "proposal_sent",
    negotiation: "negotiation",
    converted: "converted",
    "converted / won": "converted",
    "close won": "converted",
    close_won: "converted",
    won: "converted",
    lost: "lost",
    "not interested": "lost",
    "close lost": "lost",
    close_lost: "lost",
    "future opportunity": "lost",
  };
  const normalized = aliases[status] || status;
  return ["meeting_scheduled", "followup_pending", "proposal_sent", "negotiation", "converted", "lost"].includes(normalized)
    ? normalized
    : "meeting_scheduled";
}

function normalizeLeadAction(value) {
  const action = String(value || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (action.startsWith("follow_up_") || action.startsWith("followup_") || action === "follow_up" || action === "followup") {
    return "followup_pending";
  }
  const aliases = {
    meeting_scheduled: "meeting_scheduled",
    followup_pending: "followup_pending",
    proposal_sent: "proposal_sent",
    negotiation: "negotiation",
    converted: "converted",
    closing: "converted",
    close_won: "converted",
    won: "converted",
    lost: "lost",
    close_lost: "lost",
    not_interested: "lost",
  };
  const normalized = aliases[action] || "";
  return LEAD_STATUS_OPTIONS.includes(normalized) ? normalized : "";
}

function normalizeImportLeadAction(value) {
  const action = String(value || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (action.startsWith("follow_up_") || action.startsWith("followup_") || action === "follow_up" || action === "followup") {
    return "followup_pending";
  }
  const aliases = {
    meeting_scheduled: "meeting_scheduled",
    followup_pending: "followup_pending",
    proposal_sent: "proposal_sent",
    negotiation: "negotiation",
    converted: "converted",
    close_won: "converted",
    won: "converted",
    lost: "lost",
    close_lost: "lost",
    not_interested: "lost",
  };
  const normalized = aliases[action] || "";
  return IMPORT_LEAD_STATUS_OPTIONS.includes(normalized) ? normalized : "";
}

function normalizeWorkStatus(value) {
  const status = String(value || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (status.startsWith("follow_up") || status.startsWith("followup")) {
    return "follow_up";
  }
  const aliases = {
    assign: "assigned",
    assigned: "assigned",
    process: "in_process",
    progress: "in_process",
    processing: "in_process",
    pending: "pending",
    pending_work: "pending",
    complete: "completed",
    completed: "completed",
    closed: "completed",
    close_won: "completed",
    closed_won: "completed",
    report: "report",
    reported: "report",
    lost: "pending",
    close_lost: "pending",
    closed_lost: "pending",
  };
  const normalized = aliases[status] || status;
  return ["ready", "assigned", "in_process", "follow_up", "pending", "report", "completed"].includes(normalized)
    ? normalized
    : undefined;
}

function normalizeFollowUpStage(value) {
  const match = String(value ?? "").match(/(10|[1-9])/);
  return match ? Number(match[0]) : 0;
}

function leadActionStage(action) {
  return action.startsWith("follow_up_") ? normalizeFollowUpStage(action) || 1 : 0;
}

function normalizeOptionalDate(value) {
  if (!value) return undefined;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : value;
  if (typeof value === "number" && value > 0) {
    const excelDate = new Date(Date.UTC(1899, 11, 30) + value * 86400000);
    return Number.isNaN(excelDate.getTime()) ? undefined : excelDate;
  }
  const text = String(value).trim();
  if (!text) return undefined;
  const indianDate = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  const parsed = indianDate
    ? new Date(Date.UTC(Number(indianDate[3]), Number(indianDate[2]) - 1, Number(indianDate[1])))
    : new Date(text);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

function normalizedHeader(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

const IMPORT_FIELDS = {
  sno: ["sno", "s.no", "serialnumber", "rowno"],
  leadDate: ["date", "leaddate", "createddate"],
  assignedToName: ["salesexecutive", "executive", "assignedperson", "salesperson"],
  leadName: ["leadname", "clientname", "companyname", "customername", "name", "client", "company"],
  contactPerson: ["clientperson1", "clientperson", "contactperson", "contactname", "contactname1", "decisionmaker", "person"],
  additionalContactName: ["clientperson2", "contactname2", "additionalcontactname", "secondcontactname", "alternatecontactname"],
  phone: ["phone", "phonenumber", "mobile", "mobilenumber", "contactnumber", "contactnumber1", "contactno"],
  businessType: ["businesstype", "industry", "category"],
  companyName: ["companyname", "businessname", "company", "organization", "organisation"],
  city: ["city", "town", "district"],
  address: ["address", "addressgooglemaplivelocation", "fulladdress", "clientaddress", "streetaddress"],
  requirementDetails: ["requirementdetails", "requirement", "requirements", "notes"],
  nextMeetingDate: ["nextmeetingdate", "meetingdate", "followupdate", "nextfollowup"],
  meetingNotes: ["meetingnotes", "meetingnote", "meetingremarks"],
  lastFollowUpNote: ["nextmeetingnotes", "lastfollowupnote", "followupremarks"],
  status: ["status", "leadstatus"],
  statusReason: ["reason", "statusreason", "closereason"],
  sourceBy: ["sourceby", "source", "leadsource"],
  email: ["email", "mail", "mail1", "email1", "emailid", "mailid", "emailaddress"],
  email2: ["email2", "mail2", "secondmail", "secondemail"],
  googleMapUrl: ["googlemapurl", "addressgooglemaplivelocation", "googlemap", "mapurl", "mapslink", "googlemaplink"],
  profilePhoto: ["photo", "photo1", "profilephoto", "image", "picture"],
  profilePhoto2: ["photo2", "profilephoto2", "image2", "picture2"],
  state: ["state", "province", "region"],
  contactNumber2: ["contactnumber2", "phone2", "alternatephone", "alternatenumber", "mobile2"],
  googleMapUrl2: ["googlemapurl2", "googlemapsurl2", "mapurl2", "mapslink2", "locationurl2"],
  googleMapUrl3: ["googlemapurl3", "googlemapsurl3", "mapurl3", "mapslink3", "locationurl3"],
  googleMapUrl4: ["googlemapurl4", "googlemapsurl4", "mapurl4", "mapslink4", "locationurl4"],
  areaLocality: ["arealocality", "area", "locality", "location"],
  workStatus: ["workstatus", "clientstatus", "assignmentstatus", "processstatus"],
  followUpStage: ["followupstage", "followupnumber", "followup", "follow"],
  value: ["value", "dealvalue", "amount", "estimatedvalue"],
};

function mapWorksheetRow(headers, row, rowNumber) {
  const source = Object.fromEntries(headers.map((header, index) => [header, row.getCell(index + 1).text.trim()]));
  const normalizedSource = Object.fromEntries(
    Object.entries(source).map(([header, value]) => [normalizedHeader(header), value]),
  );
  const mapped = { importRowNumber: rowNumber };

  Object.entries(IMPORT_FIELDS).forEach(([field, aliases]) => {
    const alias = aliases.find((candidate) => normalizedSource[candidate] !== undefined);
    mapped[field] = alias ? normalizedSource[alias] : "";
  });

  mapped.areaLocality = mapped.areaLocality || mapped.city;
  mapped.city = mapped.city || mapped.areaLocality;
  const rawStatus = mapped.status;
  mapped.statusAction = normalizeImportLeadAction(rawStatus);
  mapped.workStatus = normalizeWorkStatus(mapped.workStatus || rawStatus);
  mapped.followUpStage = normalizeFollowUpStage(mapped.followUpStage || rawStatus);
  mapped.status = mapped.statusAction || normalizeStatus(rawStatus);
  mapped.value = mapped.value ? Number(String(mapped.value).replace(/[^\d.-]/g, "")) || 0 : 0;
  return mapped;
}

function normalizeCustomFields(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((field) => ({
      title: String(field?.title || "").trim(),
      value: String(field?.value || "").trim(),
    }))
    .filter((field) => field.title || field.value);
}

function normalizeMeetings(value) {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, 5)
    .map((meeting, index) => ({
      title: String(meeting?.title || `Meeting ${index + 1}`).trim(),
      date: normalizeOptionalDate(meeting?.date),
      notes: String(meeting?.notes || "").trim(),
    }))
    .filter((meeting) => meeting.title || meeting.date || meeting.notes);
}

function normalizeContacts(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((contact) => ({
      contactPersonName: String(contact?.contactPersonName || contact?.name || "").trim(),
      designation: String(contact?.designation || "").trim(),
      mobileNumber: String(contact?.mobileNumber || contact?.phone || "").trim(),
      emailAddress: String(contact?.emailAddress || contact?.email || "").trim(),
    }))
    .filter((contact) => contact.contactPersonName || contact.designation || contact.mobileNumber || contact.emailAddress);
}

function normalizePhotos(value) {
  if (!Array.isArray(value)) return [];
  return value.map((photo) => String(photo || "").trim()).filter(Boolean);
}

function normalizeSystemInfo(value) {
  const info = value && typeof value === "object" ? value : {};
  return {
    createdByName: String(info.createdByName || "").trim(),
    bdeId: String(info.bdeId || "").trim().toUpperCase(),
    bdeName: String(info.bdeName || "").trim(),
    headOfSalesId: String(info.headOfSalesId || "").trim().toUpperCase(),
    headOfSalesName: String(info.headOfSalesName || "").trim(),
    crmExecutiveId: String(info.crmExecutiveId || "").trim().toUpperCase(),
    crmExecutiveName: String(info.crmExecutiveName || "").trim(),
    chairmanId: String(info.chairmanId || "").trim().toUpperCase(),
    chairmanName: String(info.chairmanName || "").trim(),
    createdDateTime: normalizeOptionalDate(info.createdDateTime) || undefined,
  };
}

function leadPayload(body) {
  const workStatus = normalizeWorkStatus(body.workStatus || body.status);
  const leadCategory = String(body.leadCategory || "").trim().toLowerCase();
  const contacts = normalizeContacts(body.contacts);
  const photos = normalizePhotos(body.mediaPhotos);
  const primaryContact = contacts[0] || {};
  const systemInfo = normalizeSystemInfo(body.systemInfo);
  const clientName = String(body.clientName || body.leadName || "").trim();
  const clientNumber = String(body.clientNumber || body.phone || "").trim();
  const companyName = String(body.companyName || body.leadName || "").trim();
  const leadName = String(body.leadName || clientName || companyName).trim();
  const fullAddress = String(body.fullAddress || body.address || "").trim();
  const googleMapLocationLink = String(body.googleMapLocationLink || body.googleMapUrl || "").trim();
  const feedbackNotes = String(body.feedbackNotes || body.meetingNotes || "").trim();
  const followUpNotes = String(body.followUpNotes || body.lastFollowUpNote || body.followUpNote || "").trim();
  return {
    leadName,
    clientName,
    clientNumber,
    companyName,
    contactPerson: String(body.contactPerson || primaryContact.contactPersonName || "").trim(),
    additionalContactName: String(body.additionalContactName || "").trim(),
    additionalContactNumber: String(body.additionalContactNumber || "").trim(),
    contacts,
    email: String(body.email || primaryContact.emailAddress || "").trim(),
    email2: String(body.email2 || "").trim(),
    phone: String(body.phone || clientNumber || primaryContact.mobileNumber || "").trim(),
    contactNumber2: String(body.contactNumber2 || body.phone2 || contacts[1]?.mobileNumber || "").trim(),
    address: fullAddress,
    fullAddress,
    city: String(body.city || "").trim(),
    state: String(body.state || "").trim(),
    googleMapUrl: googleMapLocationLink,
    googleMapLocationLink,
    googleMapUrl2: String(body.googleMapUrl2 || "").trim(),
    googleMapUrl3: String(body.googleMapUrl3 || "").trim(),
    googleMapUrl4: String(body.googleMapUrl4 || "").trim(),
    salesExecutive: String(body.salesExecutive || body.assignedToName || "").trim(),
    assignedToName: String(body.assignedToName || body.salesExecutive || "").trim(),
    businessType: String(body.businessType || "").trim(),
    leadSource: String(body.leadSource || "").trim(),
    leadType: String(body.leadType || "").trim(),
    areaLocality: String(body.areaLocality || "").trim(),
    leadDate: normalizeOptionalDate(body.leadDate || body.date),
    status: normalizeStatus(body.statusAction || body.status || body.workStatus),
    workStatus,
    followUpStage: body.followUpStage === undefined ? normalizeFollowUpStage(body.statusAction || body.status || body.workStatus) || undefined : normalizeFollowUpStage(body.followUpStage),
    nextMeetingDate: normalizeOptionalDate(body.nextMeetingDate),
    requirementDetails: String(body.requirementDetails || "").trim(),
    feedbackNotes,
    estimatedBudget: Number(body.estimatedBudget) || undefined,
    meetingNotes: feedbackNotes,
    sourceBy: String(body.sourceBy || "").trim(),
    leadCategory: CRM_CATEGORIES.includes(leadCategory) ? leadCategory : undefined,
    leadStatusLabel: String(body.leadStatusLabel || "").trim(),
    followUpNotes,
    mediaPhotos: photos,
    systemInfo,
    customFields: normalizeCustomFields(body.customFields),
    meetings: normalizeMeetings(body.meetings),
    value: Number(body.value || body.estimatedBudget) || 0,
    notes: String(body.notes || "").trim(),
    statusReason: String(body.statusReason || "").trim(),
    lastFollowUpNote: followUpNotes,
    profilePhoto: String(body.profilePhoto || photos[0] || "").trim(),
    profilePhoto2: String(body.profilePhoto2 || photos[1] || "").trim(),
    importSource: String(body.importSource || "").trim(),
    importRowNumber: Number(body.importRowNumber) || undefined,
  };
}

function normalizeDuplicateText(value) {
  return String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
}

function normalizeDuplicatePhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function duplicateKeys(lead) {
  const phone = normalizeDuplicatePhone(lead.phone);
  return phone.length === 10 ? [`phone:${phone}`] : [];
}

function validateImportPayload(payload) {
  const errors = [];
  const phone = normalizeDuplicatePhone(payload.phone);
  if (phone.length !== 10) errors.push("Contact number must contain exactly 10 digits.");
  return errors;
}

function validateLeadStatusInput(row, requireStatus = false) {
  const rawStatus = row?.statusAction || row?.status || row?.workStatus || "";
  if (!String(rawStatus || "").trim()) return requireStatus ? LEAD_STATUS_MESSAGE : "";
  return normalizeLeadAction(rawStatus) ? "" : LEAD_STATUS_MESSAGE;
}

function validateImportLeadStatusInput(row, requireStatus = false) {
  const rawStatus = row?.statusAction || row?.status || row?.workStatus || "";
  if (!String(rawStatus || "").trim()) return requireStatus ? IMPORT_LEAD_STATUS_MESSAGE : "";
  return normalizeImportLeadAction(rawStatus) ? "" : IMPORT_LEAD_STATUS_MESSAGE;
}

function missingRequiredImportHeaders(headers) {
  const available = new Set(headers.map(normalizedHeader));
  const required = [["Contact Number", IMPORT_FIELDS.phone]];
  return required
    .filter(([, aliases]) => !aliases.some((alias) => available.has(normalizedHeader(alias))))
    .map(([label]) => label);
}

function duplicateKeyLabel(key) {
  return key.startsWith("phone:") ? "contact number" : "data";
}

function validateImportBatch(rows, existingLeads, requestBody = {}) {
  const knownKeys = new Set(existingLeads.flatMap(duplicateKeys));
  const payloads = [];
  const failed = [];
  const duplicates = [];
  const validIndexes = [];

  rows.forEach((row, index) => {
    const payload = leadPayload({
      ...row,
      importSource: requestBody.fileName,
      leadCategory: requestBody.leadCategory,
    });
    const normalizedPhone = normalizeDuplicatePhone(payload.phone);
    payload.phone = normalizedPhone;
    if (!payload.leadName) payload.leadName = payload.companyName || `Lead ${normalizedPhone || row.importRowNumber || index + 1}`;
    if (!payload.companyName) payload.companyName = payload.leadName;

    const rowErrors = validateImportPayload(payload);
    const statusError = validateImportLeadStatusInput(row, true);
    if (statusError) rowErrors.push(statusError);
    const rowKeys = duplicateKeys(payload);
    const duplicateKey = rowKeys.find((key) => knownKeys.has(key));
    payloads.push(payload);

    if (rowErrors.length) {
      failed.push({
        index,
        rowNumber: row.importRowNumber,
        messages: rowErrors,
        message: rowErrors.join(" "),
      });
      return;
    }
    if (duplicateKey) {
      const messages = [`Duplicate ${duplicateKeyLabel(duplicateKey)} already exists.`];
      duplicates.push({
        index,
        rowNumber: row.importRowNumber,
        phone: payload.phone,
        messages,
        message: messages[0],
      });
      return;
    }

    rowKeys.forEach((key) => knownKeys.add(key));
    validIndexes.push(index);
  });

  return { payloads, failed, duplicates, validIndexes };
}

// ============== SPECIAL ROUTES (Must come before :id routes) ==============

// Export assignees list
router.get("/assignees/list", async (_req, res) => {
  try {
    return res.json({ success: true, employees: await salesAssignees() });
  } catch (e) {
    return res.status(500).json({ success: false, message: e.message });
  }
});

router.get("/import/template", async (req, res) => {
  try {
    const isManagerTemplate = String(req.query.manager || "").toLowerCase() === "true";
    const columns = isManagerTemplate ? MANAGER_IMPORT_TEMPLATE_COLUMNS : IMPORT_TEMPLATE_COLUMNS;
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "GoBright Admin";
    const sheet = workbook.addWorksheet("Lead Import Format");
    sheet.columns = columns.map(([header]) => ({
      header,
      key: header,
      width: Math.max(16, header.length + 4),
    }));
    sheet.addRow(Object.fromEntries(columns));
    sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    sheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF171717" } };
    sheet.getRow(1).alignment = { vertical: "middle", horizontal: "center" };
    sheet.getRow(2).alignment = { vertical: "middle", wrapText: true };
    sheet.views = [{ state: "frozen", ySplit: 1 }];

    const notes = workbook.addWorksheet("How To Fill");
    notes.columns = [{ header: "Field", key: "field", width: 24 }, { header: "Instruction", key: "instruction", width: 70 }];
    [
      ["Contact Number 1", "Required. Must be exactly 10 digits. Duplicate numbers are skipped."],
      ["Company Name", "Same as New Lead form. Required company/client name."],
      ["Client Person 1 / 2", "Contact person names from the client company."],
      ["Sales Executive", "Manager format only. Fill team member name or employee ID."],
      ["Lead Status", "Use only for import: meeting_scheduled, followup_pending, proposal_sent, negotiation, converted, or lost."],
      ["Next Meeting Date", "Fill only for follow_up_1. Leave empty for close_won / close_lost."],
      ["Reason", "Fill for close_won / close_lost if needed."],
      ["Address / Google Map Live Location", "Paste Google Map URL or address text."],
      ["Photo 1 / Photo 2", "Paste URL only. Direct camera/upload is available in single lead form."],
    ].forEach(([field, instruction]) => notes.addRow({ field, instruction }));
    notes.getRow(1).font = { bold: true };

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", "attachment; filename=\"lead-import-format.xlsx\"");
    await workbook.xlsx.write(res);
    res.end();
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Get all leads (overall for manager view)
router.get("/overall", async (req, res) => {
  try {
    const leads = await Lead.find()
      .populate("files")
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    const enhancedLeads = leads.map(lead => ({
      ...lead,
      employeeName: SALES_EMPLOYEES[lead.assignedTo] || lead.assignedTo || "Unassigned",
      isNew: lead.isNew === true
    }));

    res.json({ success: true, leads: enhancedLeads });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Export all or employee-scoped leads to Excel
router.get("/export", async (req, res) => {
  try {
    if (requireSuperAdminExport(req, res)) return;
    const employeeId = String(req.query.employeeId || "").trim().toUpperCase();
    const ownOnly = String(req.query.ownOnly || "").toLowerCase() === "true";
    const crmOnly = String(req.query.crmOnly || "").toLowerCase() === "true";
    const filter = employeeId
      ? ownOnly
        ? { createdBy: employeeId }
        : { assignedTo: employeeId }
      : {};
    if (crmOnly) filter.leadCategory = { $in: ["digital", "website", "google_ads", "other_employee", "add_more"] };
    const leads = await Lead.find(filter).sort({ createdAt: -1 }).lean();
    await sendLeadWorkbook(res, leads);
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Export leads to PDF with colorful formatting
router.get("/export-pdf", async (req, res) => {
  let doc;
  try {
    if (requireSuperAdminExport(req, res)) return;
    const employeeId = String(req.query.employeeId || "").trim().toUpperCase();
    const ownOnly = String(req.query.ownOnly || "").toLowerCase() === "true";
    const filter = employeeId
      ? ownOnly
        ? { createdBy: employeeId }
        : { assignedTo: employeeId }
      : {};
    const leads = await Lead.find(filter).sort({ createdAt: -1 }).lean();

    doc = new PDFDocument({ margin: 40, size: "A4", bufferPages: true });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="leads-report-${new Date().toISOString().slice(0, 10)}.pdf"`);

    doc.on("error", (err) => {
      console.error("PDF generation error:", err);
      if (!res.headersSent) {
        res.status(500).json({ success: false, message: "PDF generation failed" });
      }
    });

    doc.pipe(res);

    // Header
    doc.fillColor("#e32028").fontSize(24).font("Helvetica-Bold").text("Sales Leads Report", { align: "center" });
    doc.fillColor("#666").fontSize(10).text(`Generated on ${new Date().toLocaleDateString()}`, { align: "center" });
    doc.moveDown(0.5);
    doc.strokeColor("#ddd").lineWidth(1).moveTo(40, doc.y).lineTo(555, doc.y).stroke();
    doc.moveDown(0.5);

    if (leads.length === 0) {
      doc.fillColor("#999").fontSize(12).text("No leads found.", { align: "center" });
      doc.end();
      return;
    }

    // Summary
    doc.fillColor("#171717").fontSize(11).font("Helvetica-Bold").text(`Total Leads: ${leads.length}`, 40, doc.y);
    doc.moveDown(0.8);

    // Table Header
    const tableY = doc.y;
    const colWidth = 70;
    const cols = ["Client Name", "Contact", "Phone", "Status", "Assigned To", "Created By"];
    doc.fillColor("#e32028").rect(40, tableY, 515, 25).fill();
    doc.fillColor("#fff").fontSize(9).font("Helvetica-Bold");

    let xPos = 50;
    cols.forEach((col, idx) => {
      if (idx === 0) xPos = 50;
      doc.text(col, xPos, tableY + 7, { width: idx === 0 ? 100 : colWidth - 5, align: "left" });
      if (idx === 0) xPos += 105;
      else xPos += colWidth;
    });

    doc.moveDown(1.8);

    // Table Rows
    leads.forEach((lead, index) => {
      const bgColor = index % 2 === 0 ? "#f7f7f7" : "#fff";
      const textColor = index % 2 === 0 ? "#333" : "#171717";
      const rowY = doc.y;
      const rowHeight = 45;

      doc.fillColor(bgColor).rect(40, rowY, 515, rowHeight).fill();
      doc.fillColor(textColor).fontSize(8).font("Helvetica");

      const leadName = String(lead.leadName || "").substring(0, 25);
      const contact = String(lead.contactPerson || "").substring(0, 18);
      const phone = String(lead.phone || "").substring(0, 18);
      const status = String(lead.status || "-").substring(0, 12);
      const assigned = String(lead.assignedToName || "Unassigned").substring(0, 15);
      const createdBy = String(lead.createdBy || "-").substring(0, 12);

      doc.text(leadName, 50, rowY + 5, { width: 95, height: 40 });
      doc.text(contact, 150, rowY + 5, { width: 65, height: 40 });
      doc.text(phone, 220, rowY + 5, { width: 65, height: 40 });
      doc.text(status, 290, rowY + 5, { width: 65, height: 40 });
      doc.text(assigned, 360, rowY + 5, { width: 70, height: 40 });
      doc.text(createdBy, 435, rowY + 5, { width: 70, height: 40 });

      doc.moveDown(2.5);

      if (doc.y > 750) {
        doc.addPage();
      }
    });

    // Footer with page numbers
    const range = doc.bufferedPageRange();
    for (let i = 0; i < range.count; i++) {
      doc.switchToPage(i);
      doc.fontSize(8).fillColor("#999").text(`Page ${i + 1} of ${range.count}`, 40, doc.page.height - 40, { align: "center" });
    }

    doc.end();
  } catch (e) {
    console.error("PDF export error:", e);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: `PDF export failed: ${e.message}` });
    } else if (doc) {
      doc.destroy();
    }
  }
});

// ============== STANDARD CRUD ROUTES ==============

// Create lead
router.post("/", async (req, res) => {
  try {
    const createdBy = getCreatedBy(req);
    const statusError = validateLeadStatusInput(req.body);
    if (statusError) return res.status(400).json({ success: false, message: statusError });
    const payload = leadPayload(req.body);

    if (!payload.leadName || !createdBy) {
      return res.status(400).json({ success: false, message: "Lead name and creator required" });
    }
    const leadAction = normalizeLeadAction(req.body.statusAction || req.body.status || req.body.workStatus);
    if (leadAction === "meeting_scheduled") {
      payload.status = "meeting_scheduled";
      payload.workStatus = "assigned";
      payload.followUpStage = 0;
    } else if (leadAction === "followup_pending") {
      payload.status = "followup_pending";
      payload.workStatus = "follow_up";
      payload.followUpStage = 1;
    } else if (leadAction === "proposal_sent") {
      payload.status = "proposal_sent";
      payload.workStatus = "in_process";
      payload.followUpStage = 0;
    } else if (leadAction === "negotiation") {
      payload.status = "negotiation";
      payload.workStatus = "in_process";
      payload.followUpStage = 0;
    } else if (leadAction === "converted") {
      payload.status = "converted";
      payload.workStatus = "completed";
      payload.followUpStage = 0;
      payload.lastFollowUpNote = payload.statusReason || payload.lastFollowUpNote || payload.meetingNotes || "Converted / Won";
    } else if (leadAction === "lost") {
      payload.status = "lost";
      payload.workStatus = "pending";
      payload.followUpStage = 0;
      payload.lastFollowUpNote = payload.statusReason || payload.lastFollowUpNote || payload.meetingNotes || "Not Interested / Lost";
    }

    const selfAssigned = !isLeadManager(req)
      && String(req.body.assignedTo || "").trim().toUpperCase() === createdBy.toUpperCase();
    const lead = await Lead.create({
      leadId: await generateLeadId(),
      ...payload,
      createdBy,
      ...(selfAssigned ? {
        assignedTo: createdBy.toUpperCase(),
        assignedToName: String(req.body.assignedToName || "").trim(),
        assignedBy: createdBy.toUpperCase(),
        assignedAt: new Date(),
        workStatus: payload.workStatus || "assigned",
      } : {}),
    });
    const createAction = ["close_won", "close_lost"].includes(leadAction) ? leadAction : "";
    if (createAction) {
      await notifyLeadOutcome({
        lead,
        actor: createdBy,
        action: createAction,
        note: req.body.statusReason || payload.lastFollowUpNote || payload.meetingNotes || "",
      }).catch(() => null);
    }

    res.status(201).json({ success: true, lead });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Parse an Excel file and return rows in the new-client format for preview.
router.post("/import/preview", upload.single("file"), async (req, res) => {
  try {
    if (!getCreatedBy(req)) {
      return res.status(401).json({ success: false, message: "Please sign in again." });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: "Select an .xlsx Excel file." });
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);
    const worksheet = workbook.worksheets[0];
    if (!worksheet || worksheet.rowCount < 2) {
      return res.status(400).json({ success: false, message: "Excel must contain a header and at least one data row." });
    }

    const headers = Array.from(
      { length: worksheet.columnCount },
      (_, index) => worksheet.getRow(1).getCell(index + 1).text.trim() || `Column ${index + 1}`,
    );
    const missingHeaders = missingRequiredImportHeaders(headers);
    if (missingHeaders.length) {
      return res.status(400).json({
        success: false,
        message: `Invalid Excel format. Missing required column${missingHeaders.length === 1 ? "" : "s"}: ${missingHeaders.join(", ")}.`,
      });
    }
    const rows = [];
    for (let rowNumber = 2; rowNumber <= worksheet.rowCount && rows.length < MAX_IMPORT_ROWS; rowNumber += 1) {
      const row = worksheet.getRow(rowNumber);
      if (!row.values.some((value) => String(value || "").trim())) continue;
      rows.push(mapWorksheetRow(headers, row, rowNumber));
    }

    if (!rows.length) {
      return res.status(400).json({ success: false, message: "No data rows found in the Excel file." });
    }
    const existingLeads = await Lead.find()
      .select("leadName companyName email phone contactNumber2")
      .lean();
    const validation = validateImportBatch(rows, existingLeads, { fileName: req.file.originalname });
    const errorsByIndex = new Map(validation.failed.map((error) => [error.index, error.messages]));
    const duplicatesByIndex = new Map(validation.duplicates.map((duplicate) => [duplicate.index, duplicate.messages]));
    const previewRows = rows.map((row, index) => ({
      ...row,
      validationErrors: errorsByIndex.get(index) || [],
      duplicateMessages: duplicatesByIndex.get(index) || [],
      importStatus: errorsByIndex.has(index) ? "invalid" : duplicatesByIndex.has(index) ? "duplicate" : "ready",
    }));
    return res.json({
      success: true,
      fileName: req.file.originalname,
      sheetName: worksheet.name,
      rows: previewRows,
      valid: validation.failed.length === 0,
      readyCount: validation.validIndexes.length,
      duplicateCount: validation.duplicates.length,
      invalidCount: validation.failed.length,
      validationErrors: validation.failed,
      duplicates: validation.duplicates,
    });
  } catch (e) {
    return res.status(400).json({ success: false, message: e.message });
  }
});

// Validate the complete batch first, then save every row in one transaction.
router.post("/import", async (req, res) => {
  const createdBy = getCreatedBy(req);
  const rows = Array.isArray(req.body?.rows) ? req.body.rows.slice(0, MAX_IMPORT_ROWS) : [];
  if (!createdBy) return res.status(401).json({ success: false, message: "Please sign in again." });
  if (!rows.length) return res.status(400).json({ success: false, message: "No rows selected for import." });

  const existingLeads = await Lead.find()
    .select("phone")
    .lean();
  const validation = validateImportBatch(rows, existingLeads, req.body);
  if (!validation.validIndexes.length) {
    return res.status(200).json({
      success: true,
      imported: [],
      failed: validation.failed,
      duplicates: validation.duplicates,
      message: `No new leads imported. ${validation.duplicates.length} duplicate${validation.duplicates.length === 1 ? "" : "s"} and ${validation.failed.length} invalid row${validation.failed.length === 1 ? "" : "s"} found.`,
    });
  }

  const selfAssigned = !isLeadManager(req);
  const defaultAssignee = selfAssigned
    ? { id: createdBy, name: SALES_EMPLOYEES[createdBy] || "" }
    : await resolveSalesAssignee(req.body.assignedTo, req.body.assignedToName);
  const documents = [];

  for (const index of validation.validIndexes) {
    const payload = validation.payloads[index];
    const rowAssignee = selfAssigned
      ? defaultAssignee
      : await resolveSalesAssignee(
        rows[index].assignedTo || req.body.assignedTo,
        rows[index].assignedToName || rows[index].salesExecutive || req.body.assignedToName,
      );
    const leadAction = normalizeImportLeadAction(rows[index].statusAction || rows[index].status || payload.status) || "meeting_scheduled";
    if (leadAction === "meeting_scheduled") {
      payload.status = "meeting_scheduled";
      payload.workStatus = "assigned";
      payload.followUpStage = 0;
    } else if (leadAction === "followup_pending") {
      payload.status = "followup_pending";
      payload.workStatus = "follow_up";
      payload.followUpStage = 1;
    } else if (leadAction === "proposal_sent") {
      payload.status = "proposal_sent";
      payload.workStatus = "in_process";
      payload.followUpStage = 0;
    } else if (leadAction === "negotiation") {
      payload.status = "negotiation";
      payload.workStatus = "in_process";
      payload.followUpStage = 0;
    } else if (leadAction === "converted") {
      payload.status = "converted";
      payload.workStatus = "completed";
      payload.followUpStage = 0;
      payload.lastFollowUpNote = payload.statusReason || payload.lastFollowUpNote || "Imported converted";
    } else if (leadAction === "lost") {
      payload.status = "lost";
      payload.workStatus = "pending";
      payload.followUpStage = 0;
      payload.lastFollowUpNote = payload.statusReason || payload.lastFollowUpNote || "Imported lost";
    }
    const requestedStatus = normalizeWorkStatus(rows[index].workStatus || payload.workStatus || req.body.workStatus);
    const assignedStatus = rowAssignee
      ? (requestedStatus && requestedStatus !== "ready" ? requestedStatus : "assigned")
      : "ready";
    const incomingFollowUpStage = normalizeFollowUpStage(rows[index].statusAction || rows[index].status || rows[index].workStatus || req.body.workStatus);
    const followUpStage = assignedStatus === "follow_up"
      ? Math.max(1, incomingFollowUpStage || payload.followUpStage || normalizeFollowUpStage(req.body.followUpStage))
      : payload.followUpStage;
    const statusHistory = LEAD_STATUS_OPTIONS.includes(leadAction)
      ? [{
        action: leadAction,
        note: payload.lastFollowUpNote || payload.statusReason || "",
        oldDate: payload.leadDate || new Date(),
        updateDate: new Date(),
        nextMeetingDate: payload.nextMeetingDate,
        leadStatus: payload.status,
        workStatus: assignedStatus,
        followUpStage,
        updatedBy: createdBy,
      }]
      : [];
    documents.push({
      sourceIndex: index,
      ...payload,
      createdBy,
      workStatus: assignedStatus,
      followUpStage,
      ...(statusHistory.length ? { statusHistory } : {}),
      ...(assignedStatus === "follow_up" ? {
        lastFollowUpAt: new Date(),
        followUps: [{
          stage: followUpStage,
          note: payload.lastFollowUpNote || "Imported follow-up",
          nextDate: payload.nextMeetingDate,
          updatedBy: createdBy,
          updatedAt: new Date(),
        }],
      } : {}),
      ...(assignedStatus === "completed" ? { completedAt: new Date() } : {}),
      ...(rowAssignee ? {
        assignedTo: rowAssignee.id,
        assignedToName: rowAssignee.name,
        assignedBy: createdBy,
        assignedAt: new Date(),
      } : {}),
    });
  }

  const session = await Lead.startSession();
  try {
    let imported = [];
    await session.withTransaction(async () => {
      const latestLeads = await Lead.find()
        .select("phone")
        .session(session)
        .lean();
      const latestValidation = validateImportBatch(rows, latestLeads, req.body);
      const latestValidIndexes = new Set(latestValidation.validIndexes);
      const documentsToInsert = documents.filter((document) => latestValidIndexes.has(document.sourceIndex));
      const leadIds = await reserveLeadIds(documentsToInsert.length, session);
      documentsToInsert.forEach((document, index) => {
        delete document.sourceIndex;
        document.leadId = leadIds[index];
      });
      imported = documentsToInsert.length
        ? await Lead.insertMany(documentsToInsert, { session, ordered: true })
        : [];
      validation.duplicates = latestValidation.duplicates;
    });
    return res.status(imported.length ? 201 : 200).json({
      success: true,
      imported,
      failed: validation.failed,
      duplicates: validation.duplicates,
      message: `${imported.length} new lead${imported.length === 1 ? "" : "s"} imported. ${validation.duplicates.length} duplicate${validation.duplicates.length === 1 ? "" : "s"} skipped. ${validation.failed.length} invalid row${validation.failed.length === 1 ? "" : "s"} skipped.`,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      imported: [],
      failed: error.validationErrors || [],
      message: error.validationErrors?.length
        ? `Import cancelled. ${error.validationErrors.length} duplicate row${error.validationErrors.length === 1 ? "" : "s"} found; no leads were saved.`
        : `Import cancelled; no leads were saved. ${error.message}`,
    });
  } finally {
    await session.endSession();
  }
});

// Get all leads
router.get("/", async (req, res) => {
  try {
    const employeeId = String(req.query.employeeId || "").trim().toUpperCase();
    const ownOnly = String(req.query.ownOnly || "").toLowerCase() === "true";
    const crmOnly = String(req.query.crmOnly || "").toLowerCase() === "true";
    const compact = String(req.query.compact || "").toLowerCase() === "true";
    const leadCategory = String(req.query.leadCategory || "").trim().toLowerCase();
    const days = Math.max(0, Number(req.query.days) || 0);
    const filter = employeeId
      ? ownOnly
        ? { createdBy: employeeId }
        : { assignedTo: employeeId }
      : {};
    if (crmOnly) filter.leadCategory = { $in: ["digital", "website", "google_ads", "other_employee", "add_more"] };
    if (CRM_CATEGORIES.includes(leadCategory) && leadCategory !== "general") filter.leadCategory = leadCategory;
    if (days > 0) {
      const since = new Date();
      since.setDate(since.getDate() - days);
      filter.createdAt = { $gte: since };
    }
    const query = Lead.find(filter)
      .sort({ createdAt: -1 })
      .lean();
    if (compact) {
      query.select([
        "leadId",
        "leadName",
        "companyName",
        "contactPerson",
        "phone",
        "businessType",
        "city",
        "areaLocality",
        "address",
        "googleMapUrl",
        "googleMapUrl2",
        "requirementDetails",
        "meetingNotes",
        "lastFollowUpNote",
        "nextMeetingDate",
        "leadDate",
        "status",
        "workStatus",
        "followUpStage",
        "followUps",
        "statusHistory",
        "lastFollowUpAt",
        "assignedTo",
        "assignedToName",
        "assignedBy",
        "assignedByName",
        "assignedAt",
        "createdBy",
        "updatedAt",
      ].join(" "));
    } else {
      query.populate("files");
    }
    const leads = await query;
    res.json({ success: true, leads: compact ? leads : await attachCreatorNames(leads) });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Export the exact filtered selection shown in the UI, reloaded from MongoDB.
router.post("/export", async (req, res) => {
  try {
    if (requireSuperAdminExport(req, res)) return;
    const ids = Array.isArray(req.body?.ids)
      ? [...new Set(req.body.ids.map((id) => String(id || "").trim()).filter(Boolean))].slice(0, 5000)
      : [];
    if (!ids.length) return res.status(400).json({ success: false, message: "No leads selected for export." });
    const leads = await Lead.find({ _id: { $in: ids } }).sort({ createdAt: -1 }).lean();
    await sendLeadWorkbook(res, leads, String(req.body?.filename || "sales-leads.xlsx"));
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Assign one or more leads to a Sales Team employee.
router.post("/assign", async (req, res) => {
  try {
    const assignedBy = getCreatedBy(req);
    const leadIds = Array.isArray(req.body.leadIds) ? [...new Set(req.body.leadIds)] : [];
    const assignedTo = String(req.body.assignedTo || "").trim().toUpperCase();
    if (!assignedBy) return res.status(401).json({ success: false, message: "Please sign in again." });
    if (!leadIds.length) return res.status(400).json({ success: false, message: "Select at least one lead." });
    const assignee = await resolveSalesAssignee(assignedTo);
    if (!assignee) return res.status(400).json({ success: false, message: "Select an active sales employee." });

    const existingLeads = await Lead.find({ _id: { $in: leadIds } }).select("createdBy _id").lean();
    const createdByIds = new Set(existingLeads.map(l => l.createdBy));
    const canAssignSharedLeads = isLeadManager(req);
    if (!canAssignSharedLeads && (createdByIds.size > 1 || (createdByIds.size === 1 && !createdByIds.has(assignedBy)))) {
      return res.status(403).json({ success: false, message: "You can only assign leads that you created." });
    }

    const assigner = await UserAccount.findOne({
      $or: [{ employeeId: assignedBy }, { userId: assignedBy }],
    }).select("name").lean();
    const assignedAt = new Date();
    const update = {
      assignedTo,
      assignedToName: assignee.name,
      assignedBy,
      assignedByName: assigner?.name || assignedBy,
      assignedAt,
      workStatus: "assigned",
      followUpStage: 0,
      updatedAt: new Date(Date.now() + 5.5 * 60 * 60 * 1000),
    };
    const result = await Lead.updateMany({ _id: { $in: leadIds } }, { $set: update });
    const leads = await Lead.find({ _id: { $in: leadIds } }).populate("files");
    await Promise.all(leads.map((lead) => SalesNotification.findOneAndUpdate(
      {
        recipientId: assignee.id,
        type: "lead_assigned",
        visitId: String(lead._id),
      },
      {
        $set: {
          recipientId: assignee.id,
          recipientRole: "employee",
          senderId: assignedBy,
          type: "lead_assigned",
          executive: assignee.name,
          visitId: String(lead._id),
          title: "New work assigned",
          message: `${lead.leadName || "Lead"} assigned by manager.${req.body.notes ? ` ${req.body.notes}` : ""}`,
          link: "/employee/workspace/work/assigned-work",
          clientName: lead.leadName || lead.companyName || "",
          areaLocality: lead.city || lead.areaLocality || lead.address || "",
          date: new Date().toISOString().slice(0, 10),
          read: false,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).catch(() => null)));
    await Promise.all(leads.map((lead) => notifyRole("super_admin", {
      senderId: assignedBy,
      type: "lead_assigned",
      title: "Sales lead assigned",
          message: `${assigner?.name || assignedBy} assigned ${lead.leadName || lead.companyName || "Lead"} to ${assignee.name}.`,
      clientName: lead.leadName || lead.companyName || "",
      visitId: String(lead._id),
      link: "/super-admin/workspace/my-leads/all-leads",
    }).catch(() => null)));
    const recipients = verifiedEmailRecipients(assignee);
    if (recipients.length) {
      await Promise.all(leads.map((lead) => sendLeadAssignedEmail({
        to: recipients,
        assigneeName: assignee.name,
        assignerName: assigner?.name || assignedBy,
        lead,
      }).catch(() => null)));
    }
    return res.json({
      success: true,
      count: result.modifiedCount,
      leads,
      message: `${leads.length} lead${leads.length === 1 ? "" : "s"} assigned to ${assignee.name}.`,
    });
  } catch (e) {
    return res.status(400).json({ success: false, message: e.message });
  }
});

router.get("/assigned-today", async (req, res) => {
  try {
    const today = new Date();
    const startOfToday = new Date(today);
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date(today);
    endOfToday.setHours(23, 59, 59, 999);

    const leads = await Lead.find({
      assignedAt: { $gte: startOfToday, $lte: endOfToday },
      assignedTo: { $exists: true, $ne: null }
    })
      .select("leadName phone city status assignedTo assignedToName assignedAt")
      .sort({ assignedAt: -1 });

    res.json({ success: true, count: leads.length, leads });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get lead by ID
router.get("/:id", async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id).populate("files");
    if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });
    res.json({ success: true, lead });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

async function updateLead(req, res) {
  try {
    const current = await Lead.findById(req.params.id);
    if (!current) return res.status(404).json({ success: false, message: "Lead not found" });
    const actor = getCreatedBy(req).toUpperCase();
    const manager = isLeadManager(req);
    const currentAssignedTo = String(current.assignedTo || "").trim().toUpperCase();
    const currentCreatedBy = String(current.createdBy || "").trim().toUpperCase();
    const createdByActor = currentCreatedBy === actor;
    if (!manager && currentAssignedTo !== actor) {
      return res.status(403).json({ success: false, message: "You can update only your assigned leads." });
    }
    const payload = leadPayload(req.body);
    Object.keys(payload).forEach((key) => payload[key] === undefined && delete payload[key]);
    [
      "leadName",
      "companyName",
      "contactPerson",
      "additionalContactName",
      "additionalContactNumber",
      "email",
      "email2",
      "phone",
      "contactNumber2",
      "address",
      "city",
      "state",
      "googleMapUrl",
      "googleMapUrl2",
      "googleMapUrl3",
      "googleMapUrl4",
      "salesExecutive",
      "businessType",
      "areaLocality",
      "requirementDetails",
      "meetingNotes",
      "sourceBy",
      "customFields",
      "meetings",
      "notes",
      "statusReason",
      "lastFollowUpNote",
      "profilePhoto",
      "profilePhoto2",
      "importSource",
    ].forEach((key) => {
      if (req.body[key] === undefined) delete payload[key];
    });
    ["status", "value", "leadDate", "nextMeetingDate", "importRowNumber"].forEach((key) => {
      if (req.body[key] === undefined) delete payload[key];
    });
    if (req.body.followUpStage === undefined) delete payload.followUpStage;
    if (!manager && !createdByActor) {
      Object.keys(payload).forEach((key) => {
        if (!["status", "workStatus", "followUpStage", "lastFollowUpNote", "phone", "contactNumber2", "contactPerson", "additionalContactName", "additionalContactNumber", "address", "requirementDetails", "meetingNotes", "googleMapUrl", "googleMapUrl2", "googleMapUrl3", "googleMapUrl4", "leadDate", "nextMeetingDate"].includes(key)) delete payload[key];
      });
    }
    if (payload.workStatus === "follow_up" || payload.workStatus === "report") {
      const nextStage = Math.min(10, Math.max(1, Number(current.followUpStage || 0) + 1));
      if (payload.followUpStage === undefined) {
        payload.followUpStage = nextStage;
      }
    }
    const followUpChanged = ["follow_up", "report"].includes(payload.workStatus)
      && (payload.followUpStage !== current.followUpStage || payload.lastFollowUpNote);
    if (followUpChanged) payload.lastFollowUpAt = new Date();
    if (payload.workStatus === "completed") payload.completedAt = new Date();
    const statusAction = normalizeLeadAction(req.body.statusAction || "");
    if (req.body.statusAction && !statusAction) {
      return res.status(400).json({ success: false, message: LEAD_STATUS_MESSAGE });
    }
    if (statusAction === "converted" && !payload.lastFollowUpNote) {
      payload.lastFollowUpNote = `${current.leadName || "Lead"} marked Converted. Next move notification sent automatically.`;
    }
    if (statusAction === "lost" && !payload.lastFollowUpNote) {
      payload.lastFollowUpNote = `${current.leadName || "Lead"} marked Lost. Customer response sent automatically.`;
    }
    const shouldTrackStatus = Boolean(statusAction)
      || payload.workStatus === "follow_up"
      || payload.workStatus === "report"
      || payload.status === "converted"
      || payload.status === "lost";
    const update = {
      $set: { ...payload, updatedAt: new Date(Date.now() + 5.5 * 60 * 60 * 1000) },
    };
    if (followUpChanged) {
      update.$push = {
        followUps: {
          stage: payload.followUpStage,
          note: payload.lastFollowUpNote || "",
          nextDate: payload.nextMeetingDate,
          updatedBy: actor,
          updatedAt: new Date(),
        },
      };
    }
    if (shouldTrackStatus) {
      update.$push = {
        ...(update.$push || {}),
        statusHistory: {
          action: statusAction || payload.status || payload.workStatus || "",
          note: payload.lastFollowUpNote || payload.notes || "",
          oldDate: current.nextMeetingDate || current.updatedAt || current.createdAt,
          updateDate: new Date(),
          nextMeetingDate: payload.nextMeetingDate || current.nextMeetingDate,
          leadStatus: payload.status || current.status || "",
          workStatus: payload.workStatus || current.workStatus || "",
          followUpStage: payload.followUpStage || current.followUpStage || 0,
          updatedBy: actor,
        },
      };
    }
    const lead = await Lead.findByIdAndUpdate(req.params.id, update, { new: true }).populate("files");

    if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });
    if (lead.workStatus === "completed") await refreshCompletedTargetsForLead(lead);
    const actorRole = getActorRole(req);
    if (actorRole === "employee" || String(lead.assignedTo || "").toUpperCase() === actor) {
      await saveAndSendSalesDailyReport({
        lead,
        actor,
        actorName: req.headers["x-user-name"] || "",
      }).catch(() => null);
    }
    const superAdminMail = await superAdminEmailRecipients().catch(() => ({ recipients: [] }));
    if (superAdminMail.recipients.length) {
      await sendLeadStatusUpdateEmail({
        to: superAdminMail.recipients,
        superAdminName: superAdminMail.name,
        actorName: req.headers["x-user-name"] || lead.assignedToName || actor,
        lead,
      }).catch(() => null);
    }
    if (["converted", "lost"].includes(statusAction)) {
      await notifyLeadOutcome({
        lead,
        actor,
        action: statusAction,
        note: payload.lastFollowUpNote || payload.notes || "",
      });
    }
    res.json({ success: true, lead });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
}

// Update lead
router.patch("/:id", updateLead);
router.put("/:id", updateLead);

// Bulk update leads - Update multiple leads with same status
router.patch("/bulk/update-status", async (req, res) => {
  try {
    if (!isLeadManager(req)) {
      return res.status(403).json({ success: false, message: "Only managers can bulk update leads." });
    }
    const { status, leadIds = [] } = req.body;
    if (!status || !LEAD_STATUS_OPTIONS.includes(status)) {
      return res.status(400).json({ success: false, message: LEAD_STATUS_MESSAGE });
    }
    if (!Array.isArray(leadIds) || leadIds.length === 0) {
      return res.status(400).json({ success: false, message: "Please provide leadIds array." });
    }
    const actor = getCreatedBy(req).toUpperCase();
    const updated = await Lead.updateMany(
      { _id: { $in: leadIds } },
      {
        $set: {
          status,
          updatedAt: new Date(Date.now() + 5.5 * 60 * 60 * 1000),
        },
      }
    );
    res.json({
      success: true,
      message: `Updated ${updated.modifiedCount} leads to ${status}`,
      updated: updated.modifiedCount,
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Bulk delete leads - Delete multiple old leads
router.post("/bulk/delete-old", async (req, res) => {
  try {
    if (!isLeadManager(req)) {
      return res.status(403).json({ success: false, message: "Only managers can delete leads." });
    }
    const { leadIds = [], daysOld = 30 } = req.body;
    let query = {};

    if (leadIds.length > 0) {
      query = { _id: { $in: leadIds } };
    } else {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);
      query = { createdAt: { $lt: cutoffDate } };
    }

    const leadsToDelete = await Lead.find(query).select("_id files");
    if (leadsToDelete.length === 0) {
      return res.json({ success: true, message: "No leads to delete", deleted: 0 });
    }

    const leadIdsToDelete = leadsToDelete.map((l) => l._id);
    const deleted = await Lead.deleteMany({ _id: { $in: leadIdsToDelete } });

    const fileIds = leadsToDelete.flatMap((l) => l.files || []);
    if (fileIds.length > 0) {
      await FileUpload.deleteMany({ _id: { $in: fileIds } });
    }

    res.json({
      success: true,
      message: `Deleted ${deleted.deletedCount} leads`,
      deleted: deleted.deletedCount,
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Delete lead
router.delete("/:id", async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });
    const actor = getCreatedBy(req).toUpperCase();
    if (!isLeadManager(req) && lead.createdBy !== actor && lead.assignedTo !== actor) {
      return res.status(403).json({ success: false, message: "You can delete only your own leads." });
    }
    await lead.deleteOne();

    if (lead.files && lead.files.length) {
      await FileUpload.deleteMany({ _id: { $in: lead.files } });
    }

    res.json({ success: true, message: "Lead deleted" });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Add file to lead
router.post("/:id/files/:fileId", async (req, res) => {
  try {
    const lead = await Lead.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { files: req.params.fileId } },
      { new: true }
    ).populate("files");

    if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });
    res.json({ success: true, lead });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// GET /api/leads/access-controlled
// Returns leads based on user role with proper access control
router.get("/access-controlled/list", async (req, res) => {
  try {
    const userId = getCreatedBy(req).toUpperCase();
    const userAccount = await UserAccount.findOne({
      $or: [{ employeeId: userId }, { userId }],
    }).select("role adminType").lean();

    const userRole = userAccount?.role || "employee";
    const userAdminType = userAccount?.adminType || "";

    const filter = await getLeadVisibilityFilter(userId, userRole, userAdminType);
    const leads = await Lead.find(filter)
      .select(
        "leadId leadName companyName contactPerson phone email city nextMeetingDate status workStatus assignedTo assignedToName"
      )
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, leads, count: leads.length });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// GET /api/leads/manager/due-today
// Get leads due for follow-up today (for sales manager)
router.get("/manager/due-today", async (req, res) => {
  try {
    const managerId = getCreatedBy(req).toUpperCase();
    const userAccount = await UserAccount.findOne({
      $or: [{ employeeId: managerId }, { userId: managerId }],
    }).select("role adminType").lean();

    const userRole = userAccount?.role || "employee";

    // Only managers and super admins can access this
    if (userRole !== "admin" && userRole !== "super_admin") {
      return res.status(403).json({ success: false, message: "Only managers can access this endpoint" });
    }

    const leads = await getLeadsDueForFollowUp(managerId);
    res.json({ success: true, leads, count: leads.length });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// PUT /api/leads/:id/next-meeting-date
// Set next meeting date for a lead (with access control)
router.put("/:id/next-meeting-date", async (req, res) => {
  try {
    const { nextMeetingDate } = req.body;
    const lead = await Lead.findById(req.params.id);

    if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });

    const userId = getCreatedBy(req).toUpperCase();
    const userAccount = await UserAccount.findOne({
      $or: [{ employeeId: userId }, { userId }],
    }).select("role adminType").lean();

    const canUpdate = await canSetNextMeetingDate(
      userId,
      userAccount?.role || "employee",
      userAccount?.adminType || "",
      lead.assignedTo
    );

    if (!canUpdate) {
      return res.status(403).json({ success: false, message: "You do not have permission to update this lead" });
    }

    lead.nextMeetingDate = new Date(nextMeetingDate);
    lead.updatedAt = new Date();
    await lead.save();

    res.json({ success: true, lead });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// PUT /api/leads/:id/reassign
// Reassign lead to another employee (manager/super admin only)
router.put("/:id/reassign", async (req, res) => {
  try {
    const { assignedTo, assignedToName } = req.body;
    const lead = await Lead.findById(req.params.id);

    if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });

    const userId = getCreatedBy(req).toUpperCase();
    const userAccount = await UserAccount.findOne({
      $or: [{ employeeId: userId }, { userId }],
    }).select("role adminType").lean();

    const canReassign = await canReassignLead(userId, userAccount?.role || "employee", userAccount?.adminType || "");

    if (!canReassign) {
      return res.status(403).json({ success: false, message: "You do not have permission to reassign leads" });
    }

    const oldAssignee = lead.assignedTo;
    lead.assignedTo = String(assignedTo).trim().toUpperCase();
    lead.assignedToName = assignedToName || "";
    lead.updatedAt = new Date();

    await lead.save();

    // Create notification for new assignee
    await createNotification({
      recipientId: lead.assignedTo,
      recipientRole: "employee",
      senderId: userId,
      type: "lead_reassigned",
      title: "Lead Reassigned",
      message: `Lead "${lead.leadName || lead.companyName}" has been reassigned to you.`,
      visitId: lead._id.toString(),
      link: "/employee/workspace/my-leads",
    }).catch(() => null);

    res.json({ success: true, lead, message: `Lead reassigned from ${oldAssignee} to ${lead.assignedTo}` });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// GET /api/leads/followup/auto-today
// Get leads due for auto follow-up today
router.get("/followup/auto-today", async (req, res) => {
  try {
    const userId = getCreatedBy(req).toUpperCase();
    const userAccount = await UserAccount.findOne({
      $or: [{ employeeId: userId }, { userId }],
    }).select("role adminType").lean();

    const userRole = userAccount?.role || "employee";

    // Only managers and super admins can access this
    if (userRole !== "admin" && userRole !== "super_admin") {
      return res.status(403).json({ success: false, message: "Only managers can access this endpoint" });
    }

    const leads = await getLeadsDueForFollowUp(userId);
    res.json({ success: true, data: leads || [], count: (leads || []).length });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// PUT /api/leads/:id/status
// Update lead status
router.put("/:id/status", async (req, res) => {
  try {
    const { status } = req.body;
    const lead = await Lead.findById(req.params.id);

    if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });

    const userId = getCreatedBy(req).toUpperCase();
    const userAccount = await UserAccount.findOne({
      $or: [{ employeeId: userId }, { userId }],
    }).select("role adminType").lean();

    const canUpdate = await canUpdateLead(
      userId,
      userAccount?.role || "employee",
      userAccount?.adminType || "",
      lead.assignedTo
    );

    if (!canUpdate) {
      return res.status(403).json({ success: false, message: "You do not have permission to update this lead" });
    }

    lead.status = status || lead.status;
    lead.updatedAt = new Date();
    await lead.save();

    res.json({ success: true, lead });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

router.use((error, _req, res, _next) => {
  return res.status(400).json({ success: false, message: error.message });
});

module.exports = router;
