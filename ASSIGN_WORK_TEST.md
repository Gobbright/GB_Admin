# Assign Work - Complete Testing Guide

## 🎯 Objective
Assign 2 leads to 2 different employees and verify the assignment workflow works correctly.

---

## ✅ Pre-Test Checklist

Before you start, ensure:

```
[ ] Code is pulled - git pull origin main
[ ] Dev server running - npm run dev
[ ] Browser cache cleared - Ctrl+Shift+Del
[ ] Page hard refreshed - Ctrl+F5
[ ] Database has at least 2 leads
[ ] 2 employees exist (Thanga Durai, Vignesh)
```

---

## 📋 Test Plan

### Phase 1: Verify Data Exists
### Phase 2: Go to Assign Work Page
### Phase 3: Assign Lead #1 to Employee #1
### Phase 4: Assign Lead #2 to Employee #2
### Phase 5: Verify Assignments
### Phase 6: Check Employee's View

---

## 🔍 Phase 1: Verify Data Exists

### Check 1: Database Has Leads
**What to do:**
1. Open browser DevTools (F12)
2. Go to Console tab
3. Paste this:
```javascript
fetch('http://localhost:5001/api/leads', {
  headers: {
    'x-user-id': 'SALES001',
    'x-user-role': 'admin'
  }
})
.then(r => r.json())
.then(d => {
  console.log("Total leads:", d.leads?.length);
  console.log("Leads:", d.leads?.slice(0, 5).map(l => ({
    id: l._id,
    name: l.leadName,
    phone: l.phone,
    status: l.status,
    assignedTo: l.assignedTo
  })));
})
```

**Expected Output:**
```javascript
Total leads: 5+ leads
Leads: [
  { id: "...", name: "ABC Company", phone: "9876543210", status: "meeting_scheduled", assignedTo: null },
  { id: "...", name: "XYZ Corp", phone: "9876543211", status: "followup_pending", assignedTo: null },
  ...
]
```

**If No Leads:**
- Create test leads first (see appendix)
- Or migrate database (FINAL_CLEANUP.md)

---

## 📱 Phase 2: Go to Assign Work Page

### Step 1: Navigate to URL
```
http://localhost:5173/manager/workspace/work/assign-work
```

### Step 2: Verify Page Loads
**Check:**
- ✓ Page title shows "Assign Work"
- ✓ Description shows "Leads ready to be assigned to sales team"
- ✓ Table displays with leads
- ✓ "Assign" button visible on each row
- ✓ Phone numbers shown
- ✓ No console errors (F12 → Console)

### Step 3: Check Debug Logs
Open F12 Console, you should see:
```javascript
LeadAssignmentPage Debug: {
  statusFilter: "assignable",
  totalLoaded: 5,
  filtered: 3,
  loading: false,
  statuses: [...]
}
```

**If Not Working:**
- Hard refresh (Ctrl+F5)
- Clear cache (Ctrl+Shift+Del)
- Check console for errors

---

## 👤 Phase 3: Assign Lead #1 to Employee #1

### Step 1: Select First Lead
1. Look at the table
2. Find the first lead (Example: "ABC Company")
3. Note: Phone number, Name, Status

**Lead #1 Details:**
```
Name: _________________ 
Phone: _________________
Status: _________________
```

### Step 2: Click "Assign" Button
1. Click the blue "Assign" button on Lead #1 row
2. Modal should open with lead details

### Step 3: Verify Modal
**Modal should show:**
- ✓ "Assign Lead" title
- ✓ Lead name in subtitle
- ✓ Lead details (phone, location, etc.)
- ✓ Employee selection on right side
- ✓ 2 employees: "Thanga Durai" and "Vignesh"

### Step 4: Select Employee #1
1. Click on "Thanga Durai" button
2. Button should turn red/selected
3. It should show selected state

### Step 5: (Optional) Add Notes
1. In "Add notes" field, type:
```
Testing lead assignment workflow
```

### Step 6: Click "Assign" Button
1. Click the blue "Assign" button at bottom
2. Wait for success toast (should appear)
3. Modal should close

### Step 7: Verify Success
**Check:**
- ✓ Success toast: "Lead assigned successfully"
- ✓ Modal closed
- ✓ Back on assign-work page
- ✓ Page refreshed with updated data
- ✓ Lead #1 no longer in table (already assigned)

---

## 👤 Phase 4: Assign Lead #2 to Employee #2

### Step 1: Select Second Lead
1. Now table should show fewer leads (Lead #1 removed)
2. Find second lead (Example: "XYZ Corp")
3. Click its "Assign" button

**Lead #2 Details:**
```
Name: _________________
Phone: _________________
Status: _________________
```

### Step 2: Modal Opens
1. Verify modal shows correct lead name
2. Check all details are correct

### Step 3: Select Different Employee
1. Click on "Vignesh" button
2. Button should turn red/selected
3. This employee should be different from Lead #1

### Step 4: Add Notes (Optional)
```
Second test lead - assigned to different employee
```

### Step 5: Click "Assign"
1. Click blue "Assign" button
2. Wait for success toast

### Step 6: Verify Success
**Check:**
- ✓ Success toast appears
- ✓ Modal closes
- ✓ Lead #2 removed from table
- ✓ Page updated

---

## ✅ Phase 5: Verify Assignments in Database

### Check 1: Verify Lead #1 is Assigned
Open F12 Console, paste:
```javascript
fetch('http://localhost:5001/api/leads', {
  headers: {
    'x-user-id': 'SALES001',
    'x-user-role': 'admin'
  }
})
.then(r => r.json())
.then(d => {
  const leads = d.leads || [];
  const assigned = leads.filter(l => l.assignedTo);
  console.log("Assigned leads:");
  assigned.forEach(l => console.log({
    name: l.leadName,
    assignedTo: l.assignedTo,
    assignedToName: l.assignedToName,
    status: l.status
  }));
})
```

**Expected Output:**
```javascript
Assigned leads:
{ name: "ABC Company", assignedTo: "GB2026001", assignedToName: "Thanga Durai", status: "meeting_scheduled" }
{ name: "XYZ Corp", assignedTo: "GB2026002", assignedToName: "Vignesh", status: "followup_pending" }
```

### Check 2: Verify Assigned Counts
The database should now show:
- ✓ Lead #1 has `assignedTo: "GB2026001"` (Thanga Durai)
- ✓ Lead #1 has `assignedToName: "Thanga Durai"`
- ✓ Lead #2 has `assignedTo: "GB2026002"` (Vignesh)
- ✓ Lead #2 has `assignedToName: "Vignesh"`

---

## 👥 Phase 6: Check Employee's View

### For Thanga Durai (Employee #1):

#### Step 1: Login as Thanga Durai
1. Logout from manager account
2. Login with Employee ID: GB2026001
3. Or navigate to employee workspace

#### Step 2: Go to Assigned Work
```
http://localhost:5173/employee/workspace/work/assigned-work
```

#### Step 3: Verify Lead #1 Appears
**Should see:**
- ✓ Lead #1 ("ABC Company") in the list
- ✓ Phone number visible
- ✓ Status shown
- ✓ Can click to view details

### For Vignesh (Employee #2):

#### Step 1: Login as Vignesh
1. Logout from Thanga Durai account
2. Login with Employee ID: GB2026002

#### Step 2: Go to Assigned Work
```
http://localhost:5173/employee/workspace/work/assigned-work
```

#### Step 3: Verify Lead #2 Appears
**Should see:**
- ✓ Lead #2 ("XYZ Corp") in the list
- ✓ Phone number visible
- ✓ Status shown
- ✓ Can click to view details

---

## ✨ Final Verification Checklist

```
Assignment #1:
[ ] Lead assigned to Thanga Durai
[ ] Manager can see assignment
[ ] Employee sees in their assigned work
[ ] Phone number visible
[ ] Status correct
[ ] Can view lead details

Assignment #2:
[ ] Lead assigned to Vignesh
[ ] Manager can see assignment
[ ] Employee sees in their assigned work
[ ] Phone number visible
[ ] Status correct
[ ] Can view lead details

Database:
[ ] Both leads have assignedTo field
[ ] assignedToName is correct
[ ] assignedAt timestamp present
[ ] assignedBy is manager ID
```

---

## 🆘 Troubleshooting

### Problem: "Lead assigned successfully" toast doesn't appear
**Solution:**
- Check network tab (F12 → Network)
- Look for POST to `/api/leads/assign`
- Check response status (should be 200)
- Check response has `success: true`

### Problem: Modal doesn't show employee options
**Solution:**
- Check SALES_EMPLOYEES in constants.js has 2 employees
- Verify employee IDs are correct
- Check console for errors

### Problem: Lead still in table after assignment
**Solution:**
- Reload page (Ctrl+F5)
- Check if lead actually got assignedTo value
- Verify in console query above

### Problem: Employee can't see assigned lead
**Solution:**
- Check employee ID matches assignedTo value
- Verify employee is logged in with correct ID
- Check if lead status is not "converted" or "lost"

---

## 📊 Success = All Checkpoints Passed

| Phase | Checkpoint | Status |
|-------|-----------|--------|
| 1 | Database has 2+ leads | [ ] |
| 2 | Assign work page loads | [ ] |
| 3 | Lead #1 assigned to Employee #1 | [ ] |
| 4 | Lead #2 assigned to Employee #2 | [ ] |
| 5 | Database shows assignments | [ ] |
| 6 | Both employees see their leads | [ ] |

---

## 📝 Test Results

**Date**: _______________
**Tester**: _______________

**Lead #1:**
```
Name: _________________________
Assigned To: _________________________
Status: _________________________
Result: ✓ PASS / ✗ FAIL
```

**Lead #2:**
```
Name: _________________________
Assigned To: _________________________
Status: _________________________
Result: ✓ PASS / ✗ FAIL
```

**Overall Result: ✓ PASS / ✗ FAIL**

---

## 🎉 If All Tests Pass

Your system is working! Next steps:
1. Run database migration (FINAL_CLEANUP.md)
2. Deploy to production (READY_FOR_DEPLOYMENT.md)
3. Train team on new system

---

**Time Required**: 15-20 minutes
**Difficulty**: Easy (just clicking and verifying)
**Required**: At least 2 leads in database

Start testing now! 🚀
