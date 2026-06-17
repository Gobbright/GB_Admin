import { useState } from "react";
import { SALES_EMPLOYEES } from "../utils/constants";

export default function AssignLeadModal({ isOpen, onClose, lead, onAssign }) {
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [notes, setNotes] = useState("");
  const [assigning, setAssigning] = useState(false);

  async function handleAssign() {
    if (!selectedEmployee) return;

    setAssigning(true);
    try {
      const result = await onAssign(lead, selectedEmployee.id, notes);
      if (result) {
        setSelectedEmployee(null);
        setNotes("");
        onClose();
      }
    } finally {
      setAssigning(false);
    }
  }

  if (!isOpen || !lead) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-5xl rounded-2xl bg-white shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="border-b border-[#e8e8e8] bg-gradient-to-r from-blue-50 to-blue-100 px-6 py-4 flex justify-between items-center sticky top-0">
          <div>
            <h2 className="text-xl font-black text-[#171717]">Assign Lead</h2>
            <p className="text-sm text-[#666] mt-1">{lead.companyName}</p>
          </div>
          <button onClick={onClose} className="text-[#999] hover:text-[#171717] text-2xl">✕</button>
        </div>

        <div className="grid grid-cols-2 gap-6 p-6">
          {/* LEFT: Requirements & Follow-up */}
          <div className="space-y-4 border-r border-[#e8e8e8] pr-6">
            <div>
              <h3 className="text-sm font-black text-[#171717] mb-3 uppercase">Lead Information</h3>
              <div className="space-y-2 bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="flex justify-between text-xs">
                  <span className="text-[#666]">Name:</span>
                  <span className="font-bold">{lead.leadName || "-"}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[#666]">Company:</span>
                  <span className="font-bold">{lead.companyName || "-"}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[#666]">Phone:</span>
                  <span className="font-bold">{lead.phone || "-"}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[#666]">Location:</span>
                  <span className="font-bold">{lead.city || "-"}</span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-black text-[#171717] mb-2 uppercase">Requirements</h3>
              <div className="bg-gray-50 p-3 rounded border border-[#ddd] min-h-[80px]">
                <p className="text-xs text-[#555]">{lead.requirementDetails || "No requirements"}</p>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-black text-[#171717] mb-2 uppercase">Follow-up Data</h3>
              <div className="bg-gray-50 p-3 rounded border border-[#ddd] min-h-[80px]">
                <p className="text-xs text-[#555]">
                  <strong>Last Note:</strong> {lead.lastFollowUpNote || "None"}<br/>
                  <strong>Meeting:</strong> {lead.requiredMeetingDate || "Not set"}<br/>
                  <strong>Status:</strong> {lead.status}<br/>
                  <strong>Stage:</strong> {lead.followUpStage || 0}
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT: Employee Selection & Notes */}
          <div className="space-y-4 pl-6">
            <div>
              <label className="block text-sm font-black text-[#555] mb-3 uppercase">Select Employee *</label>
              <div className="space-y-2">
                {SALES_EMPLOYEES.map((emp) => (
                  <button
                    key={emp.id}
                    onClick={() => setSelectedEmployee(emp)}
                    className={`w-full rounded-lg border-2 p-3 text-left transition-all ${
                      selectedEmployee?.id === emp.id
                        ? "border-[#e32028] bg-red-50"
                        : "border-[#ddd] bg-white hover:border-[#e32028]"
                    }`}
                  >
                    <p className="font-black text-[#171717]">{emp.name}</p>
                    <p className="text-xs text-[#999] mt-1">{emp.id}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-black text-[#555] mb-2 uppercase">Notes (Optional)</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value.slice(0, 500))}
                placeholder="Add notes..."
                rows="6"
                className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm outline-none focus:border-[#e32028] resize-none"
              />
              <p className="text-xs text-[#999] mt-1">{notes.length}/500</p>
            </div>
          </div>
        </div>

        <div className="flex gap-3 border-t border-[#e8e8e8] p-6 bg-gray-50 justify-end">
          <button onClick={onClose} className="border border-[#ddd] px-6 py-2 text-sm font-black text-[#555] rounded-lg hover:bg-gray-100">
            Cancel
          </button>
          <button
            onClick={handleAssign}
            disabled={assigning || !selectedEmployee}
            className="bg-[#e32028] text-white px-8 py-2 text-sm font-black rounded-lg hover:bg-[#c91d24] disabled:opacity-50"
          >
            {assigning ? "..." : "✓ Assign"}
          </button>
        </div>
      </div>
    </div>
  );
}
