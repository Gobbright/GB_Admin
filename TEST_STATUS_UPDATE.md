# 🎯 Test Lead Status Update - Complete Guide

## Objective
Test that employees can update lead status and it appears everywhere correctly.

---

## 📋 Valid Lead Statuses (Only These 6)

```
1. 🔵 Meeting Scheduled
2. 🟣 Follow-up Pending
3. 🟠 Proposal Sent
4. 🟡 Negotiation
5. 🟢 Converted
6. 🔴 Lost
```

**Important:** Lead status MUST be ONE OF THESE 6 only.

---

## 🔍 Check 1: Verify Lead Status Before Update

### Current Lead Status
```
Lead: Vibha Skin Care
Phone: 6379787868
Location: Trichy

Current Status: follow_up (should be "Follow-up Pending")
```

### Check What Status It Is
```
F12 Console → Paste:

fetch('http://localhost:5001/api/leads', {
  headers: {
    'x-user-id': 'SALES001',
    'x-user-role': 'admin'
  }
})
.then(r => r.json())
.then(d => {
  const lead = d.leads.find(l => l.leadName === 'Vibha Skin Care');
  console.log("Lead Status:", {
    leadName: lead.leadName,
    status: lead.status,
    workStatus: lead.workStatus
  });
})
```

**Expected Output:**
```javascript
Lead Status: {
  leadName: "Vibha Skin Care",
  status: "followup_pending",        ← Should be one of 6
  workStatus: "follow_up"            ← Internal status
}
```

**Verify:**
```
[ ] Status is one of these?
    [ ] meeting_scheduled
    [ ] followup_pending
    [ ] proposal_sent
    [ ] negotiation
    [ ] converted
    [ ] lost
```

If NOT one of these 6 → Data issue, need to fix database

---

## 👤 Step 1: Login as Vignesh (Employee)

```
URL: http://localhost:5173

Current: Logged in as Manager (SALES001)
Action: Logout
Login As: GB2026002 (Vignesh)
Password: (employee password)
```

**After Login:**
```
You should be at: Employee Dashboard
Can see: Attendance, My Work, My Leads sections
```

---

## 📋 Step 2: Go to Assigned Work

```
In Employee Dashboard:
Click: My Work → Today Work (or Assigned Work)
OR
Go to: http://localhost:5173/employee/workspace/work/assigned-work

Expected: See list of leads assigned to you
```

**You Should See:**
```
┌───────────────────────────────────────┐
│ Vibha Skin Care    │ 6379787868      │
│ Status: Follow-up Pending             │
│ [View] [Update Status] [Complete]     │
│                                       │
│ Lead #2            │ Phone...        │
│ Status: ...                           │
│ [View] [Update Status] [Complete]     │
└───────────────────────────────────────┘
```

---

## 🔄 Step 3: Update Lead Status

### Option A: If There's an "Update Status" Button

```
1. Find "Vibha Skin Care" lead in your list
2. Click "Update Status" button
3. Modal/Form opens
4. Select new status from dropdown:
   [ ] Meeting Scheduled
   [ ] Follow-up Pending
   [✓] Proposal Sent ← Select this as example
   [ ] Negotiation
   [ ] Converted
   [ ] Lost
5. Click "Save" or "Update"
6. Expected: Success message, modal closes
```

### Option B: If You Click on Lead to View Details

```
1. Click on "Vibha Skin Care" lead
2. Detail modal opens
3. Look for "Update Status" button or field
4. Click to change status
5. Select new status from dropdown
6. Save changes
```

### Option C: If Status Shows as Buttons

```
1. Click lead
2. See status buttons:
   [ ] Meeting Scheduled
   [✓] Follow-up Pending ← Currently here
   [ ] Proposal Sent
   [ ] Negotiation
   [ ] Converted (Won)
   [ ] Lost
3. Click on "Proposal Sent" to move to that status
4. Confirm the change
```

---

## ✅ Check After Status Update

### Check 1: Confirmation Message
```
After clicking update:
[ ] Green toast appears: "Status updated successfully" ✓
[ ] Modal closes ✓
[ ] Page refreshes ✓
```

### Check 2: Status Changed in Employee View
```
Back on assigned work page:
Find "Vibha Skin Care" lead
Check status field:
[ ] OLD: "Follow-up Pending" ❌
[ ] NEW: "Proposal Sent" ✓
```

### Check 3: Database Updated
```
F12 Console → Paste:

fetch('http://localhost:5001/api/leads', {
  headers: {
    'x-user-id': 'GB2026002',
    'x-user-role': 'employee'
  }
})
.then(r => r.json())
.then(d => {
  const lead = d.leads.find(l => l.leadName === 'Vibha Skin Care');
  console.log("Updated Lead:", {
    leadName: lead.leadName,
    status: lead.status,
    lastStatusUpdateAt: lead.lastStatusUpdateAt,
    lastStatusUpdatedBy: lead.lastStatusUpdatedBy
  });
})
```

**Expected Output:**
```javascript
Updated Lead: {
  leadName: "Vibha Skin Care",
  status: "proposal_sent",              ← NEW status!
  lastStatusUpdateAt: "2026-06-17T...", ← Today's date
  lastStatusUpdatedBy: "GB2026002"      ← Vignesh's ID
}
```

**Verify:**
```
[ ] Status changed to "proposal_sent"? ✓
[ ] lastStatusUpdateAt shows today? ✓
[ ] lastStatusUpdatedBy shows "GB2026002"? ✓
```

---

## 🔄 Check 4: Manager Sees Updated Status

### Login as Manager Again
```
1. Logout from Vignesh
2. Login as: SALES001 (Manager)
3. Password: (manager password)
```

### Check Manager Dashboard
```
Go to: http://localhost:5173/manager/workspace/work/
```

### Check Different Status Pages

**Schedule Meeting Page:**
```
URL: /manager/workspace/work/schedule-meeting
Expected: Vibha should NOT be here (status changed to Proposal)
[ ] Vibha NOT visible? ✓
```

**Proposal Page:**
```
URL: /manager/workspace/work/proposal
Expected: Vibha SHOULD be here now (status is Proposal Sent)
[ ] Vibha visible in this page? ✓
[ ] Shows new status "Proposal Sent"? ✓
```

**Other Pages:**
```
Check other status pages:
- /assign-work: Should NOT show (already assigned)
- /negotiation: Only if status changed to Negotiation
- /won-lost: Only if status is Converted or Lost
```

### Check All Leads View (Super Admin)
```
URL: /super-admin/workspace/my-leads or similar

Look for Vibha Skin Care:
[ ] Shows "Proposal Sent" status? ✓
[ ] Shows "Assigned to Vignesh"? ✓
[ ] Shows update time? ✓
```

---

## 📊 Complete Status Update Flow Test

### Test Path 1: Single Lead Update

```
STEP 1: Manager assigns Vibha to Vignesh
├─ URL: /manager/workspace/work/assign-work
├─ Lead status: Follow-up Pending
├─ Assigned to: Vignesh

STEP 2: Vignesh logs in
├─ URL: /employee/workspace/work/assigned-work
├─ Sees: Vibha with "Follow-up Pending"
├─ Can view details

STEP 3: Vignesh updates status
├─ Changes: Follow-up Pending → Proposal Sent
├─ Clicks: Update Status / Save
├─ Expected: Success message

STEP 4: Vignesh's view updates
├─ Lead still shows in his list
├─ Status now shows: "Proposal Sent"
├─ Database updated with timestamp

STEP 5: Manager checks updated status
├─ Login as Manager
├─ Visit: Proposal Page
├─ Sees: Vibha with status "Proposal Sent"
├─ Sees: "Assigned to Vignesh"
└─ SUCCESS ✓
```

---

## 🎯 Multiple Status Updates Test

### Update 1: Follow-up Pending → Proposal Sent
```
Lead: Vibha Skin Care
Old Status: 🟣 Follow-up Pending
New Status: 🟠 Proposal Sent

Manager See Location:
- /manager/workspace/work/proposal ✓
- /manager/workspace/work/schedule-meeting ✗ (removed)

Employee View:
- Shows: "Proposal Sent" ✓
```

### Update 2: Proposal Sent → Negotiation
```
Lead: Vibha Skin Care
Old Status: 🟠 Proposal Sent
New Status: 🟡 Negotiation

Manager See Location:
- /manager/workspace/work/negotiation ✓
- /manager/workspace/work/proposal ✗ (removed)

Employee View:
- Shows: "Negotiation" ✓
```

### Update 3: Negotiation → Converted (Won)
```
Lead: Vibha Skin Care
Old Status: 🟡 Negotiation
New Status: 🟢 Converted

Manager See Location:
- /manager/workspace/work/won-lost ✓
- /manager/workspace/work/negotiation ✗ (removed)

Employee View:
- Shows: "Converted" ✓
```

---

## ❌ Problem: Status Update Doesn't Work

### Problem 1: No "Update Status" Button Visible

**Check:**
1. Is lead actually assigned to you?
2. Are you viewing the correct lead?
3. Is the page fully loaded?

**Fix:**
1. Hard refresh (Ctrl+F5)
2. Logout and login again
3. Go to assigned work page again

---

### Problem 2: Status Dropdown Shows Wrong Options

**Check:**
1. Should only show 6 options
2. No extra or old statuses

**If you see:**
```
❌ "new"
❌ "contacted"
❌ "qualified"
❌ "closed"
```

These are OLD statuses - DATA ISSUE! Need database cleanup.

**Fix:**
- Read: FINAL_CLEANUP.md
- Run database migration

---

### Problem 3: Update Button Clicked But Nothing Happens

**Check:**
1. Is there network request? (F12 Network tab)
2. What's the response? (200 OK or error?)
3. Any errors in console? (F12 Console)

**Fix:**
1. Check network response
2. If failed (404, 500), backend issue
3. Restart npm run dev

---

### Problem 4: Status Doesn't Update Everywhere

**Check:**
1. Does manager's page show new status?
2. Does employee's page show new status?
3. Does database have new status?

**Fix:**
1. Hard refresh all pages (Ctrl+F5)
2. Clear cache (Ctrl+Shift+Del)
3. Logout and login again

---

## 📝 Test Results Checklist

### Employee Update Test
```
Lead: Vibha Skin Care
Old Status: Follow-up Pending
New Status: Proposal Sent

Before Update:
[ ] Employee sees: "Follow-up Pending" ✓
[ ] Employee can click lead ✓
[ ] Update button exists ✓

During Update:
[ ] Dropdown shows 6 valid statuses ✓
[ ] Can select new status ✓
[ ] Can save/update ✓

After Update:
[ ] Success message appears ✓
[ ] Page refreshes ✓
[ ] Status changes in employee view ✓
[ ] Database updated ✓
[ ] Manager sees new status ✓
[ ] Status shows on correct page ✓
```

### Manager Verification
```
Lead: Vibha Skin Care
Status: Proposal Sent
Assigned: Vignesh

Check Pages:
[ ] Schedule Meeting: NOT visible ✓
[ ] Proposal: VISIBLE ✓
[ ] Negotiation: NOT visible ✓
[ ] Assign Work: NOT visible ✓
[ ] Won/Lost: NOT visible ✓

Check All Leads:
[ ] Shows "Proposal Sent" ✓
[ ] Shows "Assigned to Vignesh" ✓
```

### Database Verification
```
F12 Console Query:
[ ] status = "proposal_sent" ✓
[ ] lastStatusUpdateAt = today ✓
[ ] lastStatusUpdatedBy = "GB2026002" ✓
```

---

## 🎉 Success = Everything Works

```
✅ Employee can update status
✅ Status changes immediately
✅ All 6 status options available
✅ Manager sees updated status
✅ Lead moves to correct page
✅ Database updated with timestamp
✅ No errors anywhere
```

---

## 🆘 If Anything Fails

### Check These Files:
1. **TEST_CHECKLIST.txt** - Quick reference
2. **ASSIGNMENT_ERROR_FIX.md** - General errors
3. **FINAL_CLEANUP.md** - Database issues

---

## ⏱️ Time: 20-30 minutes
## 📝 Difficulty: Medium
## 🎯 Expected: Status updates work perfectly

**START TESTING NOW!** 🚀
