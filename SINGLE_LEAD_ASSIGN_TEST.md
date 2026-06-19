# 🎯 Single Lead Assignment - Simple Test

## Simple Steps - Just 5 Minutes!

---

## ✅ Before You Start

```
[ ] Dev server running: npm run dev
[ ] Browser: http://localhost:5173
[ ] Logged in as Manager (SALES001)
[ ] F12 Console open (to watch for errors)
```

---

## 🚀 Step-by-Step Test

### Step 1: Go to Assign Work Page
```
URL: http://localhost:5173/manager/workspace/work/assign-work
```

**What you should see:**
- Page title: "Assign Work"
- Description: "Leads ready to be assigned to sales team"
- Table with leads
- Each lead has: Name, Phone, Date, View & Assign buttons

**Console Check (F12):**
- No red errors
- Green debug log showing leads loaded

---

### Step 2: Pick ONE Lead to Assign

Look at the table.

**Select the FIRST lead:**
- Company Name: _________________ 
- Phone: _________________
- Status: _________________

---

### Step 3: Click "Assign" Button

On that first lead row, click the blue **"Assign"** button.

**Expected:**
- Modal opens (dark overlay + white box)
- Shows lead details
- Shows 2 employee options

---

### Step 4: Verify Modal Opened

Modal should show:
```
HEADER:
"Assign Lead"
Lead name (subtitle)

LEFT SIDE (Lead Details):
✓ Client: [Lead Name]
✓ Phone: [Phone Number]
✓ Location: [City/Area]
✓ Next Date: [Date]
✓ Current Status: [Status]
✓ Requirements: [Details]
✓ Follow-up: [Notes]

RIGHT SIDE (Assignment):
✓ Employee button 1: Thanga Durai (GB2026001)
✓ Employee button 2: Vignesh (GB2026002)
✓ Notes textarea
✓ Cancel & Assign buttons
```

---

### Step 5: Select an Employee

Click on **"Thanga Durai"** button.

**Expected:**
- Button background turns RED
- Button border turns RED
- Button shows SELECTED state

---

### Step 6: (Optional) Add Notes

In the "Notes" textarea, type:
```
Test assignment - Thanga Durai
```

(You can skip this - notes are optional)

---

### Step 7: Click "Assign" Button

At the bottom right, click the red **"Assign"** button.

**What happens:**
1. Button shows: "Assigning..." (loading)
2. Modal stays open
3. After 2-3 seconds:
   - Button goes back to normal
   - Toast appears (green notification): **"Lead assigned successfully"**
   - Modal automatically closes
   - Page refreshes
   - Lead is REMOVED from table

---

## ✅ What to Check

### Check 1: Page After Assignment
```
After modal closes, verify:
[ ] Toast "Lead assigned successfully" appeared and disappeared
[ ] Page table refreshed
[ ] Lead is GONE from table (no longer showing)
[ ] Fewer leads now visible in table
```

### Check 2: Console (F12)
```
F12 → Console tab

Look for:
✓ No red error messages
✓ No failed requests
✓ Maybe see assignment logs

If red errors exist:
Note them and check ASSIGNMENT_ERROR_FIX.md
```

### Check 3: Network (F12)
```
F12 → Network tab

Look for request:
Method: POST
URL: .../api/leads/assign
Status: 200 (green check mark)

If red (404, 500):
Backend issue - check it's running
```

### Check 4: Database Query
```
Open F12 Console and paste:

fetch('http://localhost:5001/api/leads', {
  headers: {
    'x-user-id': 'SALES001',
    'x-user-role': 'admin'
  }
})
.then(r => r.json())
.then(d => {
  const leads = d.leads || [];
  const assigned = leads.find(l => l.leadName === 'LEAD_NAME_HERE');
  console.log("Lead found:", assigned);
  if (assigned) {
    console.log("✓ assignedTo:", assigned.assignedTo);
    console.log("✓ assignedToName:", assigned.assignedToName);
    console.log("✓ assignedAt:", assigned.assignedAt);
  }
})
```

Replace `LEAD_NAME_HERE` with the actual lead name you assigned.

**Expected Output:**
```javascript
Lead found: {
  _id: "...",
  leadName: "ABC Company",
  assignedTo: "GB2026001",      ✓ Has employee ID
  assignedToName: "Thanga Durai", ✓ Has employee name
  assignedAt: "2026-06-17T...",   ✓ Has timestamp
  ...
}
```

---

## 👤 Check 5: Employee's View

### Login as Thanga Durai
1. Logout from manager
2. Login with Employee ID: **GB2026001**

### Go to Assigned Work
```
URL: http://localhost:5173/employee/workspace/work/assigned-work
```

### Verify Lead Shows
```
You should see:
✓ The lead you just assigned
✓ Company name visible
✓ Phone number visible
✓ Status shown
✓ Can click to view full details
```

---

## 📊 Test Result

### Assignment Success = YES if ALL TRUE:
```
✓ Toast "Lead assigned successfully" appeared
✓ Lead removed from assign-work page
✓ Database query shows assignedTo value
✓ Database query shows assignedToName value
✓ Database query shows assignedAt timestamp
✓ Employee (Thanga Durai) sees lead in their assigned work
✓ No errors in F12 console
✓ Network request shows Status 200
```

### Assignment Success = NO if ANY FALSE:
```
✗ No toast message appeared
✗ Lead still in table after assignment
✗ Database doesn't show assignedTo
✗ Employee doesn't see lead
✗ Red errors in F12 console
✗ Network request failed (not 200)
```

---

## 📝 Test Record

**Date**: _______________
**Lead Name**: _____________________________
**Phone**: _____________________________

**Assigned To**: Thanga Durai (GB2026001)

### Checklist

**Step 1-3: Page & Lead Selection**
- [ ] Page loaded correctly
- [ ] Can see leads in table
- [ ] Found and noted lead details

**Step 4-5: Modal & Selection**
- [ ] Modal opened
- [ ] Shows lead details
- [ ] Can select employee
- [ ] Employee button turned red

**Step 7: Assignment**
- [ ] Clicked Assign button
- [ ] Button showed "Assigning..." loading
- [ ] Success toast appeared

**Check 1: Page After**
- [ ] Toast disappeared
- [ ] Lead removed from table
- [ ] Page refreshed

**Check 2: Console**
- [ ] No red errors
- [ ] No failed requests

**Check 3: Network**
- [ ] POST request shows
- [ ] Status: 200 OK
- [ ] Response has success: true

**Check 4: Database**
- [ ] Query found lead
- [ ] assignedTo = "GB2026001"
- [ ] assignedToName = "Thanga Durai"
- [ ] assignedAt = today's date

**Check 5: Employee View**
- [ ] Logged in as Thanga Durai
- [ ] Saw lead in assigned work
- [ ] Could view lead details

### Overall Result

**✓ PASS** - All checks successful
**✗ FAIL** - Some checks failed

**Notes/Issues**:
```
_________________________________________________________________
_________________________________________________________________
```

---

## 🆘 If Assignment Failed

### Check These in Order:

1. **Look at F12 Console**
   - Any red error messages?
   - Copy and note them

2. **Check Network Tab**
   - Is POST /api/leads/assign request present?
   - What's the Status? (should be 200)
   - Click request → Response tab → what's the error?

3. **Check Browser**
   - Is dev server still running?
   - Is page at correct URL?
   - Are you logged in as manager?

4. **Check Backend**
   - Is backend running? (npm run dev)
   - Is MongoDB running?
   - Any backend errors in terminal?

5. **Read**: ASSIGNMENT_ERROR_FIX.md

---

## ✅ Success = Ready for More Tests!

Once this ONE lead assignment works:
- ✓ System is functioning correctly
- ✓ Ready to test 5 leads (ASSIGN_5_LEADS_TEST.md)
- ✓ Ready to deploy to production

---

**Time**: 5 minutes
**Difficulty**: Very Easy
**Expected Result**: Lead assigned successfully ✓

Start now! 🚀
