# View & Update Work - Test Guide

## 🎯 What This Tests

When employee clicks **"View"** and **"Update"** buttons on assigned work.

---

## 📋 Test Scenario

### Setup:
1. Employee logs in
2. Goes to Dashboard → My Work → Today Work
3. Looks at "Manager Assigned" section
4. Finds a lead with "View" and "Update" buttons

### Expected Buttons:
```
┌──────────────────────┐
│ Lead Name            │
│ Phone: +91-...       │
│ Company: Tech Corp   │
│ Location: Chennai    │
│                      │
│ [View]  [Update]     │ ← Two buttons
└──────────────────────┘
```

---

## ✅ TEST 1: VIEW BUTTON

### Step 1: Click "View" Button
```
Click: Gray button that says "View"
Expected: Side panel opens on right side
```

### Step 2: Check View Panel Shows
```
Should see:
✓ Lead Name
✓ Company Name
✓ Phone Number
✓ Email
✓ Contact Person
✓ City/Location
✓ Contact Number 2
✓ Status (colored badge)
✓ Notes from manager
✓ All other lead details

Buttons in panel:
[Edit] - Opens edit form
[Close] - Closes panel
```

### Step 3: Check Details Match Table
```
Verify lead details in panel match:
- Lead name in table
- Company name in table
- Phone in table
- Location in table

✅ Should be identical
```

### Step 4: Close Panel
```
Click: [Close] button
OR
Click: Outside the panel
Expected: Panel slides away
```

---

## ✅ TEST 2: UPDATE BUTTON

### Step 1: Click "Update" Button
```
Click: Blue button that says "Update"
Expected: Large form opens covering screen
```

### Step 2: Check Form Shows
```
Should see:
✓ Title: "Update Lead Details"
✓ Lead name displayed
✓ Form fields to edit:
  - Lead Name
  - Company Name
  - Contact Person
  - Email
  - Phone Number
  - Phone Number 2
  - City
  - Area/Locality
  - Status (dropdown)
  - Notes (textarea)
  - Google Map URLs (if applicable)

✓ Close button (top right)
✓ Cancel button (bottom)
✓ Update button (bottom)
```

### Step 3: Edit a Field
```
Example:
1. Find "Status" dropdown
2. Change from "negotiation" to "won"
3. Or edit Notes field
4. Or change Contact Person

Expected: Fields are editable (not greyed out)
```

### Step 4: Submit Update
```
Click: Blue "Update" button
Expected:
- Button shows "Submitting..."
- After 1-2 seconds: Success message
- Form closes
- Table refreshes
- Changes visible in table
```

### Step 5: Check Changes Saved
```
Click: "View" button again
Verify:
✓ Status changed to "Won"
✓ Or notes updated
✓ Changes persisted in database

✅ All changes saved correctly
```

---

## 🔍 Key Features to Verify

### View Panel:
- [ ] Opens smoothly
- [ ] Shows all lead details
- [ ] Edit button works
- [ ] Close button works
- [ ] Details are read-only

### Update Form:
- [ ] Opens smoothly
- [ ] Shows all editable fields
- [ ] Can change any field
- [ ] Status dropdown works
- [ ] Notes textarea works
- [ ] Can submit changes
- [ ] Shows loading state
- [ ] Success message appears
- [ ] Changes persist

### Data Integrity:
- [ ] View shows correct data
- [ ] Edit shows correct data
- [ ] Changes save correctly
- [ ] No data loss
- [ ] No duplicate entries

---

## 🎨 UI Elements to Check

### View Panel
```
┌─────────────────────────────┐
│ Lead: John Smith      [X]   │ ← Close button
├─────────────────────────────┤
│ Company: Tech Corp          │
│ Phone: +91-9876543210       │
│ Email: john@tech.com        │
│ Contact: John               │
│ City: Chennai               │
│ Area: Adyar                 │
│ Status: [negotiation]       │
│ Notes: Follow-up pending    │
│                             │
│ [Edit] [Close]              │ ← Buttons
└─────────────────────────────┘
```

### Update Form
```
┌────────────────────────────────────┐
│ Update Lead Details          [X]   │
│ John Smith                        │
├────────────────────────────────────┤
│                                    │
│ Lead Name                          │
│ [John Smith          ]             │
│                                    │
│ Company Name                       │
│ [Tech Corp           ]             │
│                                    │
│ Status                             │
│ [negotiation         ▼]            │
│                                    │
│ Notes                              │
│ [Follow-up pending...]             │
│                                    │
├────────────────────────────────────┤
│ [Cancel]  [Update]                 │
└────────────────────────────────────┘
```

---

## 📱 Mobile Testing

On phone/tablet, verify:
- [ ] View panel is readable
- [ ] Form is scrollable
- [ ] Buttons are touchable (44px min)
- [ ] No text overflow
- [ ] All fields visible

---

## 🐛 Common Issues

### Issue 1: View Panel Not Opening
```
Solution:
1. Hard refresh (Ctrl+Shift+R)
2. Check console for errors (F12)
3. Make sure lead data is loaded
```

### Issue 2: Update Fails
```
Solution:
1. Check browser console for errors
2. Verify all required fields filled
3. Check backend API working
4. Try updating just Notes first
```

### Issue 3: Changes Not Saving
```
Solution:
1. Wait 2-3 seconds after click
2. Check for success message
3. Refresh page to verify
4. Check network tab (F12) for failed requests
```

### Issue 4: Fields Not Editable
```
Solution:
1. Check if form fully loaded
2. Scroll down to see all fields
3. Try clicking directly in field
4. Hard refresh browser
```

---

## ✅ Success Criteria

When everything works:
- [x] View button opens side panel
- [x] Panel shows all lead details correctly
- [x] Edit button in panel works
- [x] Close button closes panel
- [x] Update button opens form
- [x] Form shows all editable fields
- [x] Can change any field value
- [x] Submit button saves changes
- [x] Success message appears
- [x] Form closes after success
- [x] Changes persist in database
- [x] Table updates with new values
- [x] View panel shows updated data

---

## 📊 Test Results Template

```
TEST RESULTS - View & Update Work
──────────────────────────────────
Date: [today]
Tester: [name]
Page: /employee/workspace/work/today-works

VIEW BUTTON TEST:
✓ Opens panel
✓ Shows details
✓ Edit works
✓ Close works

UPDATE BUTTON TEST:
✓ Opens form
✓ Fields editable
✓ Can submit
✓ Success message
✓ Changes save

MOBILE TEST:
✓ Works on phone
✓ Touch friendly
✓ All fields visible

ISSUES FOUND:
(none / list any issues)

OVERALL STATUS: ✅ WORKING / ❌ ISSUES FOUND
```

---

## 🎯 Next Steps After Testing

If View & Update work:
1. ✅ Test on mobile
2. ✅ Test with different leads
3. ✅ Test changing different fields
4. ✅ Test status changes
5. ✅ Verify changes in View panel

If issues found:
1. Check browser console (F12)
2. Document exact steps to reproduce
3. Share screenshot + error message
4. Share network tab errors

---

**Ready to test? Go to `/employee/workspace/work/today-works` and try View & Update! 🚀**
