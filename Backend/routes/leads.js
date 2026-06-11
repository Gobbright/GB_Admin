const router = require("express").Router();
const multer = require("multer");
const ExcelJS = require("exceljs");
const Lead = require("../models/Lead");
const FileUpload = require("../models/FileUpload");

const MAX_IMPORT_ROWS = 5000;
const SALES_EMPLOYEES = {
  GB2026001: "Thanga Durai",
  GB2026002: "Vignesh",
};
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const valid = /\.xlsx$/i.test(file.originalname);
    callback(valid ? null : new Error("Please upload an .xlsx Excel file."), valid);
  },
});

function generateLeadId() {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `LEAD${timestamp}${random}`;
}

function getCreatedBy(req) {
  return String(req.headers["x-user-id"] || req.body?.createdBy || "").trim().toUpperCase();
}

function getActorRole(req) {
  return String(req.headers["x-user-role"] || "").trim().toLowerCase();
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

function normalizedHeader(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

const IMPORT_FIELDS = {
  leadName: ["leadname", "clientname", "customername", "name", "client"],
  companyName: ["companyname", "businessname", "company", "organization", "organisation"],
  contactPerson: ["contactperson", "contactname", "decisionmaker", "person"],
  email: ["email", "emailid", "mail", "mailid", "emailaddress"],
  phone: ["phone", "phonenumber", "mobile", "mobilenumber", "contactnumber", "contactno"],
  contactNumber2: ["contactnumber2", "phone2", "alternatephone", "alternatenumber", "mobile2"],
  address: ["address", "fulladdress", "clientaddress", "streetaddress"],
  city: ["city", "town", "district"],
  state: ["state", "province", "region"],
  googleMapUrl: ["googlemapurl", "googlemapsurl", "mapurl", "mapslink", "googlemaplink", "locationurl"],
  googleMapUrl2: ["googlemapurl2", "googlemapsurl2", "mapurl2", "mapslink2", "locationurl2"],
  salesExecutive: ["salesexecutive", "executive", "assignedto", "salesperson"],
  businessType: ["businesstype", "industry", "category"],
  areaLocality: ["arealocality", "area", "locality", "location"],
  status: ["status", "leadstatus"],
  leadDate: ["date", "leaddate", "createddate"],
  nextMeetingDate: ["nextmeetingdate", "followupdate", "nextfollowup"],
  requirementDetails: ["requirementdetails", "requirement", "requirements", "notes"],
  meetingNotes: ["meetingnotes", "meetingnote", "meetingremarks"],
  sourceBy: ["sourceby", "source", "leadsource"],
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

  mapped.leadName = mapped.leadName || mapped.companyName || mapped.contactPerson;
  mapped.companyName = mapped.companyName || mapped.leadName;
  mapped.areaLocality = mapped.areaLocality || mapped.city;
  mapped.city = mapped.city || mapped.areaLocality;
  mapped.status = normalizeStatus(mapped.status);
  mapped.value = mapped.value ? Number(String(mapped.value).replace(/[^\d.-]/g, "")) || 0 : 0;
  return mapped;
}

function leadPayload(body) {
  const requestedWorkStatus = String(body.workStatus || "").trim().toLowerCase();
  const workStatus = requestedWorkStatus === "report" ? "completed" : requestedWorkStatus;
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
    salesExecutive: String(body.salesExecutive || "").trim(),
    businessType: String(body.businessType || "").trim(),
    areaLocality: String(body.areaLocality || "").trim(),
    leadDate: body.leadDate || body.date || undefined,
    status: normalizeStatus(body.status),
    workStatus: ["ready", "assigned", "in_process", "pending", "report", "completed"].includes(workStatus)
      ? workStatus
      : undefined,
    nextMeetingDate: body.nextMeetingDate || undefined,
    requirementDetails: String(body.requirementDetails || "").trim(),
    meetingNotes: String(body.meetingNotes || "").trim(),
    sourceBy: String(body.sourceBy || "").trim(),
    value: Number(body.value) || 0,
    notes: String(body.notes || "").trim(),
    lastFollowUpNote: String(body.lastFollowUpNote || body.followUpNote || "").trim(),
    importSource: String(body.importSource || "").trim(),
    importRowNumber: Number(body.importRowNumber) || undefined,
  };
}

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
      leadId: generateLeadId(),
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
    const rows = [];
    for (let rowNumber = 2; rowNumber <= worksheet.rowCount && rows.length < MAX_IMPORT_ROWS; rowNumber += 1) {
      const row = worksheet.getRow(rowNumber);
      if (!row.values.some((value) => String(value || "").trim())) continue;
      rows.push(mapWorksheetRow(headers, row, rowNumber));
    }

    if (!rows.length) {
      return res.status(400).json({ success: false, message: "No data rows found in the Excel file." });
    }
    return res.json({
      success: true,
      fileName: req.file.originalname,
      sheetName: worksheet.name,
      rows,
    });
  } catch (e) {
    return res.status(400).json({ success: false, message: e.message });
  }
});

// Save previewed rows to the Lead collection and report row-level errors.
router.post("/import", async (req, res) => {
  const createdBy = getCreatedBy(req);
  const rows = Array.isArray(req.body?.rows) ? req.body.rows.slice(0, MAX_IMPORT_ROWS) : [];
  if (!createdBy) return res.status(401).json({ success: false, message: "Please sign in again." });
  if (!rows.length) return res.status(400).json({ success: false, message: "No rows selected for import." });

  const imported = [];
  const failed = [];
  const selfAssigned = !isLeadManager(req);
  for (let index = 0; index < rows.length; index += 1) {
    const payload = leadPayload({ ...rows[index], importSource: req.body.fileName });
    if (!payload.leadName) {
      failed.push({ index, rowNumber: rows[index].importRowNumber, message: "Client / lead name is required." });
      continue;
    }
    try {
      imported.push(await Lead.create({
        leadId: generateLeadId(),
        ...payload,
        createdBy,
        ...(selfAssigned ? {
          assignedTo: createdBy.toUpperCase(),
          assignedToName: SALES_EMPLOYEES[createdBy.toUpperCase()] || "",
          assignedBy: createdBy.toUpperCase(),
          assignedAt: new Date(),
          workStatus: payload.workStatus || "assigned",
        } : {}),
      }));
    } catch (error) {
      failed.push({ index, rowNumber: rows[index].importRowNumber, message: error.message });
    }
  }

  return res.status(imported.length ? 201 : 400).json({
    success: imported.length > 0,
    imported,
    failed,
    message: `${imported.length} lead${imported.length === 1 ? "" : "s"} imported.`,
  });
});

// Get all leads (overall for manager view)
router.get("/overall", async (req, res) => {
  try {
    const leads = await Lead.find()
      .populate("files")
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    // Enhance leads with employee names
    const enhancedLeads = leads.map(lead => ({
      ...lead,
      employeeName: SALES_EMPLOYEES[lead.assignedTo] || lead.assignedTo || "Unassigned",
      isNew: lead.isNew === true // Highlight newly created leads
    }));

    res.json({ success: true, leads: enhancedLeads });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Get all leads
router.get("/", async (req, res) => {
  try {
    const employeeId = String(req.query.employeeId || "").trim().toUpperCase();
    const ownOnly = String(req.query.ownOnly || "").toLowerCase() === "true";
    const filter = employeeId
      ? ownOnly
        ? { createdBy: employeeId }
        : { assignedTo: employeeId }
      : {};
    const leads = await Lead.find(filter)
      .populate("files")
      .sort({ createdAt: -1 });
    res.json({ success: true, leads });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Export all or employee-scoped leads to Excel.
router.get("/export", async (req, res) => {
  try {
    const employeeId = String(req.query.employeeId || "").trim().toUpperCase();
    const filter = employeeId ? { assignedTo: employeeId } : {};
    const leads = await Lead.find(filter).sort({ createdAt: -1 }).lean();
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Leads");
    worksheet.columns = [
      { header: "Lead ID", key: "leadId", width: 18 },
      { header: "Lead Name", key: "leadName", width: 28 },
      { header: "Company", key: "companyName", width: 28 },
      { header: "Contact Person", key: "contactPerson", width: 24 },
      { header: "Phone", key: "phone", width: 18 },
      { header: "Email", key: "email", width: 28 },
      { header: "City", key: "city", width: 18 },
      { header: "Lead Status", key: "status", width: 16 },
      { header: "Work Status", key: "workStatus", width: 16 },
      { header: "Assigned To", key: "assignedToName", width: 22 },
      { header: "Value", key: "value", width: 14 },
      { header: "Follow Up Note", key: "lastFollowUpNote", width: 34 },
    ];
    leads.forEach((lead) => worksheet.addRow(lead));
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", "attachment; filename=\"sales-leads.xlsx\"");
    await workbook.xlsx.write(res);
    res.end();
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
    if (!SALES_EMPLOYEES[assignedTo]) {
      return res.status(400).json({ success: false, message: "Select Thanga Durai or Vignesh." });
    }

    const assignedAt = new Date();
    const update = {
      assignedTo,
      assignedToName: SALES_EMPLOYEES[assignedTo],
      assignedBy,
      assignedAt,
      workStatus: "assigned",
      updatedAt: new Date(Date.now() + 5.5 * 60 * 60 * 1000),
    };
    const result = await Lead.updateMany({ _id: { $in: leadIds } }, { $set: update });
    const leads = await Lead.find({ _id: { $in: leadIds } }).populate("files");
    return res.json({
      success: true,
      count: result.modifiedCount,
      leads,
      message: `${leads.length} lead${leads.length === 1 ? "" : "s"} assigned to ${SALES_EMPLOYEES[assignedTo]}.`,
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
      "notes",
      "lastFollowUpNote",
      "importSource",
    ].forEach((key) => {
      if (req.body[key] === undefined) delete payload[key];
    });
    ["status", "value", "leadDate", "nextMeetingDate", "importRowNumber"].forEach((key) => {
      if (req.body[key] === undefined) delete payload[key];
    });
    if (!manager && !createdByActor) {
      Object.keys(payload).forEach((key) => {
        if (!["status", "workStatus", "lastFollowUpNote", "phone", "contactNumber2", "address", "requirementDetails", "meetingNotes", "googleMapUrl", "googleMapUrl2", "leadDate", "nextMeetingDate"].includes(key)) delete payload[key];
      });
    }
    if (payload.lastFollowUpNote) payload.lastFollowUpAt = new Date();
    if (payload.workStatus === "completed") payload.completedAt = new Date();
    const lead = await Lead.findByIdAndUpdate(
      req.params.id,
      { ...payload, updatedAt: new Date(Date.now() + 5.5 * 60 * 60 * 1000) },
      { new: true }
    ).populate("files");

    if (!lead) return res.status(404).json({ success: false, message: "Lead not found" });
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
