const router = require("express").Router();
const Level1PersonDetail = require("../models/Level1PersonDetail");
const Level2PersonDetail = require("../models/Level2PersonDetail");
const Level3PersonDetail = require("../models/Level3PersonDetail");
const Employee = require("../models/Employee");
const UserAccount = require("../models/UserAccount");
const { level1Users, level2Users, level3Users } = require("../utils/roleHierarchy");

const LEVELS = {
  level1: { model: Level1PersonDetail, defaults: level1Users },
  level2: { model: Level2PersonDetail, defaults: level2Users },
  level3: { model: Level3PersonDetail, defaults: level3Users },
};

const OBSOLETE_USER_IDS_BY_LEVEL = {
  level1: ["GB-CHAIRMAN"],
};

function normalizeLevel(value) {
  const normalized = String(value || "").toLowerCase().replace(/[-_\s]/g, "");
  return normalized === "1" || normalized === "level1"
    ? "level1"
    : normalized === "2" || normalized === "level2"
      ? "level2"
      : normalized === "3" || normalized === "level3"
        ? "level3"
        : "";
}

function basePayload(user) {
  return {
    userId: user.userId,
    employeeId: user.userId,
    name: user.name,
    roleTitle: user.roleTitle,
    accessLevel: user.accessLevel,
    department: user.department || "",
    team: user.department || "",
    componentFolder: user.componentFolder,
    access: user.access,
    sections: user.access,
    status: "active",
  };
}

function normalizeProfileImage(value) {
  const image = String(value || "").trim();
  if (!image || image.startsWith("data:")) return "";
  return image.slice(0, 1000);
}

async function enrichFromExistingProfile(payload) {
  const employee = await Employee.findOne({ employeeId: payload.userId }).lean();
  const account = await UserAccount.findOne({ userId: payload.userId }).lean();
  return {
    ...payload,
    name: employee?.name || account?.name || payload.name,
    roleTitle: employee?.designation || employee?.position || payload.roleTitle,
    department: employee?.department || account?.department || payload.department,
    team: account?.team || employee?.department || payload.team,
    email: employee?.email || account?.email || "",
    emailVerified: Boolean(employee?.emailVerified || account?.emailVerified),
    mobile: employee?.mobile || "",
    address: employee?.address || "",
    joiningDate: employee?.joiningDate || undefined,
    salary: employee?.salary || 0,
    profileImage: normalizeProfileImage(account?.profileImage || ""),
    status: employee?.status || account?.status || "active",
  };
}

async function ensureLevelDefaults(levelKey) {
  const level = LEVELS[levelKey];
  const obsoleteUserIds = OBSOLETE_USER_IDS_BY_LEVEL[levelKey] || [];
  if (obsoleteUserIds.length) {
    await level.model.deleteMany({ userId: { $in: obsoleteUserIds } });
  }
  await Promise.all(level.defaults.map(async (user) => {
    const payload = await enrichFromExistingProfile(basePayload(user));
    const {
      access,
      accessLevel,
      componentFolder,
      name,
      profileImage,
      roleTitle,
      sections,
      ...insertPayload
    } = payload;
    const hierarchyFields = {
      name: user.name,
      roleTitle: user.roleTitle,
      accessLevel: user.accessLevel,
      componentFolder: user.componentFolder,
      access: user.access,
      sections: user.access,
    };
    await level.model.findOneAndUpdate(
      { userId: payload.userId },
      { $setOnInsert: insertPayload, $set: { ...hierarchyFields, profileImage } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }));
}

router.get("/:level", async (req, res) => {
  try {
    const levelKey = normalizeLevel(req.params.level);
    if (!levelKey) return res.status(400).json({ success: false, message: "Invalid level." });
    await ensureLevelDefaults(levelKey);
    const people = await LEVELS[levelKey].model.find({}).sort({ userId: 1 }).lean();
    return res.json({ success: true, level: levelKey, people });
  } catch (err) {
    console.error("person-details list error:", err);
    return res.status(500).json({ success: false, message: "Server error." });
  }
});

router.get("/:level/:userId", async (req, res) => {
  try {
    const levelKey = normalizeLevel(req.params.level);
    if (!levelKey) return res.status(400).json({ success: false, message: "Invalid level." });
    await ensureLevelDefaults(levelKey);
    const person = await LEVELS[levelKey].model.findOne({ userId: String(req.params.userId || "").toUpperCase() }).lean();
    if (!person) return res.status(404).json({ success: false, message: "Person details not found." });
    return res.json({ success: true, level: levelKey, person });
  } catch (err) {
    console.error("person-details read error:", err);
    return res.status(500).json({ success: false, message: "Server error." });
  }
});

router.put("/:level/:userId", async (req, res) => {
  try {
    const levelKey = normalizeLevel(req.params.level);
    if (!levelKey) return res.status(400).json({ success: false, message: "Invalid level." });
    const allowedFields = ["name", "roleTitle", "department", "team", "email", "mobile", "address", "joiningDate", "salary", "profileImage", "sections", "documents", "personalDetails", "status"];
    const update = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) update[field] = req.body[field];
    });
    if (update.profileImage !== undefined) update.profileImage = normalizeProfileImage(update.profileImage);
    const person = await LEVELS[levelKey].model.findOneAndUpdate(
      { userId: String(req.params.userId || "").toUpperCase() },
      { $set: update },
      { new: true, runValidators: true },
    ).lean();
    if (!person) return res.status(404).json({ success: false, message: "Person details not found." });
    return res.json({ success: true, level: levelKey, person });
  } catch (err) {
    console.error("person-details update error:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error." });
  }
});

module.exports = router;
