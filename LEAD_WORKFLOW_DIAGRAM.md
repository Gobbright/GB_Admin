# Lead Workflow Diagram

## Lead Status Lifecycle

```
┌─────────────────────────────────────────────────────────────────┐
│                    LEAD STATUS WORKFLOW                         │
└─────────────────────────────────────────────────────────────────┘

                        START (NEW LEAD)
                              │
                              ▼
                ┌──────────────────────────┐
                │   MEETING_SCHEDULED      │  🔵 Cyan
                │  Meeting scheduled with  │
                │     prospect              │
                └──────────┬───────────────┘
                           │
                    (Schedule changes)
                           │
                ┌──────────▼───────────┐
                │  FOLLOWUP_PENDING    │  🟣 Purple
                │  Waiting for follow- │
                │  up action           │
                └──────────┬───────────┘
                           │
                  (Sent proposal/quote)
                           │
                ┌──────────▼───────────┐
                │   PROPOSAL_SENT      │  🟠 Orange
                │  Proposal/quotation  │
                │  sent to prospect    │
                └──────────┬───────────┘
                           │
                  (Negotiation started)
                           │
                ┌──────────▼───────────┐
                │   NEGOTIATION       │  🟡 Amber
                │  Active negotiation │
                │  in progress        │
                └──────┬──────────┬───┘
                       │          │
            (Won)      │          │      (Lost)
                ┌──────▼────┐  ┌─▼──────────┐
                │ CONVERTED │  │    LOST    │
                │ Deal won! │  │ Lost deal  │
                │ 🟢 Green  │  │ 🔴 Red     │
                └───────────┘  └────────────┘
                       │              │
                       └──────┬───────┘
                              │
                         (COMPLETED)
```

---

## Manager Dashboard Tab Structure

```
┌─────────────────────────────────────────────────────────────────┐
│  MANAGER WORKSPACE / WORK                                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  TARGET | ASSIGN | SCHEDULE | NEGOTIATION | PROPOSAL | WON/LOST│
│         |  WORK  | MEETING  |             |          |         │
│         │        │          │             │          │         │
│         │        │          │             │          │         │
└─────────┼────────┼──────────┼─────────────┼──────────┼─────────┘
          │        │          │             │          │
          │        │          │             │          │
    Status│        │          │             │          │
    Filter│        │          │             │          │
          │        │          │             │          │
          ▼        ▼          ▼             ▼          ▼
      ┌────┐  ┌─────────────────────┐  ┌──────────────────┐
      │    │  │ All Open Leads      │  │ Meeting Scheduled│
      │    │  │ (assignable + bound)│  │      Leads       │
      │    │  └─────────────────────┘  └──────────────────┘
      │    │
      │    │  ┌─────────────────────┐  ┌──────────────────┐
      │    │  │  Negotiation Leads  │  │  Proposal Sent   │
      │    │  │                     │  │      Leads       │
      │    │  └─────────────────────┘  └──────────────────┘
      │    │
      │    │  ┌──────────────────────┐
      │    │  │  Won / Lost Leads    │
      │    │  │  (converted + lost)  │
      │    │  └──────────────────────┘
```

---

## Employee View

```
┌──────────────────────────────────────┐
│  EMPLOYEE WORKSPACE / WORK           │
├──────────────────────────────────────┤
│                                      │
│  MY ASSIGNED WORK                    │
│                                      │
│  Shows:                              │
│  - Leads assigned to me              │
│  - Leads I created                   │
│  - Current status of each            │
│  - Follow-up dates                   │
│                                      │
│  Can do:                             │
│  ✓ Update lead status                │
│  ✓ Add meeting notes                 │
│  ✓ Mark as complete                  │
│  ✗ Cannot reassign                   │
│  ✗ Cannot change assignee            │
│                                      │
└──────────────────────────────────────┘
```

---

## Super Admin View

```
┌─────────────────────────────────────────────────┐
│  SUPER ADMIN WORKSPACE / ALL LEADS              │
├─────────────────────────────────────────────────┤
│                                                 │
│  Search: [                        ]             │
│  Filter: [All Status ▼]                        │
│                                                 │
│  ┌───────────────────────────────────────────┐  │
│  │ Lead Name    │ Phone      │ Status        │  │
│  ├───────────────────────────────────────────┤  │
│  │ ABC Company  │ 9876543210 │ 🟠 Proposal  │  │
│  │ XYZ Corp     │ 9876543211 │ 🟡 Negotiating
│  │ Test Ltd     │ 9876543212 │ 🟢 Converted │  │
│  │ Sample Inc   │ 9876543213 │ 🔴 Lost      │  │
│  │ Demo Co      │ 9876543214 │ 🔵 Scheduled │  │
│  └───────────────────────────────────────────┘  │
│                                                 │
│  [Export Excel]                                 │
│                                                 │
└─────────────────────────────────────────────────┘
```

---

## Status Color Reference

| Status | Color | Hex | Meaning |
|--------|-------|-----|---------|
| 🔵 meeting_scheduled | Cyan | #0891b2 | Initial stage |
| 🟣 followup_pending | Purple | #8b5cf6 | Awaiting follow-up |
| 🟠 proposal_sent | Orange | #ea580c | Proposal sent |
| 🟡 negotiation | Amber | #ca8a04 | In discussion |
| 🟢 converted | Green | #16a34a | Deal won |
| 🔴 lost | Red | #dc2626 | Lost/Rejected |

---

## Data Flow Diagram

```
┌──────────────────┐
│  CREATE LEAD     │
│   (Form Entry)   │
└────────┬─────────┘
         │
         ▼
┌──────────────────────────────┐
│  DEFAULT STATUS:             │
│  meeting_scheduled           │
│  workStatus: assigned        │
└────────┬─────────────────────┘
         │
         ▼
┌──────────────────────────────┐
│  ASSIGN TO EMPLOYEE          │
│  assignedTo: [employee_id]   │
│  assignedBy: [manager_id]    │
└────────┬─────────────────────┘
         │
         ▼
┌──────────────────────────────┐
│  EMPLOYEE RECEIVES LEAD      │
│  Appears in: My Assigned Work│
└────────┬─────────────────────┘
         │
         ▼
┌──────────────────────────────┐
│  UPDATE STATUS (EMPLOYEE)    │
│  Can change to:              │
│  - followup_pending          │
│  - proposal_sent             │
│  - negotiation               │
│  - converted / lost          │
└────────┬─────────────────────┘
         │
         ▼
┌──────────────────────────────┐
│  STATUS HISTORY RECORDED     │
│  action, note, timestamp,    │
│ updatedBy tracked            │
└────────┬─────────────────────┘
         │
         ▼
┌──────────────────────────────┐
│  MANAGER SEES UPDATE         │
│  Filters by status           │
│  Counts updated              │
└────────┬─────────────────────┘
         │
         ▼
┌──────────────────────────────┐
│  LEAD COMPLETED              │
│  converted → workStatus:     │
│            completed         │
│  lost → workStatus: pending  │
└──────────────────────────────┘
```

---

## Assignment Flow

```
┌──────────────────────────────┐
│    UNASSIGNED LEAD           │ ← assignedTo: null
│  (Created by anyone)         │
└────────┬─────────────────────┘
         │
    Manager Reviews
         │
         ▼
    ┌────────────┐
    │   ASSIGN   │
    │    TO      │
    │ EMPLOYEE?  │
    └────┬───┬──┘
         │   │
      YES│   │NO
         │   └──→ HOLD/REVIEW
         │
         ▼
    ┌──────────────────┐
    │ ASSIGNED LEAD    │ ← assignedTo: [emp_id]
    │ assignedBy: [mgr]│    assignedAt: [date]
    │ assignedBy: [mgr]│    workStatus: assigned
    └────────┬─────────┘
             │
       Employee Works
             │
             ▼
    ┌───────────────────────────┐
    │ EMPLOYEE UPDATES STATUS   │
    │ Transitions through stages│
    │ meeting → proposal → neg  │
    └────────┬──────────────────┘
             │
             ▼
    ┌───────────────────────────┐
    │ FINAL OUTCOME             │
    │ converted → WIN           │
    │ lost → LOSS               │
    └───────────────────────────┘
```

---

## Import/Export Mapping

```
EXCEL COLUMN "Lead Status"  →  DATABASE "status"
───────────────────────────────────────────────
meeting_scheduled           →  meeting_scheduled
followup_pending            →  followup_pending
proposal_sent              →  proposal_sent
negotiation                →  negotiation
converted                  →  converted
lost                       →  lost

(Case insensitive, spaces normalized)
```

---

## Status Transition Rules

```
Valid Transitions:
meeting_scheduled → [followup_pending, proposal_sent, negotiation, converted, lost]
followup_pending  → [proposal_sent, negotiation, converted, lost]
proposal_sent     → [negotiation, converted, lost]
negotiation       → [converted, lost]
converted         → [lost] (rare, can only move to lost)
lost              → (no further transitions)

manager Can:
- Create lead at meeting_scheduled
- Assign/reassign leads
- Update any status field
- View all lead stages

Employee Can:
- View assigned leads only
- Update status of own leads
- Add notes
- Cannot reassign

Super Admin Can:
- View all leads globally
- Update any lead
- Assign to anyone
- Access reports
- Export all data
```

---

**Diagram Version**: 1.0
**Last Updated**: 2026-06-17
**Status**: ✅ Complete
