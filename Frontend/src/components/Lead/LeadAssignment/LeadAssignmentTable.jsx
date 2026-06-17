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
        <table className="w-full min-w-[860px] text-sm">
          <thead className="border-b border-[#e8e8e8] bg-[#f5f5f5]">
            <tr>
              <th className="px-4 py-3 text-left font-black text-[#555]">Lead</th>
              <th className="px-4 py-3 text-left font-black text-[#555]">Number</th>
              <th className="px-4 py-3 text-left font-black text-[#555]">Next Date</th>
              <th className="px-4 py-3 text-left font-black text-[#555]">Status</th>
              <th className="px-4 py-3 text-left font-black text-[#555]">Assigned To</th>
              <th className="px-4 py-3 text-right font-black text-[#555]">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e8e8e8]">
            {leads.map((lead) => {
              const assignStatus = getAssignmentStatus(lead);
              return (
                <tr key={lead._id} className="hover:bg-[#fafafa]">
                  <td className="px-4 py-3">
                    <p className="font-black text-[#171717]">{lead.leadName || "-"}</p>
                    <p className="mt-1 max-w-[340px] truncate text-xs font-semibold text-[#777]">{lead.requirementDetails || "No details"}</p>
                  </td>
                  <td className="px-4 py-3">
                    {lead.phone ? (
                      <a href={`tel:${lead.phone}`} className="font-black text-blue-700 hover:text-blue-900">
                        {lead.phone}
                      </a>
                    ) : "-"}
                    <p className="mt-1 text-xs font-semibold text-[#777]">{lead.city || lead.areaLocality || "-"}</p>
                  </td>
                  <td className="px-4 py-3 text-[#666]">{formatDate(lead.nextMeetingDate || lead.assignedAt)}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block rounded px-2 py-1 text-xs font-black ${STATUS_CLASSES[assignStatus.status] || STATUS_CLASSES.Unassigned}`}>
                      {assignStatus.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-bold text-[#666]">{assignStatus.assignedTo}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onViewClick(lead)}
                        className="rounded border border-[#ddd] bg-white px-3 py-1.5 text-sm font-black text-[#555] hover:border-[#171717] hover:text-[#171717]"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => onAssignClick(lead)}
                        className="rounded bg-[#171717] px-3 py-1.5 text-sm font-black text-white hover:bg-[#e32028]"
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
