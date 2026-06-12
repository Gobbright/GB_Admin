const router = require("express").Router();
const multer = require("multer");
const ExcelJS = require("exceljs");
const PDFDocument = require("pdfkit");
const Lead = require("../models/Lead");
const FileUpload = require("../models/FileUpload");
const SalesNotification = require("../models/SalesNotification");
const SalesTarget = require("../models/SalesTarget");
const UserAccount = require("../models/UserAccount");
const Sequence = require("../models/Sequence");

const MAX_IMPORT_ROWS = 5000;
const SALES_EMPLOYEES = {
  GB2026001: "Thanga Durai",
  GB2026002: "Vignesh",
};
const CRM_CATEGORIES = ["digital", "website", "google_ads", "other_employee", "add_more", "general"];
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

async function salesAssignees() {
  const accounts = await UserAccount.find({
    role: "employee",
    status: "active",
    $or: [
      { department: /sales/i },
      { team: /sales/i },
      { position: /sales/i },
    ],
  }).select("employeeId userId name department team position").sort({ name: 1 }).lean();
  const rows = accounts.map((account) => ({
    id: String(account.employeeId || account.userId || "").toUpperCase(),
    name: account.name || account.employeeId || account.userId,
    department: account.department || "",
    team: account.team || "",
    position: account.position || "",
  })).filter((account) => account.id);
  if (rows.length) return rows;
  return Object.entries(SALES_EMPLOYEES).map(([id, name]) => ({ id, name }));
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

  worksheet.getRow(1).font = { bold: true, color: { rgb: "FFFFFFFF" } };
  worksheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { rgb: "FF171717" } };
  worksheet.autoFilter = { from: "A1", to: "T1" };
  worksheet.views = [{ state: "frozen", ySplit: 1 }];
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

function normalizeStatus(value) {
  const status = String(value || "").trim().toLowerCase();
  const aliases = {
    "new lead": "new",
    "follow-up": "contacted",
    "follow up": "contacted",
    interested: "qualified",
    "proposal sent": "negotiation",
    converted: "closed",
    "closed won": "closed",
    rejected: "lost",
    "not interested": "lost",
  };
  const normalized = aliases[status] || status;
  return ["new", "contacted", "qualified", "negotiation", "closed", "lost"].includes(normalized)
    ? normalized
    : "new";
}

function normalizeWorkStatus(value) {
  const status = String(value || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  const aliases = {
    assign: "assigned",
    assigned: "assigned",
    process: "in_process",
    progress: "in_process",
    processing: "in_process",
    follow: "follow_up",
    followup: "follow_up",
    follow_ups: "follow_up",
    follow_up_1: "follow_up",
    follow_up_2: "follow_up",
    follow_up_3: "follow_up",
    follow_up_4: "follow_up",
    follow_up_5: "follow_up",
    pending: "pending",
    pending_work: "pending",
    complete: "completed",
    completed: "completed",
    closed: "completed",
    report: "completed",
  };
  const normalized = aliases[status] || status;
  return ["ready", "assigned", "in_process", "follow_up", "pending", "completed"].includes(normalized)
    ? normalized
    : undefined;
}

function normalizeFollowUpStage(value) {
  const match = String(value ?? "").match(/[1-5]/);
  return match ? Number(match[0]) : 0;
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
  leadName: ["leadname", "clientname", "customername", "name", "client"],
  contactPerson: ["contactperson", "contactname", "decisionmaker", "person"],
  phone: ["phone", "phonenumber", "mobile", "mobilenumber", "contactnumber", "contactno"],
  businessType: ["businesstype", "industry", "category"],
  companyName: ["companyname", "businessname", "company", "organization", "organisation"],
  city: ["city", "town", "district"],
  address: ["address", "fulladdress", "clientaddress", "streetaddress"],
  requirementDetails: ["requirementdetails", "requirement", "requirements", "notes"],
  nextMeetingDate: ["nextmeetingdate", "meetingdate", "followupdate", "nextfollowup"],
  meetingNotes: ["meetingnotes", "meetingnote", "meetingremarks"],
  lastFollowUpNote: ["nextmeetingnotes", "lastfollowupnote", "followupremarks"],
  status: ["status", "leadstatus"],
  sourceBy: ["sourceby", "source", "leadsource"],
  email: ["email", "mail", "emailid", "mailid", "emailaddress"],
  googleMapUrl: ["googlemapurl", "googlemap", "mapurl", "mapslink", "googlemaplink"],
  profilePhoto: ["photo", "profilephoto", "image", "picture"],
  state: ["state", "province", "region"],
  contactNumber2: ["contactnumber2", "phone2", "alternatephone", "alternatenumber", "mobile2"],
  googleMapUrl2: ["googlemapurl2", "googlemapsurl2", "mapurl2", "mapslink2", "locationurl2"],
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
  mapped.status = normalizeStatus(mapped.status);
  mapped.workStatus = normalizeWorkStatus(mapped.workStatus);
  mapped.followUpStage = normalizeFollowUpStage(mapped.followUpStage);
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

function leadPayload(body) {
  const workStatus = normalizeWorkStatus(body.workStatus);
  const leadCategory = String(body.leadCategory || "").trim().toLowerCase();
  return {
    leadName: String(body.leadName || "").trim(),
    companyName: String(body.companyName || "").trim(),
    contactPerson: String(body.contactPerson || "").trim(),
    email: String(body.email || "").trim(),
    phone: String(body.phone || "").trim(),
    contactNumber2: String(body.contactNumber2 || body.phone2 || "").trim(),
    address: String(body.address || "").trim(),
    city: String(body.city || "").trim(),
    state: String(body.state || "").trim(),
    googleMapUrl: String(body.googleMapUrl || "").trim(),
    googleMapUrl2: String(body.googleMapUrl2 || "").trim(),
    salesExecutive: String(body.salesExecutive || body.assignedToName || "").trim(),
    assignedToName: String(body.assignedToName || body.salesExecutive || "").trim(),
    businessType: String(body.businessType || "").trim(),
    areaLocality: String(body.areaLocality || "").trim(),
    leadDate: normalizeOptionalDate(body.leadDate || body.date),
    status: normalizeStatus(body.status),
    workStatus,
    followUpStage: body.followUpStage === undefined ? undefined : normalizeFollowUpStage(body.followUpStage),
    nextMeetingDate: normalizeOptionalDate(body.nextMeetingDate),
    requirementDetails: String(body.requirementDetails || "").trim(),
    meetingNotes: String(body.meetingNotes || "").trim(),
    sourceBy: String(body.sourceBy || "").trim(),
    leadCategory: CRM_CATEGORIES.includes(leadCategory) ? leadCategory : undefined,
    customFields: normalizeCustomFields(body.customFields),
    meetings: normalizeMeetings(body.meetings),
    value: Number(body.value) || 0,
    notes: String(body.notes || "").trim(),
    lastFollowUpNote: String(body.lastFollowUpNote || body.followUpNote || "").trim(),
    profilePhoto: String(body.profilePhoto || "").trim(),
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
    const payload = leadPayload(req.body);

    if (!payload.leadName || !createdBy) {
      return res.status(400).json({ success: false, message: "Lead name and creator required" });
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
      message: `No new leads imported. ${validation.duplicates.length} duplicate${validation.duplicates.length === 1 ? "" : "s"} and ${validation.failed.length} invalid phone row${validation.failed.length === 1 ? "" : "s"} found.`,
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
    const requestedStatus = normalizeWorkStatus(rows[index].workStatus || req.body.workStatus);
    const assignedStatus = rowAssignee
      ? (requestedStatus && requestedStatus !== "ready" ? requestedStatus : "assigned")
      : "ready";
    const incomingFollowUpStage = normalizeFollowUpStage(rows[index].workStatus || req.body.workStatus);
    const followUpStage = assignedStatus === "follow_up"
      ? Math.max(1, incomingFollowUpStage || payload.followUpStage || normalizeFollowUpStage(req.body.followUpStage))
      : payload.followUpStage;
    documents.push({
      sourceIndex: index,
      ...payload,
      createdBy,
      workStatus: assignedStatus,
      followUpStage,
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
      message: `${imported.length} new lead${imported.length === 1 ? "" : "s"} imported. ${validation.duplicates.length} duplicate${validation.duplicates.length === 1 ? "" : "s"} skipped. ${validation.failed.length} invalid phone row${validation.failed.length === 1 ? "" : "s"} skipped.`,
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
    const leadCategory = String(req.query.leadCategory || "").trim().toLowerCase();
    const filter = employeeId
      ? ownOnly
        ? { createdBy: employeeId }
        : { assignedTo: employeeId }
      : {};
    if (crmOnly) filter.leadCategory = { $in: ["digital", "website", "google_ads", "other_employee", "add_more"] };
    if (CRM_CATEGORIES.includes(leadCategory) && leadCategory !== "general") filter.leadCategory = leadCategory;
    const leads = await Lead.find(filter)
      .populate("files")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, leads: await attachCreatorNames(leads) });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Export the exact filtered selection shown in the UI, reloaded from MongoDB.
router.post("/export", async (req, res) => {
  try {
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

    const assignedAt = new Date();
    const update = {
      assignedTo,
      assignedToName: assignee.name,
      assignedBy,
      assignedAt,
      workStatus: "assigned",
      followUpStage: 0,
      updatedAt: new Date(Date.now() + 5.5 * 60 * 60 * 1000),
    };
    const result = await Lead.updateMany({ _id: { $in: leadIds } }, { $set: update });
    const leads = await Lead.find({ _id: { $in: leadIds } }).populate("files");
    await Promise.all(leads.map((lead) => SalesNotification.create({
      recipientId: assignee.id,
      recipientRole: "employee",
      senderId: assignedBy,
      type: "lead_assigned",
      executive: assignee.name,
      visitId: String(lead._id),
      title: "New work assigned",
      message: `${lead.leadName || "Lead"} assigned by manager.`,
      link: "/employee/workspace/work/my-leads",
      clientName: lead.leadName || lead.companyName || "",
      areaLocality: lead.city || lead.areaLocality || lead.address || "",
      date: new Date().toISOString().slice(0, 10),
    }).catch(() => null)));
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
    const createdByActor = current.createdBy === actor;
    if (!manager && current.assignedTo !== actor) {
      return res.status(403).json({ success: false, message: "You can update only your assigned leads." });
    }
    const payload = leadPayload(req.body);
    Object.keys(payload).forEach((key) => payload[key] === undefined && delete payload[key]);
    [
      "leadName",
      "companyName",
      "contactPerson",
      "email",
      "phone",
      "contactNumber2",
      "address",
      "city",
      "state",
      "googleMapUrl",
      "googleMapUrl2",
      "salesExecutive",
      "businessType",
      "areaLocality",
      "requirementDetails",
      "meetingNotes",
      "sourceBy",
      "customFields",
      "meetings",
      "notes",
      "lastFollowUpNote",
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
        if (!["status", "workStatus", "followUpStage", "lastFollowUpNote", "phone", "contactNumber2", "address", "requirementDetails", "meetingNotes", "googleMapUrl", "googleMapUrl2", "leadDate", "nextMeetingDate"].includes(key)) delete payload[key];
      });
    }
    if (payload.workStatus === "follow_up" && !payload.followUpStage) {
      payload.followUpStage = Math.min(5, Math.max(1, Number(current.followUpStage || 0) + 1));
    }
    const followUpChanged = payload.workStatus === "follow_up"
      && (payload.followUpStage !== current.followUpStage || payload.lastFollowUpNote);
    if (followUpChanged) payload.lastFollowUpAt = new Date();
    if (payload.workStatus === "completed") payload.completedAt = new Date();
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
    const lead = await Lead.findByIdAndUpdate(req.params.id, update, { new: true }).populate("files");

    if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });
    if (lead.workStatus === "completed") await refreshCompletedTargetsForLead(lead);
    res.json({ success: true, lead });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
}

// Update lead
router.patch("/:id", updateLead);
router.put("/:id", updateLead);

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

router.use((error, _req, res, _next) => {
  return res.status(400).json({ success: false, message: error.message });
});

module.exports = router;
