# 🚀 PRODUCTION DEPLOYMENT GUIDE

## Domain Configuration

```
Frontend Domain: https://goadmin.gobrightglobal.com
Backend Domain:  https://api-goadmin.gobrightglobal.com
Database:        MongoDB Cloud (Gobright_Admin)
```

---

## 1. MongoDB Cloud Configuration ✅

### Current Setup
```
MongoDB Atlas Cluster: cluster0.8mb0fod.mongodb.net
Username: GoBright_GB
Password: Gobright123
Database: Gobright_Admin
```

### Collections in Gobright_Admin Database
```
✅ employees
   - Stores: employeeId, name, position, password (hashed)
   - Current Records: 14 (managers + employees)
   
✅ leads
   - Stores: leadId, leadName, companyName, contactPerson, email, phone
   - Also: status, workStatus, assignedTo, assignedToName, value, etc.
   - Current Records: 20 (dummy leads)
   
✅ salestasgets
   - Stores: employeeId, targetAmount, achievedAmount, month, year, status
   - Current Records: 2 (sales targets for 2 employees)
   
✅ attendance
   - Stores: attendance records
   
✅ files
   - Stores: file metadata
   
✅ tasks
   - Stores: task data
```

### MongoDB Connection String
```
mongodb+srv://GoBright_GB:Gobright123@cluster0.8mb0fod.mongodb.net/Gobright_Admin?appName=Cluster0
```

---

## 2. Backend Configuration (.env)

### File Location
```
Backend/.env
```

### Configuration
```
PORT=5001
MONGODB_URI=mongodb+srv://GoBright_GB:Gobright123@cluster0.8mb0fod.mongodb.net/Gobright_Admin?appName=Cluster0
OWNER_NAME=Admin
OWNER_PASSWORD=GBOwner@2025
DEFAULT_EMPLOYEE_PASSWORD=Gobright@2025
CLIENT_ORIGINS=http://goadmin.gobrightglobal.com,http://localhost:5174
VITE_ATTENDANCE_API_URL=https://api-goadmin.gobrightglobal.com/api
API_URL=https://api-goadmin.gobrightglobal.com
DB_STORAGE_LIMIT_MB=512
DB_ALERT_THRESHOLD_PERCENT=80
```

### CORS Configuration
```
✅ Allowed Origins:
   - https://goadmin.gobrightglobal.com (Production)
   - http://localhost:5174 (Development)
```

---

## 3. Frontend Configuration (.env)

### File Location
```
Frontend/.env
```

### Configuration
```
VITE_ATTENDANCE_API_URL=https://api-goadmin.gobrightglobal.com/api
VITE_APP_URL=https://goadmin.gobrightglobal.com
```

### API Calls Update
All API calls automatically use:
```javascript
const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";
```

This will resolve to:
```
https://api-goadmin.gobrightglobal.com/api
```

---

## 4. Backend API Endpoints

### Base URL
```
https://api-goadmin.gobrightglobal.com/api
```

### Authentication
```
POST   /auth/role-login
POST   /auth/employee-login
POST   /auth/add-employee
POST   /auth/owner-login
```

### Leads Management
```
GET    /leads                    - Get all leads
GET    /leads/overall            - Get manager's overall leads
GET    /leads/:id                - Get single lead
POST   /leads                    - Create lead
PUT    /leads/:id                - Update lead
DELETE /leads/:id                - Delete lead
POST   /leads/assign             - Assign leads to employee
GET    /leads/export             - Export leads to Excel
POST   /leads/import/preview     - Preview Excel import
POST   /leads/import             - Import leads
```

### Sales Targets
```
GET    /sales-targets/:employeeId - Get employee's target
GET    /sales-targets             - Get all targets
POST   /sales-targets             - Create target
PATCH  /sales-targets/:employeeId - Update target
DELETE /sales-targets/:employeeId - Delete target
```

---

## 5. Frontend Components Configuration

### Assign.jsx (Manager Work Management)
```javascript
const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

// Will use:
// Production:   https://api-goadmin.gobrightglobal.com/api
// Development:  http://localhost:5001/api
```

### SalesEmployeeTargetLeads.jsx (Sales Employee Target)
```javascript
const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

// API Calls:
// GET /api/leads?employeeId={userId}
// GET /api/sales-targets/{userId}
```

---

## 6. Database Collections Structure

### Employees Collection
```
{
  _id: ObjectId,
  employeeId: "SALES001" | "GB2026001" | etc,
  name: "Name",
  position: "Position",
  password: "hashed_password",
  department: "Department",
  team: "Team",
  designation: "Designation",
  role: "employee" | "admin",
  status: "active"
}
```

### Leads Collection
```
{
  _id: ObjectId,
  leadId: "LEAD001",
  leadName: "Lead Name",
  companyName: "Company",
  contactPerson: "Contact",
  email: "email@example.com",
  phone: "9876543210",
  status: "new" | "contacted" | "qualified" | "negotiation" | "closed" | "lost",
  workStatus: "assigned" | "in_process" | "pending" | "completed",
  assignedTo: "GB2026001",
  assignedToName: "Employee Name",
  createdBy: "SALES001",
  value: 100000,
  createdAt: Date,
  updatedAt: Date
}
```

### SalesTargets Collection
```
{
  _id: ObjectId,
  employeeId: "GB2026001",
  employeeName: "Employee Name",
  targetAmount: 500000,
  achievedAmount: 125000,
  month: "6",
  year: 2026,
  status: "in_progress" | "pending" | "completed" | "exceeded",
  createdAt: Date,
  updatedAt: Date
}
```

---

## 7. Production Deployment Checklist

### Backend Setup
- [ ] MongoDB Cloud connection verified
- [ ] .env file updated with production domains
- [ ] CORS configured for `goadmin.gobrightglobal.com`
- [ ] All 20 dummy leads in database
- [ ] Sales targets configured
- [ ] Employees seeded (14 records)
- [ ] API endpoints tested
- [ ] SSL certificates configured
- [ ] Domain DNS pointing to server
- [ ] PM2/Docker configured for server restart

### Frontend Setup
- [ ] .env file updated with production API URLs
- [ ] Build production bundle: `npm run build`
- [ ] Static files deployed to server
- [ ] Domain DNS pointing to CDN/Server
- [ ] SSL certificates configured
- [ ] Service worker cached assets
- [ ] Environment variables loaded correctly

### Testing
- [ ] Login works at production domain
- [ ] All 20 leads visible
- [ ] Export to Excel works
- [ ] Search and filter work
- [ ] Reassignment works
- [ ] Statistics calculate correctly
- [ ] Target view displays correctly
- [ ] API responses correct
- [ ] Database queries work
- [ ] Error handling works

---

## 8. Database Data Summary

```
Total Employees: 14
  - Managers: 7 (SALES001, IT001, CRE001, DM001, CRM001, HR001, ADMIN-AKILA)
  - Regular Employees: 7 (GB2026001-GB2026007)

Total Leads: 20
  - Assigned: 8
  - In Process: 6
  - Pending: 3
  - Completed: 3

Total Sales Targets: 2
  - GB2026001: 500,000 (Achieved: 125,000)
  - GB2026002: 400,000 (Achieved: 200,000)

Total Attendances: Variable
Total Tasks: Variable
```

---

## 9. Environment Variables Summary

### Backend (.env)
```
KEY                            VALUE
─────────────────────────────────────────────────────────────
PORT                           5001
MONGODB_URI                    mongodb+srv://...Gobright_Admin
OWNER_NAME                     Admin
OWNER_PASSWORD                 GBOwner@2025
CLIENT_ORIGINS                 https://goadmin.gobrightglobal.com
VITE_ATTENDANCE_API_URL        https://api-goadmin.gobrightglobal.com/api
API_URL                        https://api-goadmin.gobrightglobal.com
DB_STORAGE_LIMIT_MB            512
DB_ALERT_THRESHOLD_PERCENT     80
```

### Frontend (.env)
```
KEY                            VALUE
─────────────────────────────────────────────────────────────
VITE_ATTENDANCE_API_URL        https://api-goadmin.gobrightglobal.com/api
VITE_APP_URL                   https://goadmin.gobrightglobal.com
```

---

## 10. Login Credentials

### Managers
```
SALES001 / sales@123          (Sales Manager)
IT001 / it@123                (IT Manager)
CRE001 / creative@123         (Creative Manager)
DM001 / dm@123                (Digital Marketing Manager)
CRM001 / crm@123              (CRM Manager)
HR001 / hr@123                (HR Manager)
ADMIN-AKILA / Akila@Admin2026 (Admin)
```

### Employees
```
GB2026001 / Thanga@GB2026001    (Thanga Durai)
GB2026002 / Vignesh@GB2026002   (Vignesh)
GB2026003 / Praveen@GB2026003   (Praveen)
GB2026004 / Bala@GB2026004      (Bala Ganesan)
GB2026005 / Fradrick@GB2026005  (Fradrick)
GB2026006 / Anbu@GB2026006      (Anbarasan)
GB2026007 / DemoDM@GB2026007    (Demo DM Employee)
```

---

## 11. Production URL Structure

### Frontend
```
Home:           https://goadmin.gobrightglobal.com/
Login:          https://goadmin.gobrightglobal.com/login/employee
Manager Dash:   https://goadmin.gobrightglobal.com/manager/workspace
Work Mgmt:      https://goadmin.gobrightglobal.com/manager/workspace/work
Employee Dash:  https://goadmin.gobrightglobal.com/employee/workspace
```

### Backend
```
API Base:       https://api-goadmin.gobrightglobal.com/api
Health:         https://api-goadmin.gobrightglobal.com/api/health
Leads:          https://api-goadmin.gobrightglobal.com/api/leads
Targets:        https://api-goadmin.gobrightglobal.com/api/sales-targets
Auth:           https://api-goadmin.gobrightglobal.com/api/auth
```

---

## 12. Key Notes

- **Database:** Uses MongoDB Cloud (Atlas)
- **Collections:** Automatically created on first write
- **Authentication:** JWT-based with sessionStorage
- **CORS:** Configured for production domain
- **API:** RESTful endpoints with proper error handling
- **Frontend:** React with Vite (fast builds)
- **Environment:** Separate .env for development and production

---

**Status:** ✅ Ready for Production Deployment  
**Date:** June 10, 2026  
**Version:** 1.0
