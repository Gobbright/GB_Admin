const router = require("express").Router();
const SalesNotification = require("../models/SalesNotification");
const SalesTarget = require("../models/SalesTarget");
const SalesVisit = require("../models/SalesVisit");
const UserAccount = require("../models/UserAccount");
const { readAuthToken } = require("../utils/authToken");

const SALES_MANAGER_ID = "SALES001";
const SALES_EXECUTIVES = [
  { id: "GB2026001", name: "Thanga Durai", aliases: ["thanga", "thangadurai", "thanga durai", "gb2026001"] },
  { id: "GB2026002", name: "Vignesh", aliases: ["vignesh", "gb2026002"] },
];
const SALES_EXECUTIVE_NAMES = SALES_EXECUTIVES.map((employee) => employee.name);
const COMPLETED_TARGET_TYPE = "Converted";

function monthRange(monthValue = "") {
  const month = /^\d{4}-\d{2}$/.test(String(monthValue)) ? String(monthValue) : new Date().toISOString().slice(0, 7);
  const [yearText, monthText] = month.split("-");
  const year = Number(yearText);
  const monthIndex = Number(monthText) - 1;
  const fromDate = new Date(Date.UTC(year, monthIndex, 1)).toISOString().slice(0, 10);
  const toDate = new Date(Date.UTC(year, monthIndex + 1, 0)).toISOString().slice(0, 10);
  return { month, year, fromDate, toDate };
}

function actorId(actor = {}) {
  return String(actor.employeeId || actor.userId || "").toUpperCase();
}

function canonicalExecutive(value = "") {
  const text = String(value).toLowerCase();
  return SALES_EXECUTIVES.find((employee) => employee.aliases.some((alias) => text.includes(alias)))?.name || "";
}

function executiveAliases(executive = "") {
  if (executive === "Thanga Durai") return ["Thanga Durai", "Thangadurai"];
  return executive ? [executive] : [];
}

function salesExecutiveByName(value = "") {
  const executive = canonicalExecutive(value);
  return SALES_EXECUTIVES.find((employee) => employee.name === executive) || null;
}

async function salesEmployeeById(value = "") {
  const id = String(value || "").trim().toUpperCase();
  const account = await UserAccount.findOne({
    role: "employee",
    status: "active",
    $or: [{ employeeId: id }, { userId: id }],
  }).select("employeeId userId name department team position").lean();
  if (account && /sales/i.test([account.department, account.team, account.position].join(" "))) {
    return { id: String(account.employeeId || account.userId).toUpperCase(), name: account.name };
  }
  return SALES_EXECUTIVES.find((employee) => employee.id === id) || null;
}

function getActor(req, res) {
  const actor = readAuthToken(req);
  if (actor) return actor;
  const fallbackId = String(req.headers["x-user-id"] || "").trim();
  const fallbackRole = String(req.headers["x-user-role"] || "").trim();
  if (fallbackId) {
    return {
      employeeId: fallbackId,
      userId: fallbackId,
      role: fallbackRole,
      name: req.headers["x-user-name"] || "",
    };
  }
  {
    res.status(401).json({ success: false, message: "Please sign in again." });
    return null;
  }
}

function isSalesManager(actor = {}) {
  return actor.role === "super_admin" || actorId(actor) === SALES_MANAGER_ID;
}

function actorExecutive(actor = {}) {
  return canonicalExecutive(`${actorId(actor)} ${actor.name || ""}`);
}

function canReadExecutive(actor, executive) {
  return isSalesManager(actor) || actorExecutive(actor) === executive;
}

function scopedExecutive(req, actor) {
  if (isSalesManager(actor)) return canonicalExecutive(req.query.executive || "");
  return actorExecutive(actor);
}

function normalizeVisitBody(body = {}, actor = {}) {
  const requestedExecutive = canonicalExecutive(body.salesExecutive);
  const salesExecutive = isSalesManager(actor) ? requestedExecutive : actorExecutive(actor);
  if (!SALES_EXECUTIVE_NAMES.includes(salesExecutive)) return null;
  return {
    date: body.date,
    salesExecutive,
    clientName: body.clientName,
    contactPerson: body.contactPerson,
    contactNumber: body.contactNumber,
    email: body.email,
    address: body.address,
    city: body.city,
    googleMapUrl: body.googleMapUrl,
    businessType: body.businessType,
    businessTypeOther: body.businessTypeOther,
    businessName: body.businessName,
    areaLocality: body.areaLocality,
    locationLatitude: body.locationLatitude,
    locationLongitude: body.locationLongitude,
    locationDetails: body.locationDetails,
    leadStatus: body.leadStatus,
    nextMeetingDate: body.nextMeetingDate,
    requirementDetails: body.requirementDetails,
    meetingNotes: body.meetingNotes,
    sourceBy: body.sourceBy,
    sourceByOther: body.sourceByOther,
    photoPreview: body.photoPreview,
  };
}

router.get("/visits", async (req, res) => {
  try {
    const actor = getActor(req, res);
    if (!actor) return;
    const executive = scopedExecutive(req, actor);
    if (!isSalesManager(actor) && !executive) {
      return res.status(403).json({ success: false, message: "Sales work access denied." });
    }
    const filter = executive ? { salesExecutive: { $in: executiveAliases(executive) } } : {};
    const records = await SalesVisit.find(filter).sort({ date: -1, createdAt: -1 }).limit(1000).lean();
    return res.json({ success: true, records });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.post("/visits", async (req, res) => {
  try {
    const actor = getActor(req, res);
    if (!actor) return;
    const body = normalizeVisitBody(req.body, actor);
    if (!body) return res.status(403).json({ success: false, message: "Select Vignesh or Thangadurai only." });
    const record = await SalesVisit.create(body);
    return res.status(201).json({ success: true, record });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.put("/visits/:id", async (req, res) => {
  try {
    const actor = getActor(req, res);
    if (!actor) return;
    const current = await SalesVisit.findById(req.params.id);
    if (!current) return res.status(404).json({ success: false, message: "Visit not found." });
    if (!canReadExecutive(actor, current.salesExecutive)) {
      return res.status(403).json({ success: false, message: "You can update only your sales records." });
    }
    const body = normalizeVisitBody({ ...current.toObject(), ...req.body }, actor);
    if (!body) return res.status(403).json({ success: false, message: "Select Vignesh or Thangadurai only." });
    const record = await SalesVisit.findByIdAndUpdate(req.params.id, body, { new: true, runValidators: true });
    return res.json({ success: true, record });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.delete("/visits/:id", async (req, res) => {
  try {
    const actor = getActor(req, res);
    if (!actor) return;
    const current = await SalesVisit.findById(req.params.id);
    if (!current) return res.status(404).json({ success: false, message: "Visit not found." });
    if (!canReadExecutive(actor, current.salesExecutive)) {
      return res.status(403).json({ success: false, message: "You can delete only your sales records." });
    }
    await current.deleteOne();
    return res.json({ success: true });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.get("/targets", async (req, res) => {
  try {
    const actor = getActor(req, res);
    if (!actor) return;
    const filter = isSalesManager(actor)
      ? {}
      : { $or: [{ employeeId: actorId(actor) }, { assigneeId: actorId(actor) }] };
    const records = await SalesTarget.find(filter).sort({ createdAt: -1 }).limit(500).lean();
    return res.json({ success: true, records });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.post("/targets", async (req, res) => {
  try {
    const actor = getActor(req, res);
    if (!actor || !isSalesManager(actor)) return res.status(403).json({ success: false, message: "Only Sales Manager can assign targets." });
    const employee = await salesEmployeeById(req.body.assigneeId || req.body.employeeId)
      || salesExecutiveByName(req.body.executive);
    if (!employee) return res.status(400).json({ success: false, message: "Select an active sales employee." });
    const targetValue = Number(req.body.targetValue || req.body.targetAmount) || 0;
    const range = monthRange(req.body.month);
    const record = await SalesTarget.findOneAndUpdate(
      { employeeId: employee.id, targetType: COMPLETED_TARGET_TYPE, month: range.month },
      {
        $set: {
          assigneeId: employee.id,
          employeeId: employee.id,
          employeeName: employee.name,
          executive: employee.name,
          targetType: COMPLETED_TARGET_TYPE,
          targetValue,
          targetAmount: targetValue,
          fromDate: req.body.fromDate || range.fromDate,
          toDate: req.body.toDate || range.toDate,
          month: range.month,
          year: range.year,
          notes: req.body.notes || "",
          assignedBy: actorId(actor),
          assignedAt: new Date(),
        },
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    );
    return res.status(201).json({ success: true, record });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.put("/targets/:id", async (req, res) => {
  try {
    const actor = getActor(req, res);
    if (!actor || !isSalesManager(actor)) return res.status(403).json({ success: false, message: "Only Sales Manager can update targets." });
    const employee = await salesEmployeeById(req.body.assigneeId || req.body.employeeId)
      || salesExecutiveByName(req.body.executive);
    if (!employee) return res.status(400).json({ success: false, message: "Select an active sales employee." });
    const targetValue = Number(req.body.targetValue || req.body.targetAmount) || 0;
    const range = monthRange(req.body.month);
    const record = await SalesTarget.findByIdAndUpdate(
      req.params.id,
      {
        assigneeId: employee.id,
        employeeId: employee.id,
        employeeName: employee.name,
        executive: employee.name,
        targetType: COMPLETED_TARGET_TYPE,
        targetValue,
        targetAmount: targetValue,
        fromDate: req.body.fromDate || range.fromDate,
        toDate: req.body.toDate || range.toDate,
        month: range.month,
        year: range.year,
        notes: req.body.notes,
      },
      { new: true, runValidators: true },
    );
    if (!record) return res.status(404).json({ success: false, message: "Target not found." });
    return res.json({ success: true, record });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.delete("/targets/:id", async (req, res) => {
  try {
    const actor = getActor(req, res);
    if (!actor || !isSalesManager(actor)) return res.status(403).json({ success: false, message: "Only Sales Manager can delete targets." });
    await SalesTarget.findByIdAndDelete(req.params.id);
    return res.json({ success: true });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.get("/notifications", async (req, res) => {
  try {
    const actor = getActor(req, res);
    if (!actor) return;
    const executive = scopedExecutive(req, actor);
    if (!isSalesManager(actor) && !executive) {
      return res.status(403).json({ success: false, message: "Sales notification access denied." });
    }
    const records = await SalesNotification.find(executive ? { executive: { $in: executiveAliases(executive) } } : {}).sort({ createdAt: -1 }).limit(500).lean();
    return res.json({ success: true, records });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.post("/notifications", async (req, res) => {
  try {
    const actor = getActor(req, res);
    if (!actor || !isSalesManager(actor)) return res.status(403).json({ success: false, message: "Only Sales Manager can assign notifications." });
    const executive = canonicalExecutive(req.body.executive);
    if (!SALES_EXECUTIVE_NAMES.includes(executive)) return res.status(400).json({ success: false, message: "Select Vignesh or Thanga Durai only." });
    const record = await SalesNotification.create({ ...req.body, executive, read: false });
    return res.status(201).json({ success: true, record });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.put("/notifications/:id/read", async (req, res) => {
  try {
    const actor = getActor(req, res);
    if (!actor) return;
    const current = await SalesNotification.findById(req.params.id);
    if (!current) return res.status(404).json({ success: false, message: "Notification not found." });
    if (!canReadExecutive(actor, current.executive)) {
      return res.status(403).json({ success: false, message: "You can update only your notifications." });
    }
    current.read = true;
    await current.save();
    return res.json({ success: true, record: current });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
