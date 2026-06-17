import { useState } from "react";
import { showErrorToast, showSuccessToast } from "../../Shared/UI/Toast";
import AssignLeadModal from "./AssignLeadModal";
import LeadAssignmentTable from "./LeadAssignmentTable";
import TodaysAssignmentsSection from "./TodaysAssignmentsSection";
import { useLeadAssignment } from "./useLeadAssignment";

export default function LeadAssignmentPage({ statusFilter = "assignable" }) {
  const { leads: allLeads, loading, assignLead, getAssignmentStatus, filterLeads } = useLeadAssignment();
  const leads = filterLeads(allLeads, statusFilter);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);
  const [viewingLead, setViewingLead] = useState(null);

  // Debug logging
  console.log("LeadAssignmentPage Debug:", {
    statusFilter,
    totalLoaded: allLeads.length,
    filtered: leads.length,
    loading,
    statuses: allLeads.slice(0, 5).map(l => ({ name: l.leadName, status: l.status }))
  });

  function handleAssignClick(lead) {
    setSelectedLead(lead);
    setAssignModalOpen(true);
  }

  async function handleAssignLead(lead, employeeId, notes) {
    try {
      const result = await assignLead(lead, employeeId, notes);
      if (result) {
        showSuccessToast("Lead assigned successfully.");
        setAssignModalOpen(false);
        return true;
      }
      showErrorToast("Failed to assign lead.");
      return false;
    } catch (error) {
      showErrorToast("Assignment failed.");
      console.error("Assignment error:", error);
      return false;
    }
  }

  const pageTitle = {
    assignable: "Assign Work",
    meeting_scheduled: "Schedule Meeting",
    followup_pending: "Follow-up Pending",
    proposal_sent: "Proposal / Quotation Sent",
    negotiation: "Negotiation",
    assigned: "Assigned Work",
    in_process: "Process Work",
    pending: "Pending Work",
    completed: "Completed Work",
    report: "Reports",
    won_lost: "Won / Lost",
  }[statusFilter] || "Leads";

  const pageDescription = {
    assignable: "Leads ready to be assigned to sales team",
    meeting_scheduled: "Leads with meetings scheduled",
    followup_pending: "Leads waiting for follow-up",
    proposal_sent: "Leads with proposals sent",
    negotiation: "Leads in active negotiation",
    assigned: "Leads assigned to sales team members",
    in_process: "Leads currently in process",
    pending: "Leads marked pending",
    completed: "Completed leads",
    report: "Lead updates moved to reports",
    won_lost: "Completed leads (won or lost)",
  }[statusFilter] || "Lead management";

  return (
    <div className="min-h-screen bg-[#f7f7f7] p-4 sm:p-6">
      {/* Page Header */}
      <div className="mb-6">
        <div className="rounded-t-lg border border-b-0 border-[#e8e8e8] bg-white px-6 py-4 sm:px-8">
          <h1 className="text-2xl font-black text-[#171717]">{pageTitle}</h1>
          <p className="mt-1 text-sm font-semibold text-[#666]">{pageDescription}</p>
        </div>
      </div>

      <div className="w-full">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#e32028] border-t-transparent" />
          </div>
        ) : (
          <LeadAssignmentTable
            leads={leads}
            onViewClick={setViewingLead}
            onAssignClick={handleAssignClick}
            getAssignmentStatus={getAssignmentStatus}
          />
        )}
      </div>

      {statusFilter === "assignable" && (
        <div className="mt-8">
          <div className="mb-4 rounded-t-lg border border-b-0 border-[#e8e8e8] bg-white px-6 py-4 sm:px-8">
            <h2 className="text-xl font-black text-[#171717]">Today's Assigned Work</h2>
            <p className="mt-1 text-sm font-semibold text-[#666]">Leads assigned to team members today</p>
          </div>
          <TodaysAssignmentsSection />
        </div>
      )}

      <AssignLeadModal
        isOpen={assignModalOpen}
        onClose={() => {
          setAssignModalOpen(false);
          setSelectedLead(null);
        }}
        lead={selectedLead}
        onAssign={handleAssignLead}
      />

      {viewingLead ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-3xl rounded bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e8e8e8] px-5 py-4">
              <div>
                <h2 className="text-lg font-black text-[#171717]">{viewingLead.leadName || "Lead Details"}</h2>
                <p className="mt-1 text-sm font-semibold text-[#666]">{viewingLead.phone || "-"}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingLead(null)}
                className="flex h-9 w-9 items-center justify-center rounded bg-[#f2f2f2] text-lg font-black text-[#555] hover:bg-[#e8e8e8]"
                aria-label="Close lead details"
              >
                x
              </button>
            </div>
            <div className="grid gap-3 p-5 sm:grid-cols-2">
              {[
                ["Client", viewingLead.leadName],
                ["Phone", viewingLead.phone],
                ["Location", viewingLead.city || viewingLead.areaLocality],
                ["Status", viewingLead.workStatus || viewingLead.status],
                ["Assigned To", viewingLead.assignedToName || viewingLead.assignedTo],
                ["Next Date", viewingLead.nextMeetingDate ? new Date(viewingLead.nextMeetingDate).toLocaleDateString("en-IN") : ""],
              ].map(([label, value]) => (
                <div key={label} className="rounded border border-[#e8e8e8] bg-[#fafafa] p-3">
                  <p className="text-[11px] font-black uppercase text-[#777]">{label}</p>
                  <p className="mt-1 text-sm font-bold text-[#171717]">{value || "-"}</p>
                </div>
              ))}
              <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-3 sm:col-span-2">
                <p className="text-[11px] font-black uppercase text-[#777]">Requirement</p>
                <p className="mt-1 text-sm font-bold leading-6 text-[#171717]">{viewingLead.requirementDetails || "-"}</p>
              </div>
              <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-3 sm:col-span-2">
                <p className="text-[11px] font-black uppercase text-[#777]">Last Follow-up</p>
                <p className="mt-1 text-sm font-bold leading-6 text-[#171717]">{viewingLead.lastFollowUpNote || "-"}</p>
              </div>
            </div>
            <div className="flex justify-end gap-3 border-t border-[#e8e8e8] bg-[#fafafa] p-5">
              <button
                type="button"
                onClick={() => setViewingLead(null)}
                className="rounded border border-[#ddd] px-5 py-2 text-sm font-black text-[#555] hover:bg-white"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewingLead(null);
                  handleAssignClick(viewingLead);
                }}
                className="rounded bg-[#e32028] px-6 py-2 text-sm font-black text-white hover:bg-[#c91d24]"
              >
                Assign
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
