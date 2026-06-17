# 🎯 Assign Lead to Vignesh - Live Test

## Quick Test - Just Follow These Steps!

---

## ✅ Before You Start

```
[ ] npm run dev (running?)
[ ] Browser: http://localhost:5173
[ ] F12 console open (watching)
[ ] Logged in as Manager (SALES001)
[ ] At least 1 lead in database
```

---

## 🚀 5 SIMPLE STEPS

### STEP 1: Open Assign Work Page
```
Go to: http://localhost:5173/manager/workspace/work/assign-work
Expected: See page with title "Assign Work" and list of leads
```

---

### STEP 2: Pick ANY Lead
```
Look at the table - pick the FIRST lead you see
Note these details:
  - Company Name: _________________________
  - Phone: _________________________
```

---

### STEP 3: Click "Assign" Button
```
On that lead's row, click the blue "Assign" button
Expected: Modal opens with lead details
```

---

### STEP 4: Select "Vignesh"
```
In the modal, look at the employee buttons on the RIGHT side
Click on: "Vignesh" (GB2026002)
Expected: Button turns RED/selected
```

**Visual:**
```
Before:
[ ] Thanga Durai (GB2026001)
[ ] Vignesh (GB2026002)

After (click Vignesh):
[ ] Thanga Durai (GB2026001)
[✓] Vignesh (GB2026002) ← RED/selected
```

---

### STEP 5: Click "Assign" Button
```
At the bottom of modal, click the red "Assign" button
Expected:
  1. Button shows "Assigning..." (loading)
  2. Wait 2-3 seconds
  3. GREEN TOAST appears: "Lead assigned successfully"
  4. Modal closes automatically
  5. Page refreshes
  6. Lead DISAPPEARS from table
```

---

## ✅ VERIFY IT WORKED

### Check #1: Toast Message
```
Did you see green notification saying:
"Lead assigned successfully" ?
[ ] YES → Assignment worked! ✓
[ ] NO  → Check error (see troubleshooting)
```

### Check #2: Lead Removed
```
After modal closed, is the lead GONE from table?
Leads now visible: _____ (should be 1 less than before)
[ ] YES → Correctly removed! ✓
[ ] NO  → Check F12 console for errors
```

### Check #3: F12 Console
```
Open F12 (press F12)
Go to Console tab
Look for:
[ ] NO red error messages
[ ] No red "X" marks
[ ] Only green logs

If you see red errors:
Copy them and check ASSIGNMENT_ERROR_FIX.md
```

### Check #4: Network Tab
```
F12 → Network tab
Look for request: POST /api/leads/assign
Status should be: 200 (green)

Click on it:
Response tab should show:
{
  "success": true,
  "message": "..."
}

[ ] Status 200? ✓
[ ] Success true? ✓
```

### Check #5: Database
```
Open F12 Console
Copy and paste this:

fetch('http://localhost:5001/api/leads', {
  headers: {
    'x-user-id': 'SALES001',
    'x-user-role': 'admin'
  }
})
.then(r => r.json())
.then(d => {
  const leads = d.leads || [];
  const assigned = leads.find(l => l.assignedTo === 'GB2026002');
  console.log("Assigned to Vignesh:", assigned);
})

Expected output in console:
{
  leadName: "ABC Company",
  assignedTo: "GB2026002",        ✓ Vignesh's ID
  assignedToName: "Vignesh",      ✓ Vignesh's name
  assignedAt: "2026-06-17T..."    ✓ Today's date
}

[ ] Found lead? ✓
[ ] assignedTo = "GB2026002"? ✓
[ ] assignedToName = "Vignesh"? ✓
```

### Check #6: Vignesh's View
```
Now login as Vignesh to verify he sees the lead:

1. Logout from manager
2. Login with ID: GB2026002 (Vignesh)
3. Go to: http://localhost:5173/employee/workspace/work/assigned-work

Expected: You see the lead you just assigned

[ ] Lead visible? ✓
[ ] Company name shows? ✓
[ ] Phone shows? ✓
```

---

## 📊 TEST RESULT

| Check | Result | Status |
|-------|--------|--------|
| Toast appeared | ✓/✗ | [ ] |
| Lead removed from table | ✓/✗ | [ ] |
| No console errors | ✓/✗ | [ ] |
| Network status 200 | ✓/✗ | [ ] |
| Database shows assignedTo | ✓/✗ | [ ] |
| Vignesh sees lead | ✓/✗ | [ ] |

---

## 🎉 If ALL Checks Pass

```
RESULT: ✓ SUCCESS - ASSIGNMENT WORKS!

Vignesh can now see and work on this lead.
System is functioning correctly!
```

---

## 🆘 If Something Failed

### Problem: No toast message
```
Check:
1. Is dev server running? npm run dev
2. Is backend running?
3. Did you click Assign button? (bottom right of modal)
4. Is Vignesh selected? (button should be RED)
```

### Problem: Lead still in table
```
Do this:
1. Hard refresh: Ctrl + F5
2. Clear cache: Ctrl + Shift + Del
3. Reload page
4. Check if lead is really gone
```

### Problem: Red errors in console
```
Read: ASSIGNMENT_ERROR_FIX.md
Copy error message and check the guide
```

### Problem: Network request failed (not 200)
```
F12 → Network tab
Click on the failed request
Response tab → what does error say?
Check backend is running properly
```

### Problem: Vignesh doesn't see lead
```
Verify:
1. Logged in with correct ID: GB2026002
2. At correct URL: /employee/workspace/work/assigned-work
3. Hard refresh: Ctrl + F5
4. Check database shows assignedTo = "GB2026002"
```

---

## 📝 Record Your Test

**Date**: _______________
**Lead Name Assigned**: _____________________________
**Assigned To**: Vignesh (GB2026002)

**All Checks Passed?**
```
✓ PASS - Assignment successful!
✗ FAIL - Some issues found
```

**Issues Found** (if any):
```
_________________________________________________________________
_________________________________________________________________
```

---

## 🎯 What This Proves

If ALL checks pass, you have verified:
✅ Manager can assign leads
✅ Database updates correctly
✅ Employee (Vignesh) can see assigned leads
✅ System works end-to-end
✅ No bugs in assignment flow

---

## 🚀 READY? START NOW!

**Follow the 5 steps above and record your results!**

Takes only 10-15 minutes.
Everything is simple - just clicking and checking.

Good luck! 🎉
