# Quick Fix Steps - Assign Modal

## 🚨 If Modal Not Opening

### STEP 1: Hard Refresh (Most Likely Fix)
```
Press: Ctrl + Shift + R
Wait: 2-3 seconds for page to reload
Result: Browser clears cache and loads fresh code
```

### STEP 2: Check You're On Right Page
```
Look at URL: http://localhost:5175/manager/workspace/work/assign-work
                                                        ^^^^^^^^^^^
Make sure this says "assign-work" (not "target" or "dashboard")
```

### STEP 3: Look for Assign Button
```
On the page, look at rightmost column
Should see: "Action" column header
Should see: Blue button that says "Assign" on each row

If NOT visible: Scroll table to the right
```

### STEP 4: Click the Assign Button
```
Expected Result:
- Dark black overlay appears (covering rest of page)
- White box appears in center
- Title says "Assign Work"
- Shows lead details (name, company, phone, etc)
- Shows dropdown to select employee
- Shows textarea for notes

If nothing happens: Go to Step 5
```

### STEP 5: Open Browser Console and Try Again
```
Press: F12
Click: "Console" tab (top of dev tools)
Try: Click Assign button again
Look: For any RED error messages

If RED errors:
- Take screenshot
- Share with developer
- Errors will tell us what's wrong
```

### STEP 6: Restart Dev Server (Last Resort)
```
1. Find PowerShell window running npm
2. Press: Ctrl + C (stops the server)
3. Wait: 2 seconds
4. Type: npm run dev
5. Wait: See "ready in X ms"
6. Go back to browser
7. Press: Ctrl + Shift + R (hard refresh)
8. Try clicking Assign button again
```

---

## ✅ If Modal Opens - Next Steps

1. **Select Employee**
   - Click dropdown that says "Select employee..."
   - Choose any employee

2. **Add Notes** (optional)
   - Click textarea
   - Type assignment notes
   - Watch character counter (max 500)

3. **Submit**
   - Click blue "Assign & Notify" button
   - Wait 1-2 seconds for submission

4. **Success**
   - See green toast: "Lead assigned successfully"
   - Modal closes automatically
   - Table refreshes with updated data

---

## 🎯 Summary

| Issue | Solution | Time |
|-------|----------|------|
| Modal not opening | `Ctrl+Shift+R` | 5 sec |
| Wrong page | Check URL ends with `/assign-work` | 10 sec |
| Button not visible | Scroll table right | 5 sec |
| Dev server outdated | Restart with `npm run dev` | 30 sec |
| Browser cache | Clear cache in settings | 1 min |

---

**TRY THESE IN ORDER - ONE USUALLY FIXES IT!** ✅
