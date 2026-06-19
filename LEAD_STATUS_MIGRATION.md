# Lead Status Migration Guide

## Summary of Changes

The lead management system has been updated with a new, clearer status workflow. All existing leads in the database need to be migrated to the new status values.

## Old Status System
- `follow_up_1`, `follow_up_2`, `follow_up_3`, `close_won`, `close_lost`

## New Status System
1. **meeting_scheduled** - Meeting has been scheduled with the prospect
2. **followup_pending** - Waiting for follow-up action
3. **proposal_sent** - Proposal or quotation has been sent
4. **negotiation** - In active negotiation stage
5. **converted** - Deal has been won/converted
6. **lost** - Prospect is lost or not interested

## Database Migration Steps

### Step 1: Backup Database
```bash
mongodump --uri "your_mongodb_uri" --out "./backup"
```

### Step 2: Update Existing Leads
Run this in MongoDB to update all existing leads:

```javascript
// Update close_won to converted
db.leads.updateMany(
  { status: "closed" },
  { $set: { status: "converted", workStatus: "completed" } }
);

// Update close_lost to lost
db.leads.updateMany(
  { status: "lost" },
  { $set: { status: "lost", workStatus: "pending" } }
);

// Update contacted (follow-ups) to followup_pending
db.leads.updateMany(
  { status: "contacted", workStatus: "follow_up" },
  { $set: { status: "followup_pending" } }
);

// Update any remaining new leads to meeting_scheduled
db.leads.updateMany(
  { status: "new" },
  { $set: { status: "meeting_scheduled", workStatus: "ready" } }
);

// Update any negotiation status
db.leads.updateMany(
  { status: "negotiation", workStatus: { $ne: "completed" } },
  { $set: { status: "negotiation" } }
);
```

### Step 3: Verify Migration
```javascript
// Check lead count by status
db.leads.aggregate([
  { $group: { _id: "$status", count: { $sum: 1 } } },
  { $sort: { _id: 1 } }
]);
```

## Expected Results After Migration

| New Status | Old Status(es) | Typical Work Status |
|-----------|---------------|-------------------|
| meeting_scheduled | new | ready, assigned |
| followup_pending | contacted (follow_up_1/2/3) | follow_up |
| proposal_sent | contacted | in_process |
| negotiation | negotiation | in_process |
| converted | closed (close_won) | completed |
| lost | lost (close_lost) | pending |

## Code Changes Deployed

✅ Backend Model (Lead.js)
- Updated status enum to accept new values

✅ Backend Routes (leads.js)
- Updated LEAD_STATUS_OPTIONS constants
- Updated normalizeStatus() function with new aliases
- Updated normalizeLeadAction() function
- Updated lead creation and update logic
- Updated import template helpers
- Updated notification messages

✅ Frontend Constants (constants.js)
- Added LEAD_STATUS_MAPPING
- Added LEAD_STATUS_OPTIONS

✅ Frontend Filters (leadFilters.js)
- Updated filterLeads() to use new statuses
- Updated getLeadCounts() structure
- Updated getAssignmentStatus() for new status displays

✅ Frontend UI (LeadAssignmentTable.jsx)
- Updated STATUS_CLASSES with colors for new statuses

## Testing the New System

After migration, test these scenarios:

1. **Create a new lead** - Should default to "meeting_scheduled"
2. **Update lead status** - Try transitioning through each status
3. **View assignment page** - Leads should display with correct status badges
4. **Export leads** - Status column should show new status values
5. **Filter leads** - All filter options should work correctly

## Rollback Plan (if needed)

If issues arise, restore from backup:
```bash
mongorestore --uri "your_mongodb_uri" ./backup
```

Then revert the code changes:
```bash
git revert <commit_hash>
```

---

**Status**: Ready for Database Migration
**Date Updated**: 2026-06-17
**Migration Time**: ~5-10 minutes for typical database size
