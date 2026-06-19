import { useEffect, useState, useMemo } from "react";
import { showErrorToast, showSuccessToast } from "../../../components/Shared/UI/Toast";
import AssignLeadModal from "./AssignLeadModal";
import LeadAssignmentTable from "./LeadAssignmentTable";
import TodaysAssignmentsSection from "./TodaysAssignmentsSection";
import AssignedWorkSection from "./AssignedWorkSection";
import StatusUpdateModal from "./StatusUpdateModal";
import { useLeadAssignment } from "./useLeadAssignment";

const ASSIGN_WORK_TABS = [
  { id: "assignable", label: "Leads Assign", status: null },
  { id: "assigned", label: "Assigned Leads List", status: "assigned" },
  { id: "report", label: "Employee Status Report", status: "report" },
  { id: "meeting_scheduled", label: "Meeting Scheduled", status: "meeting_scheduled" },
  { id: "today_followup", label: "Today Follow-Up", status: "today_followup" },
  { id: "followup_pending", label: "Follow-up Pending", status: "followup_pending" },
  { id: "proposal_sent", label: "Proposal Sent", status: "proposal_sent" },
  { id: "negotiation", label: "Negotiation", status: "negotiation" },
];

export default function LeadAssignmentPage({ statusFilter = "assignable" }) {
  const { leads: allLeads, loading, assignLead, getAssignmentStatus, filterLeads } = useLeadAssignment();
  const [activeTab, setActiveTab] = useState(statusFilter);
  const [selectedLeads, setSelectedLeads] = useState([]);
  const leads = filterLeads(allLeads, activeTab);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);
  const [viewingLead, setViewingLead] = useState(null);
  const [bulkAssignOpen, setBulkAssignOpen] = useState(false);
  const [statusUpdateOpen, setStatusUpdateOpen] = useState(false);
  const [statusUpdateLead, setStatusUpdateLead] = useState(null);

  useEffect(() => {
    setActiveTab(statusFilter);
    setSelectedLeads([]);
  }, [statusFilter]);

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
    assignable: "Leads Assign",
    meeting_scheduled: "Schedule Meeting",
    followup_pending: "Follow-up Pending",
    today_followup: "Today Follow-Up Leads",
    proposal_sent: "Proposal / Quotation Sent",
    negotiation: "Negotiation",
    assigned: "Assigned Leads List",
    in_process: "Process Work",
    pending: "Pending Work",
    completed: "Completed Work",
    report: "Employee Status Report",
    won_lost: "Won / Lost",
  }[statusFilter] || "Leads";

  const pageDescription = {
    assignable: "Leads ready to be assigned to BDE and sales team",
    meeting_scheduled: "Leads with meetings scheduled",
    followup_pending: "Leads waiting for follow-up",
    today_followup: "Only today's follow-up leads, ready to assign or reassign",
    proposal_sent: "Leads with proposals sent",
    negotiation: "Leads in active negotiation",
    assigned: "Leads already assigned to sales team members",
    in_process: "Leads currently in process",
    pending: "Leads marked pending",
    completed: "Completed leads",
    report: "Employee-updated lead status, follow-up notes, and reports",
    won_lost: "Completed leads (won or lost)",
  }[activeTab] || "Lead management";

  function handleSelectLead(lead, selected) {
    if (selected) {
      setSelectedLeads([...selectedLeads, lead]);
    } else {
      setSelectedLeads(selectedLeads.filter(l => l._id !== lead._id));
    }
  }

  function handleSelectAll(selected) {
    if (selected) {
      setSelectedLeads(leads);
    } else {
      setSelectedLeads([]);
    }
  }

  function handleBulkOrSingleAssign(leadsToAssign) {
    if (Array.isArray(leadsToAssign) && leadsToAssign.length > 1) {
      setSelectedLead(leadsToAssign);
      setBulkAssignOpen(true);
    } else {
      const lead = Array.isArray(leadsToAssign) ? leadsToAssign[0] : leadsToAssign;
      setSelectedLead(lead);
      setAssignModalOpen(true);
    }
  }

  const tabCounts = useMemo(() => {
    return {
      assignable: filterLeads(allLeads, "assignable").length,
      assigned: filterLeads(allLeads, "assigned").length,
      meeting_scheduled: filterLeads(allLeads, "meeting_scheduled").length,
      today_followup: filterLeads(allLeads, "today_followup").length,
      followup_pending: filterLeads(allLeads, "followup_pending").length,
      proposal_sent: filterLeads(allLeads, "proposal_sent").length,
      negotiation: filterLeads(allLeads, "negotiation").length,
      report: filterLeads(allLeads, "report").length,
    };
  }, [allLeads, filterLeads]);

  const employeeLeadCounts = useMemo(() => allLeads.reduce((counts, lead) => {
    const employeeId = String(lead.assignedTo || "").trim();
    if (!employeeId) return counts;
    return { ...counts, [employeeId]: (counts[employeeId] || 0) + 1 };
  }, {}), [allLeads]);

  return (
    <div className="min-h-screen bg-[#f7f7f7] p-4 sm:p-6">
      {/* Tabs */}
      <div className="mb-4 border-b border-[#e8e8e8] bg-white">
        <div className="flex gap-1 overflow-x-auto px-4 sm:px-6">
          {ASSIGN_WORK_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setSelectedLeads([]);
              }}
              className={`-mb-px whitespace-nowrap border-b-2 px-4 py-3 text-sm font-bold transition-colors flex items-center gap-2 ${
                activeTab === tab.id
                  ? "border-[#e32028] text-[#e32028]"
                  : "border-transparent text-[#777] hover:text-[#171717]"
              }`}
            >
              <span>{tab.label}</span>
              <span className={`inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-bold ${
                activeTab === tab.id
                  ? "bg-[#e32028] text-white"
                  : "bg-[#f0f0f0] text-[#666]"
              }`}>
                {tabCounts[tab.id] || 0}
              </span>
            </button>
          ))}
        </div>
      </div>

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
        ) : activeTab === "assigned" || activeTab === "report" ? (
          <AssignedWorkSection leads={leads} />
        ) : (
          <LeadAssignmentTable
            leads={leads}
            onViewClick={setViewingLead}
            onAssignClick={handleBulkOrSingleAssign}
            getAssignmentStatus={getAssignmentStatus}
            selectedLeads={selectedLeads}
            onSelectLead={handleSelectLead}
            onSelectAll={handleSelectAll}
          />
        )}
      </div>

      {activeTab === "assignable" && (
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
        employeeLeadCounts={employeeLeadCounts}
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
                  setStatusUpdateLead(viewingLead);
                  setStatusUpdateOpen(true);
                }}
                className="rounded bg-blue-600 px-6 py-2 text-sm font-black text-white hover:bg-blue-700"
              >
                Update Status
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

      <StatusUpdateModal
        isOpen={statusUpdateOpen}
        onClose={() => {
          setStatusUpdateOpen(false);
          setStatusUpdateLead(null);
          setViewingLead(null);
        }}
        lead={statusUpdateLead}
        onUpdate={() => {
          window.dispatchEvent(new Event("gb-sales-work-updated"));
        }}
      />
    </div>
  );
}
