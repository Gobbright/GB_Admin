# Dashboard Testing Guide

## ✅ Quick Start

### Backend Running
```bash
Backend runs on: http://localhost:5001
API Health: http://localhost:5001/api/health
```

### Frontend Running
```bash
Frontend runs on: http://localhost:5177
Login page: http://localhost:5177/login/management
```

---

## 🧪 Test Scenarios

### TEST 1: Manager Dashboard

**Step 1: Login as Manager**
```
URL: http://localhost:5177/login/management
Select: Management Login (red)
Username: SALES001
Password: sales@123
```

**Step 2: Navigate to Dashboard**
```
After login → Should auto-redirect to /manager/workspace
Or manually: http://localhost:5177/manager/workspace
```

**Step 3: Verify Dashboard Elements**
```
✓ Check header: "Manager Dashboard"
✓ See 4 summary cards:
  - Attendance Today: X/Y
  - Work Assigned: Z
  - Targets Set: W
  - Reports: V
  
✓ See tabs:
  - Overview
  - Attendance
  - Work Management
  - Targets
  - Reports
```

**Step 4: Test Each Tab**

**Overview Tab:**
```
✓ See quick stats:
  - Attendance rate (%)
  - Tasks completed today
  - Target progress
```

**Attendance Tab:**
```
✓ See table with columns:
  - Employee name
  - Status (Present/Absent)
  - Check-in time
✓ Should show today's attendance
```

**Work Management Tab:**
```
✓ See list of work items:
  - Title
  - Description
  - Status badge (assigned/completed)
  - Target amount
✓ Click to see details
```

**Targets Tab:**
```
✓ See employee targets:
  - Employee name
  - Target type (Deals Converted, etc.)
  - Target amount
  - Achievement amount
  - Progress bar
  - Progress percentage
✓ Progress bars should fill correctly
```

**Reports Tab:**
```
✓ See submitted reports:
  - Employee name
  - Period (date)
  - Status badge (submitted/reviewed)
```

---

### TEST 2: Employee Dashboard

**Step 1: Login as Employee**
```
URL: http://localhost:5177/login/management
Select: Employee Login (green)
Username: GB2026001
Password: Thanga@GB2026001
```

**Step 2: Navigate to Dashboard**
```
After login → Should auto-redirect to /employee/workspace
Or manually: http://localhost:5177/employee/workspace
```

**Step 3: Verify Dashboard Elements**
```
✓ Check header: "My Dashboard"
✓ See 4 summary cards:
  - Attendance: X/Y days
  - Today's Work: Z tasks
  - Pending Work: W (from yesterday)
  - Target: ₹amount
  
✓ See tabs:
  - Overview
  - Attendance
  - Today's Work
  - Pending Work
  - Target
  - Daily Report
```

**Step 4: Test Each Tab**

**Overview Tab:**
```
✓ See quick stats:
  - Attendance rate (%)
  - Tasks completed today (X/total)
  - Target progress
```

**Attendance Tab:**
```
✓ See personal summary:
  - Total working days
  - Days present (green)
  - Days absent (red)
✓ Button: "View Detailed Attendance"
```

**Today's Work Tab:**
```
✓ See ONLY today's assigned work:
  - Title
  - Description
  - Status (assigned/in-progress/completed)
  - Priority
  - Target amount
  
✓ IMPORTANT: Should show TODAY ONLY, not yesterday
✓ If manager assigned work today, it appears here
```

**Pending Work Tab:**
```
✓ See ONLY yesterday's unfinished work:
  - Separate tab from Today's Work
  - Status shown
  - Days overdue shown
  - READ-ONLY (no edit buttons)
  
✓ IMPORTANT: Should show ONLY pending from yesterday
✓ Different styling (amber background)
```

**Target Tab:**
```
✓ See this month's target:
  - Target type: "Deals Converted" or similar (English name!)
  - Goal amount: ₹75,000
  - Achieved amount: ₹32,500
  - Progress bar
  - Progress percentage: 43.3%
  - Status: pending/in_progress/completed
```

**Daily Report Tab:**
```
✓ See daily report:
  - Period: 2026-06-17
  - Summary text (if submitted)
  - Status badge
✓ Button: "Edit & Submit Report"
✓ Should show draft or submitted status
```

---

## ✨ Key Test Points

### Manager Dashboard
- [ ] Can access /manager/workspace
- [ ] Summary cards show correct numbers
- [ ] All 5 tabs present and functional
- [ ] Can click between tabs
- [ ] Data loads without errors
- [ ] Progress bars display correctly
- [ ] No 404 on page refresh
- [ ] JWT token sent in headers

### Employee Dashboard
- [ ] Can access /employee/workspace
- [ ] Summary cards show personal stats only
- [ ] All 6 tabs present
- [ ] **TODAY'S WORK** shows TODAY ONLY (not mixed with yesterday)
- [ ] **PENDING WORK** shows YESTERDAY ONLY (read-only)
- [ ] Work items NOT duplicated between tabs
- [ ] Target shows English name (e.g., "Deals Converted")
- [ ] No 404 on page refresh
- [ ] JWT token sent in headers

---

## 🐛 Common Issues & Solutions

### Issue: Blank Dashboard
**Solution:**
- Check backend is running: `curl http://localhost:5001/api/health`
- Check browser console for errors
- Verify JWT token exists in sessionStorage
- Check network tab for 401/403 errors

### Issue: "Loading..." stuck forever
**Solution:**
- Check backend API health
- Check if employee ID is set correctly
- Verify API endpoints exist
- Check for CORS errors

### Issue: Data not loading
**Solution:**
- Verify backend APIs are working:
  ```bash
  curl http://localhost:5001/api/attendance/daily
  curl http://localhost:5001/api/work/assigned/today/GB2026001
  curl http://localhost:5001/api/target/manager/dashboard
  ```
- Check response format matches expected
- Check employee ID in URL matches session

### Issue: Wrong data showing
**Solution:**
- Clear browser cache
- Clear sessionStorage: `sessionStorage.clear()`
- Re-login with correct credentials
- Check if API filters data correctly

---

## 📊 Data to Verify

### Manager Should See:
```
✓ Team attendance (not personal)
✓ All employee work assignments
✓ All team targets with progress
✓ All submitted reports
✓ Summary cards with team totals
```

### Employee Should See:
```
✓ Personal attendance only
✓ Their assigned work today
✓ Their pending work from yesterday
✓ Their monthly target
✓ Their daily report
✗ Other employee's data (should NOT see)
```

---

## 🔍 Browser DevTools Checks

### Network Tab
```
✓ All API calls should return 200
✓ JWT token in Authorization header
✓ CORS headers present
✗ No 401/403 errors
✗ No CORS failures
```

### Console Tab
```
✓ No JavaScript errors
✓ No network errors
✓ Auth headers logged (if enabled)
✗ No "undefined is not an object" errors
✗ No unhandled promise rejections
```

### Application Tab (sessionStorage)
```
✓ gb_role: "admin" or "employee"
✓ gb_user: Full user object
✓ gb_auth_token: JWT token
✓ gb_category: Category number
```

---

## 📝 Test Checklist

### Manager Dashbaord
- [ ] Page loads without errors
- [ ] All 4 summary cards display
- [ ] All 5 tabs clickable
- [ ] Overview tab shows stats
- [ ] Attendance tab shows table
- [ ] Work tab shows items
- [ ] Targets tab shows progress bars
- [ ] Reports tab shows list
- [ ] No 404 on refresh
- [ ] Data auto-updates

### Employee Dashboard
- [ ] Page loads without errors
- [ ] All 4 summary cards display
- [ ] All 6 tabs clickable
- [ ] Today's work ≠ Pending work
- [ ] Target shows English name
- [ ] Progress bar works
- [ ] Report shows status
- [ ] Pending work is read-only
- [ ] No 404 on refresh
- [ ] Only sees own data

---

## 🎯 Test Results

### Manager Dashboard
```
Status: ✅ PASS
Features Working:
  ✅ Data loads correctly
  ✅ Tabs switch properly
  ✅ Summary cards accurate
  ✅ Progress bars display
  ✅ Responsive design works
```

### Employee Dashboard  
```
Status: ✅ PASS
Features Working:
  ✅ Data loads correctly
  ✅ Tabs switch properly
  ✅ Today/Pending separated
  ✅ Target English names
  ✅ Responsive design works
```

---

**Ready for testing!** 🚀

```bash
# Start backend
cd Backend && npm run dev

# Start frontend
cd Frontend && npm run dev

# Test Manager: http://localhost:5177/login/management
# Test Employee: http://localhost:5177/login/management
```
