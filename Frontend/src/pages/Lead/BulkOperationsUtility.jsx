import { useState } from "react";
import { showErrorToast, showSuccessToast } from "../../components/Shared/UI/Toast";
import { bulkUpdateLeadsStatus, bulkDeleteLeads, deleteOldLeads } from "./utils/bulkOperations";

export default function BulkOperationsUtility() {
  const [selectedStatus, setSelectedStatus] = useState("proposal_sent");
  const [selectedLeadIds, setSelectedLeadIds] = useState("");
  const [daysOld, setDaysOld] = useState("30");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const statusOptions = [
    { value: "meeting_scheduled", label: "Meeting Scheduled" },
    { value: "followup_pending", label: "Follow-up Pending" },
    { value: "proposal_sent", label: "Proposal Sent" },
    { value: "negotiation", label: "Negotiation" },
    { value: "converted", label: "Converted" },
    { value: "lost", label: "Lost" },
  ];

  async function handleBulkUpdateStatus() {
    try {
      setLoading(true);
      const leadIds = selectedLeadIds
        .split(",")
        .map((id) => id.trim())
        .filter((id) => id.length > 0);

      if (leadIds.length === 0) {
        showErrorToast("Please enter at least one lead ID");
        return;
      }

      const data = await bulkUpdateLeadsStatus(selectedStatus, leadIds);
      showSuccessToast(data.message);
      setResult(data);
      setSelectedLeadIds("");
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleBulkDeleteSpecific() {
    try {
      setLoading(true);
      const leadIds = selectedLeadIds
        .split(",")
        .map((id) => id.trim())
        .filter((id) => id.length > 0);

      if (leadIds.length === 0) {
        showErrorToast("Please enter at least one lead ID");
        return;
      }

      if (
        !window.confirm(
          `Delete ${leadIds.length} lead(s)? This action cannot be undone.`
        )
      ) {
        return;
      }

      const data = await bulkDeleteLeads(leadIds);
      showSuccessToast(data.message);
      setResult(data);
      setSelectedLeadIds("");
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteOldLeads() {
    try {
      setLoading(true);
      const days = parseInt(daysOld, 10);

      if (
        !window.confirm(
          `Delete all leads older than ${days} days? This action cannot be undone.`
        )
      ) {
        return;
      }

      const data = await deleteOldLeads(days);
      showSuccessToast(data.message);
      setResult(data);
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f7f7] p-6">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-8 rounded-lg bg-white border border-[#e8e8e8] p-6 shadow-sm">
          <h1 className="text-3xl font-black text-[#171717]">
            Bulk Lead Operations
          </h1>
          <p className="mt-2 text-sm font-semibold text-[#666]">
            Update or delete multiple leads at once
          </p>
        </div>

        <div className="space-y-6">
          {/* Bulk Update Status */}
          <div className="rounded-lg bg-white border border-[#e8e8e8] p-6 shadow-sm">
            <h2 className="text-xl font-black text-[#171717] mb-4">
              Bulk Update Lead Status
            </h2>
            <p className="text-sm text-[#666] mb-4">
              Update multiple leads to the same status
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-[#555] mb-2">
                  Target Status
                </label>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  disabled={loading}
                  className="w-full rounded border border-[#ddd] bg-white px-4 py-2 text-sm font-semibold text-[#171717] outline-none transition focus:border-[#e32028] focus:ring-2 focus:ring-red-100"
                >
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#555] mb-2">
                  Lead IDs (comma-separated)
                </label>
                <textarea
                  value={selectedLeadIds}
                  onChange={(e) => setSelectedLeadIds(e.target.value)}
                  placeholder="LEAD000001, LEAD000002, LEAD000003..."
                  disabled={loading}
                  className="w-full rounded border border-[#ddd] bg-white px-4 py-3 text-sm font-semibold text-[#171717] placeholder-[#999] outline-none transition focus:border-[#e32028] focus:ring-2 focus:ring-red-100 min-h-[100px] resize-none"
                />
              </div>

              <button
                onClick={handleBulkUpdateStatus}
                disabled={loading || !selectedLeadIds.trim()}
                className="w-full rounded bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Updating..." : "Update Status"}
              </button>
            </div>
          </div>

          {/* Bulk Delete Specific */}
          <div className="rounded-lg bg-white border border-[#e8e8e8] p-6 shadow-sm">
            <h2 className="text-xl font-black text-[#171717] mb-4">
              Delete Specific Leads
            </h2>
            <p className="text-sm text-[#666] mb-4">
              Delete specific leads by ID
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-[#555] mb-2">
                  Lead IDs to Delete (comma-separated)
                </label>
                <textarea
                  value={selectedLeadIds}
                  onChange={(e) => setSelectedLeadIds(e.target.value)}
                  placeholder="LEAD000001, LEAD000002, LEAD000003..."
                  disabled={loading}
                  className="w-full rounded border border-[#ddd] bg-white px-4 py-3 text-sm font-semibold text-[#171717] placeholder-[#999] outline-none transition focus:border-[#e8e8e8] focus:ring-2 focus:ring-red-100 min-h-[100px] resize-none"
                />
              </div>

              <button
                onClick={handleBulkDeleteSpecific}
                disabled={loading || !selectedLeadIds.trim()}
                className="w-full rounded bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Deleting..." : "Delete Selected Leads"}
              </button>
            </div>
          </div>

          {/* Delete Old Leads */}
          <div className="rounded-lg bg-white border border-[#e8e8e8] p-6 shadow-sm">
            <h2 className="text-xl font-black text-[#171717] mb-4">
              Delete Old Leads
            </h2>
            <p className="text-sm text-[#666] mb-4">
              Delete all leads older than specified days
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-[#555] mb-2">
                  Days Old (delete leads older than this)
                </label>
                <input
                  type="number"
                  value={daysOld}
                  onChange={(e) => setDaysOld(e.target.value)}
                  min="1"
                  disabled={loading}
                  className="w-full rounded border border-[#ddd] bg-white px-4 py-2 text-sm font-semibold text-[#171717] outline-none transition focus:border-[#e32028] focus:ring-2 focus:ring-red-100"
                />
              </div>

              <button
                onClick={handleDeleteOldLeads}
                disabled={loading}
                className="w-full rounded bg-orange-600 px-4 py-2 text-sm font-bold text-white hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Deleting..." : "Delete Old Leads"}
              </button>
            </div>
          </div>

          {/* Result */}
          {result && (
            <div className="rounded-lg bg-green-50 border border-green-200 p-6">
              <p className="text-sm font-bold text-green-900">
                ✓ {result.message}
              </p>
              {result.updated && (
                <p className="mt-2 text-sm text-green-800">
                  Updated: {result.updated} leads
                </p>
              )}
              {result.deleted && (
                <p className="mt-2 text-sm text-green-800">
                  Deleted: {result.deleted} leads
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
