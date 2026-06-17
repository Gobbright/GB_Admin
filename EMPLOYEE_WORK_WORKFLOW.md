# Employee Work Assignment & Daily Report System

## Overview
Employees should NOT assign work to themselves. Only managers can assign work. Employees view assigned work and submit daily reports.

---

## Workflow

### 1. **Manager Assigns Work**
**Manager Action:**
```
Manager → Work Management → Assign Work
  ↓
Select Employee
  ↓
Enter: Title, Description, Target Amount, Due Date, Priority
  ↓
Click "Assign Work"
  ↓
[Work assigned to employee's queue]
```

**API Endpoint:**
```
POST /api/work/assign
Body: {
  title: "Close 5 new deals",
  description: "Target corporate clients",
  assignedTo: "GB2026001",
  targetAmount: 50000,
  dueDate: "2026-06-17",
  priority: "high"
}
Response: {
  success: true,
  workItem: { id, title, status: "assigned" }
}
```

---

### 2. **Employee Views Today's Work**
**Employee Dashboard → My Work → Today Work**

Shows:
- ✅ Work assigned TODAY ONLY
- Title of each work item
- Priority level
- Target amount (if applicable)
- Status: assigned/pending/in_progress/completed

**API Endpoint:**
```
GET /api/work/assigned/today/:employeeId

Response: {
  success: true,
  date: "2026-06-17",
  workItems: [
    {
      id: "123",
      title: "Close 5 new deals",
      description: "Target corporate clients",
      status: "assigned",
      priority: "high",
      targetDetails: { amount: 50000 },
      dueDate: "2026-06-17"
    }
  ]
}
```

---

### 3. **Employee Views Pending Work (From Yesterday)**
**Employee Dashboard → My Work → Pending**

Shows:
- ❌ Work from YESTERDAY (not assigned today)
- Shows how many days overdue
- Allows marking as completed
- Prevents adding new work

**API Endpoint:**
```
GET /api/work/pending/:employeeId

Response: {
  success: true,
  pendingCount: 3,
  pendingWork: [
    {
      id: "123",
      title: "Old assignment",
      status: "in_progress",
      daysOverdue: 2
    }
  ]
}
```

---

### 4. **Employee Views Daily Report**
**Employee Dashboard → My Work → Report**

**Initially:** EMPTY (no data shown)
**After Manager Assigns Work:** Shows assigned work with target amount

**Shows:**
- Assigned work for today
- Target amount to achieve
- Completed count
- Status (draft/submitted/reviewed)
- Option to submit report

**API Endpoint:**
```
GET /api/work/report/daily/:employeeId

Response: {
  success: true,
  report: {
    employeeId: "GB2026001",
    period: "2026-06-17",
    title: "Daily Report - 2026-06-17",
    content: "",           // Empty initially
    workItems: [          // Populated after assignment
      { id: "123", title: "Close 5 deals", status: "assigned" }
    ],
    targetAmount: 50000,
    completed: 0,
    status: "draft"
  }
}
```

---

### 5. **Employee Submits Daily Report**
**After completing work:**
1. Update each work item status to "completed"
2. Add summary/notes
3. Submit report

**API Endpoints:**

**Update Work Item Status:**
```
PATCH /api/work/work/:workId/status
Body: { status: "completed" }
Response: { success: true, workItem }
```

**Submit Report:**
```
POST /api/work/report/daily/:employeeId
Body: {
  title: "Daily Report - 2026-06-17",
  content: "Completed 5 deals. Total value: 50000"
}
Response: { success: true, report }
```

---

### 6. **View Target Amount**
Shows daily target for employee

**API Endpoint:**
```
GET /api/work/target/:employeeId/:date

Response: {
  success: true,
  target: {
    employeeId: "GB2026001",
    period: "2026-06-17",
    targetAmount: 50000,
    completed: 0,
    pending: 50000
  }
}
```

---

## Employee UI Flow

```
Dashboard
├── Attendance
├── My Work
│   ├── Today Work ← Shows TODAY's assigned work only (EMPTY if nothing assigned)
│   ├── Pending ← Shows YESTERDAY's unfinished work (READ-ONLY)
│   ├── Target ← Shows amount to achieve (50000, 100000, etc.)
│   └── Report ← Daily submission (EMPTY initially, populated after assignment)
├── Leave Request
└── My Details
```

---

## Key Rules

| Rule | Before | After |
|------|--------|-------|
| **Assign Work** | Anyone can assign (❌ WRONG) | Only managers can assign (✅ CORRECT) |
| **Today Work** | Shows everything | Shows TODAY's work ONLY |
| **Daily Report** | Show all data | Empty until work assigned |
| **Pending View** | Not clear | Yesterday's incomplete work |
| **Edit Work** | Employee can edit | Read-only for employees |
| **Target Visible** | Always | After manager assigns |

---

## Data Storage Flow

```
Manager assigns work
  ↓
WorkItem created in DB:
{
  title: "Close 5 deals",
  assignedTo: "GB2026001",
  assignedBy: "SALES001",
  status: "assigned",
  targetDetails: { amount: 50000 },
  createdAt: "2026-06-17T10:00:00Z"
}
  ↓
Employee sees in "Today Work"
  ↓
Employee updates status to "in_progress" / "completed"
  ↓
Employee submits report
  ↓
Report created in DB:
{
  employeeId: "GB2026001",
  type: "daily",
  period: "2026-06-17",
  content: "Completed 5 deals",
  workItems: [{ id, title, status }],
  targetAmount: 50000,
  status: "submitted"
}
  ↓
Manager reviews report
```

---

## API Summary

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | /api/work/assign | Manager assigns work |
| GET | /api/work/assigned/today/:id | Employee views today's work |
| GET | /api/work/pending/:id | Employee views pending work |
| GET | /api/work/report/daily/:id | Employee views daily report |
| POST | /api/work/report/daily/:id | Employee submits report |
| GET | /api/work/target/:id/:date | View target amount |
| PATCH | /api/work/work/:workId/status | Update work status |

---

## Security

✅ **Only managers can assign work** - API checks `x-user-role`
✅ **Employees can only see their assigned work** - Filtered by `assignedTo`
✅ **Cannot edit assigned work** - Read-only in employee view
✅ **Report auto-populated** - Data pulled from `WorkItem` collection
✅ **Yesterday's work protected** - Pending view is read-only

---

## Testing

### Test Manager Assignment
```bash
curl -X POST http://localhost:5001/api/work/assign \
  -H "Content-Type: application/json" \
  -H "x-user-id: SALES001" \
  -H "x-user-role: admin" \
  -d '{
    "title": "Close 5 deals",
    "assignedTo": "GB2026001",
    "targetAmount": 50000,
    "priority": "high"
  }'
```

### Test Employee View
```bash
curl -s http://localhost:5001/api/work/assigned/today/GB2026001 | jq .
```

### Test Daily Report
```bash
curl -s http://localhost:5001/api/work/report/daily/GB2026001 | jq .
```

---

## Example Timeline

**10:00 AM - Manager assigns work**
```
POST /api/work/assign
→ WorkItem created (status: "assigned")
→ Stored in DB
```

**10:15 AM - Employee checks dashboard**
```
GET /api/work/assigned/today/GB2026001
→ See: "Close 5 deals" (status: assigned)
→ See: Target = 50000
```

**10:30 AM - Employee starts work**
```
PATCH /api/work/work/123/status
{ status: "in_progress" }
→ Work item status updated
```

**3:00 PM - Employee completes work**
```
PATCH /api/work/work/123/status
{ status: "completed" }
→ Work marked complete
```

**4:00 PM - Employee submits report**
```
POST /api/work/report/daily/GB2026001
{
  title: "Daily Report",
  content: "Completed 5 deals. Value: 50000"
}
→ Report created & submitted
→ Shows in employee's daily records
```

**5:00 PM - Manager reviews**
```
Manager views employee's report
→ See completed work
→ See target achieved
→ Approve/Review
```

---

## Benefits

✅ **Clear workflow** - Manager assigns, employee executes
✅ **Data integrity** - No self-assignment
✅ **Progress tracking** - Daily reports auto-update with work data
✅ **Target visibility** - Employees see what to achieve
✅ **Pending management** - Yesterday's work doesn't get lost
✅ **Report accuracy** - Based on actual assigned work

---

**Status:** ✅ Complete & Ready for Testing
**Last Updated:** 2026-06-17
