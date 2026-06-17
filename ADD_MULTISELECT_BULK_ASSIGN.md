# 🎯 Add Multi-Select Bulk Assign Feature

## Goal
Enable manager to:
1. **Select multiple leads** (checkboxes)
2. **Bulk assign to one employee** (one action for multiple leads)
3. **Reassign option** - Shows "Reassign" for already assigned leads
4. **Error handling** - Clear error messages

---

## 📋 Current vs New

### BEFORE (One at a Time)
```
Lead 1: Click Assign → Modal → Select Vignesh → Assign → Done
Lead 2: Click Assign → Modal → Select Vignesh → Assign → Done
Lead 3: Click Assign → Modal → Select Vignesh → Assign → Done
(3 clicks, 3 modals, time consuming)
```

### AFTER (Multi-Select Bulk)
```
Lead 1: ☑ Check
Lead 2: ☑ Check
Lead 3: ☑ Check
[Bulk Assign to Vignesh] → Modal (once) → Assign All → Done
(3 leads in 1 action!)
```

---

## 🔧 Implementation Plan

### Phase 1: Update LeadAssignmentTable.jsx (15 min)

Add **checkbox column** to select leads:

**Change 1: Add state for selected leads**
```javascript
// In LeadAssignmentPage.jsx (parent component)
const [selectedLeads, setSelectedLeads] = useState([]);

// Pass to table
<LeadAssignmentTable
  leads={leads}
  selectedLeads={selectedLeads}
  onSelectLead={(leadId) => {
    setSelectedLeads(prev => 
      prev.includes(leadId) 
        ? prev.filter(id => id !== leadId)
        : [...prev, leadId]
    );
  }}
  onSelectAll={(allLeadIds) => {
    setSelectedLeads(selectedLeads.length === allLeadIds.length ? [] : allLeadIds);
  }}
  // ... other props
/>
```

**Change 2: Add checkbox column header**
```javascript
// In LeadAssignmentTable.jsx
<th className="px-4 py-3 text-center font-black text-[#555]" style={{ width: "5%" }}>
  <input
    type="checkbox"
    checked={leads.length > 0 && selectedLeads.length === leads.length}
    onChange={() => onSelectAll(leads.map(l => l._id))}
    className="cursor-pointer"
    title="Select all leads"
  />
</th>
```

**Change 3: Add checkbox in each row**
```javascript
// In table tbody map
<td className="px-4 py-3 text-center">
  <input
    type="checkbox"
    checked={selectedLeads.includes(lead._id)}
    onChange={() => onSelectLead(lead._id)}
    className="cursor-pointer"
  />
</td>
```

---

### Phase 2: Add Bulk Assign Button (10 min)

Add button that appears when leads are selected:

**In LeadAssignmentPage.jsx, after table:**

```javascript
{selectedLeads.length > 0 && (
  <div className="mt-4 flex items-center gap-4 rounded bg-blue-50 border border-blue-200 p-4">
    <p className="text-sm font-black text-[#171717]">
      {selectedLeads.length} lead{selectedLeads.length > 1 ? 's' : ''} selected
    </p>
    <button
      onClick={() => {
        // Open bulk assign modal with all selected leads
        setBulkAssignModalOpen(true);
      }}
      className="rounded bg-[#e32028] px-6 py-2 text-sm font-black text-white hover:bg-[#c91d24]"
    >
      Bulk Assign to Employee
    </button>
    <button
      onClick={() => setSelectedLeads([])}
      className="rounded border border-[#ddd] px-4 py-2 text-sm font-black text-[#555] hover:bg-white"
    >
      Clear Selection
    </button>
  </div>
)}
```

---

### Phase 3: Create Bulk Assign Modal (20 min)

Create new file: `BulkAssignModal.jsx`

```javascript
import { useState } from "react";
import { SALES_EMPLOYEES } from "../utils/constants";

export default function BulkAssignModal({ isOpen, onClose, selectedLeads, onAssign, leadNames }) {
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [notes, setNotes] = useState("");
  const [assigning, setAssigning] = useState(false);

  async function handleBulkAssign() {
    if (!selectedEmployee) {
      alert("Please select an employee");
      return;
    }

    setAssigning(true);
    try {
      const result = await onAssign(selectedLeads, selectedEmployee.id, notes);
      if (result) {
        setSelectedEmployee(null);
        setNotes("");
        onClose();
      }
    } finally {
      setAssigning(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded bg-white shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-[#e8e8e8] bg-white px-6 py-4">
          <div>
            <h2 className="text-xl font-black text-[#171717]">Bulk Assign Leads</h2>
            <p className="mt-1 text-sm font-semibold text-[#666]">
              Assigning {selectedLeads.length} lead{selectedLeads.length > 1 ? 's' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded bg-[#f2f2f2] text-lg font-black text-[#555] hover:bg-[#e8e8e8]"
          >
            x
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Selected Leads List */}
          <div>
            <h3 className="text-sm font-black uppercase text-[#171717] mb-3">Selected Leads ({selectedLeads.length})</h3>
            <div className="max-h-32 overflow-y-auto rounded border border-[#e8e8e8] bg-[#fafafa] p-3">
              {leadNames.map((name, idx) => (
                <p key={idx} className="text-xs font-semibold text-[#666] py-1">
                  • {name}
                </p>
              ))}
            </div>
          </div>

          {/* Employee Selection */}
          <div>
            <label className="block text-sm font-black uppercase text-[#555] mb-3">Select Employee</label>
            <div className="space-y-2">
              {SALES_EMPLOYEES.map((employee) => (
                <button
                  key={employee.id}
                  type="button"
                  onClick={() => setSelectedEmployee(employee)}
                  className={`w-full rounded border p-3 text-left transition-colors ${
                    selectedEmployee?.id === employee.id
                      ? "border-[#e32028] bg-red-50"
                      : "border-[#ddd] bg-white hover:border-[#e32028]"
                  }`}
                >
                  <p className="font-black text-[#171717]">{employee.name}</p>
                  <p className="mt-1 text-xs font-mono text-[#777]">{employee.id}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-black uppercase text-[#555] mb-2">Notes (Optional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value.slice(0, 500))}
              placeholder="Add notes for bulk assignment"
              rows={4}
              className="w-full resize-none rounded border border-[#ddd] px-3 py-2 text-sm outline-none focus:border-[#e32028]"
            />
            <p className="mt-1 text-xs font-semibold text-[#999]">{notes.length}/500</p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 border-t border-[#e8e8e8] bg-[#fafafa] p-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#ddd] px-6 py-2 text-sm font-black text-[#555] hover:bg-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleBulkAssign}
            disabled={assigning || !selectedEmployee}
            className="rounded bg-[#e32028] px-8 py-2 text-sm font-black text-white hover:bg-[#c91d24] disabled:opacity-50"
          >
            {assigning ? "Assigning..." : "Assign All"}
          </button>
        </div>
      </div>
    </div>
  );
}
```

---

### Phase 4: Update Backend API (10 min)

Modify `Frontend/src/components/Lead/utils/leadApi.js`:

```javascript
// Existing assignLead function (for single lead)
export async function assignLead(lead, employeeId, notes) {
  // ... existing code
}

// NEW: Bulk assign multiple leads
export async function bulkAssignLeads(leadIds, employeeId, notes) {
  try {
    const res = await fetch(`${API_BASE}/leads/bulk-assign`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
      },
      body: JSON.stringify({
        leadIds,        // Array of lead IDs
        assignedTo: employeeId,
        notes,
      }),
    });
    return await res.json();
  } catch (error) {
    console.error("Error bulk assigning leads:", error);
    throw error;
  }
}
```

---

### Phase 5: Backend Endpoint (15 min)

Add to `Backend/routes/leads.js`:

```javascript
// POST /api/leads/bulk-assign
router.post('/leads/bulk-assign', async (req, res) => {
  try {
    const { leadIds, assignedTo, notes } = req.body;
    const managerId = req.headers['x-user-id'];

    if (!leadIds || !Array.isArray(leadIds) || leadIds.length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'No leads selected for assignment' 
      });
    }

    if (!assignedTo) {
      return res.status(400).json({ 
        success: false, 
        error: 'Please select an employee' 
      });
    }

    // Get employee name
    const employee = SALES_EMPLOYEES.find(e => e.id === assignedTo);
    if (!employee) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid employee selected' 
      });
    }

    // Update all leads at once
    const result = await Lead.updateMany(
      { _id: { $in: leadIds } },
      {
        $set: {
          assignedTo,
          assignedToName: employee.name,
          assignedBy: managerId,
          assignedAt: new Date(),
          assignmentNotes: notes || ''
        }
      }
    );

    res.json({
      success: true,
      message: `Successfully assigned ${result.modifiedCount} lead(s) to ${employee.name}`,
      count: result.modifiedCount
    });

  } catch (error) {
    console.error('Error bulk assigning leads:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});
```

---

## 📊 Visual Result

### Assign Work Page with Multi-Select

```
┌─────────────────────────────────────────────────────────┐
│ Assign Work                                             │
│ Leads ready to be assigned to sales team                │
├─────────────────────────────────────────────────────────┤

TABLE WITH CHECKBOXES:
┌─┬─────────────────────────────────────────────────────┐
│ │ Lead / Company                                      │
├─┼─────────────────────────────────────────────────────┤
│☑│ ABC Company         │ 9876543210   │ [View] [Assign]  │
│☑│ XYZ Corp            │ 9876543211   │ [View] [Assign]  │
│☑│ Vibha Skin Care     │ 6379787868   │ [View] [Reassign]│
│ │ Lead #4             │ Phone...     │ [View] [Assign]  │
└─┴─────────────────────────────────────────────────────┘

BULK ASSIGN BAR (APPEARS WHEN SELECTED):
┌─────────────────────────────────────────────────────────┐
│ 3 leads selected                                        │
│ [Bulk Assign to Employee] [Clear Selection]            │
└─────────────────────────────────────────────────────────┘
```

### Bulk Assign Modal

```
┌──────────────────────────────────────────────┐
│ Bulk Assign Leads                    [X]      │
│ Assigning 3 leads                            │
├──────────────────────────────────────────────┤
│                                              │
│ Selected Leads (3):                          │
│ • ABC Company                                │
│ • XYZ Corp                                   │
│ • Vibha Skin Care                            │
│                                              │
│ Select Employee:                             │
│ [ ] Thanga Durai (GB2026001)                 │
│ [✓] Vignesh (GB2026002) ← RED/Selected       │
│                                              │
│ Notes (Optional):                            │
│ [Bulk assignment for follow-up calls...]     │
│ 45/500                                       │
│                                              │
│              [Cancel] [Assign All]           │
└──────────────────────────────────────────────┘
```

---

## 🎯 Features

✅ **Select/Deselect individual leads** - Click checkbox  
✅ **Select all leads** - Click header checkbox  
✅ **Shows count** - "3 leads selected"  
✅ **Bulk assign modal** - Lists all selected leads  
✅ **Shows employee options** - Select one employee for all  
✅ **Optional notes** - Add notes for bulk assignment  
✅ **Reassign shows correctly** - Already assigned leads show "Reassign"  
✅ **Success message** - "Assigned 3 leads to Vignesh"  
✅ **Error handling** - Clear error messages  
✅ **Database updated** - All 3 leads get same assignedTo, assignedToName, assignedAt  

---

## 🔄 Data Flow

```
Select 3 Leads (checkboxes)
         ↓
Click: "Bulk Assign to Employee"
         ↓
Modal opens: Shows 3 selected leads
         ↓
Select: Vignesh (employee)
         ↓
Click: "Assign All" button
         ↓
POST /api/leads/bulk-assign
{
  leadIds: ["id1", "id2", "id3"],
  assignedTo: "GB2026002",
  notes: "..."
}
         ↓
Database updated: All 3 leads
{
  assignedTo: "GB2026002",
  assignedToName: "Vignesh",
  assignedAt: "2026-06-17T...",
  assignedBy: "SALES001"
}
         ↓
Success: "Assigned 3 leads to Vignesh"
         ↓
Page updates: 3 leads removed from table
```

---

## ✅ Implementation Checklist

```
Phase 1: Update Table (15 min)
[ ] Add checkbox column header
[ ] Add checkbox in each row
[ ] Add state for selectedLeads
[ ] Pass props to table
[ ] Test checkboxes work

Phase 2: Add Bulk Button (10 min)
[ ] Add bulk assign button (appears when selected)
[ ] Add "X leads selected" indicator
[ ] Add "Clear Selection" button
[ ] Test button appears/disappears correctly

Phase 3: Create Modal (20 min)
[ ] Create BulkAssignModal.jsx
[ ] Show selected leads count
[ ] Show all selected lead names
[ ] Employee selection
[ ] Notes textarea
[ ] Assign button
[ ] Test modal opens/closes

Phase 4: Frontend API (10 min)
[ ] Add bulkAssignLeads() function
[ ] Test function calls endpoint
[ ] Verify returns response

Phase 5: Backend (15 min)
[ ] Add POST /api/leads/bulk-assign endpoint
[ ] Validate leadIds array
[ ] Validate employee
[ ] Update all leads at once
[ ] Return success message

Testing (20 min)
[ ] Select 3 leads
[ ] Click "Bulk Assign"
[ ] Select Vignesh
[ ] Click "Assign All"
[ ] Verify success message
[ ] Check all 3 assigned to Vignesh
[ ] Verify database
```

---

## 🚀 Benefits

✅ **Save time** - Assign 10 leads in 1 action (instead of 10)  
✅ **Reduce clicks** - One modal instead of many  
✅ **Better UX** - Clear bulk operation  
✅ **Error prevention** - Select before assigning  
✅ **Efficiency** - Assign teams of leads together  

---

## ⏱️ Total Time: ~90 minutes

- Phase 1: 15 min
- Phase 2: 10 min
- Phase 3: 20 min
- Phase 4: 10 min
- Phase 5: 15 min
- Testing: 20 min

---

**Ready to implement?**

Start with Phase 1 and work through each phase!

All code provided above - just copy and paste! 🚀
