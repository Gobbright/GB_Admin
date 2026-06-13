require("dotenv").config();
const mongoose = require("mongoose");
const Lead = require("../models/Lead");
const UserAccount = require("../models/UserAccount");

const DEFAULT_EMPLOYEES = [
  { id: "GB2026001", name: "Thanga Durai" },
  { id: "GB2026002", name: "Vignesh" },
];

function dateFromToday(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date;
}

function dateOnly(offset) {
  return dateFromToday(offset).toISOString().slice(0, 10);
}

function followUpsForStage(stage, employeeId) {
  return Array.from({ length: stage }, (_, index) => {
    const currentStage = index + 1;
    return {
      stage: currentStage,
      note: `Follow Up ${currentStage} completed. Customer response captured for next move.`,
      nextDate: dateFromToday(currentStage),
      updatedBy: employeeId,
      updatedAt: dateFromToday(-stage + currentStage),
    };
  });
}

function historyForStage(stage, employeeId) {
  return followUpsForStage(stage, employeeId).map((entry) => ({
    action: `follow_up_${entry.stage}`,
    note: entry.note,
    oldDate: dateFromToday(-entry.stage),
    updateDate: entry.updatedAt,
    nextMeetingDate: entry.nextDate,
    leadStatus: "contacted",
    workStatus: "follow_up",
    followUpStage: entry.stage,
    updatedBy: employeeId,
  }));
}

function pipelineRows(employee) {
  const base = [
    {
      key: "assigned",
      leadName: "Assigned Pipeline Lead",
      companyName: "Assigned Industries",
      status: "new",
      workStatus: "assigned",
      followUpStage: 0,
      note: "Manager assigned work.",
    },
    {
      key: "progress",
      leadName: "Progress Pipeline Lead",
      companyName: "Progress Tools",
      status: "contacted",
      workStatus: "in_process",
      followUpStage: 0,
      note: "Employee started work.",
    },
    {
      key: "pending",
      leadName: "Pending Pipeline Lead",
      companyName: "Pending Motors",
      status: "negotiation",
      workStatus: "pending",
      followUpStage: 0,
      note: "Waiting for customer confirmation.",
    },
    ...[1, 2, 3, 4, 5].map((stage) => ({
      key: `follow-${stage}`,
      leadName: `Follow Up ${stage} Pipeline Lead`,
      companyName: `Follow Stage ${stage} Company`,
      status: "contacted",
      workStatus: "follow_up",
      followUpStage: stage,
      note: `Follow Up ${stage} latest note. Next meeting scheduled.`,
      followUps: followUpsForStage(stage, employee.id),
      statusHistory: historyForStage(stage, employee.id),
      nextMeetingDate: dateFromToday(stage),
      lastFollowUpAt: dateFromToday(0),
    })),
    {
      key: "close-won",
      leadName: "Close Won Pipeline Lead",
      companyName: "Won Engineering",
      status: "closed",
      workStatus: "completed",
      followUpStage: 0,
      note: "Customer confirmed order. Send next move to manager and super admin.",
      completedAt: dateFromToday(0),
      statusHistory: [{
        action: "close_won",
        note: "Customer confirmed order. Next move required.",
        oldDate: dateFromToday(-1),
        updateDate: dateFromToday(0),
        nextMeetingDate: dateFromToday(0),
        leadStatus: "closed",
        workStatus: "completed",
        followUpStage: 0,
        updatedBy: employee.id,
      }],
    },
    {
      key: "close-lost",
      leadName: "Close Lost Pipeline Lead",
      companyName: "Lost Traders",
      status: "lost",
      workStatus: "pending",
      followUpStage: 0,
      note: "Customer rejected due to budget. Reason stored for manager.",
      statusHistory: [{
        action: "close_lost",
        note: "Customer rejected due to budget.",
        oldDate: dateFromToday(-1),
        updateDate: dateFromToday(0),
        nextMeetingDate: dateFromToday(0),
        leadStatus: "lost",
        workStatus: "pending",
        followUpStage: 0,
        updatedBy: employee.id,
      }],
    },
  ];

  return base.map((row, index) => ({
    ...row,
    employee,
    leadId: `PIPE-${employee.id}-${String(index + 1).padStart(2, "0")}`,
    phone: `90000${String(index + 1).padStart(5, "0")}`,
    city: "Chennai",
    areaLocality: "Sales Demo Area",
    address: `${index + 1}, Pipeline Street, Chennai`,
    additionalContactName: `Extra Contact ${index + 1}`,
    additionalContactNumber: `98888${String(index + 1).padStart(5, "0")}`,
    requirementDetails: `${row.leadName} requirement demo data`,
    leadDate: dateFromToday(-index),
    nextMeetingDate: row.nextMeetingDate || dateFromToday(1),
  }));
}

async function salesEmployees() {
  const accounts = await UserAccount.find({
    role: "employee",
    status: "active",
    $or: [{ department: /sales/i }, { team: /sales/i }, { position: /sales/i }],
  }).select("employeeId userId name").lean();
  const rows = accounts.map((account) => ({
    id: String(account.employeeId || account.userId || "").toUpperCase(),
    name: account.name || account.employeeId || account.userId,
  })).filter((account) => account.id);
  return rows.length ? rows : DEFAULT_EMPLOYEES;
}

async function main() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) throw new Error("MONGODB_URI is required");

  await mongoose.connect(uri);
  const employees = await salesEmployees();
  const rows = employees.flatMap(pipelineRows);

  let updated = 0;
  let created = 0;

  for (const row of rows) {
    const payload = {
      leadId: row.leadId,
      leadName: row.leadName,
      companyName: row.companyName,
      contactPerson: row.employee.name,
      phone: row.phone,
      additionalContactName: row.additionalContactName,
      additionalContactNumber: row.additionalContactNumber,
      address: row.address,
      city: row.city,
      areaLocality: row.areaLocality,
      googleMapUrl: `https://maps.google.com/?q=13.08,80.${String(20 + Number(row.leadId.slice(-2))).padStart(2, "0")}`,
      googleMapUrl2: `https://maps.google.com/?q=13.09,80.${String(20 + Number(row.leadId.slice(-2))).padStart(2, "0")}`,
      googleMapUrl3: `https://maps.google.com/?q=13.10,80.${String(20 + Number(row.leadId.slice(-2))).padStart(2, "0")}`,
      googleMapUrl4: `https://maps.google.com/?q=13.11,80.${String(20 + Number(row.leadId.slice(-2))).padStart(2, "0")}`,
      requirementDetails: row.requirementDetails,
      leadDate: row.leadDate,
      nextMeetingDate: row.nextMeetingDate,
      status: row.status,
      workStatus: row.workStatus,
      followUpStage: row.followUpStage,
      followUps: row.followUps || [],
      statusHistory: row.statusHistory || [],
      lastFollowUpNote: row.note,
      lastFollowUpAt: row.lastFollowUpAt,
      completedAt: row.completedAt,
      assignedTo: row.employee.id,
      assignedToName: row.employee.name,
      salesExecutive: row.employee.name,
      assignedBy: "SALES001",
      assignedAt: dateFromToday(-2),
      createdBy: "SALES001",
      sourceBy: "Sales Pipeline Demo",
      updatedAt: new Date(),
    };

    const existing = await Lead.findOne({ leadId: row.leadId }).select("_id").lean();
    await Lead.findOneAndUpdate(
      { leadId: row.leadId },
      { $set: payload },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    if (existing) updated += 1;
    else created += 1;
  }

  const summary = await Lead.aggregate([
    { $match: { leadId: { $regex: /^PIPE-/ } } },
    { $group: { _id: { status: "$status", workStatus: "$workStatus", followUpStage: "$followUpStage" }, count: { $sum: 1 } } },
    { $sort: { "_id.status": 1, "_id.workStatus": 1, "_id.followUpStage": 1 } },
  ]);

  console.log(JSON.stringify({ employees: employees.length, created, updated, summary }, null, 2));
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect().catch(() => null);
  process.exit(1);
});
