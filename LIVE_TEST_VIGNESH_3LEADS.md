# 🎯 LIVE TEST - Assign 3 Leads to Vignesh

## Objective
Assign 3 leads to Vignesh (GB2026002) and verify everything works across all pages.

---

## 📋 Test Setup

**You Already Have:**
```
Lead: Vibha Skin Care
Phone: 6379787868
Location: Trichy
Status: follow_up
Modal is OPEN and ready to assign
```

**Employee Selected:** Vignesh (GB2026002)
**Total Leads to Assign:** 3

---

## 🚀 ASSIGNMENT #1: Vibha Skin Care → Vignesh

### Current State
```
Modal shows:
✓ Client: Vibha Skin Care
✓ Phone: 6379787868
✓ Location: Trichy
✓ Current Status: follow_up
✓ Employee: Vignesh (should be RED/selected)
```

### Step 1: Verify Vignesh is Selected
```
Look at the right side where it says "Employee"
[ ] Thanga Durai - should be WHITE/not selected
[✓] Vignesh - should be RED/SELECTED

If NOT red:
  → Click on Vignesh button to select him
```

### Step 2: Add Notes (Optional)
```
In "Notes" textarea, type:
"Test 1 - Vibha Skin Care"

Or skip if you want (notes are optional)
```

### Step 3: Click "Assign" Button
```
At bottom right, click the red "Assign" button

WATCH what happens:
1. Button shows "Assigning..." (loading) ⏳
2. Wait 2-3 seconds...
3. GREEN TOAST appears ✓
   "Lead assigned successfully"
4. Modal CLOSES automatically ✓
5. You're back to main table ✓
```

### Step 4: Check 1 - Toast Message
```
Did you see green notification?
[ ] YES "Lead assigned successfully" ✓
[ ] NO - ERROR! See troubleshooting below
```

### Step 5: Check 2 - Lead Removed
```
Look at the table
Is "Vibha Skin Care" GONE?
Leads now visible: _____ (should be less than before)
[ ] YES ✓
[ ] NO - Refresh page (Ctrl+F5)
```

### Step 6: Check 3 - Console
```
Press F12 (open DevTools)
Go to Console tab

Look for:
[ ] NO red errors ✓
[ ] NO failed requests ✓
[ ] Only green/normal logs ✓

If RED errors:
  → Note the error message
  → Check ASSIGNMENT_ERROR_FIX.md
```

### Step 7: Check 4 - Network
```
F12 → Network tab

Look for: POST /api/leads/assign
Status: 200 (should be GREEN) ✓

If RED (404, 500):
  → Backend issue
  → Restart npm run dev
```

**Record Assignment #1:**
```
Lead Name: Vibha Skin Care
Assigned To: Vignesh (GB2026002)
Result: ✓ SUCCESS / ✗ FAILED
```

---

## 🎯 ASSIGNMENT #2 & #3: Two More Leads

Repeat the same process for 2 more leads:

### Assignment #2
```
STEP 1: Click "Assign" on next lead in table
STEP 2: Select "Vignesh" (button turns RED)
STEP 3: Click "Assign" button
STEP 4-7: Do all checks (toast, removed, console, network)

Lead Name: _____________________________
Assigned To: Vignesh (GB2026002)
Result: ✓ SUCCESS / ✗ FAILED
```

### Assignment #3
```
STEP 1: Click "Assign" on another lead
STEP 2: Select "Vignesh" (button turns RED)
STEP 3: Click "Assign" button
STEP 4-7: Do all checks (toast, removed, console, network)

Lead Name: _____________________________
Assigned To: Vignesh (GB2026002)
Result: ✓ SUCCESS / ✗ FAILED
```

---

## ✅ VERIFY ALL 3 IN DATABASE

### Check Database Has All 3

```
Press F12
Go to Console tab
Paste this:

fetch('http://localhost:5001/api/leads', {
  headers: {
    'x-user-id': 'SALES001',
    'x-user-role': 'admin'
  }
})
.then(r => r.json())
.then(d => {
  const leads = d.leads || [];
  const vigneshLeads = leads.filter(l => l.assignedTo === 'GB2026002');
  console.log("Total assigned to Vignesh:", vigneshLeads.length);
  console.log("Vignesh's leads:");
  vigneshLeads.slice(0, 5).forEach(l => console.log({
    name: l.leadName,
    assignedTo: l.assignedTo,
    assignedToName: l.assignedToName,
    assignedAt: l.assignedAt
  }));
})
```

**Expected Output in Console:**
```javascript
Total assigned to Vignesh: 3 (or more)

Vignesh's leads:
{
  name: "Vibha Skin Care",
  assignedTo: "GB2026002",
  assignedToName: "Vignesh",
  assignedAt: "2026-06-17T..."
}
{
  name: "Lead #2 Name",
  assignedTo: "GB2026002",
  assignedToName: "Vignesh",
  assignedAt: "2026-06-17T..."
}
{
  name: "Lead #3 Name",
  assignedTo: "GB2026002",
  assignedToName: "Vignesh",
  assignedAt: "2026-06-17T..."
}
```

**Verification:**
```
[ ] Shows 3+ leads assigned to Vignesh?
[ ] Each shows assignedTo: "GB2026002"?
[ ] Each shows assignedToName: "Vignesh"?
[ ] Each has assignedAt timestamp?
```

---

## 👤 CHECK ALL PAGES - VIGNESH SEES THEM

### Page 1: Assign Work Page
```
URL: http://localhost:5173/manager/workspace/work/assign-work

Check:
[ ] Vibha Skin Care GONE from table? (already assigned)
[ ] Other 2 leads GONE? (already assigned)
[ ] Page shows fewer leads now? ✓
```

### Page 2: Vignesh's Assigned Work
```
Log out from manager
Log in as: GB2026002 (Vignesh)

Go to: http://localhost:5173/employee/workspace/work/assigned-work

Expected to see:
[ ] Vibha Skin Care in list? ✓
[ ] Lead #2 in list? ✓
[ ] Lead #3 in list? ✓
[ ] Phone numbers visible? ✓
[ ] Status shows? ✓
[ ] Can click to view? ✓
```

**Count Check:**
```
Vignesh should see: 3 leads
Actual seen: _____ leads
```

### Page 3: Vignesh's "My Leads" (if exists)
```
In Vignesh's dashboard, go to: My Leads section (if available)

Check:
[ ] Can see the 3 assigned leads there too? ✓
```

### Page 4: Manager All Leads View
```
Log back in as: SALES001 (Manager)

Go to: /super-admin/workspace/my-leads or similar

Check:
[ ] Can see Vignesh's 3 assigned leads? ✓
[ ] Shows "Assigned to Vignesh"? ✓
```

---

## 📊 COMPLETE TEST RESULTS

### Assignment Summary
```
ASSIGNMENT #1:
Lead: Vibha Skin Care
Assigned To: Vignesh (GB2026002)
Status: ✓ PASS / ✗ FAIL

ASSIGNMENT #2:
Lead: _____________________________
Assigned To: Vignesh (GB2026002)
Status: ✓ PASS / ✗ FAIL

ASSIGNMENT #3:
Lead: _____________________________
Assigned To: Vignesh (GB2026002)
Status: ✓ PASS / ✗ FAIL
```

### Page Verification
```
Manager Assign Work Page:
  [ ] 3 leads removed from table ✓

Vignesh's Assigned Work:
  [ ] Sees all 3 leads ✓
  [ ] Phone numbers visible ✓
  [ ] Status shows ✓

Vignesh's My Leads:
  [ ] Shows 3 assigned leads ✓

Manager All Leads:
  [ ] Sees 3 with "Vignesh" assigned ✓

Database:
  [ ] Query shows 3 leads to Vignesh ✓
  [ ] All have correct ID/name ✓
```

### Overall Test Result
```
✓ PASS - Everything works!
✗ FAIL - Some issues found
```

### Issues Found (if any)
```
_________________________________________________________________
_________________________________________________________________
_________________________________________________________________
```

---

## 🆘 TROUBLESHOOTING

### Problem 1: Assignment Button Shows "Assigning..." But Nothing Happens

**Check:**
1. Is Vignesh selected? (button should be RED)
2. Is there internet/network? (check Network tab F12)
3. Is backend running? (npm run dev)

**Fix:**
1. Make sure Vignesh button is RED/selected
2. Check Network tab - POST /api/leads/assign - should show 200
3. Restart backend if needed

---

### Problem 2: Toast Doesn't Appear

**Check:**
1. Did modal close? (was there a response?)
2. Any errors in F12 console?
3. Did API call go through?

**Fix:**
1. Check Network tab for POST request
2. If request failed (not 200), check error response
3. Hard refresh page (Ctrl+F5)

---

### Problem 3: Lead Still in Table After Assignment

**Check:**
1. Did you wait for toast to appear?
2. Did API really succeed?

**Fix:**
1. Hard refresh (Ctrl+F5)
2. Clear cache (Ctrl+Shift+Del)
3. Check Network tab - was request successful?

---

### Problem 4: Vignesh Can't See the Lead

**Check:**
1. Logged in with correct ID? (GB2026002)
2. At correct page? (/employee/workspace/work/assigned-work)
3. Page cached?

**Fix:**
1. Verify login ID is GB2026002
2. Hard refresh (Ctrl+F5)
3. Check database - does lead have assignedTo: "GB2026002"?

---

### Problem 5: Red Errors in Console

**Check:**
1. What error message?
2. Is backend responding?
3. Is MongoDB running?

**Fix:**
1. Copy error message exactly
2. Read ASSIGNMENT_ERROR_FIX.md
3. Check backend is running

---

## 📝 TEST RECORD

**Date**: _______________
**Tester**: _______________
**Manager ID**: SALES001

### 3 Leads Assigned
```
1. Vibha Skin Care → Vignesh (GB2026002) ✓/✗
2. ______________________ → Vignesh (GB2026002) ✓/✗
3. ______________________ → Vignesh (GB2026002) ✓/✗
```

### All Checks Passed?
```
Manager Page: ✓/✗
Database: ✓/✗
Vignesh's View: ✓/✗
All Pages: ✓/✗
```

### Final Result
```
✓ ALL TESTS PASSED - System working perfectly!
✗ Some issues found - See troubleshooting above
```

---

## 🎉 IF ALL TESTS PASS

You have verified:
✅ Assignment to Vignesh works
✅ 3 leads assigned successfully
✅ Database updated correctly
✅ Vignesh sees all 3 leads
✅ All pages show correct data
✅ System is stable and working
✅ No data corruption
✅ Assignment workflow complete

---

## ⏱️ Time: 20-30 minutes
## 📝 Difficulty: Very Easy (just following steps)
## 🎯 Expected: All 3 leads assigned ✓

**START NOW!** 🚀
