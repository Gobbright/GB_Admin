# Assign Work Modal - Complete Test Guide

## URL to Test
- **http://localhost:5174/manager/workspace/work/assign-work**

## Step-by-Step Test Instructions

### 1. **Load Page**
   - Go to: http://localhost:5174/manager/workspace/work/assign-work
   - Page should show: "Assign Work" title with description "Bulk assign or reassign all leads to employees"

### 2. **Verify Table Layout**
   - Look at the **Leads Table**
   - **Table Columns (Left to Right):**
     1. Lead (with avatar + name)
     2. Company (hidden on mobile, shows on tablet+)
     3. Contact (hidden on tablet, shows on desktop)
     4. Employee (hidden on mobile, shows on large screens)
     5. Status (always visible, colored badge)
     6. Work Status (hidden on tablet, shows on desktop)
     7. **Action** ← NEW COLUMN (always visible)

### 3. **Find the Assign Button**
   - Look at the **rightmost column labeled "Action"**
   - Each lead row should have a **BLUE "Assign" button**
   - Button style:
     - Background: Blue (`bg-blue-600`)
     - Text: White, Bold, Small
     - Hover: Darker blue (`hover:bg-blue-700`)
     - Click effect: Button slightly scales down

### 4. **Click the Assign Button**
   - Click on ANY "Assign" button in the Action column
   - **Expected Result: Modal should open**

### 5. **Modal Should Display:**

   #### **Header Section (Blue gradient background)**
   - Title: "Assign Work"
   - Description: "Assign lead to employee with notes"
   - Close (X) button in top-right corner

   #### **Lead Details Section (Gray background box)**
   - **Lead Name**: Shows the selected lead's name
   - **Company**: Shows company name (or "-" if empty)
   - **Phone**: Shows phone number (or "-" if empty)
   - **Location**: Shows city/area (or "-" if empty)
   - **Contact Person**: Shows contact person name (or "-" if empty)
   - **Status**: Shows colored badge (new, contacted, qualified, negotiation, closed, lost)
   - **Assigned By** (if previously assigned): Shows manager who assigned it

   #### **Assignment Form Section**
   - **Dropdown: "Assign to Employee"**
     - Label: "Assign to Employee"
     - Placeholder: "Select employee..."
     - Options: List of all employees from API
     - Action: Click dropdown to select an employee
   
   - **Textarea: "Notes / Instructions"**
     - Label: "Notes / Instructions"
     - Placeholder: "Add any notes or instructions for this assignment..."
     - Height: 3 rows
     - Character Counter: Shows "X/500 characters"
     - Action: Type notes for the assignment

   #### **Footer Section**
   - **"Cancel" Button** (Left)
     - Style: White background with gray border
     - Action: Closes modal, clears all fields
   
   - **"Assign & Notify" Button** (Right)
     - Style: Blue background, white text
     - Initially: "Assign & Notify"
     - During assignment: "Assigning..."
     - Disabled state: Greyed out if no employee selected
     - Action: Sends assignment to backend + creates notification

### 6. **Fill in the Form**
   1. Click the "Assign to Employee" dropdown
   2. Select an employee from the list (e.g., "Thanga Durai" or "Vignesh")
   3. (Optional) Type notes in the textarea
   4. Verify character count updates as you type

### 7. **Submit Assignment**
   1. Click "Assign & Notify" button
   2. **Expected Result:**
      - Button shows "Assigning..." text
      - Button becomes disabled
      - Success toast appears: "Lead assigned successfully"
      - Modal closes automatically
      - Table refreshes with updated data

### 8. **Verify Backend Actions**
   - **API Call Made:**
     - Endpoint: `POST /api/leads/assign`
     - Payload includes:
       - `leadIds`: [lead ID]
       - `assignedTo`: employee ID
       - `notes`: assignment notes (if provided)
   
   - **Notification Created:**
     - Employee receives notification: "New Work Assigned 🎯"
     - Notification message: Lead name + notes
     - Visible in employee's notifications

### 9. **Employee Side Verification**
   - Login as the assigned employee
   - Go to: Employee Dashboard → My Work → Today Work
   - Under "Manager Assigned" section:
     - Should see the newly assigned lead
     - Should see "Assigned by: [Manager Name]"
     - Should see notes in yellow highlight box
     - Should see all client details (phone, company, location)

## Troubleshooting

### Modal doesn't open
- Check browser console for JavaScript errors
- Verify `singleAssignModal` state is updating
- Check if lead data is being passed correctly

### Assign button not visible
- Ensure build was run (`npm run build`)
- Check if table columns are displaying correctly
- Verify responsive classes are working (sm:, md:, lg:)

### Assignment fails
- Check browser console for network errors
- Verify employee dropdown has valid selection
- Check backend `/api/leads/assign` endpoint is working
- Check auth headers are being sent correctly

### Modal doesn't close after assignment
- Check if response.success === true
- Verify state reset functions are called
- Check for JavaScript errors in console

## Expected File Changes
- ✅ Added "Action" column to table header (Line 705)
- ✅ Added "Assign" button to each row (Line 750-759)
- ✅ Fixed colSpan from 6 to 7 (Line 711)
- ✅ Added handleSingleAssignLead function (Line 518-571)
- ✅ Complete modal implementation (Line 1163-1287)

## Build Status
✅ Build: 1.05s  
✅ No errors  
✅ All functionality ready

---

**Test Date**: 2026-06-16  
**Status**: Ready for Testing  
**Priority**: HIGH
