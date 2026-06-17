import { useState } from "react";
import { showErrorToast, showSuccessToast } from "../../Shared/UI/Toast";

const STATUS_OPTIONS = [
  { value: "meeting_scheduled", label: "Meeting Scheduled", color: "bg-cyan-100 text-cyan-800" },
  { value: "followup_pending", label: "Follow-up Pending", color: "bg-violet-100 text-violet-800" },
  { value: "proposal_sent", label: "Proposal / Quotation Sent", color: "bg-orange-100 text-orange-800" },
  { value: "negotiation", label: "Negotiation", color: "bg-amber-100 text-amber-800" },
  { value: "converted", label: "Converted / Won", color: "bg-green-100 text-green-800" },
  { value: "lost", label: "Not Interested / Lost / Future Opportunity", color: "bg-red-100 text-red-800" },
];

export default function StatusUpdateModal({ isOpen, onClose, lead, onUpdate }) {
  const [selectedStatus, setSelectedStatus] = useState(lead?.status || "");
  const [followUpStage, setFollowUpStage] = useState(lead?.followUpStage || 0);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !lead) return null;

  async function handleSubmit() {
    if (!selectedStatus) {
      showErrorToast("Please select a status");
      return;
    }

    setSubmitting(true);
    try {
      const updateData = {
        leadId: lead._id,
        status: selectedStatus,
        followUpStage: selectedStatus === "followup_pending" ? followUpStage + 1 : followUpStage,
        notes: notes.trim(),
      };

      const response = await fetch(
        `${import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api"}/leads/${lead._id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-user-id": JSON.parse(sessionStorage.getItem("gb_user") || "{}").employeeId || "",
            "x-user-role": sessionStorage.getItem("gb_role") || "",
            Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
          },
          body: JSON.stringify({
            status: selectedStatus,
            lastFollowUpNote: notes.trim(),
            followUpStage: selectedStatus === "followup_pending" ? followUpStage + 1 : followUpStage,
            lastFollowUpAt: new Date(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        showErrorToast(data.message || "Failed to update status");
        setSubmitting(false);
        return;
      }

      showSuccessToast("Status updated successfully");
      onUpdate?.();
      handleClose();
    } catch (error) {
      showErrorToast("Error updating status");
      console.error("Update error:", error);
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    setSelectedStatus(lead?.status || "");
    setFollowUpStage(lead?.followUpStage || 0);
    setNotes("");
    onClose();
  }

  const currentStatus = STATUS_OPTIONS.find(s => s.value === selectedStatus);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#e8e8e8] px-6 py-4">
          <div>
            <h2 className="text-lg font-black text-[#171717]">Update Lead Status</h2>
            <p className="mt-1 text-sm font-semibold text-[#666]">{lead.leadName}</p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="flex h-9 w-9 items-center justify-center rounded bg-[#f2f2f2] text-lg font-black text-[#555] hover:bg-[#e8e8e8] disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        <div className="space-y-6 p-6">
          {/* Current Status */}
          <div>
            <p className="text-sm font-black uppercase text-[#777] mb-3">Current Status</p>
            <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
              <p className="text-sm font-bold text-[#171717]">
                {STATUS_OPTIONS.find(s => s.value === lead.status)?.label || lead.status || "Not Set"}
              </p>
            </div>
          </div>

          {/* Status Selection */}
          <div>
            <p className="text-sm font-black uppercase text-[#777] mb-3">Select New Status</p>
            <div className="space-y-2">
              {STATUS_OPTIONS.map((status) => (
                <button
                  key={status.value}
                  type="button"
                  onClick={() => {
                    setSelectedStatus(status.value);
                    if (status.value === "followup_pending") {
                      setFollowUpStage(Math.max(0, (lead?.followUpStage || 0)));
                    }
                  }}
                  className={`w-full rounded border-2 px-4 py-3 text-left font-bold transition-all ${
                    selectedStatus === status.value
                      ? "border-[#e32028] bg-red-50 text-[#171717]"
                      : "border-[#e8e8e8] bg-white text-[#171717] hover:border-[#ddd]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`h-4 w-4 rounded border-2 ${selectedStatus === status.value ? "border-[#e32028] bg-[#e32028]" : "border-[#ccc] bg-white"}`} />
                    <div>
                      <p className="text-sm font-bold">{status.label}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Follow-up Stage (only show if follow-up pending) */}
          {selectedStatus === "followup_pending" && (
            <div>
              <p className="text-sm font-black uppercase text-[#777] mb-3">Follow-up Stage</p>
              <div className="rounded border border-[#e8e8e8] bg-[#fafafa] p-4">
                <div className="flex items-center gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase text-[#999]">Current Follow-up</p>
                    <p className="mt-2 text-2xl font-black text-[#171717]">{followUpStage + 1}</p>
                    <p className="mt-1 text-xs text-[#666]">This will be follow-up #{followUpStage + 1}</p>
                  </div>
                  <div className="flex-1 h-12 bg-gradient-to-r from-blue-200 to-blue-600 rounded flex items-center justify-center text-white font-bold">
                    Follow-up Progress
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Notes */}
          <div>
            <p className="text-sm font-black uppercase text-[#777] mb-3">Follow-up Notes / Details</p>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Enter follow-up notes, meeting details, next steps, etc."
              className="w-full rounded border border-[#e8e8e8] bg-white px-4 py-3 text-sm font-semibold text-[#171717] placeholder-[#999] outline-none transition focus:border-[#e32028] focus:ring-2 focus:ring-red-100 min-h-24 resize-none"
              disabled={submitting}
            />
            <p className="mt-2 text-xs text-[#999]">
              {notes.length} character{notes.length !== 1 ? "s" : ""}
            </p>
          </div>

          {/* Summary */}
          {currentStatus && (
            <div className="rounded bg-blue-50 border border-blue-200 p-4">
              <p className="text-sm font-bold text-blue-900">
                Status will be updated to: <span className="text-[#e32028]">{currentStatus.label}</span>
              </p>
              {selectedStatus === "followup_pending" && (
                <p className="mt-2 text-sm font-bold text-blue-900">
                  Follow-up stage will increase to: <span className="text-[#e32028]">#{followUpStage + 1}</span>
                </p>
              )}
              {notes && (
                <p className="mt-2 text-sm font-bold text-blue-900">
                  Notes will be saved with timestamp
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-[#e8e8e8] bg-[#fafafa] px-6 py-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="rounded border border-[#ddd] px-5 py-2 text-sm font-bold text-[#555] hover:bg-white disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || !selectedStatus}
            className="rounded bg-[#e32028] px-6 py-2 text-sm font-bold text-white hover:bg-[#c91d24] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? "Updating..." : "Update Status"}
          </button>
        </div>
      </div>
    </div>
  );
}
