# Lead Status Implementation - Complete Setup Guide

## Overview

The lead management system has been completely restructured with a new 6-stage workflow. This document covers the implementation, database migration, and page structure.

---

## 1. New Lead Status Workflow

### Status Definitions
| Status | Description | Work Status | Page |
|--------|-------------|-------------|------|
| **meeting_scheduled** | Initial stage - Meeting scheduled with prospect | assigned | Schedule Meeting |
| **followup_pending** | Waiting for follow-up action | follow_up | Follow-up Pending |
| **proposal_sent** | Proposal/Quotation sent to prospect | in_process | Proposal Sent |
| **negotiation** | Active negotiation phase | in_process | Negotiation |
| **converted** | Deal won/converted | completed | Won/Lost |
| **lost** | Lost/Not interested/Future opportunity | pending | Won/Lost |

---

## 2. Manager Dashboard Pages (http://localhost:5173/manager/workspace/work/)

### Pages Created/Updated

#### **assign-work** - Assign New Leads
- Shows: Leads with status != converted && lost (unassigned & assigned)
- Filter: `assignable`
- Purpose: Assign leads to sales team members
- Shows assigned and unassigned open leads

#### **schedule-meeting**
- Shows: Only `meeting_scheduled` leads
- Filter: `meeting_scheduled`
- Purpose: View and manage leads scheduled for meetings
- Count: Filtered by status

#### **negotiation**
- Shows: Only `negotiation` leads
- Filter: `negotiation`
- Purpose: Track active negotiations
- Count: Filtered by status

#### **proposal**
- Shows: Only `proposal_sent` leads
- Filter: `proposal_sent`
- Purpose: Track sent proposals/quotations
- Count: Filtered by status

#### **won-lost**
- Shows: `converted` OR `lost` leads
- Filter: `won_lost`
- Purpose: View completed (won) and failed (lost) leads
- Count: Shows total conversions and losses

---

## 3. Super Admin Dashboard (http://localhost:5173/super-admin/workspace/my-leads/)

### All Leads Page
- View all leads from database with updated statuses
- Filter by status using dropdown
- Search by name, company, phone
- Export to Excel
- Updated status colors:
  - 🔵 meeting_scheduled → Cyan
  - 🟣 followup_pending → Purple
  - 🟠 proposal_sent → Orange
  - 🟡 negotiation → Amber
  - 🟢 converted → Green
  - 🔴 lost → Red

---

## 4. Database Schema Updates

### Lead Model Changes
```javascript
status: {
  enum: ["meeting_scheduled", "followup_pending", "proposal_sent", "negotiation", "converted", "lost"],
  default: "meeting_scheduled"
}
```

### Status Tracking
- **statusHistory**: Array tracking all status changes with timestamps
- **workStatus**: Separate tracking for work assignment status
- **followUpStage**: Numbered stage for follow-ups (1-3)

---

## 5. Lead Assignment Flow

### How Assignment Works

1. **Create Lead** → Defaults to `meeting_scheduled`
2. **Assign to Employee** → `assignedTo` field updated
3. **Update Status** → Can transition through workflow
4. **Complete** → Mark as `converted` or `lost`

### Employee Lead View
- Only sees leads assigned to them
- Can update status of assigned leads
- Cannot reassign to others (manager does this)

### Manager View
- Sees all team leads organized by status
- Can assign/reassign leads
- Can view all status stages

### Super Admin View
- Global view of all leads
- Can see all statuses
- Can export complete data

---

## 6. Database Migration (Required)

### Before Production: Run These MongoDB Commands

```javascript
// Backup first
mongodump --uri "your_mongodb_connection_string"

// Update existing leads
db.leads.updateMany(
  { status: "closed" },
  { $set: { status: "converted", workStatus: "completed" } }
);

db.leads.updateMany(
  { status: "lost" },
  { $set: { status: "lost", workStatus: "pending" } }
);

db.leads.updateMany(
  { status: "contacted", workStatus: "follow_up" },
  { $set: { status: "followup_pending" } }
);

db.leads.updateMany(
  { status: "new" },
  { $set: { status: "meeting_scheduled", workStatus: "ready" } }
);

db.leads.updateMany(
  { status: "negotiation", workStatus: { $ne: "completed" } },
  { $set: { status: "negotiation" } }
);

// Verify
db.leads.aggregate([
  { $group: { _id: "$status", count: { $sum: 1 } } },
  { $sort: { _id: 1 } }
]);
```

---

## 7. API Endpoints

### Lead API Routes
- **GET /api/leads** - Fetch all leads (filtered by auth headers)
- **POST /api/leads** - Create new lead
- **PATCH /api/leads/:id** - Update lead status/info
- **POST /api/leads/assign** - Assign leads to employee
- **GET /api/leads/export** - Export to Excel
- **POST /api/leads/import** - Batch import leads

### Status Aliases Supported
The API accepts multiple status variations and normalizes them:
- `meeting_scheduled`, `scheduled meeting`, `schedule`
- `followup_pending`, `follow-up pending`, `pending follow-up`
- `proposal_sent`, `quotation sent`, `proposal / quotation sent`
- `negotiation`, `negotiate`
- `converted`, `convert`, `close_won`, `closed won`, `won`
- `lost`, `not_interested`, `close_lost`, `closed lost`

---

## 8. Frontend Components

### Key Components Updated

#### LeadAssignmentPage
- Accepts `statusFilter` prop
- Filters displayed leads by status
- Updates counts automatically

#### SalesTeamAdminLayout
- Tabs for each status stage
- Live counts of leads per stage
- Dynamically loads leads from API

#### AllLeadsView (Super Admin)
- Dropdown filter for status
- Search functionality
- Excel export
- Updated color coding

#### Admin.jsx (Manager Dashboard)
- Tab navigation with counts
- Dynamic page rendering
- Status-based filtering

---

## 9. Testing Checklist

- [ ] Create new lead → defaults to "meeting_scheduled"
- [ ] Update lead status → transitions work correctly
- [ ] Assign lead → appears in employee's list
- [ ] Manager schedule-meeting tab → shows only meeting_scheduled leads
- [ ] Manager proposal tab → shows only proposal_sent leads
- [ ] Manager negotiation tab → shows only negotiation leads
- [ ] Manager won-lost tab → shows converted + lost leads
- [ ] Super-admin All Leads → shows all with correct colors
- [ ] Filter by status → works correctly
- [ ] Export Excel → includes new statuses
- [ ] Import from Excel → recognizes new status values

---

## 10. Status Color Scheme

```css
meeting_scheduled  → Cyan   (bg-cyan-100 text-cyan-800)
followup_pending   → Purple (bg-purple-100 text-purple-800)
proposal_sent      → Orange (bg-orange-100 text-orange-800)
negotiation        → Amber  (bg-amber-100 text-amber-800)
converted          → Green  (bg-green-100 text-green-800)
lost               → Red    (bg-red-100 text-red-800)
```

---

## 11. Known Issues & Resolutions

### Old Status Data in Database
If you see old statuses like `new`, `contacted`, `closed`:
- Run migration scripts above
- Or update manually: `db.leads.updateMany({status: "old_value"}, {$set: {status: "new_value"}})`

### Employee Can't See Their Leads
- Check if lead is assigned to correct employeeId
- Verify user session has correct employeeId
- Check filters aren't hiding the lead

### Counts Not Updating
- Refresh page (F5)
- Check browser console for errors
- Verify MongoDB has updated statuses

---

## 12. File Changes Summary

### Backend Files
- `Backend/models/Lead.js` - Updated status enum
- `Backend/routes/leads.js` - Updated normalization & routing logic

### Frontend Files
- `Frontend/src/components/Lead/utils/constants.js` - Added status mapping
- `Frontend/src/components/Lead/utils/leadFilters.js` - Updated filter logic
- `Frontend/src/components/Lead/LeadAssignment/LeadAssignmentPage.jsx` - Added statusFilter prop
- `Frontend/src/components/Lead/LeadAssignment/useLeadAssignment.js` - Exported filterLeads
- `Frontend/src/components/Level1/Chairman/SuperAdmin/Work/AllLeadsView.jsx` - Updated colors
- `Frontend/src/components/Level2/HeadOfSales/Manager/Work/Work/Admin.jsx` - Updated counts
- `Frontend/src/components/Level2/HeadOfSales/Manager/Work/Work/Assign.jsx` - Added status filtering

---

## 13. Rollback Plan

If issues occur:

```bash
# Revert commits
git revert 381f75b  # Lead status update
git revert 5259d92  # Dashboard integration

# Restore database
mongorestore --uri "your_mongodb_uri" ./backup

# Clear browser cache
# Clear sessionStorage
```

---

**Status**: ✅ Ready for Deployment
**Database Migration Required**: ⚠️ Yes - Required before going live
**Testing Needed**: ✅ All pages and filters
**Deployment Date**: 2026-06-17
