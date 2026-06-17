import { useState } from "react";
import { showErrorToast, showSuccessToast } from "../../Shared/UI/Toast";
import LeadNavBar from "../LeadNavigation/LeadNavBar";
import LeadAssignmentTable from "./LeadAssignmentTable";
import AssignLeadModal from "./AssignLeadModal";
import { useLeadAssignment } from "./useLeadAssignment";

export default function LeadAssignmentPage() {
  const { leads, loading, activeNav, setActiveNav, leadCounts, assignLead, reload, getAssignmentStatus } = useLeadAssignment();
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);

  const handleAssignClick = (lead) => {
    setSelectedLead(lead);
    setAssignModalOpen(true);
  };

  const handleAssignLead = async (lead, employeeId, notes) => {
    try {
      const result = await assignLead(lead, employeeId, notes);
      if (result) {
        showSuccessToast("✓ Lead assigned successfully!");
        setAssignModalOpen(false);
        return true;
      } else {
        showErrorToast("Failed to assign lead");
        return false;
      }
    } catch (error) {
      showErrorToast("Assignment failed");
      console.error("Error:", error);
      return false;
    }
  };

  return (
    <div className="min-h-screen bg-white p-4 sm:p-6">
      <div className="max-w-full">
        <h1 className="text-2xl font-black text-[#171717] mb-6">Lead Assignment</h1>

        {/* Navigation Bar */}
        <LeadNavBar activeNav={activeNav} onNavClick={setActiveNav} leadCounts={leadCounts} />

        {/* Table */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-[#e32028] border-t-transparent rounded-full" />
          </div>
        ) : (
          <LeadAssignmentTable
            leads={leads}
            onAssignClick={handleAssignClick}
            getAssignmentStatus={getAssignmentStatus}
          />
        )}
      </div>

      {/* Modal */}
      <AssignLeadModal
        isOpen={assignModalOpen}
        onClose={() => {
          setAssignModalOpen(false);
          setSelectedLead(null);
        }}
        lead={selectedLead}
        onAssign={handleAssignLead}
      />
    </div>
  );
}
