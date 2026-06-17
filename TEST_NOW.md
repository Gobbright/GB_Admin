# Quick Test Guide - Test Now! ✅

## 🚀 What to Do Right Now

### Step 1: Pull Latest Code
```bash
cd c:\Users\DELL\Desktop\GB_Admin
git pull origin main
```

### Step 2: Refresh Frontend
1. Stop dev server (if running)
2. Run: `npm run dev`
3. Wait for "ready in X ms"

### Step 3: Clear Browser Cache
1. Press **Ctrl + Shift + Del**
2. Check "Cookies and other site data"
3. Click **Clear data**
4. Close and reopen browser

### Step 4: Test Each Page

---

## 📋 Test Checklist

### Test 1: Schedule Meeting Page 🔵
**URL:** `http://localhost:5173/manager/workspace/work/schedule-meeting`

**Checklist:**
- [ ] Page title shows "Schedule Meeting"
- [ ] Description: "Leads with meetings scheduled"
- [ ] Table appears with data
- [ ] Leads have phone numbers
- [ ] All leads show status "🔵 Meeting Scheduled"
- [ ] Count at top matches table rows

**If Not Working:**
- Check browser console (F12)
- Look for error messages
- Check debug log: should show `statusFilter: "meeting_scheduled"`

---

### Test 2: Proposal Page 🟠
**URL:** `http://localhost:5173/manager/workspace/work/proposal`

**Checklist:**
- [ ] Page title shows "Proposal / Quotation Sent"
- [ ] Description: "Leads with proposals sent"
- [ ] Table shows only proposal_sent leads
- [ ] All leads have phone numbers
- [ ] No other status types shown

---

### Test 3: Negotiation Page 🟡
**URL:** `http://localhost:5173/manager/workspace/work/negotiation`

**Checklist:**
- [ ] Page title shows "Negotiation"
- [ ] Description: "Leads in active negotiation"
- [ ] Table shows only negotiation leads
- [ ] Phone numbers visible
- [ ] Count accurate

---

### Test 4: Assign Work Page 🔵
**URL:** `http://localhost:5173/manager/workspace/work/assign-work`

**Checklist:**
- [ ] Page title shows "Assign Work"
- [ ] Shows ALL open leads
- [ ] Can see "Assign" buttons
- [ ] Click Assign → modal opens
- [ ] Can select employee
- [ ] Can assign successfully

---

### Test 5: Won/Lost Page 🟢🔴
**URL:** `http://localhost:5173/manager/workspace/work/won-lost`

**Checklist:**
- [ ] Page title shows "Won / Lost"
- [ ] Shows both converted AND lost leads
- [ ] Both 🟢 and 🔴 statuses present
- [ ] Phone numbers visible

---

## 🔍 Debug Info (Browser Console)

### Open Console
1. Press **F12**
2. Click **Console** tab
3. You should see logs:

```javascript
LeadAssignmentPage Debug: {
  statusFilter: "meeting_scheduled",
  totalLoaded: 45,
  filtered: 12,
  loading: false,
  statuses: [...]
}
```

### What to Check
- ✅ `totalLoaded > 0` → Database has leads
- ✅ `filtered > 0` → Leads match filter
- ✅ `loading === false` → Data finished loading
- ✅ No red error messages

### If Errors Appear
- Note the exact error message
- Check if it's in the "FIX_APPLIED.md" troubleshooting section
- Try clearing cache again (Ctrl+Shift+Del)

---

## 📊 What Data Should Show

### Meeting Scheduled Page Should Have:
```
Lead Name        | Phone       | Status
─────────────────┼─────────────┼──────────────────
ABC Company      | 9876543210  | Meeting Scheduled
XYZ Corp         | 9876543211  | Meeting Scheduled
Sample Ltd       | 9876543212  | Meeting Scheduled
```

### All Leads Show:
- Lead name
- Phone number (clickable)
- Location/area
- Assigned to (name or "-")
- Status badge with color

---

## ✅ Success Criteria

All 5 tests passing = ✅ **SYSTEM WORKING**

If any test fails:
1. Check browser console (F12)
2. Look for error messages
3. Clear cache again
4. Reload page
5. Check "FIX_APPLIED.md" for troubleshooting

---

## 🆘 Common Issues & Quick Fixes

| Issue | Fix |
|-------|-----|
| Page shows "No leads found" | Check if database has leads with that status |
| Error in console | Clear cache (Ctrl+Shift+Del) and reload |
| Can't assign lead | Check if lead status is not "converted" or "lost" |
| Wrong page title | Hard refresh with Ctrl+F5 |
| Phone numbers not visible | Check screen width (might be responsive) |

---

## 📝 Reporting Results

When done testing, note:

✅ **Working Pages:**
- schedule-meeting
- proposal
- negotiation
- assign-work
- won-lost

❌ **Issues Found:**
(List any pages that don't work)

📋 **Console Errors:**
(Any errors in F12 console)

---

## 🎯 Final Step

Once all tests pass:
1. **Database migration** (from FINAL_CLEANUP.md)
2. **Deploy to production**
3. **Train team**

---

**Status**: Ready to test now!
**Time**: 5-10 minutes
**Effort**: Simple page loading test

Go test! 🚀
