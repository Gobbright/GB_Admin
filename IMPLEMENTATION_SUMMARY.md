# 2-Level Leave Approval System Implementation

## Overview
Implemented a complete 2-level leave approval workflow:
- **Level 1**: Manager approval (pending → manager_approved)
- **Level 2**: HR/Administrative approval (manager_approved → hr_approved/admin_approved)
- **Level 3**: Super Admin final approval (hr_approved/admin_approved → approved)

## Backend Changes

### 1. Database Model (Backend/models/LeaveRequest.js)
Already updated with new fields:
- `managerReviewedBy`: Employee ID of manager who reviewed
- `managerReviewedAt`: Timestamp of manager review
- `managerReviewNote`: Manager's approval/rejection note
- `hr_approverRole`: "hr" or "administrative"
- `hr_approvedBy`: Employee ID of HR/Admin who reviewed
- `hr_approvedAt`: Timestamp of HR/Admin review
- `hr_approveNote`: HR/Admin approval/rejection note
- `superAdminReviewedBy`: Employee ID of super admin
- `superAdminReviewedAt`: Timestamp of super admin review

### 2. Routes (Backend/routes/resources.js)

#### Updated General PUT Endpoint (/:resource/:id)
- Handles 2-level approval workflow
- Manager review: Updates status to "manager_approved"
- HR/Admin review: Updates status to "hr_approved" or "admin_approved"
- Super Admin review: Updates status to "approved" or "rejected"

#### New Specific Endpoints:
1. **PUT /resources/leaves/:id/manager-approve**
   - Only managers can use
   - Requires status === "pending"
   - Sets status to "manager_approved" or "rejected"
   - Notifies HR/Admin users

2. **PUT /resources/leaves/:id/hr-approve**
   - Only HR admins (role="admin", adminType="hr")
   - Requires status === "manager_approved"
   - Sets status to "hr_approved" or "rejected"
   - Notifies Super Admin

3. **PUT /resources/leaves/:id/admin-approve**
   - Only administrative users (role="admin", adminType="administrative")
   - Requires status === "manager_approved"
   - Sets status to "admin_approved" or "rejected"
   - Notifies Super Admin

#### Updated GET Endpoint (/resources/:resource)
- HR/Admin users automatically see only "manager_approved" leaves
- Managers automatically see only "pending" leaves
- Maintains proper access control

#### Updated Notification System
- Manager approval → Notifies HR/Admin users with appropriate links
- HR/Admin approval → Notifies Super Admin
- Employee receives final approval/rejection notification

## Frontend Changes

### 1. New Manager Leave Approval Page
**File**: `Frontend/src/pages/Level3/HeadOfSales/Manager/Leave/ManagerLeaveApprovalPage.jsx`
- Shows only "pending" leaves from manager's team
- Manager can approve or reject with notes
- Approved leaves move to HR/Admin queue
- Stats: Pending, Approved by Manager, Rejected

### 2. New HR Leave Approval Page
**File**: `Frontend/src/pages/Level2/HR/Leave/HRLeaveApprovalPage.jsx`
- Shows only "manager_approved" leaves
- Displays manager's review and notes
- HR can approve or reject with notes
- Approved leaves move to Super Admin queue
- Stats: Pending Review, Approved by HR, Rejected

### 3. New Administrative Leave Approval Page
**File**: `Frontend/src/pages/Level2/Administrative/Leave/AdministrativeLeaveApprovalPage.jsx`
- Shows only "manager_approved" leaves
- Displays manager's review and notes
- Admin can approve or reject with notes
- Approved leaves move to Super Admin queue
- Stats: Pending Review, Approved by Admin, Rejected

### 4. Updated Manager Leave Approval Page (Existing)
- Modified to use new ManagerLeaveApprovalPage component
- Route: "/manager/workspace/leave/employee-leave-requests"

### 5. Updated Super Admin Leave Approval Page
**File**: `Frontend/src/pages/Level1/SuperAdmin/Leave/LeaveApprovalPage.jsx`
- Shows complete approval chain:
  - Manager approval (Level 1)
  - HR/Admin approval (Level 2)
  - Super Admin final approval (Level 3)
- Updated filter options:
  - Manager Approved - Admin Leaves
  - HR Approved (Awaiting Super Admin)
  - Admin Approved (Awaiting Super Admin)
  - Approved
  - Rejected
- Enhanced stats showing all 2-level statuses
- Modal displays full approval chain

### 6. Updated App.jsx
- Added lazy imports for new pages:
  - ManagerLeaveApprovalPage
  - HRLeaveApprovalPage
  - AdministrativeLeaveApprovalPage
- Added route handlers for new pages
- Updated manager-leave-requests to use new approval page

## Workflow Stages

### Employee Submits Leave
- Status: "pending"
- Notification sent to Manager

### Manager Reviews (Level 1)
- Manager sees pending leaves from team
- Can approve → status becomes "manager_approved"
- Can reject → status becomes "rejected"
- Approved leaves notify HR/Admin users

### HR/Admin Reviews (Level 2)
- HR sees "manager_approved" leaves
- Admin sees "manager_approved" leaves
- Can approve → status becomes "hr_approved" or "admin_approved"
- Can reject → status becomes "rejected"
- Approved leaves notify Super Admin

### Super Admin Final Review (Level 3)
- Super Admin sees all "hr_approved" and "admin_approved" leaves
- Also sees admin-submitted leaves at "pending" or "manager_approved"
- Can approve → status becomes "approved"
- Can reject → status becomes "rejected"
- Final approval/rejection notifies employee

## Database Transitions

```
pending
  ├─→ manager_approved (Manager approved)
  │    ├─→ hr_approved (HR approved)
  │    │    ├─→ approved (Super Admin approved)
  │    │    └─→ rejected (Super Admin rejected)
  │    ├─→ admin_approved (Admin approved)
  │    │    ├─→ approved (Super Admin approved)
  │    │    └─→ rejected (Super Admin rejected)
  │    └─→ rejected (HR/Admin rejected)
  └─→ rejected (Manager rejected)
```

## Files Modified
1. Backend/models/LeaveRequest.js (already done)
2. Backend/routes/resources.js
3. Frontend/src/pages/Level3/HeadOfSales/Manager/Leave/ManagerLeaveApprovalPage.jsx (new)
4. Frontend/src/pages/Level2/HR/Leave/HRLeaveApprovalPage.jsx (new)
5. Frontend/src/pages/Level2/Administrative/Leave/AdministrativeLeaveApprovalPage.jsx (new)
6. Frontend/src/pages/Level1/SuperAdmin/Leave/LeaveApprovalPage.jsx
7. Frontend/src/App.jsx

## Testing Checklist
- [ ] Manager can see only pending leaves from their team
- [ ] Manager approval moves leave to "manager_approved"
- [ ] HR sees only "manager_approved" leaves
- [ ] HR approval moves leave to "hr_approved"
- [ ] Admin sees only "manager_approved" leaves
- [ ] Admin approval moves leave to "admin_approved"
- [ ] Super Admin can see all workflow stages
- [ ] Super Admin final approval moves to "approved"
- [ ] Rejections at any level move to "rejected"
- [ ] Notifications sent at each stage
- [ ] Email sent to employee on final approval
- [ ] Attendance synced on final approval
