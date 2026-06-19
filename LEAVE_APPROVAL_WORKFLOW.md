# 2-Level Leave Approval System

## Overview

A comprehensive 2-level leave approval workflow has been implemented to handle leave and permission requests with proper authorization checks at each stage. The system ensures that all leave requests follow a structured approval process before final approval.

## Workflow Architecture

### Three-Level Approval System

```
Employee Submits Leave Request
        ↓
    LEVEL 1: Manager Reviews
        ├─→ Approves → manager_approved
        └─→ Rejects → rejected
             ↓
    LEVEL 2: HR or Admin Reviews  
        ├─→ Approves → hr_approved OR admin_approved
        └─→ Rejects → rejected
             ↓
    LEVEL 3: Super Admin Final Review
        ├─→ Approves → approved (Final)
        └─→ Rejects → rejected (Final)
             ↓
    Notification sent to Employee
    Attendance updated (if approved)
```

## Database Schema

### LeaveRequest Model
The LeaveRequest schema includes the following approval-related fields:

```javascript
{
  // Level 1: Manager Approval
  managerReviewedBy: String,      // Manager's Employee ID
  managerReviewedAt: Date,         // Timestamp
  managerReviewNote: String,       // Approval/rejection reason

  // Level 2: HR/Admin Approval
  hr_approverRole: String,         // "hr" or "administrative"
  hr_approvedBy: String,           // HR/Admin's Employee ID
  hr_approvedAt: Date,             // Timestamp
  hr_approveNote: String,          // Approval/rejection reason

  // Level 3: Super Admin Approval
  superAdminReviewedBy: String,    // Super Admin's Employee ID
  superAdminReviewedAt: Date,      // Timestamp

  // Status Enum
  status: ["pending", "manager_approved", "hr_approved", "admin_approved", "approved", "rejected"]
}
```

## Backend Implementation

### API Endpoints

#### 1. Manager Level 1 Approval
**Endpoint**: `PUT /api/resources/leaves/:id/manager-approve`

**Requirements**:
- User must be a manager (role="admin", adminType="manager")
- Leave must be in "pending" status
- Employee must be in manager's department

**Request Body**:
```json
{
  "action": "approve" | "reject",
  "note": "Approval/rejection reason"
}
```

**Response**:
- Status: 200 on success
- Updates: managerReviewedBy, managerReviewedAt, managerReviewNote
- New Status: "manager_approved" or "rejected"
- Notifications: Sent to HR/Admin users

#### 2. HR Level 2 Approval
**Endpoint**: `PUT /api/resources/leaves/:id/hr-approve`

**Requirements**:
- User must be HR admin (role="admin", adminType="hr")
- Leave must be in "manager_approved" status

**Request Body**:
```json
{
  "action": "approve" | "reject",
  "note": "Approval/rejection reason"
}
```

**Response**:
- Status: 200 on success
- Updates: hr_approverRole="hr", hr_approvedBy, hr_approvedAt, hr_approveNote
- New Status: "hr_approved" or "rejected"
- Notifications: Sent to Super Admin

#### 3. Administrative Level 2 Approval
**Endpoint**: `PUT /api/resources/leaves/:id/admin-approve`

**Requirements**:
- User must be administrative user (role="admin", adminType="administrative")
- Leave must be in "manager_approved" status

**Request Body**:
```json
{
  "action": "approve" | "reject",
  "note": "Approval/rejection reason"
}
```

**Response**:
- Status: 200 on success
- Updates: hr_approverRole="administrative", hr_approvedBy, hr_approvedAt, hr_approveNote
- New Status: "admin_approved" or "rejected"
- Notifications: Sent to Super Admin

#### 4. General Update Endpoint (Super Admin Final)
**Endpoint**: `PUT /api/resources/leaves/:id`

**For Super Admin Final Approval**:
```json
{
  "status": "approved" | "rejected",
  "reviewNote": "Final review note"
}
```

### Access Control

The backend implements role-based access control:

- **Employees**: Can only see their own leaves
- **Managers**: Can only see pending leaves from their department
- **HR Users**: Automatically see only "manager_approved" leaves
- **Administrative Users**: Automatically see only "manager_approved" leaves
- **Super Admin**: Can see all leaves at all stages

## Frontend Implementation

### 1. Manager Leave Approval Page
**File**: `Frontend/src/pages/Level3/HeadOfSales/Manager/Leave/ManagerLeaveApprovalPage.jsx`

**Features**:
- Displays pending leaves from manager's team
- Shows employee info, leave dates, reason
- Requires approval/rejection note (mandatory)
- Approval moves leave to HR/Admin queue
- Stats: Pending Review, Approved by Manager, Rejected

**Route**: `/manager/workspace/leave/employee-leave-requests`

### 2. HR Leave Approval Page
**File**: `Frontend/src/pages/Level2/HR/Leave/HRLeaveApprovalPage.jsx`

**Features**:
- Displays manager-approved leaves
- Shows manager's review and notes
- Shows employee department and details
- Requires HR approval/rejection note (mandatory)
- Approval moves leave to Super Admin queue
- Stats: Pending Review, Approved by HR, Rejected

**Route**: `/level2/workspace/leave/hr-approval`

### 3. Administrative Leave Approval Page
**File**: `Frontend/src/pages/Level2/Administrative/Leave/AdministrativeLeaveApprovalPage.jsx`

**Features**:
- Displays manager-approved leaves
- Shows manager's review and notes
- Shows employee department and details
- Requires admin approval/rejection note (mandatory)
- Approval moves leave to Super Admin queue
- Stats: Pending Review, Approved by Admin, Rejected

**Route**: `/level2/workspace/leave/admin-approval`

### 4. Super Admin Leave Dashboard
**File**: `Frontend/src/pages/Level1/SuperAdmin/Leave/LeaveApprovalPage.jsx`

**Features**:
- View complete approval chain
- Shows all stages: Manager → HR/Admin → Super Admin
- Display manager notes and HR/Admin notes
- Filter by status:
  - Manager Approved - Admin Leaves
  - HR Approved (Awaiting Super Admin)
  - Admin Approved (Awaiting Super Admin)
  - Approved
  - Rejected
- Stats showing all workflow levels
- Final approval/rejection capability

**Route**: `/super-admin/workspace/leave/leave-requests`

## Notification Flow

### Manager Approves Leave
- **Recipients**: All HR and Administrative users
- **Type**: "leave_manager_approved"
- **Message**: "{Employee} {leave/permission} request was approved by manager"
- **Link**: HR → `/level2/workspace/leave/hr-approval`, Admin → `/level2/workspace/leave/admin-approval`

### HR/Admin Approves Leave
- **Recipients**: Super Admin
- **Type**: "leave_hr_approved" or "leave_admin_approved"
- **Message**: "{Employee} {leave/permission} request was approved by {HR/Admin}"
- **Link**: `/super-admin/workspace/leave/leave-requests`

### Super Admin Approves Leave
- **Recipients**: Employee
- **Type**: "leave_approved"
- **Message**: "Your {leave/permission} request has been approved"
- **Link**: `/employee/workspace/leave/leave-permission-history`
- **Email**: Sent to employee with approval details

### Any Level Rejects Leave
- **Recipients**: Employee (if final)
- **Type**: "leave_rejected"
- **Message**: "Your {leave/permission} request was rejected"
- **Link**: `/employee/workspace/leave/leave-permission-history`
- **Email**: Sent to employee with rejection reason

## Validation Rules

### Manager Review
- ✓ Only managers can review
- ✓ Only pending leaves can be reviewed
- ✓ Employee must be in manager's department
- ✓ Note is required

### HR Review
- ✓ Only HR admins can review
- ✓ Only manager_approved leaves can be reviewed
- ✓ Note is required

### Administrative Review
- ✓ Only administrative users can review
- ✓ Only manager_approved leaves can be reviewed
- ✓ Note is required

### Super Admin Review
- ✓ Only super admin can do final approval
- ✓ Only hr_approved or admin_approved leaves can be reviewed
- ✓ Also handles admin-submitted pending/manager_approved leaves

## Attendance Synchronization

When a leave is finally approved (status → "approved"):
- Attendance records are created/updated for each day of leave
- `isLeave` is set to `true`
- `inTime` is cleared (no check-in required)
- `isAbsent` is set to `false`

## Status Codes and Error Handling

### Success (200)
- Approval/rejection processed successfully
- Returns updated leave record

### Bad Request (400)
- Invalid status for current action
- Missing required fields
- Invalid action type

### Forbidden (403)
- User doesn't have permission to review
- Department mismatch
- User role doesn't match requirements

### Not Found (404)
- Leave record not found
- Invalid leave ID

## Implementation Checklist

- [x] Database schema with approval fields
- [x] Manager approval endpoint
- [x] HR approval endpoint
- [x] Administrative approval endpoint
- [x] Manager approval page
- [x] HR approval page
- [x] Administrative approval page
- [x] Updated Super Admin leave dashboard
- [x] Notification system integration
- [x] Email notifications
- [x] Attendance synchronization
- [x] Access control and validation
- [x] Error handling
- [x] Status transitions

## Testing Scenarios

### Scenario 1: Standard Approval Flow
1. Employee submits leave
2. Manager approves → status: "manager_approved"
3. HR approves → status: "hr_approved"
4. Super Admin approves → status: "approved"
5. Employee receives approval notification

### Scenario 2: Manager Rejects
1. Employee submits leave
2. Manager rejects → status: "rejected"
3. Employee receives rejection notification

### Scenario 3: HR Rejects
1. Employee submits leave
2. Manager approves → status: "manager_approved"
3. HR rejects → status: "rejected"
4. Employee receives rejection notification

### Scenario 4: Admin Approval Path
1. Employee submits leave
2. Manager approves → status: "manager_approved"
3. Admin approves → status: "admin_approved"
4. Super Admin approves → status: "approved"
5. Employee receives approval notification

### Scenario 5: Super Admin Override
1. HR-approved leave in queue
2. Super Admin can approve or reject
3. Final status becomes "approved" or "rejected"
4. Notifications and attendance updates trigger

## Future Enhancements

- [ ] Bulk approval/rejection
- [ ] Delegation to alternate approvers
- [ ] Automatic escalation after X days
- [ ] Conditional approval rules
- [ ] Integration with leave balance tracking
- [ ] Calendar view of approvals
- [ ] Approval history and audit trail

## Support and Troubleshooting

### Leave not showing in manager queue
- Check: User must be a manager in the system
- Check: Leave must be in "pending" status
- Check: Employee must be in manager's department

### Leave not showing in HR/Admin queue
- Check: User must be HR or Administrative user
- Check: Leave must be in "manager_approved" status

### Notifications not received
- Check: User must have active account
- Check: Notification service must be running
- Check: Email service configured for final approval

### Attendance not syncing
- Check: Leave status must be "approved"
- Check: Employee must exist in system
- Check: Date range must be valid
