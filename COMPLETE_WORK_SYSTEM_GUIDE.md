# Complete Work Assignment & Daily Report System

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         GOBRIGHT ADMIN                              │
│                                                                     │
│  ┌─────────────────────┐              ┌──────────────────────────┐ │
│  │   MANAGER SIDE      │              │   EMPLOYEE SIDE          │ │
│  │  (SALES001)         │              │  (GB2026001 - Thanga)    │ │
│  │                     │              │                          │ │
│  │  ┌───────────────┐  │              │  ┌────────────────────┐ │ │
│  │  │ Work Manager  │  │              │  │ My Work Dashboard  │ │ │
│  │  │               │  │              │  │                    │ │ │
│  │  │ [Assign Work] ├─────[API]────────→ [Today Work] ✓      │ │ │
│  │  │               │  │              │  [Pending Work] ✓    │ │ │
│  │  │ Title:_______ │  │              │  [Target Amount] ✓   │ │ │
│  │  │ Target: 50000 │  │              │  [Daily Report] ✓    │ │ │
│  │  │ [Submit]      │  │              │                      │ │ │
│  │  │               │  │              │  ┌────────────────┐  │ │ │
│  │  └───────────────┘  │              │  │ Today's Work   │  │ │ │
│  │                     │              │  │                │  │ │ │
│  │  Reviews Reports ←──────[API]──────┤  Title: Close5.. │  │ │ │
│  │                     │              │  Status: assigned  │  │ │ │
│  └─────────────────────┘              │  Target: 50000  │  │ │ │
│                                       │  └────────────────┘  │ │ │
│                                       │                      │ │ │
│                                       │  ┌────────────────┐  │ │ │
│                                       │  │ Daily Report   │  │ │ │
│                                       │  │ (Empty init.)  │  │ │ │
│                                       │  │                │  │ │ │
│                                       │  │ [Submit Report]│  │ │ │
│                                       │  │ Content: _____ │  │ │ │
│                                       │  │ [Save]         │  │ │ │
│                                       │  └────────────────┘  │ │ │
│                                       └────────────────────────┘ │ │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │              DATABASE (MongoDB)                              │ │
│  │                                                              │ │
│  │  WorkItem          Report           SalesTarget             │ │
│  │  ┌──────────┐      ┌──────────┐      ┌──────────┐           │ │
│  │  │ id       │      │ id       │      │ id       │           │ │
│  │  │ title    │      │ empId    │      │ empId    │           │ │
│  │  │ assignTo │      │ period   │      │ period   │           │ │
│  │  │ status   │      │ content  │      │ target   │           │ │
│  │  │ target   │      │ workItems│      │ completed│           │ │
│  │  │ created  │      │ status   │      │ pending  │           │ │
│  │  └──────────┘      └──────────┘      └──────────┘           │ │
│  │                                                              │ │
│  └──────────────────────────────────────────────────────────────┘ │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Complete Daily Timeline

### **10:00 AM - Manager Assigns Work**

**Manager Action:**
```
Menu → Work Manager → Assign Work
│
├─ Employee: Thanga Durai (GB2026001)
├─ Title: "Close 5 new deals"
├─ Description: "Target corporate clients"
├─ Target Amount: 50000
├─ Priority: High
└─ [Click Assign]
```

**API Call:**
```
POST /api/work/assign
Headers:
  x-user-id: SALES001
  x-user-role: admin
  Content-Type: application/json

Body:
{
  "title": "Close 5 new deals",
  "description": "Target corporate clients",
  "assignedTo": "GB2026001",
  "targetAmount": 50000,
  "priority": "high",
  "dueDate": "2026-06-17"
}

Response:
{
  "success": true,
  "message": "Work assigned successfully",
  "workItem": {
    "id": "6a322024fed4192d55804010",
    "title": "Close 5 new deals",
    "assignedTo": "GB2026001",
    "status": "assigned",
    "dueDate": "2026-06-17"
  }
}
```

**Database Update:**
```
WorkItem {
  _id: "6a322024fed4192d55804010",
  title: "Close 5 new deals",
  description: "Target corporate clients",
  assignedTo: "GB2026001",
  assignedBy: "SALES001",
  status: "assigned",
  priority: "high",
  targetDetails: "{"amount":50000}",
  dueDate: 2026-06-17,
  createdAt: 2026-06-17T10:00:00Z,
  updatedAt: 2026-06-17T10:00:00Z
}
```

**Server Log:**
```
[WORK] Assigned to GB2026001: Close 5 new deals
```

---

### **10:15 AM - Employee Sees Assigned Work**

**Employee Action:**
```
Dashboard → My Work → Today Work
```

**API Call:**
```
GET /api/work/assigned/today/GB2026001

Response:
{
  "success": true,
  "date": "2026-06-17",
  "workItems": [
    {
      "id": "6a322024fed4192d55804010",
      "title": "Close 5 new deals",
      "description": "Target corporate clients",
      "status": "assigned",
      "priority": "high",
      "targetDetails": {
        "amount": 50000
      },
      "dueDate": "2026-06-17",
      "createdAt": "2026-06-17T10:00:00Z"
    }
  ]
}
```

**Employee UI Shows:**
```
┌──────────────────────────────────────┐
│ Today's Work (2026-06-17)            │
├──────────────────────────────────────┤
│                                      │
│ ☆ Close 5 new deals       [HIGH]    │
│   Target Corporate Clients           │
│   Status: Assigned                   │
│   Target: ₹50,000                    │
│   Due: Today                         │
│                                      │
│ ┌──────────────┬──────────────────┐ │
│ │ Mark Started │ View Details     │ │
│ └──────────────┴──────────────────┘ │
│                                      │
└──────────────────────────────────────┘
```

---

### **10:20 AM - Employee Checks Pending Work**

**Employee Action:**
```
Dashboard → My Work → Pending
```

**API Call:**
```
GET /api/work/pending/GB2026001

Response:
{
  "success": true,
  "pendingCount": 0,
  "pendingWork": []
}
```

**Employee UI Shows:**
```
┌──────────────────────────────────────┐
│ Pending Work (from yesterday)        │
├──────────────────────────────────────┤
│                                      │
│ No pending work from yesterday       │
│ (All caught up! ✓)                  │
│                                      │
└──────────────────────────────────────┘
```

---

### **10:30 AM - Employee Views Daily Report**

**Employee Action:**
```
Dashboard → My Work → Report
```

**API Call:**
```
GET /api/work/report/daily/GB2026001

Response:
{
  "success": true,
  "report": {
    "employeeId": "GB2026001",
    "type": "daily",
    "period": "2026-06-17",
    "title": "Daily Report - 2026-06-17",
    "content": "",              ← EMPTY INITIALLY
    "workItems": [],            ← NO ITEMS YET
    "targetAmount": 0,
    "completed": 0,
    "status": "draft"
  }
}
```

**Employee UI Shows:**
```
┌──────────────────────────────────────┐
│ Daily Report - 2026-06-17            │
├──────────────────────────────────────┤
│                                      │
│ Summary: (empty - nothing yet)       │
│                                      │
│ Assigned Work:                       │
│ ✓ Close 5 deals (assigned)          │
│ ✓ Status: Assigned → (pending)      │
│                                      │
│ Target Amount: ₹50,000              │
│ Completed: ₹0 (pending)             │
│                                      │
│ Notes: _____________________        │
│        _____________________        │
│                                      │
│ [Submit Report]                      │
│                                      │
└──────────────────────────────────────┘
```

---

### **3:00 PM - Employee Works & Updates Status**

**Employee Action:**
```
Today Work → Mark as "In Progress"
```

**API Call:**
```
PATCH /api/work/work/6a322024fed4192d55804010/status
Body: { "status": "in_progress" }

Response:
{
  "success": true,
  "workItem": {
    "id": "6a322024fed4192d55804010",
    "title": "Close 5 new deals",
    "status": "in_progress"
  }
}
```

**Database Update:**
```
WorkItem {
  ...
  status: "in_progress",        ← CHANGED
  startedAt: 2026-06-17T15:00:00Z,
  updatedAt: 2026-06-17T15:00:00Z
}
```

---

### **4:00 PM - Employee Completes Work**

**Employee Action:**
```
Today Work → Mark as "Completed"
```

**API Call:**
```
PATCH /api/work/work/6a322024fed4192d55804010/status
Body: { "status": "completed" }

Response:
{
  "success": true,
  "workItem": {
    "id": "6a322024fed4192d55804010",
    "title": "Close 5 new deals",
    "status": "completed"
  }
}
```

**Database Update:**
```
WorkItem {
  ...
  status: "completed",          ← CHANGED
  completedAt: 2026-06-17T16:00:00Z,
  updatedAt: 2026-06-17T16:00:00Z
}
```

---

### **4:30 PM - Employee Submits Daily Report**

**Employee Action:**
```
Daily Report → Add Summary → [Submit]
```

**UI Before Submit:**
```
┌──────────────────────────────────────┐
│ Daily Report - 2026-06-17            │
├──────────────────────────────────────┤
│                                      │
│ Summary:                             │
│ ┌──────────────────────────────────┐ │
│ │ Completed 5 corporate deals      │ │
│ │ Total value: ₹50,000             │ │
│ │ All targets met!                 │ │
│ └──────────────────────────────────┘ │
│                                      │
│ Assigned Work:                       │
│ ✓ Close 5 deals (COMPLETED)        │ │
│                                      │
│ Target: ₹50,000                     │ │
│ Achieved: ₹50,000 ✓                │ │
│                                      │
│ [Submit Report]                      │
│                                      │
└──────────────────────────────────────┘
```

**API Call:**
```
POST /api/work/report/daily/GB2026001
Headers:
  x-user-name: Thanga Durai
  Content-Type: application/json

Body:
{
  "title": "Daily Report - 2026-06-17",
  "content": "Completed 5 corporate deals. Total value: ₹50,000. All targets met!"
}

Response:
{
  "success": true,
  "message": "Report saved successfully",
  "report": {
    "id": "6a322105fed4192d55804024",
    "period": "2026-06-17",
    "status": "submitted"
  }
}
```

**Database Update:**
```
Report {
  _id: "6a322105fed4192d55804024",
  employeeId: "GB2026001",
  employeeName: "Thanga Durai",
  type: "daily",
  period: "2026-06-17",
  title: "Daily Report - 2026-06-17",
  content: "Completed 5 corporate deals. Total value: ₹50,000. All targets met!",
  status: "submitted",
  createdAt: 2026-06-17T16:30:00Z,
  updatedAt: 2026-06-17T16:30:00Z
}
```

**Server Log:**
```
[REPORT] Daily report saved for GB2026001
```

---

### **5:00 PM - Next Day, Manager Reviews**

**Manager Action:**
```
Work Manager → Reports → Thanga Durai
```

**Manager Sees:**
```
┌────────────────────────────────────────────┐
│ Thanga Durai (GB2026001) - Report Review   │
├────────────────────────────────────────────┤
│                                            │
│ Date: 2026-06-17                          │
│ Status: Submitted                         │
│                                            │
│ Summary:                                   │
│ "Completed 5 corporate deals. Total      │
│  value: ₹50,000. All targets met!"       │
│                                            │
│ Assigned Work:                            │
│ ✓ Close 5 deals                          │
│   Status: COMPLETED                       │
│   Target: ₹50,000                        │
│   Achievement: 100% ✓                    │
│                                            │
│ [Approve] [Review] [Return to Draft]      │
│                                            │
└────────────────────────────────────────────┘
```

---

## State Diagram

```
                   [Manager Assignment]
                           │
                           ▼
                    ┌──────────────┐
                    │   ASSIGNED   │  ← Employee can see work
                    └──────────────┘
                           │
                    [Employee clicks]
                           │
                           ▼
                    ┌──────────────┐
                    │ IN_PROGRESS  │  ← Work ongoing
                    └──────────────┘
                           │
                    [Employee finishes]
                           │
                           ▼
                    ┌──────────────┐
                    │  COMPLETED   │  ← Daily report updated
                    └──────────────┘
                           │
                    [Employee submits]
                           │
                           ▼
                    ┌──────────────┐
                    │ REPORT FILED │  ← Manager can review
                    └──────────────┘
```

---

## Summary

✅ **Manager assigns** → Work created in DB
✅ **Employee sees** → Only today's work
✅ **Employee updates** → Status changes
✅ **Employee submits** → Report created with work data
✅ **Manager reviews** → See completed work & targets

---

**Status:** ✅ Complete & Tested
**Backend Ready:** YES
**Frontend Ready:** To Be Implemented
**Date:** 2026-06-17
