# 🎯 Assign 5 Leads Test Guide

## Objective
Assign 5 leads to different employees and verify all assignments work correctly.

---

## ✅ Pre-Test Checklist

```
[ ] Code pulled - git pull origin main
[ ] Dev server running - npm run dev
[ ] Browser cache cleared - Ctrl+Shift+Del
[ ] Page hard refreshed - Ctrl+F5
[ ] Database has at least 5 leads
[ ] 2 employees available (Thanga Durai, Vignesh)
[ ] Manager logged in
[ ] No console errors (F12 → Console)
```

---

## 📋 Test Plan

### Phase 1: Open Assign Work Page
### Phase 2: Assign 5 Leads (alternating between 2 employees)
### Phase 3: Verify All Assignments
### Phase 4: Check Employee Views
### Phase 5: Verify "Assigned Today" View

---

## 🚀 Phase 1: Open Page

**URL**: `http://localhost:5173/manager/workspace/work/assign-work`

**Expected:**
- ✅ Page title: "Assign Work"
- ✅ Description: "Leads ready to be assigned to sales team"
- ✅ Table shows leads with:
  - Lead/Company name
  - Contact phone
  - Next date
  - View + Assign buttons
- ✅ At least 5 leads visible

**Console Check (F12):**
```javascript
// You should see debug logs:
{
  statusFilter: "assignable",
  totalLoaded: 5+,
  filtered: 5+,
  loading: false,
  statuses: [...]
}
```

---

## 📝 Phase 2: Assign 5 Leads

### Assignment Plan

| Lead # | Lead Name | Assign To | Status |
|--------|-----------|-----------|--------|
| 1 | ________ | Thanga Durai (GB2026001) | [ ] |
| 2 | ________ | Vignesh (GB2026002) | [ ] |
| 3 | ________ | Thanga Durai (GB2026001) | [ ] |
| 4 | ________ | Vignesh (GB2026002) | [ ] |
| 5 | ________ | Thanga Durai (GB2026001) | [ ] |

### Assignment #1: Lead to Thanga Durai

**Step 1:** Click "Assign" on first lead
```
Expected: Modal opens showing lead details
```

**Step 2:** Verify Modal Shows
- Lead name/company ✓
- Phone number ✓
- Location ✓
- Current status ✓
- Requirements ✓
- 2 employee options ✓

**Step 3:** Select "Thanga Durai"
```
Expected: Button becomes red/selected
```

**Step 4:** (Optional) Add Notes
```
Notes: "Test assignment 1 - Thanga Durai"
```

**Step 5:** Click "Assign" Button
```
Expected:
- Button shows "Assigning..." (loading)
- Success toast appears: "Lead assigned successfully"
- Modal closes
- Page refreshes automatically
```

**Step 6:** Verify Success
```
✅ Success toast visible
✅ Modal closed
✅ Lead removed from table
✅ Fewer leads now showing (5 → 4)
```

**Record:**
```
Lead #1 Name: _____________________
Assigned To: Thanga Durai
Result: ✓ SUCCESS / ✗ FAILED
```

---

### Assignment #2: Lead to Vignesh

**Repeat same process:**
1. Click "Assign" on now-first lead (old lead #2)
2. Verify modal opens
3. Select "Vignesh" (different employee!)
4. Add notes: "Test assignment 2 - Vignesh"
5. Click "Assign"
6. Verify success

**Record:**
```
Lead #2 Name: _____________________
Assigned To: Vignesh
Result: ✓ SUCCESS / ✗ FAILED
```

---

### Assignment #3: Lead to Thanga Durai

Same process, select Thanga Durai again.

**Notes:** "Test assignment 3 - Thanga Durai"

**Record:**
```
Lead #3 Name: _____________________
Assigned To: Thanga Durai
Result: ✓ SUCCESS / ✗ FAILED
```

---

### Assignment #4: Lead to Vignesh

Same process, select Vignesh.

**Notes:** "Test assignment 4 - Vignesh"

**Record:**
```
Lead #4 Name: _____________________
Assigned To: Vignesh
Result: ✓ SUCCESS / ✗ FAILED
```

---

### Assignment #5: Lead to Thanga Durai

Last lead, select Thanga Durai.

**Notes:** "Test assignment 5 - Thanga Durai"

**Record:**
```
Lead #5 Name: _____________________
Assigned To: Thanga Durai
Result: ✓ SUCCESS / ✗ FAILED
```

---

## ✅ Phase 3: Verify All Assignments in Database

### Check Console Query

Open F12 Console and paste:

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
  console.log("Total assigned:", assigned.length);
  console.log("Assigned leads:");
  assigned.slice(0, 5).forEach(l => console.log({
    name: l.leadName,
    assignedTo: l.assignedTo,
    assignedToName: l.assignedToName,
    assignedAt: l.assignedAt
  }));
})
```

**Expected Output:**
```javascript
Total assigned: 5+

Assigned leads:
{ 
  name: "Lead #1 Name", 
  assignedTo: "GB2026001", 
  assignedToName: "Thanga Durai", 
  assignedAt: "2026-06-17T..." 
}
{ 
  name: "Lead #2 Name", 
  assignedTo: "GB2026002", 
  assignedToName: "Vignesh", 
  assignedAt: "2026-06-17T..." 
}
...
```

**Verification:**
- [ ] All 5 shows in console query
- [ ] Each has assignedTo value
- [ ] Each has assignedToName
- [ ] Each has assignedAt timestamp
- [ ] Correct employee for each

---

## 👥 Phase 4: Check Employee Views

### For Thanga Durai (Should have 3 leads)

**Login Steps:**
1. Logout from manager account
2. Login with Employee ID: **GB2026001**
3. Or navigate to employee workspace

**Navigate to Assigned Work:**
```
URL: http://localhost:5173/employee/workspace/work/assigned-work
```

**Expected to See (3 leads):**
- [ ] Lead #1 Name
- [ ] Lead #3 Name
- [ ] Lead #5 Name

**Verify Each Lead:**
- [ ] Lead name visible
- [ ] Phone number visible
- [ ] Status shows
- [ ] Can click to view details
- [ ] Can update status

**Count Check:**
```
Expected: 3 leads assigned to Thanga Durai
Actual: _____ leads shown
```

---

### For Vignesh (Should have 2 leads)

**Login Steps:**
1. Logout from Thanga Durai account
2. Login with Employee ID: **GB2026002**

**Navigate to Assigned Work:**
```
URL: http://localhost:5173/employee/workspace/work/assigned-work
```

**Expected to See (2 leads):**
- [ ] Lead #2 Name
- [ ] Lead #4 Name

**Verify Each Lead:**
- [ ] Lead name visible
- [ ] Phone number visible
- [ ] Status shows
- [ ] Can click to view details

**Count Check:**
```
Expected: 2 leads assigned to Vignesh
Actual: _____ leads shown
```

---

## 📅 Phase 5: Check "Assigned Today" View

### Navigate to Assigned Today
```
URL: http://localhost:5173/manager/workspace/work/ or similar
Look for: "Assigned Today" or "Assignments" section
```

**Expected:**
- [ ] Page/section shows
- [ ] All 5 assigned leads visible
- [ ] Shows assignment time (today)
- [ ] Shows assigned employee
- [ ] Shows lead details

**Count Check:**
```
Expected: 5 leads assigned today
Actual: _____ leads shown
```

---

## 🔍 Phase 6: Error Checking

### Browser Console (F12)
```
[ ] No red error messages
[ ] No failed network requests
[ ] No JavaScript exceptions
[ ] All API calls successful (200 OK)
```

### Network Tab (F12 → Network)
```
POST /api/leads/assign - Status 200 ✓
```

**Check Request/Response:**
1. Click on POST request
2. Request tab: See leadIds, assignedTo, notes
3. Response tab: See success: true, message

---

## ✨ Final Verification Checklist

### All 5 Assignments Complete
- [ ] Lead #1 assigned to Thanga Durai ✓
- [ ] Lead #2 assigned to Vignesh ✓
- [ ] Lead #3 assigned to Thanga Durai ✓
- [ ] Lead #4 assigned to Vignesh ✓
- [ ] Lead #5 assigned to Thanga Durai ✓

### Database Verified
- [ ] All 5 have assignedTo value ✓
- [ ] All 5 have assignedToName ✓
- [ ] All 5 have assignedAt timestamp ✓
- [ ] Correct employees matched ✓

### Employee Views Verified
- [ ] Thanga Durai sees 3 leads ✓
- [ ] Vignesh sees 2 leads ✓
- [ ] No lead visible to wrong employee ✓

### Assigned Today View
- [ ] Shows all 5 leads ✓
- [ ] Shows assignment time ✓
- [ ] Shows assigned employee ✓

### No Errors
- [ ] No console errors ✓
- [ ] No failed API calls ✓
- [ ] All success toasts shown ✓

---

## 📊 Test Results Summary

**Date**: _______________
**Tester**: _______________
**Manager**: _______________

### Assignments Completed
```
✓ Assignment #1: _________________ → Thanga Durai
✓ Assignment #2: _________________ → Vignesh
✓ Assignment #3: _________________ → Thanga Durai
✓ Assignment #4: _________________ → Vignesh
✓ Assignment #5: _________________ → Thanga Durai
```

### Database Verification
```
✓ All 5 leads have assignedTo field
✓ All 5 leads have assignedToName field
✓ All 5 leads have assignedAt timestamp
✓ Employee assignments match expected
```

### Employee Views
```
✓ Thanga Durai sees 3 leads (1, 3, 5)
✓ Vignesh sees 2 leads (2, 4)
✓ No visibility errors
```

### Assigned Today
```
✓ View shows all 5 assignments
✓ Times and employees correct
```

### Overall Result
```
✓ PASS / ✗ FAIL
```

### Notes
```
_________________________________________________________________
_________________________________________________________________
_________________________________________________________________
```

---

## 🆘 Troubleshooting

### Problem: Assignment fails with error
**Solution:**
1. Check browser console (F12)
2. Note the exact error message
3. Check network tab for failed request
4. Verify manager is logged in
5. Verify employee exists in database

### Problem: Lead not removed from table
**Solution:**
1. Hard refresh (Ctrl+F5)
2. Clear cache (Ctrl+Shift+Del)
3. Check if API call succeeded (network tab)
4. Reload page manually

### Problem: Employee doesn't see lead
**Solution:**
1. Verify employee ID matches assignedTo
2. Check lead status isn't "converted" or "lost"
3. Verify employee login with correct ID
4. Check if page is cached

### Problem: Assigned Today view doesn't show
**Solution:**
1. Check if view exists in your workspace
2. May be under different name (Assignments, Today's Work)
3. Check if page requires different URL path

---

## 🎉 Success = All 5 Assigned & Verified

Once all tests pass, you have verified:
✅ Assignment workflow works correctly
✅ Database updates properly
✅ Employees see their assigned leads
✅ No data corruption
✅ System is stable

---

**Time Required**: 20-30 minutes
**Difficulty**: Easy (step-by-step process)
**Expected Result**: All 5 leads successfully assigned

Start testing now! 🚀
