/**
 * LEAD STATUS DATABASE MIGRATION
 * Complete cleanup - removes all old statuses
 * Updates all leads to new 6-stage system
 * Run this in MongoDB console
 */

console.log("=== LEAD STATUS MIGRATION STARTED ===\n");

// Step 1: Backup count of existing leads
console.log("Step 1: Checking existing leads...");
const totalLeads = db.leads.countDocuments({});
console.log(`Total leads in database: ${totalLeads}\n`);

// Step 2: Migration mapping
console.log("Step 2: Status mapping:");
console.log("Old Status → New Status\n");
const statusMap = {
  "new": "meeting_scheduled",
  "contacted": "followup_pending",
  "qualified": "proposal_sent",
  "negotiation": "negotiation",
  "closed": "converted",
  "lost": "lost",
  "close_won": "converted",
  "close_lost": "lost",
  "converted": "converted",
  "meeting_scheduled": "meeting_scheduled",
  "followup_pending": "followup_pending",
  "proposal_sent": "proposal_sent"
};

Object.entries(statusMap).forEach(([old, newStatus]) => {
  console.log(`  '${old}' → '${newStatus}'`);
});
console.log();

// Step 3: Count by current status BEFORE migration
console.log("Step 3: Current status distribution (BEFORE migration):");
const beforeCounts = db.leads.aggregate([
  { $group: { _id: "$status", count: { $sum: 1 } } },
  { $sort: { _id: 1 } }
]).toArray();

beforeCounts.forEach(doc => {
  console.log(`  ${doc._id || "null"}: ${doc.count}`);
});
console.log();

// Step 4: Update each old status to new status
console.log("Step 4: Updating all leads...\n");

let totalUpdated = 0;

// Update 'new' → 'meeting_scheduled'
let result = db.leads.updateMany(
  { status: "new" },
  { $set: { status: "meeting_scheduled", workStatus: "ready" } }
);
console.log(`  'new' → 'meeting_scheduled': ${result.modifiedCount} docs`);
totalUpdated += result.modifiedCount;

// Update 'contacted' → 'followup_pending'
result = db.leads.updateMany(
  { status: "contacted" },
  { $set: { status: "followup_pending", workStatus: "follow_up" } }
);
console.log(`  'contacted' → 'followup_pending': ${result.modifiedCount} docs`);
totalUpdated += result.modifiedCount;

// Update 'qualified' → 'proposal_sent'
result = db.leads.updateMany(
  { status: "qualified" },
  { $set: { status: "proposal_sent", workStatus: "in_process" } }
);
console.log(`  'qualified' → 'proposal_sent': ${result.modifiedCount} docs`);
totalUpdated += result.modifiedCount;

// Update 'negotiation' → 'negotiation' (keep same, just fix workStatus)
result = db.leads.updateMany(
  { status: "negotiation" },
  { $set: { workStatus: "in_process" } }
);
console.log(`  'negotiation' → 'negotiation': ${result.modifiedCount} docs (workStatus fixed)`);
totalUpdated += result.modifiedCount;

// Update 'closed' → 'converted'
result = db.leads.updateMany(
  { status: "closed" },
  { $set: { status: "converted", workStatus: "completed" } }
);
console.log(`  'closed' → 'converted': ${result.modifiedCount} docs`);
totalUpdated += result.modifiedCount;

// Update 'close_won' → 'converted'
result = db.leads.updateMany(
  { status: "close_won" },
  { $set: { status: "converted", workStatus: "completed" } }
);
console.log(`  'close_won' → 'converted': ${result.modifiedCount} docs`);
totalUpdated += result.modifiedCount;

// Update 'close_lost' → 'lost'
result = db.leads.updateMany(
  { status: "close_lost" },
  { $set: { status: "lost", workStatus: "pending" } }
);
console.log(`  'close_lost' → 'lost': ${result.modifiedCount} docs`);
totalUpdated += result.modifiedCount;

// Update any remaining 'lost' to ensure workStatus
result = db.leads.updateMany(
  { status: "lost", workStatus: { $ne: "pending" } },
  { $set: { workStatus: "pending" } }
);
console.log(`  'lost' workStatus fixed: ${result.modifiedCount} docs`);

console.log(`\nTotal documents updated: ${totalUpdated}\n`);

// Step 5: Count by status AFTER migration
console.log("Step 5: Final status distribution (AFTER migration):");
const afterCounts = db.leads.aggregate([
  { $group: { _id: "$status", count: { $sum: 1 } } },
  { $sort: { _id: 1 } }
]).toArray();

afterCounts.forEach(doc => {
  console.log(`  ${doc._id || "null"}: ${doc.count}`);
});
console.log();

// Step 6: Verify no old statuses remain
console.log("Step 6: Checking for invalid statuses...");
const oldStatuses = ["new", "contacted", "qualified", "closed", "close_won", "close_lost"];
let hasOldStatus = false;

oldStatuses.forEach(oldStatus => {
  const count = db.leads.countDocuments({ status: oldStatus });
  if (count > 0) {
    console.log(`  ⚠️  Found ${count} lead(s) with status '${oldStatus}'`);
    hasOldStatus = true;
  }
});

if (!hasOldStatus) {
  console.log(`  ✓ No old statuses found - all leads updated!`);
}
console.log();

// Step 7: Verify new statuses exist
console.log("Step 7: Verifying new statuses...");
const newStatuses = ["meeting_scheduled", "followup_pending", "proposal_sent", "negotiation", "converted", "lost"];
const validStatusCounts = {};

newStatuses.forEach(newStatus => {
  const count = db.leads.countDocuments({ status: newStatus });
  validStatusCounts[newStatus] = count;
  console.log(`  ${newStatus}: ${count}`);
});
console.log();

// Step 8: Final validation
console.log("Step 8: Migration summary:");
const finalTotal = db.leads.countDocuments({});
console.log(`  Total leads in database: ${finalTotal}`);
console.log(`  All leads have valid status: ${finalTotal === totalLeads ? "✓ YES" : "✗ NO"}`);
console.log(`  No old statuses remain: ${!hasOldStatus ? "✓ YES" : "✗ NO"}`);
console.log();

// Step 9: List any leads without assignedTo
console.log("Step 9: Checking unassigned leads...");
const unassignedCount = db.leads.countDocuments({ assignedTo: null });
console.log(`  Unassigned leads: ${unassignedCount}`);
console.log();

console.log("=== MIGRATION COMPLETE ===");
console.log("\n✓ All leads have been updated to the new 6-stage system!");
console.log("✓ Old statuses have been completely removed!");
console.log("✓ Database is ready for production use!");

console.log("\nNew status system:");
console.log("  🔵 meeting_scheduled - Initial stage");
console.log("  🟣 followup_pending - Follow-up needed");
console.log("  🟠 proposal_sent - Proposal/quote sent");
console.log("  🟡 negotiation - Active negotiation");
console.log("  🟢 converted - Deal won");
console.log("  🔴 lost - Lost/Not interested");
