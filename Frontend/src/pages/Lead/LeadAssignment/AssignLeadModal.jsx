import { useEffect, useState } from "react";
import { fetchLeadAssignees } from "../utils/leadApi";
import { SALES_EMPLOYEES } from "../utils/constants";

function Detail({ label, value }) {
  return (
    <div className="rounded border border-[#e8e8e8] bg-[#fafafa] px-3 py-2">
      <p className="text-[11px] font-black uppercase text-[#777]">{label}</p>
      <p className="mt-1 text-sm font-bold text-[#171717]">{value || "-"}</p>
    </div>
  );
}

export default function AssignLeadModal({ isOpen, onClose, lead, onAssign, employeeLeadCounts = {} }) {
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [employees, setEmployees] = useState(SALES_EMPLOYEES);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [notes, setNotes] = useState("");
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const currentEmployee = employees.find((employee) => employee.id === lead?.assignedTo);
    setSelectedEmployee(currentEmployee || null);
    setNotes("");
  }, [employees, isOpen, lead]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoadingEmployees(true);
    fetchLeadAssignees()
      .then((data) => {
        if (cancelled) return;
        const rows = (data.employees || [])
          .map((employee) => ({
            id: employee.id || employee.employeeId || employee.userId,
            name: employee.name || employee.id || employee.employeeId,
            position: employee.position || "",
            department: employee.department || employee.team || "",
            emailVerified: Boolean(employee.emailVerified || employee.personalEmailVerified || employee.officeEmailVerified),
          }))
          .filter((employee) => employee.id);
        setEmployees(rows.length ? rows : SALES_EMPLOYEES);
      })
      .catch(() => {
        if (!cancelled) setEmployees(SALES_EMPLOYEES);
      })
      .finally(() => {
        if (!cancelled) setLoadingEmployees(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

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
      <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded bg-white shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-[#e8e8e8] bg-white px-6 py-4">
          <div>
            <h2 className="text-xl font-black text-[#171717]">Assign Lead</h2>
            <p className="mt-1 text-sm font-semibold text-[#666]">{lead.leadName || lead.phone || "Lead"}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded bg-[#f2f2f2] text-lg font-black text-[#555] hover:bg-[#e8e8e8]"
            aria-label="Close assign lead modal"
          >
            x
          </button>
        </div>

        <div className="grid gap-6 p-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Detail label="Client" value={lead.leadName} />
              <Detail label="Phone" value={lead.phone} />
              <Detail label="Location" value={lead.city || lead.areaLocality} />
              <Detail label="Next Date" value={lead.nextMeetingDate ? new Date(lead.nextMeetingDate).toLocaleDateString("en-IN") : ""} />
              <Detail label="Current Status" value={lead.workStatus || lead.status} />
            </div>

            <div className="rounded border border-[#e8e8e8] bg-white p-4">
              <h3 className="text-sm font-black uppercase text-[#171717]">Requirements</h3>
              <p className="mt-2 min-h-16 text-sm font-semibold leading-6 text-[#555]">
                {lead.requirementDetails || "No requirements added."}
              </p>
            </div>

            <div className="rounded border border-[#e8e8e8] bg-white p-4">
              <h3 className="text-sm font-black uppercase text-[#171717]">Follow-up</h3>
              <p className="mt-2 text-sm font-semibold leading-6 text-[#555]">
                {lead.lastFollowUpNote || "No follow-up note."}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-black uppercase text-[#555]">Employee</label>
              <div className="mt-3 space-y-2">
                {loadingEmployees ? (
                  <p className="rounded border border-[#e8e8e8] bg-[#fafafa] p-3 text-sm font-bold text-[#777]">Loading sales team...</p>
                ) : null}
                {employees.map((employee) => (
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
                    {employee.department || employee.position ? (
                      <p className="mt-1 text-xs font-bold text-[#777]">{[employee.department, employee.position].filter(Boolean).join(" | ")}</p>
                    ) : null}
                    <p className="mt-1 text-xs font-bold text-blue-700">
                      Assigned leads: {employeeLeadCounts[employee.id] || 0}
                    </p>
                    {!employee.emailVerified ? (
                      <p className="mt-1 text-xs font-bold text-amber-700">Mail not verified</p>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-black uppercase text-[#555]">Notes</label>
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value.slice(0, 500))}
                placeholder="Add assignment notes"
                rows={6}
                className="mt-2 w-full resize-none rounded border border-[#ddd] px-3 py-2 text-sm outline-none focus:border-[#e32028]"
              />
              <p className="mt-1 text-xs font-semibold text-[#999]">{notes.length}/500</p>
            </div>
          </div>
        </div>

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
            onClick={handleAssign}
            disabled={assigning || !selectedEmployee}
            className="rounded bg-[#e32028] px-8 py-2 text-sm font-black text-white hover:bg-[#c91d24] disabled:opacity-50"
          >
            {assigning ? "Assigning..." : "Assign"}
          </button>
        </div>
      </div>
    </div>
  );
}
