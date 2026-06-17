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

export default function LeadAssignmentTable({ leads, onViewClick, onAssignClick, getAssignmentStatus }) {
  if (leads.length === 0) {
    return (
      <div className="rounded border border-[#e8e8e8] bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-black text-[#555]">No leads found</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded border border-[#e8e8e8] bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] text-xs">
          <thead className="border-b border-[#e8e8e8] bg-[#f9f9f9]">
            <tr>
              <th className="px-3 py-2 text-left font-bold text-[#666]" style={{ width: "40%" }}>Lead</th>
              <th className="px-2 py-2 text-left font-bold text-[#666]" style={{ width: "20%" }}>Phone</th>
              <th className="px-2 py-2 text-left font-bold text-[#666]" style={{ width: "15%" }}>Date</th>
              <th className="px-2 py-2 text-right font-bold text-[#666]" style={{ width: "25%" }}>Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e8e8e8]">
            {leads.map((lead) => {
              const assignStatus = getAssignmentStatus(lead);
              return (
                <tr key={lead._id} className="hover:bg-[#fafafa] text-xs">
                  <td className="px-3 py-2">
                    <p className="font-bold text-[#171717]">{lead.leadName || lead.companyName || "-"}</p>
                    <p className="text-[10px] text-[#999]">{lead.city || "-"}</p>
                  </td>
                  <td className="px-2 py-2">
                    {lead.phone ? (
                      <a href={`tel:${lead.phone}`} className="font-bold text-blue-700 hover:text-blue-900 text-xs">
                        {lead.phone}
                      </a>
                    ) : "-"}
                  </td>
                  <td className="px-2 py-2 text-[#999] text-xs">
                    {formatDate(lead.nextMeetingDate || lead.assignedAt)}
                  </td>
                  <td className="px-2 py-2 text-right">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onViewClick(lead)}
                        className="rounded border border-[#ddd] bg-white px-2 py-1 text-[11px] font-bold text-[#555] hover:border-[#171717] hover:text-[#171717] whitespace-nowrap"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => onAssignClick(lead)}
                        className="rounded bg-[#171717] px-2 py-1 text-[11px] font-bold text-white hover:bg-[#e32028] whitespace-nowrap"
                      >
                        {assignStatus.status === "Unassigned" ? "Assign" : "Reassign"}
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
  );
}
