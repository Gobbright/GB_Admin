export default function LeadAssignmentTable({ leads, onAssignClick, getAssignmentStatus }) {
  if (leads.length === 0) {
    return (
      <div className="rounded-lg border border-[#e8e8e8] bg-[#f9f9f9] p-8 text-center">
        <p className="text-sm font-black text-[#555]">No leads found</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-[#e8e8e8] overflow-hidden">
      <div className="bg-[#1a1a1a] text-white px-6 py-4">
        <h2 className="text-lg font-black">Available Leads ({leads.length})</h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#f5f5f5] border-b border-[#e8e8e8]">
            <tr>
              <th className="px-4 py-3 text-left font-black text-[#555]">Client Name</th>
              <th className="px-4 py-3 text-left font-black text-[#555]">Number</th>
              <th className="px-4 py-3 text-left font-black text-[#555]">Company</th>
              <th className="px-4 py-3 text-left font-black text-[#555]">Location</th>
              <th className="px-4 py-3 text-left font-black text-[#555]">Status</th>
              <th className="px-4 py-3 text-left font-black text-[#555]">Assigned To</th>
              <th className="px-4 py-3 text-center font-black text-[#555]">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e8e8e8]">
            {leads.map((lead) => {
              const assignStatus = getAssignmentStatus(lead._id);
              return (
                <tr key={lead._id} className="hover:bg-[#f9f9f9]">
                  <td className="px-4 py-3 font-black text-[#171717]">{lead.leadName || "-"}</td>
                  <td className="px-4 py-3 text-[#666]">
                    {lead.phone ? (
                      <a href={`tel:${lead.phone}`} className="text-blue-600 hover:text-blue-700 flex items-center gap-2">
                        {lead.phone}
                        <span>📞</span>
                      </a>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="px-4 py-3 text-[#666]">{lead.companyName || "-"}</td>
                  <td className="px-4 py-3 text-[#666]">{lead.city || "-"}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-1 rounded text-xs font-black ${
                      assignStatus.status.includes("Completed")
                        ? "bg-green-100 text-green-700"
                        : assignStatus.status.includes("Assigned")
                        ? "bg-yellow-100 text-yellow-700"
                        : "bg-gray-100 text-gray-700"
                    }`}>
                      {assignStatus.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[#666] font-bold">{assignStatus.assignedTo}</td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => onAssignClick(lead)}
                      className="text-blue-600 hover:text-blue-700 font-black text-sm bg-blue-50 px-3 py-1 rounded"
                    >
                      {assignStatus.status === "Unassigned" ? "Assign" : "Reassign"}
                    </button>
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
