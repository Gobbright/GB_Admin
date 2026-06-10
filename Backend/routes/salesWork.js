const router = require("express").Router();
const SalesNotification = require("../models/SalesNotification");
const SalesTarget = require("../models/SalesTarget");
const SalesVisit = require("../models/SalesVisit");
const { readAuthToken } = require("../utils/authToken");

const SALES_MANAGER_ID = "SALES001";
const SALES_EXECUTIVES = ["Thangadurai", "Vignesh"];

function actorId(actor = {}) {
  return String(actor.employeeId || actor.userId || "").toUpperCase();
}

function canonicalExecutive(value = "") {
  const text = String(value).toLowerCase();
  if (text.includes("gb2026001") || text.includes("thanga")) return "Thangadurai";
  if (text.includes("gb2026002") || text.includes("vignesh")) return "Vignesh";
  return "";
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
  if (!SALES_EXECUTIVES.includes(salesExecutive)) return null;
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
    const filter = executive ? { salesExecutive: executive } : {};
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
    const executive = scopedExecutive(req, actor);
    if (!isSalesManager(actor) && !executive) {
      return res.status(403).json({ success: false, message: "Sales target access denied." });
    }
    const records = await SalesTarget.find(executive ? { executive } : {}).sort({ createdAt: -1 }).limit(500).lean();
    return res.json({ success: true, records });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.post("/targets", async (req, res) => {
  try {
    const actor = getActor(req, res);
    if (!actor || !isSalesManager(actor)) return res.status(403).json({ success: false, message: "Only Sales Manager can assign targets." });
    const executive = canonicalExecutive(req.body.executive);
    if (!SALES_EXECUTIVES.includes(executive)) return res.status(400).json({ success: false, message: "Select Vignesh or Thangadurai only." });
    const record = await SalesTarget.create({ ...req.body, executive });
    return res.status(201).json({ success: true, record });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.put("/targets/:id", async (req, res) => {
  try {
    const actor = getActor(req, res);
    if (!actor || !isSalesManager(actor)) return res.status(403).json({ success: false, message: "Only Sales Manager can update targets." });
    const executive = canonicalExecutive(req.body.executive);
    if (!SALES_EXECUTIVES.includes(executive)) return res.status(400).json({ success: false, message: "Select Vignesh or Thangadurai only." });
    const record = await SalesTarget.findByIdAndUpdate(
      req.params.id,
      {
        executive,
        targetType: req.body.targetType,
        targetValue: req.body.targetValue,
        fromDate: req.body.fromDate,
        toDate: req.body.toDate,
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
    const records = await SalesNotification.find(executive ? { executive } : {}).sort({ createdAt: -1 }).limit(500).lean();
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
    if (!SALES_EXECUTIVES.includes(executive)) return res.status(400).json({ success: false, message: "Select Vignesh or Thangadurai only." });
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
