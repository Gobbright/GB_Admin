import { useEffect, useState } from "react";
import { getTodaysAssignedLeads } from "../utils/leadApi";

const STATUS_BADGE_COLORS = {
  meeting_scheduled: "bg-cyan-100 text-cyan-800",
  followup_pending: "bg-violet-100 text-violet-800",
  proposal_sent: "bg-orange-100 text-orange-800",
  negotiation: "bg-amber-100 text-amber-800",
  converted: "bg-green-100 text-green-800",
  lost: "bg-red-100 text-red-800",
};

const STATUS_DISPLAY_NAMES = {
  meeting_scheduled: "Meeting Scheduled",
  followup_pending: "Follow-up Pending",
  proposal_sent: "Proposal Sent",
  negotiation: "Negotiation",
  converted: "Converted",
  lost: "Lost",
};

export default function TodaysAssignmentsSection() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const result = await getTodaysAssignedLeads();
        setLeads(result.leads || []);
      } catch (error) {
        console.error("Failed to load today's assignments:", error);
        setLeads([]);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#e32028] border-t-transparent" />
      </div>
    );
  }

  if (leads.length === 0) {
    return (
      <div className="rounded border border-[#e8e8e8] bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-semibold text-[#999]">No leads assigned today yet</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded border border-[#e8e8e8] bg-white shadow-sm">
      <div className="border-b border-[#e8e8e8] bg-[#fffafa] px-4 py-3 text-sm font-black text-[#171717]">
        Total assigned today: {leads.length}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[650px] text-sm">
          <thead className="border-b border-[#e8e8e8] bg-[#f9f9f9]">
            <tr>
              <th className="px-4 py-3 text-left font-bold text-[#555]" style={{ width: "30%" }}>
                Company
              </th>
              <th className="px-3 py-3 text-left font-bold text-[#555]" style={{ width: "18%" }}>
                Phone
              </th>
              <th className="px-3 py-3 text-left font-bold text-[#555]" style={{ width: "18%" }}>
                Employee
              </th>
              <th className="px-3 py-3 text-left font-bold text-[#555]" style={{ width: "18%" }}>
                Status
              </th>
              <th className="px-3 py-3 text-left font-bold text-[#555]" style={{ width: "16%" }}>
                Time
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e8e8e8]">
            {leads.map((lead) => (
              <tr key={lead._id} className="hover:bg-[#fafafa] text-sm">
                <td className="px-4 py-3">
                  <p className="font-bold text-[#171717]">{lead.leadName}</p>
                  <p className="text-xs text-[#666]">{lead.businessType || lead.requirementDetails || "-"}</p>
                  <p className="text-xs text-[#999]">{lead.city || "-"}</p>
                </td>
                <td className="px-3 py-3">
                  {lead.phone ? (
                    <a href={`tel:${lead.phone}`} className="font-bold text-blue-700 hover:text-blue-900 text-sm">
                      {lead.phone}
                    </a>
                  ) : (
                    "-"
                  )}
                </td>
                <td className="px-3 py-3">
                  <p className="font-bold text-[#171717] text-sm">{lead.assignedToName || "-"}</p>
                </td>
                <td className="px-3 py-3">
                  <span className={`inline-block rounded px-2 py-1 text-xs font-bold ${STATUS_BADGE_COLORS[lead.status] || "bg-gray-100 text-gray-700"}`}>
                    {STATUS_DISPLAY_NAMES[lead.status] || lead.status}
                  </span>
                </td>
                <td className="px-3 py-3 text-xs text-[#666]">
                  {lead.assignedAt ? new Date(lead.assignedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
