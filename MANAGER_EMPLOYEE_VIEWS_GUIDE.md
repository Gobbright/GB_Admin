# Manager Assigned Today + Employee Dashboard Connection Guide

## 🎯 Overview

We need to create 2 connected views:
1. **Manager Assigned Today** - Manager sees leads assigned TODAY
2. **Employee Dashboard/My Leads** - Employee sees all their assigned leads

---

## 📱 Current Structure

### Manager Dashboard (Already Working ✅)
```
/manager/workspace/work/
├── assign-work          ✅ Unassigned leads
├── schedule-meeting     ✅ Meeting scheduled leads
├── negotiation          ✅ Negotiation leads
├── proposal             ✅ Proposal leads
└── won-lost             ✅ Completed leads
```

### Employee Dashboard (Needs Connection)
```
/employee/workspace/
├── dashboard            ← Employee Dashboard
├── attendance
├── work/
│   └── assigned-work    ← Shows assigned work
├── my-leads             ← Shows their leads
└── leave
```

---

## 🔗 What Needs to Happen

### Step 1: Create "Manager Assigned Today" Page
**Location**: Manager Dashboard
**Shows**: All leads assigned TODAY to any employee
**Features**:
- List of leads assigned today
- Employee who it was assigned to
- Time assigned
- Lead details (name, phone, status)

### Step 2: Employee Dashboard Shows Assigned Leads
**Location**: /employee/workspace/work/assigned-work
**Shows**: Leads assigned TO THIS EMPLOYEE
**Features**:
- All their assigned leads
- Lead details
- Can update status
- Can view full details

### Step 3: Connection
**Manager assigns lead** → **Lead appears in employee's dashboard**

---

## 📂 Files to Create/Update

### Create New Components

#### 1. Manager Assigned Today Page
```
Frontend/src/components/Level2/.../Manager/Work/AssignedTodayPage.jsx

Shows:
- List of all leads assigned today
- Employee name for each
- Time assigned
- Lead company/phone
- Status
```

#### 2. Employee Assigned Work Page
```
Frontend/src/components/Level3/.../Employee/Work/AssignedWorkPage.jsx

Shows:
- List of leads assigned to this employee
- Lead details
- Can click to view/update
- Can change status
```

---

## 🚀 Step-by-Step Implementation

### Step 1: Find Assigned Work View Path
```
Current: /employee/workspace/work/assigned-work
Should show: Leads where assignedTo === currentEmployeeId
```

### Step 2: Create Query to Get Assigned Leads
```javascript
// In leadApi.js or new assignmentApi.js
export async function getMyAssignedLeads() {
  const res = await fetch(`${API_BASE}/leads/my-assigned`, {
    headers: authHeaders()
  });
  return await res.json();
}

export async function getAssignedToday() {
  // Manager only
  const res = await fetch(`${API_BASE}/leads/assigned-today`, {
    headers: authHeaders()
  });
  return await res.json();
}
```

### Step 3: Backend Endpoints Needed
```
GET /api/leads/my-assigned
- Returns leads where assignedTo === currentUserId
- Manager sees all, Employee sees only their own

GET /api/leads/assigned-today
- Returns leads where assignedAt === TODAY
- Manager only
- Shows who assigned it to whom
```

### Step 4: UI Components
```
LeadAssignedTodayTable.jsx
- Shows leads assigned today
- Columns: Company, Phone, Assigned To, Time

EmployeeAssignedLeadsList.jsx
- Shows employee's assigned leads
- Can update status
- Can view details
```

---

## 🔄 Data Flow

```
Manager Assigns Lead
    ↓
POST /api/leads/assign
    ↓
Database Updated (assignedTo, assignedToName, assignedAt)
    ↓
Employee Dashboard Loads
    ↓
GET /api/leads/my-assigned
    ↓
Shows in Employee's "Assigned Work" list
```

---

## 📋 Current Views Status

### ✅ Already Working
- [x] Manager can assign leads
- [x] Database stores assignedTo, assignedToName, assignedAt
- [x] Assign Work page shows unassigned leads
- [x] 5 status tabs work correctly

### ⚠️ Needs Implementation
- [ ] "Manager Assigned Today" view/page
- [ ] Employee sees their assigned leads properly
- [ ] Connection between manager assignment and employee view

### ✅ Backend Support
- [x] POST /api/leads/assign ✓
- [ ] GET /api/leads/my-assigned (check if exists)
- [ ] GET /api/leads/assigned-today (need to add)

---

## 🛠️ Quick Implementation Plan

### Phase 1: Verify Backend (15 min)
```bash
1. Check if GET /api/leads/my-assigned exists
   - If yes: use it
   - If no: create it

2. Add GET /api/leads/assigned-today endpoint
   - Filter: leads where assignedAt === TODAY
   - Manager only
```

### Phase 2: Frontend - Manager View (20 min)
```
1. Create /manager/workspace/work/assigned-today page
2. Show leads assigned TODAY
3. Display: Company, Phone, Assigned To, Time
4. Add to manager dashboard
```

### Phase 3: Frontend - Employee View (20 min)
```
1. Ensure /employee/workspace/work/assigned-work loads correctly
2. Show only employee's assigned leads
3. Display: Company, Phone, Status, Can update
4. Clickable lead cards
```

### Phase 4: Test Connection (15 min)
```
1. Manager assigns lead TODAY
2. Check "Manager Assigned Today" shows it
3. Employee logs in
4. Check assigned work shows their leads
5. Test status update
```

---

## 📚 Related Files to Check

### Backend
- `Backend/routes/leads.js` - Check existing endpoints
- `Backend/models/Lead.js` - Database schema

### Frontend Manager
- `Frontend/src/components/Level2/.../Manager/Work/` - Manager pages

### Frontend Employee
- `Frontend/src/components/Level3/.../Employee/EmployeeWorkspace.jsx` - Employee dashboard
- `Frontend/src/components/Level3/.../Employee/config.js` - Employee menu config

---

## 🔍 Current Implementation

### ✅ Manager Side Works
1. Manager opens `/manager/workspace/work/assign-work`
2. Clicks Assign on a lead
3. Selects employee (Thanga Durai, Vignesh)
4. Lead gets `assignedTo`, `assignedToName`, `assignedAt`
5. Database updated ✓

### ⚠️ Employee Side Partial
1. Employee opens `/employee/workspace/`
2. Goes to "My Work" section
3. Should see their assigned leads
4. **Current issue**: May not be filtering correctly

---

## 📝 What to Add

### Add to Manager Dashboard
```
New Tab: "Assigned Today"
Shows: Leads assigned to ANY employee TODAY
Filter: leads where assignedAt === TODAY
Sort: Most recent first
```

### Enhance Employee Dashboard
```
Current: /employee/workspace/work/assigned-work
Update to show: Only leads assigned to THIS employee
Filter: leads where assignedTo === currentEmployeeId
Display: Company, Phone, Status, Assign Time
Actions: Click to view/update status
```

---

## ✨ Expected Result After Implementation

### Manager Assigned Today Page
```
┌─────────────────────────────────────────────┐
│ Manager Assigned Today                      │
│ Leads assigned to team members today        │
├─────────────────────────────────────────────┤
│ ABC Company       | 9876543210              │
│ Assigned To: Thanga Durai                   │
│ Time: 10:30 AM    | Status: meeting_sched  │
├─────────────────────────────────────────────┤
│ XYZ Corp          | 9876543211              │
│ Assigned To: Vignesh                        │
│ Time: 10:45 AM    | Status: followup_pend  │
└─────────────────────────────────────────────┘
```

### Employee Dashboard
```
┌─────────────────────────────────────────────┐
│ Employee - Thanga Durai                     │
│ Assigned Work (3 leads)                     │
├─────────────────────────────────────────────┤
│ ABC Company       | 9876543210              │
│ Status: meeting_scheduled                   │
│ Assigned: Today 10:30 AM | [View] [Update] │
├─────────────────────────────────────────────┤
│ Lead #3           | 9876543213              │
│ Status: proposal_sent                       │
│ Assigned: Today 11:00 AM | [View] [Update] │
└─────────────────────────────────────────────┘
```

---

## 🎯 Success Criteria

✅ Manager Assigned Today view shows all leads assigned TODAY  
✅ Employee sees only their assigned leads  
✅ Data flows correctly: Manager assigns → Employee sees it  
✅ Status updates in employee view  
✅ No errors in console  
✅ Database data is correct  

---

## 📞 Next Steps

1. **Verify Backend Endpoints**
   - Check if `/api/leads/my-assigned` exists
   - Add `/api/leads/assigned-today` if missing

2. **Create Manager View**
   - Add "Assigned Today" page/component
   - Display leads assigned today

3. **Verify Employee View**
   - Check if `/employee/workspace/work/assigned-work` works
   - Ensure it shows only their leads

4. **Test End-to-End**
   - Assign lead as manager
   - Verify it appears in manager's "Assigned Today"
   - Check employee sees it in their assigned work
   - Test status updates

---

## 📂 Quick Reference

| View | URL | Status | Shows |
|------|-----|--------|-------|
| Manager Assign | `/manager/workspace/work/assign-work` | ✅ Works | Unassigned leads |
| Manager Assigned Today | `/manager/workspace/work/assigned-today` | ⚠️ Need | Today's assignments |
| Employee Assigned | `/employee/workspace/work/assigned-work` | ⚠️ Check | Their assigned leads |
| Employee Dashboard | `/employee/workspace/` | ✅ Works | Employee overview |

---

Ready to implement? Let me know which piece you want to start with!
