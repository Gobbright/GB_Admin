const STATUS_CLASSES = {
  Assigned: "bg-blue-100 text-blue-800",
  "Meeting Scheduled": "bg-cyan-100 text-cyan-800",
  "Follow-up": "bg-violet-100 text-violet-800",
  "Proposal Sent": "bg-orange-100 text-orange-800",
  Negotiation: "bg-amber-100 text-amber-800",
  Converted: "bg-green-100 text-green-800",
  Lost: "bg-red-100 text-red-800",
  Unassigned: "bg-gray-100 text-gray-700",
};

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function LeadAssignmentTable({ leads, onViewClick, onAssignClick, getAssignmentStatus, selectedLeads = [], onSelectLead, onSelectAll }) {
  if (leads.length === 0) {
    return (
      <div className="rounded border border-[#e8e8e8] bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-black text-[#555]">No leads found</p>
      </div>
    );
  }

  const allSelected = leads.length > 0 && selectedLeads.length === leads.length;
  const someSelected = selectedLeads.length > 0 && selectedLeads.length < leads.length;

  return (
    <div className="space-y-3">
      {selectedLeads.length > 0 && (
        <div className="flex items-center justify-between rounded border border-[#e32028] bg-red-50 px-4 py-3">
          <p className="font-bold text-[#171717]">{selectedLeads.length} lead(s) selected</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onSelectAll(false)}
              className="rounded border border-[#e32028] bg-white px-3 py-1.5 text-sm font-bold text-[#e32028] hover:bg-[#f5f5f5]"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => onAssignClick(selectedLeads)}
              className="rounded bg-[#e32028] px-4 py-1.5 text-sm font-bold text-white hover:bg-[#c91d24]"
            >
              Bulk Assign
            </button>
          </div>
        </div>
      )}
      <div className="overflow-hidden rounded border border-[#e8e8e8] bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[750px] text-sm">
            <thead className="border-b border-[#e8e8e8] bg-[#f9f9f9]">
              <tr>
                <th className="px-4 py-3 text-center font-bold text-[#555]" style={{ width: "6%" }}>
                  <input
                    type="checkbox"
                    checked={allSelected}
                    indeterminate={someSelected}
                    onChange={(e) => onSelectAll(e.target.checked)}
                    className="h-4 w-4 cursor-pointer"
                  />
                </th>
                <th className="px-4 py-3 text-left font-bold text-[#555]" style={{ width: "40%" }}>Lead</th>
                <th className="px-3 py-3 text-left font-bold text-[#555]" style={{ width: "20%" }}>Phone</th>
                <th className="px-3 py-3 text-left font-bold text-[#555]" style={{ width: "15%" }}>Date</th>
                <th className="px-3 py-3 text-right font-bold text-[#555]" style={{ width: "19%" }}>Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8e8e8]">
              {leads.map((lead) => {
                const assignStatus = getAssignmentStatus(lead);
                const isSelected = selectedLeads.some(l => l._id === lead._id);
                return (
                  <tr key={lead._id} className={`text-sm ${isSelected ? 'bg-blue-50' : 'hover:bg-[#fafafa]'}`}>
                    <td className="px-4 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => onSelectLead(lead, e.target.checked)}
                        className="h-4 w-4 cursor-pointer"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#171717]">{lead.leadName || lead.companyName || "-"}</p>
                      <p className="text-xs text-[#666]">{lead.businessType || lead.requirementDetails || "-"}</p>
                      <p className="text-xs text-[#999]">{lead.city || "-"}</p>
                    </td>
                    <td className="px-3 py-3">
                      {lead.phone ? (
                        <a href={`tel:${lead.phone}`} className="font-bold text-blue-700 hover:text-blue-900 text-sm">
                          {lead.phone}
                        </a>
                      ) : "-"}
                    </td>
                    <td className="px-3 py-3 text-[#999] text-sm">
                      {formatDate(lead.nextMeetingDate || lead.assignedAt)}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onViewClick(lead)}
                          className="rounded border border-[#ddd] bg-white px-3 py-1.5 text-sm font-bold text-[#555] hover:border-[#171717] hover:text-[#171717] whitespace-nowrap"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => onAssignClick([lead])}
                          className="rounded bg-[#171717] px-3 py-1.5 text-sm font-bold text-white hover:bg-[#e32028] whitespace-nowrap"
                        >
                          Assign
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
