# Lead Assignment Workflow - Visual Guide

## 🎯 Complete Flow from Lead to Employee

```
┌──────────────────────────────────────────────────────────────────┐
│                    LEAD ASSIGNMENT WORKFLOW                       │
└──────────────────────────────────────────────────────────────────┘

STEP 1: MANAGER CREATES LEAD
┌────────────────────────────────┐
│  Manager Creates New Lead      │
│  - Name: ABC Company           │
│  - Phone: 9876543210           │
│  - Status: meeting_scheduled   │
│  - assignedTo: null (empty)    │
└────────┬───────────────────────┘
         │
         ▼
STEP 2: MANAGER GOES TO ASSIGN WORK PAGE
┌────────────────────────────────────────────┐
│  URL: /manager/workspace/work/assign-work  │
│                                            │
│  [Table showing unassigned leads]          │
│  ┌──────────────────────────────────────┐  │
│  │ ABC Company │ 9876543210 │ [Assign]  │  │
│  │ XYZ Corp    │ 9876543211 │ [Assign]  │  │
│  └──────────────────────────────────────┘  │
└────────┬─────────────────────────────────┘
         │ (Clicks Assign)
         ▼
STEP 3: MODAL OPENS
┌──────────────────────────────────────┐
│        ASSIGN LEAD MODAL             │
│                                      │
│  Lead: ABC Company                   │
│  Phone: 9876543210                   │
│  Status: meeting_scheduled           │
│                                      │
│  [✓] Thanga Durai (selected)        │
│  [ ] Vignesh                         │
│                                      │
│  Notes: Testing workflow             │
│                                      │
│              [Assign] [Close]        │
└────────┬──────────────────────────────┘
         │ (Clicks Assign)
         ▼
STEP 4: API CALL - POST /api/leads/assign
┌──────────────────────────────────────────────┐
│  Request Body:                               │
│  {                                           │
│    leadIds: ["60d5ec..."],                   │
│    assignedTo: "GB2026001",                  │
│    notes: "Testing workflow"                 │
│  }                                           │
└────────┬───────────────────────────────────┘
         │
         ▼
STEP 5: DATABASE UPDATED
┌────────────────────────────────────────┐
│  Lead Document Updated:                │
│  {                                     │
│    _id: "60d5ec...",                   │
│    leadName: "ABC Company",            │
│    phone: "9876543210",                │
│    status: "meeting_scheduled",        │
│    assignedTo: "GB2026001",  ← NEW   │
│    assignedToName: "Thanga Durai", ← NEW
│    assignedBy: "SALES001",   ← NEW   │
│    assignedAt: "2026-06-17T...",← NEW
│  }                                     │
└────────┬──────────────────────────────┘
         │
         ▼
STEP 6: SUCCESS RESPONSE
┌────────────────────────────────────────┐
│  Response 200 OK:                      │
│  {                                     │
│    success: true,                      │
│    message: "1 lead assigned...",      │
│    leads: [...]                        │
│  }                                     │
└────────┬──────────────────────────────┘
         │ (Toast: "Lead assigned")
         ▼
STEP 7: MANAGER SEES UPDATE
┌──────────────────────────────────────────────┐
│  Page Refreshes Automatically                │
│                                              │
│  [Assign Work Table]                         │
│  ┌─────────────────────────────────────────┐ │
│  │ XYZ Corp │ 9876543211 │ [Assign]      │ │
│  │ (ABC Company removed - now assigned)    │ │
│  └─────────────────────────────────────────┘ │
└────────┬────────────────────────────────────┘
         │
         ▼
STEP 8: EMPLOYEE SEES ASSIGNED LEAD
┌──────────────────────────────────────────────┐
│  Employee Login (Thanga Durai - GB2026001)   │
│  URL: /employee/workspace/work/assigned-work │
│                                              │
│  [My Assigned Work]                          │
│  ┌──────────────────────────────────────────┤
│  │ ABC Company │ 9876543210 │ [View]      │  │
│  └──────────────────────────────────────────┘  │
│                                              │
│  Lead shows with:                            │
│  ✓ Name: ABC Company                         │
│  ✓ Phone: 9876543210                         │
│  ✓ Status: meeting_scheduled                 │
│  ✓ Can view details                          │
│  ✓ Can update status                         │
└──────────────────────────────────────────────┘
         │
         ▼
STEP 9: EMPLOYEE WORKS ON LEAD
┌───────────────────────────────────────┐
│  Employee Can:                        │
│  ✓ View lead details                  │
│  ✓ See contact information            │
│  ✓ See requirements                   │
│  ✓ Update status to next stage        │
│  ✓ Add follow-up notes                │
│  ✓ Mark as complete/converted/lost    │
│  ✗ Cannot reassign to other employee  │
│  ✗ Cannot view other's assigned leads │
└───────────────────────────────────────┘
         │
         ▼
STEP 10: MANAGER SEES PROGRESS
┌──────────────────────────────────────────┐
│  Manager Dashboard - Schedule Meeting Tab  │
│                                           │
│  Shows all meeting_scheduled leads        │
│  Including the assigned ones              │
│  Can track progress by status tabs:       │
│  - assign-work (unassigned)               │
│  - schedule-meeting (scheduled)           │
│  - proposal (sent)                        │
│  - negotiation (active)                   │
│  - won-lost (complete)                    │
└──────────────────────────────────────────┘
```

---

## 👥 User Roles in Assignment

```
┌─────────────────────────────────────────────────────────────┐
│                    WHO CAN DO WHAT?                         │
└─────────────────────────────────────────────────────────────┘

MANAGER (SALES001):
├── Create new leads
├── View ALL leads (assigned and unassigned)
├── Assign leads to employees
├── Reassign leads between employees
├── View all 5 status tabs
│   ├── assign-work (unassigned)
│   ├── schedule-meeting (scheduled)
│   ├── proposal (sent)
│   ├── negotiation (active)
│   └── won-lost (complete)
├── Track employee progress
├── Export lead data
└── See notifications on conversions

EMPLOYEE (GB2026001, GB2026002):
├── View ONLY their assigned leads
├── Update assigned lead status
├── Add meeting notes
├── Add follow-up information
├── Mark lead as complete/won/lost
├── Cannot create new leads
├── Cannot assign leads
├── Cannot view other employee's leads
└── Cannot export data

SUPER ADMIN:
├── Everything manager can do
├── Everything employee can do
├── View GLOBAL all leads
├── Manage all assignments
├── View audit trails
├── Generate reports
└── Manage users
```

---

## 🔄 Status Transitions After Assignment

```
Lead Gets Assigned
       │
       ▼
ASSIGN-WORK PAGE
   (unassigned leads)
       │
       ▼
ASSIGNED TO EMPLOYEE
   ├─ assignedTo: "GB2026001"
   ├─ assignedToName: "Thanga Durai"
   ├─ assignedBy: "SALES001"
   └─ assignedAt: [date]
       │
       ▼
Employee Works on Lead
   └─ Update Status
       │
       ├─→ meeting_scheduled (SCHEDULE-MEETING tab)
       │
       ├─→ followup_pending (stays with employee)
       │
       ├─→ proposal_sent (PROPOSAL tab)
       │
       ├─→ negotiation (NEGOTIATION tab)
       │
       └─→ [Final Decision]
           │
           ├─→ converted (WON-LOST tab) ✓
           │
           └─→ lost (WON-LOST tab) ✗
```

---

## 📊 Data Fields in Assignment

### Before Assignment
```javascript
{
  _id: ObjectId,
  leadName: "ABC Company",
  phone: "9876543210",
  status: "meeting_scheduled",
  assignedTo: null,              // ← EMPTY
  assignedToName: null,          // ← EMPTY
  assignedBy: null,              // ← EMPTY
  assignedAt: null,              // ← EMPTY
}
```

### After Assignment
```javascript
{
  _id: ObjectId,
  leadName: "ABC Company",
  phone: "9876543210",
  status: "meeting_scheduled",
  assignedTo: "GB2026001",       // ← FILLED (Employee ID)
  assignedToName: "Thanga Durai",// ← FILLED (Employee Name)
  assignedBy: "SALES001",        // ← FILLED (Manager ID)
  assignedAt: "2026-06-17T10:...",// ← FILLED (Assignment Date)
}
```

---

## 🎯 The 5-Minute Test Flow

```
1. Navigate to assign-work page
   └─ URL: /manager/workspace/work/assign-work

2. Click "Assign" on Lead #1
   └─ Modal opens

3. Select "Thanga Durai" employee
   └─ Button turns red/selected

4. Click "Assign" button
   └─ Success toast appears
   └─ Modal closes
   └─ Page refreshes

5. Verify Lead #1 removed from table
   └─ Now only has assignedTo value

6. Click "Assign" on Lead #2
   └─ Modal opens

7. Select "Vignesh" employee
   └─ Different from Lead #1

8. Click "Assign" button
   └─ Success toast appears

9. Login as Thanga Durai
   └─ See Lead #1 in assigned work

10. Login as Vignesh
    └─ See Lead #2 in assigned work
```

---

## ✨ Key Points

**Assignment Updates These Fields:**
- ✓ `assignedTo` - Employee ID (GB2026001, GB2026002)
- ✓ `assignedToName` - Employee Name (Thanga Durai, Vignesh)
- ✓ `assignedBy` - Manager ID (SALES001)
- ✓ `assignedAt` - Current timestamp
- ✓ `workStatus` - Changes to "assigned"

**Visible Changes:**
- ✓ Lead removed from assign-work page
- ✓ Lead appears in employee's assigned work
- ✓ Manager can track in status tabs
- ✓ Success notification shown

**Database:**
- ✓ Lead document updated with assignment info
- ✓ Status history recorded
- ✓ Timestamp logged
- ✓ Manager tracked

---

## 🚀 Start Testing

Follow the complete guide in: **ASSIGN_WORK_TEST.md**

Time needed: 15-20 minutes
Expected result: Both leads assigned ✅
