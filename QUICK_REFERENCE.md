# GoBright Admin - Implementation Quick Reference

## What Was Done

### 1. Design System (✅ Complete)
**File:** `Frontend/src/styles/designSystem.js`

```javascript
import { colors, spacing, typography, shadows, componentStyles } from '../styles/designSystem';

// Use colors
const primaryColor = colors.primary;        // #e32028
const successColor = colors.success;        // #16a34a
const statusColor = getStatusColor('follow_up');  // #ff7a18

// Use spacing
const padding = spacing[4];  // 16px

// Get status styling
const { color, backgroundColor } = getLeadStatusColorInfo('follow_up', 'workStatus');
```

### 2. UI Components (✅ Complete)
**Location:** `Frontend/src/components/UI/`

```javascript
import { Button, Card, Input, Badge, Modal } from '../components/UI';

// Button with variants
<Button variant="primary" size="md">Click Me</Button>
<Button variant="success" disabled={loading} loading={isLoading}>Save</Button>

// Card with elevation
<Card variant="elevated">Card Content</Card>

// Input with validation
<Input 
  type="email" 
  label="Email" 
  error={hasError}
  helperText="Invalid email"
/>

// Badge with status
<Badge status="follow_up">Follow-up Due</Badge>

// Modal dialog
<Modal isOpen={open} onClose={closeModal} title="Lead Details">
  Content here
</Modal>
```

### 3. Email Templates (✅ Complete)
**File:** `Backend/templates/emailTemplates.js`

```javascript
const emailTemplates = require('../templates/emailTemplates');

// Work assignment
const html = emailTemplates.workAssignmentEmail({
  work: workObject,
  assigneeName: 'John Doe',
  assignerName: 'Manager Name',
  appUrl: 'https://app.gobright.com'
});

// Lead assignment
const html = emailTemplates.leadAssignmentEmail({
  lead: leadObject,
  assigneeName: 'Sales Rep',
  assignerName: 'Manager',
  appUrl
});

// 6 PM Manager Report
const html = emailTemplates.salesManagerDailyReportEmail({
  managerName: 'Manager Name',
  employeeLeads: [lead1, lead2, ...],
  appUrl,
  reportDate: new Date()
});

// Then send with email service
sendMail({ to: 'email@example.com', subject: 'Title', html });
```

### 4. Lead Model Updates (✅ Complete)
**File:** `Backend/models/Lead.js`

New fields added:
```javascript
leadSchema.add({
  followUpStatus: {
    type: String,
    enum: ["pending", "completed", "rescheduled"],
    default: "pending",
    index: true
  },
  lastFollowUpDate: Date,
  autoReassignedAt: Date
});
```

### 5. Lead Access Control (✅ Complete)
**File:** `Backend/utils/leadAccessControl.js`

```javascript
const { 
  getLeadVisibilityFilter, 
  canViewLead, 
  canUpdateLead,
  canReassignLead,
  getLeadsDueForFollowUp 
} = require('../utils/leadAccessControl');

// Get filter for queries
const filter = await getLeadVisibilityFilter(userId, userRole, adminType);
const leads = await Lead.find(filter);

// Check permissions
const canView = await canViewLead(userId, role, adminType, lead.assignedTo);
const canUpdate = await canUpdateLead(userId, role, adminType, lead.assignedTo);
const canReassign = await canReassignLead(userId, role, adminType);

// Get manager's due leads
const dueLeads = await getLeadsDueForFollowUp(managerId);
```

### 6. Cron Jobs (✅ Complete)
**File:** `Backend/jobs/leadFollowUpReport.js`

Runs automatically at **6 PM IST** daily
```javascript
const { sendTodayLeadFollowUpReport } = require('./jobs/leadFollowUpReport');

// Called automatically by cron job in server.js
// Sends email report to all sales managers
// Report includes: leads due today, grouped by employee
```

### 7. New API Endpoints (✅ Complete)
**Location:** `Backend/routes/leads.js`

#### Get Leads (Access Controlled)
```
GET /api/leads/access-controlled/list
Response: { success: true, leads: [...], count: 5 }
```

#### Get Manager's Due Leads
```
GET /api/leads/manager/due-today
Response: { success: true, leads: [...], count: 3 }
```

#### Set Next Meeting Date
```
PUT /api/leads/:id/next-meeting-date
Body: { "nextMeetingDate": "2026-06-25T14:30:00Z" }
Response: { success: true, lead: {...} }
```

#### Reassign Lead
```
PUT /api/leads/:id/reassign
Body: { "assignedTo": "EMP002", "assignedToName": "New Rep" }
Response: { success: true, lead: {...}, message: "..." }
```

### 8. Frontend Utilities (✅ Complete)
**File:** `Frontend/src/utils/leadStatusHelper.js`

```javascript
import {
  getLeadStatusLabel,
  getLeadStatusColorInfo,
  needsFollowUp,
  isFollowUpOverdue,
  formatFollowUpDate,
  daysUntilFollowUp,
  sortLeadsByUrgency,
  getLeadsSummary
} from '../utils/leadStatusHelper';

// Get label and color
const label = getLeadStatusLabel('follow_up', 'workStatus');  // "Follow-up Due"
const { color, backgroundColor } = getLeadStatusColorInfo('follow_up');

// Check follow-up status
if (needsFollowUp(lead)) { /* ... */ }
if (isFollowUpOverdue(lead)) { /* ... */ }

// Format for display
const dateStr = formatFollowUpDate(lead.nextMeetingDate);  // "Today" or "Jun 25"
const days = daysUntilFollowUp(lead);  // 3

// Sort by urgency
const sorted = sortLeadsByUrgency(leads);  // Overdue first

// Get stats
const stats = getLeadsSummary(leads);
// { total: 50, byStatus: {...}, byWorkStatus: {...}, needingFollowUp: 5, overdue: 2 }
```

---

## Role-Based Access

### Super Admin
- Sees ALL leads
- Can update any lead
- Can reassign any lead
- Receives system notifications

### Manager
- Sees own leads + team's leads
- Can update own and team's leads
- Can reassign within team
- **Receives 6 PM lead follow-up report email**

### Employee
- Sees only their assigned leads
- Can update their own leads
- Cannot reassign
- **Receives 6 AM lead follow-up reminder**

---

## Cron Jobs Schedule

| Time | Job | File |
|------|-----|------|
| 6:00 AM | Lead follow-up reminders | `followUpReminders.js` |
| 6:00 PM | Manager daily report | `leadFollowUpReport.js` |
| 6:00-11:00 PM | Mark absent | `markAbsent.js` |
| 6:30 PM (Sun) | Mark weekly leaves | `markAbsent.js` |

All times in **Asia/Kolkata timezone (IST)**

---

## Email Templates

All emails use HTML templates with:
- ✅ Colorful gradient header
- ✅ Professional design
- ✅ Detailed information tables
- ✅ Action buttons
- ✅ Mobile responsive
- ✅ Status badges with colors

**Templates available:**
1. `workAssignmentEmail()` - Work/Target assignment
2. `leadAssignmentEmail()` - Lead assignment
3. `leadStatusUpdateEmail()` - Status updates
4. `workCompletionEmail()` - Work completion
5. `leaveRequestEmail()` - Leave request
6. `leaveApprovalEmail()` - Leave approval/rejection
7. `leadFollowUpReminderEmail()` - 6 AM reminder
8. `salesManagerDailyReportEmail()` - 6 PM manager report

---

## Usage Examples

### Frontend - Using UI Components

```javascript
import React, { useState } from 'react';
import { Button, Card, Input, Badge, Modal } from '../components/UI';

export default function LeadForm() {
  const [formData, setFormData] = useState({});
  const [openModal, setOpenModal] = useState(false);

  return (
    <Card variant="elevated">
      <h2>Create New Lead</h2>
      
      <Input
        type="text"
        label="Lead Name"
        placeholder="Company name"
        value={formData.leadName}
        onChange={(e) => setFormData({ ...formData, leadName: e.target.value })}
      />

      <Input
        type="email"
        label="Email"
        value={formData.email}
        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
      />

      <div style={{ marginTop: '20px' }}>
        <Button variant="primary" onClick={() => setOpenModal(true)}>
          Save Lead
        </Button>
        <Button variant="secondary" style={{ marginLeft: '10px' }}>
          Cancel
        </Button>
      </div>

      <Badge status="follow_up" style={{ marginTop: '20px' }}>
        Follow-up Required
      </Badge>

      <Modal 
        isOpen={openModal} 
        onClose={() => setOpenModal(false)}
        title="Lead Created"
      >
        <p>Lead has been successfully created and assigned to your team.</p>
        <div style={{ marginTop: '20px' }}>
          <Button variant="primary" onClick={() => setOpenModal(false)}>
            Done
          </Button>
        </div>
      </Modal>
    </Card>
  );
}
```

### Backend - Using Lead Access Control

```javascript
const express = require('express');
const Lead = require('./models/Lead');
const { getLeadVisibilityFilter, canUpdateLead } = require('./utils/leadAccessControl');

const router = express.Router();

// Get user's leads
router.get('/my-leads', async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;
    const userAdminType = req.user.adminType;

    const filter = await getLeadVisibilityFilter(userId, userRole, userAdminType);
    const leads = await Lead.find(filter);

    res.json({ success: true, leads });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update lead (with permission check)
router.put('/leads/:id', async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) return res.status(404).json({ success: false, message: 'Lead not found' });

    const canUpdate = await canUpdateLead(
      req.user.id,
      req.user.role,
      req.user.adminType,
      lead.assignedTo
    );

    if (!canUpdate) {
      return res.status(403).json({ success: false, message: 'You cannot update this lead' });
    }

    Object.assign(lead, req.body);
    await lead.save();

    res.json({ success: true, lead });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
```

---

## Performance Improvements

✅ **Design System:** Single source of truth for styles  
✅ **Components:** Reusable, no duplication  
✅ **Email Templates:** Centralized, easier to maintain  
✅ **Access Control:** Efficient database queries with indexes  
✅ **Cron Jobs:** Automated, reduces manual work  

---

## Testing Checklist

- [ ] UI components render without errors
- [ ] Design system colors/tokens apply correctly
- [ ] Email templates generate valid HTML
- [ ] Lead access control blocks unauthorized access
- [ ] Cron jobs execute at correct times
- [ ] New API endpoints return correct data
- [ ] Manager receives 6 PM report email
- [ ] Employees receive 6 AM reminder email
- [ ] Lead reassignment creates notification
- [ ] Performance tests show improvement

---

## Common Tasks

### Send Work Assignment Email
```javascript
const { sendWorkAssignedEmail } = require('./utils/emailService');

await sendWorkAssignedEmail({
  to: employee.email,
  assigneeName: employee.name,
  assignerName: manager.name,
  work: workObject
});
```

### Get Leads Due for Follow-up
```javascript
const { getLeadsDueForFollowUp } = require('./utils/leadAccessControl');

const managerId = 'MGR001';
const dueLeads = await getLeadsDueForFollowUp(managerId);
```

### Check Lead Access
```javascript
const { canViewLead, canUpdateLead } = require('./utils/leadAccessControl');

const canView = await canViewLead(userId, role, adminType, lead.assignedTo);
if (!canView) {
  // User doesn't have access to this lead
}
```

### Format Lead Status for Display
```javascript
import { getLeadStatusLabel, getLeadStatusColorInfo } from '../utils/leadStatusHelper';

const label = getLeadStatusLabel(lead.workStatus, 'workStatus');
const { color, backgroundColor } = getLeadStatusColorInfo(lead.workStatus);
```

---

## Debugging Tips

### Check Cron Job Execution
```bash
# Look for cron logs in server output
grep "\[Cron\]" server.log
grep "6PM IST" server.log
grep "Lead follow-up report" server.log
```

### Test Email Template
```javascript
const emailTemplates = require('./templates/emailTemplates');
const html = emailTemplates.leadAssignmentEmail({...});
console.log(html); // Check HTML output
```

### Verify Access Control
```javascript
const filter = await getLeadVisibilityFilter(userId, role, adminType);
const leads = await Lead.find(filter);
console.log('Filter:', filter);
console.log('Leads found:', leads.length);
```

### Check Email Sending
```bash
# Check error logs
grep "Email send error" server.log
grep "nodemailer" server.log
```

---

## File Structure

```
GB_Admin/
├── Backend/
│   ├── jobs/
│   │   ├── leadFollowUpReport.js          (NEW)
│   │   ├── followUpReminders.js           (existing)
│   │   └── markAbsent.js                  (existing)
│   ├── templates/
│   │   └── emailTemplates.js              (NEW)
│   ├── utils/
│   │   ├── emailService.js                (MODIFIED)
│   │   ├── leadAccessControl.js           (NEW)
│   │   └── notifications.js               (existing)
│   ├── models/
│   │   └── Lead.js                        (MODIFIED)
│   ├── routes/
│   │   ├── leads.js                       (MODIFIED)
│   │   └── ...
│   └── server.js                          (MODIFIED)
│
├── Frontend/
│   └── src/
│       ├── styles/
│       │   └── designSystem.js            (NEW)
│       ├── components/
│       │   └── UI/
│       │       ├── Button.jsx             (NEW)
│       │       ├── Card.jsx               (NEW)
│       │       ├── Input.jsx              (NEW)
│       │       ├── Badge.jsx              (NEW)
│       │       ├── Modal.jsx              (NEW)
│       │       └── index.js               (NEW)
│       └── utils/
│           └── leadStatusHelper.js        (NEW)
│
└── Documentation/
    ├── OPTIMIZATION_IMPLEMENTATION.md     (NEW)
    └── QUICK_REFERENCE.md                (NEW - This file)
```

---

**Last Updated:** June 19, 2026  
**Version:** 1.0 - Complete Implementation
