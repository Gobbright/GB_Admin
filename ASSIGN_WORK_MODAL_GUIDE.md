# Assign Work Modal - User Guide

## 🎯 Overview

The **Assign Work Modal** allows managers to quickly assign tasks to their team members directly from the Manager Dashboard without navigating to a separate page.

---

## 📍 Where to Find It

### Location
Manager Dashboard → Overview Tab → Quick Actions section

### Button
```
📝 Assign Work (Red Button)
```

---

## 🚀 How to Use

### Step 1: Access Manager Dashboard
```
1. Go to http://localhost:5177/login/management
2. Click "Management Login" (Red button)
3. Enter credentials:
   - Username: SALES001
   - Password: sales@123
4. You'll be redirected to Manager Dashboard
```

### Step 2: Open Assign Work Modal
```
1. You should be on the "Overview" tab by default
2. Look for the "Quick Actions" section
3. Click the "📝 Assign Work" button (red)
4. The modal will open with a centered overlay
```

### Step 3: Select an Employee
```
The left panel shows a list of BDE employees:

1. Thanga Durai              (GB2026001) ⭐
2. Vignesh                   (GB2026002)
3. Praveen                   (GB2026003)
4. Bala Ganesan              (GB2026004)
5. Fradrick                  (GB2026005)
6. Anbarasan                 (GB2026006)

Action:
- Click on any employee name
- Selected employee shows with RED BORDER
- A green "Selected" box appears below confirming choice
```

### Step 4: Fill in Work Details

**Left Column (Employee Selection)**
```
✓ Select Employee (visible as cards)
✓ Selected confirmation (green box)
```

**Right Column (Work Details)**

#### Work Title (Required ⭐)
```
Label: "Work Title *"
Example: "Close 5 deals"
Example: "Follow up calls"
Example: "Client meeting prep"
Type: Text input
```

#### Description (Optional)
```
Label: "Description"
Example: "Contact all pending leads from last month"
Type: Text area (multiple lines)
Can leave blank
```

#### Target Amount (Optional)
```
Label: "Target Amount (₹)"
Example: "50000"
Example: "75000"
Type: Number input
Currency: Indian Rupees (₹)
Can leave blank
```

#### Priority (Required, Default: Medium)
```
Label: "Priority"
Options:
  • Low
  • Medium (default)
  • High
  • Urgent
Type: Dropdown
```

#### Assignment Date (Display Only)
```
Label: "Assignment Date"
Value: Today's date (automatically filled)
Example: "17/6/2026"
Type: Information display (non-editable)
```

### Step 5: Submit Assignment

```
Two buttons at bottom:

[Cancel]              [Assign Work]
(Close without       (Submit the assignment)
saving)

Rules:
✗ Cannot submit without:
  - Employee selected
  - Work title entered
✓ Can submit with:
  - Only title (description and amount optional)
  - Any priority level
  - Today's date always used
```

### Step 6: Confirmation

**On Success:**
```
1. Green success toast appears: "Work assigned successfully!"
2. Modal closes automatically
3. Dashboard refreshes
4. Form data clears
5. New work item appears in:
   - Work Management tab
   - Summary cards update
```

**On Error:**
```
1. Red error toast appears with message
2. Modal stays open
3. Form data preserved
4. Can retry or click Cancel
```

---

## ✅ Validation Rules

| Field | Required | Rules |
|-------|----------|-------|
| Employee | ✓ Yes | Must select from list |
| Work Title | ✓ Yes | Cannot be empty or whitespace |
| Description | ✗ No | Any text allowed |
| Target Amount | ✗ No | Must be valid number if provided |
| Priority | ✓ Yes | Default is "Medium" |
| Assignment Date | Auto | Always set to today |

---

## 🎨 Visual Elements

### Modal Layout

```
┌─────────────────────────────────────────────────────────┐
│ Assign Work to Employee                            [✕]  │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  [EMPLOYEE LIST]          [WORK FORM]                   │
│  ┌──────────────┐         ┌──────────────────────┐     │
│  │ Thanga ✓RED │         │ Work Title *         │     │
│  │ GB2026001    │         │ [_________________]  │     │
│  │ BDE Exec     │         │ Description          │     │
│  ├──────────────┤         │ [_________________]  │     │
│  │ Vignesh      │         │ Target Amount (₹)    │     │
│  │ GB2026002    │         │ [_________________]  │     │
│  │ Web Dev      │         │ Priority             │     │
│  ├──────────────┤         │ [Medium            ▼]     │
│  │ ...others... │         │ Assignment Date      │     │
│  └──────────────┘         │ 17/6/2026            │     │
│  ┌─ SELECTED ──┐          │                      │     │
│  │ Thanga      │          │ [Cancel] [Assign]    │     │
│  │ BDE Exec    │          └──────────────────────┘     │
│  └─────────────┘                                        │
└─────────────────────────────────────────────────────────┘
```

### Color Scheme

```
Red (#e32028)          - Assign button, selected border
Green (#10b981)        - Selected confirmation box, success message
Blue (#3b82f6)         - Assignment date info box
Gray (#d1d5db)         - Disabled buttons, inactive states
White (#ffffff)        - Modal background
Black/50% (#000000/50) - Overlay background
```

---

## 🎯 Common Use Cases

### Case 1: Assign Sales Target
```
1. Click "📝 Assign Work"
2. Select: Thanga Durai
3. Title: "Close 5 deals"
4. Amount: "50000"
5. Priority: "High"
6. Click "Assign Work"
```

### Case 2: Assign Follow-up Task
```
1. Click "📝 Assign Work"
2. Select: Vignesh
3. Title: "Follow up with ABC Corporation"
4. Description: "Call them about the proposal from last week"
5. Priority: "Medium"
6. Click "Assign Work"
```

### Case 3: Assign Multiple Tasks
```
1. First assignment: (as above)
2. Modal closes after success
3. Click "📝 Assign Work" again
4. Repeat process with different employee
5. No need to refresh - continue assigning!
```

---

## ⚠️ Important Notes

### Assignment Date
```
✓ Always TODAY's date
✓ Cannot change date in modal
✓ Use when: Task needs to be done today
✗ To assign for future: Not available in this modal
```

### Employee List
```
✓ Shows 6 team members (Sales team)
✓ All employees have ID, name, position
✓ Can scroll if list is long
✗ Cannot add new employees from modal
```

### Target Amount
```
✓ Optional field
✓ In Indian Rupees (₹)
✓ For tracking revenue/deal size
✗ Does NOT set spending limit
```

---

## 🔄 What Happens After Assignment

### Immediate
```
1. Modal closes
2. Success message shown for 3 seconds
3. Form data cleared
4. Dashboard refreshed
```

### In Dashboard
```
1. Summary cards update:
   - Work Assigned count increases
   
2. Work Management tab updates:
   - New work item appears in list
   - Shows title, status, target amount

3. Employee sees in their dashboard:
   - New task in "Today's Work" tab
   - Can update status (in progress, completed)
```

---

## ❓ FAQ

### Q: Can I assign work for tomorrow?
**A:** No. The modal always uses today's date. For future assignments, use the dedicated Assign Work page.

### Q: What if I select wrong employee?
**A:** Click a different employee to change selection. No need to close and reopen.

### Q: Can I edit work after assigning?
**A:** Not from this modal. Click on the work item in Work Management tab to edit details.

### Q: What if the API fails?
**A:** Error message appears. Modal stays open so you can retry or try again with different details.

### Q: Can I bulk assign to multiple employees?
**A:** Not in this modal. Assign one at a time. Modal closes after each success, just reopen to assign next.

### Q: Is work immediately visible to employee?
**A:** Yes. Once assigned, employee sees it in their dashboard under "Today's Work" tab.

---

## 🚨 Troubleshooting

### Problem: Modal doesn't open
```
Solution:
1. Ensure you're logged in as manager
2. Check you're on Manager Dashboard
3. Look for red "📝 Assign Work" button
4. Try refreshing the page
```

### Problem: Can't select employee
```
Solution:
1. Employee cards should be clickable
2. Try clicking in the middle of the card
3. Check if employee name is clearly visible
4. Try scrolling the employee list
```

### Problem: Validation error "Select an employee"
```
Solution:
1. Selected employee not actually selected
2. Click on employee card again - should show red border
3. Check for "Selected" green box below list
```

### Problem: Validation error "Enter work title"
```
Solution:
1. Work title field is empty
2. Type something in "Work Title" field
3. Can be short: "Calls", "Meeting", "Follow-up"
```

### Problem: "Assignment failed" error
```
Solution:
1. Check if backend is running
2. Check internet connection
3. Try with simpler work title
4. Refresh page and try again
```

---

## 📞 Support

For issues or questions:
1. Check the troubleshooting section above
2. Review the GoBright Admin documentation
3. Contact your system administrator

---

## ✨ Tips & Tricks

### Tip 1: Assign Multiple Tasks
```
After each successful assignment, the modal automatically closes.
Just click "📝 Assign Work" again to assign to another employee.
No need to refresh!
```

### Tip 2: Use Meaningful Titles
```
✓ Good: "Close ABC Corporation deal", "Follow-up calls"
✗ Bad: "Work", "Task", "Do something"
Employees will understand better with clear titles.
```

### Tip 3: Set Priority Appropriately
```
Low      - Can be done anytime this week
Medium   - Should be done today but not urgent
High     - Important, do today if possible
Urgent   - Drop everything, do immediately
```

### Tip 4: Target Amount for Tracking
```
Use to show employees the revenue/value at stake:
"Close 5 deals" (₹50,000) - clear target
Helps employees understand importance
```

---

## 📊 What Gets Tracked

When you assign work, the system records:

```
✓ Work title
✓ Description (if provided)
✓ Assigned to (employee ID)
✓ Assigned by (your ID)
✓ Priority level
✓ Target amount (if provided)
✓ Assignment date (today)
✓ Status (starts as "assigned")
```

All visible in Manager Dashboard → Work Management tab

---

**Last Updated:** 2026-06-17  
**Version:** 1.0  
**Status:** ✅ Active & Ready to Use
