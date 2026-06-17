# GB Admin System - Quick Start Guide

## Environment Setup

### Backend Configuration

1. **Install Dependencies**
   ```bash
   cd Backend
   npm install
   ```

2. **Set Environment Variables** (create .env file)
   ```
   MAIL_USER=gobright.growth@gmail.com
   MAIL_PASS=your_app_password_here
   MONGODB_URI=your_mongodb_connection_string
   PORT=5001
   ```

3. **Start Backend Server**
   ```bash
   npm start              # Production
   npm run dev           # Development with nodemon
   ```

### Frontend Configuration

1. **Install Dependencies**
   ```bash
   cd Frontend
   npm install
   ```

2. **Environment Variables** (create .env.local)
   ```
   VITE_ATTENDANCE_API_URL=http://localhost:5001/api
   ```

3. **Start Frontend Dev Server**
   ```bash
   npm run dev
   ```

4. **Build for Production**
   ```bash
   npm run build
   npm run preview
   ```

---

## Key Features

### Email Notifications
- Automatically sends emails when managers/super admins approve or reject leave/permission requests
- Configured for Gmail SMTP by default
- Supports custom email templates via `Backend/utils/emailService.js`

### Lead Management
- Managers can create and assign leads to sales team members
- Managers can only assign leads they created (security validation)
- Super admin can view all leads, filter, search, and export to Excel

### Leave & Permission Management
- **Leaves:** Require two-level approval (Manager → Super Admin)
- **Permissions:** Require one-level approval (Manager only)
- Maximum 4 permission requests per employee per month
- Rejected requests don't count toward monthly limit
- Unified view shows all request types with color-coded badges

### Employee Directory
- All employees organized by role level (4 levels)
- Responsive grid layout (1-4 columns based on screen size)
- Search by name or employee ID
- Filter by role level
- Shows contact info and department

---

## Database Collections

### Essential Collections
- `users` - User accounts (managers, admins, employees)
- `employees` - Employee details with email
- `leads` - Sales leads with creator tracking
- `leaverequests` - Leave and permission requests
- `salestargests` - Sales targets
- `activities` - Activity logs

### Key Indexes
```javascript
// LeaveRequest
db.leaverequests.createIndex({ "employeeId": 1, "status": 1, "type": 1 })
db.leaverequests.createIndex({ "status": 1, "fromDate": 1 })

// Lead
db.leads.createIndex({ "createdBy": 1 })
db.leads.createIndex({ "assignedTo": 1 })

// Employee
db.employees.createIndex({ "email": 1 })
db.employees.createIndex({ "employeeId": 1 })
```

---

## API Endpoints Reference

### Leave/Permission Endpoints

**Create Request**
```
POST /api/leaves
Body: {
  type: "leave" | "permission",
  leaveType: "casual" | "sick" | "earned" | ... (for leaves)
  permissionTime: "HH:MM AM/PM" (for permissions),
  fromDate: "2026-06-20",
  toDate: "2026-06-22",
  reason: "string"
}
```

**Manager Approval**
```
PUT /api/leaves/:id
Body: {
  status: "approved" | "rejected",
  reviewNote: "reason if rejected"
}
```

**Super Admin Final Approval**
```
PUT /api/leaves/:id
Body: {
  status: "approved" | "rejected",
  reviewNote: "reason if rejected"
}
```

### Lead Endpoints

**Get All Leads**
```
GET /api/leads
Query: ?employeeId=EMP001&ownOnly=true
```

**Assign Leads**
```
POST /api/leads/assign
Body: {
  leadIds: ["id1", "id2", ...],
  assignedTo: "EMP002"
}
```

**Export Leads**
```
POST /api/leads/export
Body: {
  ids: ["id1", "id2", ...],
  filename: "leads.xlsx"
}
Response: Excel file
```

### Employee Endpoints

**Get All Employees**
```
GET /api/employees
Response: Array of employee objects with name, email, department, phone
```

---

## User Roles & Permissions

### Role Hierarchy
```
Level 1: Chairman/Owner (super_admin)
  └─ Can approve all leaves/permissions
  └─ Can view all employees and leads
  └─ Can reassign work and targets

Level 2: Directors/HR/Admin (admin)
  └─ Can approve leaves for their department
  └─ Can create and assign leads
  └─ Can view team members

Level 3: Department Heads (manager)
  └─ Can review leaves for department
  └─ Can create and assign own leads
  └─ Can manage their team

Level 4: Employees (employee)
  └─ Can apply for leaves/permissions
  └─ Can create leads
  └─ Can view own records
```

---

## Frontend Routes

### Super Admin Routes
```
/super-admin/workspace                    - Dashboard
/super-admin/workspace/employees          - All Employees (By Role)
/super-admin/workspace/work               - All Work/Leads
/super-admin/workspace/leave              - Leave & Permission Management
/super-admin/workspace/attendance         - Daily Attendance
/super-admin/workspace/payroll            - Salary & Payslips
```

### Manager Routes
```
/manager/workspace                        - Dashboard
/manager/workspace/work/leads             - All Leads
/manager/workspace/leave/requests         - Leave Approvals
/manager/workspace/attendance             - Team Attendance
```

### Employee Routes
```
/employee/workspace                       - Dashboard
/employee/workspace/work/my-leads         - My Leads
/employee/workspace/leave/apply           - Apply for Leave
/employee/workspace/leave/permission      - Request Permission
```

---

## Common Tasks

### Task 1: Submit Leave Request
```
1. Login as Employee
2. Go to Leave Management → Apply for Leave
3. Select dates, leave type, reason
4. Submit
5. Email notification sent to manager
6. Manager approves → Email sent
7. Super Admin approves → Final email sent
```

### Task 2: Assign Leads to Sales Team
```
1. Login as Manager
2. Go to All Work → All Leads
3. Select unassigned leads
4. Click "Assign" button
5. Select sales employee
6. Confirm assignment
7. Email notification sent to sales employee
```

### Task 3: View All Employees
```
1. Login as Super Admin
2. Go to All Employees → All Employees (By Role)
3. View 4 colored boxes by role level
4. Search by name or ID
5. Filter by role level
6. View employee details (contact, department, etc)
```

### Task 4: Export All Leads
```
1. Login as Super Admin
2. Go to All Work → All Leads
3. Apply filters if needed
4. Click "Export Excel" button
5. File downloads automatically
```

---

## Troubleshooting

### Email Not Sending
- Check MAIL_USER and MAIL_PASS are set in .env
- Verify Gmail account allows less secure apps
- Check server logs: `console.error` messages in emailService.js
- Emails are async - failures don't block approval

### Lead Assignment Returns 403
- Verify you're logged in as the manager who created the leads
- Check that all selected leads belong to your ID
- Lead ownership validation prevents cross-manager assignment

### Component Not Loading
- Check browser console for import errors
- Verify component file exists in correct path
- Check that lazy imports are working
- Clear browser cache and reload

### Database Connection Issues
- Verify MongoDB is running
- Check MONGODB_URI environment variable
- Check database user permissions
- Review error logs for specific error message

---

## Development Tips

### Debug Email Sending
```javascript
// In Backend/utils/emailService.js, add:
console.log("Sending email to:", employee.email);
console.log("Subject:", subject);
```

### Debug Lead Assignment
```javascript
// In Backend/routes/leads.js, add:
console.log("Created by:", createdByIds);
console.log("Assigned by:", assignedBy);
```

### Performance Tips
- Use `?lean=true` in API queries for read-only data
- Implement pagination for large lists
- Cache employee and lead lookups
- Monitor MongoDB query performance

---

## Version Info

- **Node.js:** v16+ (recommended v18+)
- **React:** 18+
- **MongoDB:** 4.4+
- **Express:** 4.18+
- **Tailwind CSS:** 3+
- **Vite:** Latest

---

## Support & Documentation

- **API Documentation:** Check backend route files for endpoint details
- **Component Props:** JSDoc comments in component files
- **Database Schema:** Check models in `Backend/models/`
- **Configuration:** Check config.js files in each role component
- **Audit Report:** See `AUDIT_COMPLETION_REPORT.md`

---

**Last Updated:** June 16, 2026  
**Status:** Production Ready
