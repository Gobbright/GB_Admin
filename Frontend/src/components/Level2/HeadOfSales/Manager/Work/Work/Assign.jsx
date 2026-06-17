import { useEffect, useState } from "react";
import { showErrorToast, showSuccessToast } from "../../../../../Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

// BDE Sales Team Only
const SALES_EMPLOYEES = [
  { id: "GB2026001", name: "Thanga Durai" },
  { id: "GB2026002", name: "Vignesh" },
];

function authHeaders() {
  let user = {};
  try {
    user = JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    user = {};
  }
  return {
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-role": sessionStorage.getItem("gb_role") || "",
    "x-admin-type": user.adminType || "",
    "x-user-name": user.name || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

function AssignLeadModal({ isOpen, onClose, lead, onAssign }) {
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [notes, setNotes] = useState("");
  const [assigning, setAssigning] = useState(false);

  async function handleAssign() {
    if (!selectedEmployee) {
      showErrorToast("Select an employee");
      return;
    }

    setAssigning(true);
    try {
      const res = await fetch(`${API}/work/assign`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({
          title: `Lead: ${lead.companyName || lead.leadName}`,
          description: `Lead Assignment\n\nCompany: ${lead.companyName}\nContact: ${lead.phone}\nLocation: ${lead.city || "-"}\nRequirements: ${lead.requirementDetails || "-"}\nMeeting Date: ${lead.requiredMeetingDate || "-"}\nFollowUp: ${lead.lastFollowUpNote || "-"}\n\nManager Notes: ${notes}`,
          assignedTo: selectedEmployee.id,
          priority: "high",
          dueDate: new Date().toISOString().split("T")[0],
          leadId: lead._id,
        }),
      });

      const data = await res.json();
      if (data.success) {
        showSuccessToast(`✓ Assigned to ${selectedEmployee.name}!`);
        setSelectedEmployee(null);
        setNotes("");
        onClose();
        onAssign();
      } else {
        showErrorToast(data.message || "Failed to assign");
      }
    } catch (error) {
      showErrorToast("Assignment failed");
    } finally {
      setAssigning(false);
    }
  }

  if (!isOpen || !lead) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-5xl rounded-2xl bg-white shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="border-b border-[#e8e8e8] bg-gradient-to-r from-blue-50 to-blue-100 px-6 py-4 flex justify-between items-center sticky top-0">
          <div>
            <h2 className="text-xl font-black text-[#171717]">Assign Lead</h2>
            <p className="text-sm text-[#666] mt-1">{lead.companyName}</p>
          </div>
          <button onClick={onClose} className="text-[#999] hover:text-[#171717] text-2xl">✕</button>
        </div>

        {/* 2-Section Layout: Left (Lead Details) | Right (Employee Selection) */}
        <div className="grid grid-cols-2 gap-6 p-6">
          {/* LEFT SECTION: Lead Requirements & Follow-up Data */}
          <div className="space-y-4 border-r border-[#e8e8e8] pr-6">
            <div>
              <h3 className="text-sm font-black text-[#171717] mb-3 uppercase">Lead Information</h3>
              <div className="space-y-2 bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="flex justify-between text-xs">
                  <span className="text-[#666]">Name:</span>
                  <span className="font-bold">{lead.leadName || "-"}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[#666]">Company:</span>
                  <span className="font-bold">{lead.companyName || "-"}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[#666]">Phone:</span>
                  <span className="font-bold">{lead.phone || "-"}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[#666]">Location:</span>
                  <span className="font-bold">{lead.city || "-"}</span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-black text-[#171717] mb-2 uppercase">Requirements</h3>
              <div className="bg-gray-50 p-3 rounded border border-[#ddd] min-h-[80px]">
                <p className="text-xs text-[#555]">{lead.requirementDetails || "No requirements specified"}</p>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-black text-[#171717] mb-2 uppercase">Follow-up Data</h3>
              <div className="bg-gray-50 p-3 rounded border border-[#ddd] min-h-[80px]">
                <p className="text-xs text-[#555]">
                  <strong>Last Follow-up:</strong> {lead.lastFollowUpNote || "None"}<br/>
                  <strong>Meeting Date:</strong> {lead.requiredMeetingDate || "Not scheduled"}<br/>
                  <strong>Status:</strong> {lead.status}<br/>
                  <strong>Stage:</strong> {lead.followUpStage || 0}
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT SECTION: Employee Selection & Notes */}
          <div className="space-y-4 pl-6">
            <div>
              <label className="block text-sm font-black text-[#555] mb-3 uppercase">Select BDE Employee *</label>
              <div className="space-y-2 max-h-[200px] overflow-y-auto">
                {SALES_EMPLOYEES.map((emp) => (
                  <button
                    key={emp.id}
                    onClick={() => setSelectedEmployee(emp)}
                    className={`w-full rounded-lg border-2 p-3 text-left transition-all ${
                      selectedEmployee?.id === emp.id
                        ? "border-[#e32028] bg-red-50"
                        : "border-[#ddd] bg-white hover:border-[#e32028]"
                    }`}
                  >
                    <p className="font-black text-[#171717]">{emp.name}</p>
                    <p className="text-xs text-[#999] mt-1">{emp.id}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-black text-[#555] mb-2 uppercase">Notes (Optional)</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value.slice(0, 500))}
                placeholder="Add any instructions or notes..."
                rows="6"
                className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm outline-none focus:border-[#e32028] focus:ring-4 focus:ring-red-50 resize-none"
              />
              <p className="text-xs text-[#999] mt-1">{notes.length}/500</p>
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-3 border-t border-[#e8e8e8] p-6 bg-gray-50 justify-end">
          <button
            onClick={onClose}
            className="border border-[#ddd] px-6 py-2 text-sm font-black text-[#555] rounded-lg hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            onClick={handleAssign}
            disabled={assigning || !selectedEmployee}
            className="bg-gradient-to-r from-[#e32028] to-[#c91d24] text-white px-8 py-2 text-sm font-black rounded-lg hover:shadow-lg disabled:opacity-50 transform hover:scale-105"
          >
            {assigning ? "Assigning..." : "✓ Assign Lead"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Assign() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewFilter, setViewFilter] = useState("all"); // all, lost, won
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const leadsRes = await fetch(`${API}/leads`, { headers: authHeaders() });
      const leadsData = await leadsRes.json();
      setLeads(leadsData.leads || []);
    } catch (error) {
      console.error("Error loading data:", error);
      showErrorToast("Failed to load data");
    } finally {
      setLoading(false);
    }
  }

  const getFilteredLeads = () => {
    switch (viewFilter) {
      case "lost":
        return leads.filter(l => l.status === "lost");
      case "won":
        return leads.filter(l => l.status === "closed");
      default: // all
        return leads.filter(l => l.status !== "lost" && l.status !== "closed");
    }
  };

  const filteredLeads = getFilteredLeads();

  const handleAssignClick = (lead) => {
    setSelectedLead(lead);
    setAssignModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-white p-4 sm:p-6">
      <div className="max-w-full">
        <h1 className="text-2xl font-black text-[#171717] mb-6">Lead Assignment</h1>

        {/* Filter Tabs */}
        <div className="mb-6 flex gap-2 flex-wrap">
          <button
            onClick={() => setViewFilter("all")}
            className={`px-4 py-2 rounded-lg font-black text-sm transition-all ${
              viewFilter === "all"
                ? "bg-[#171717] text-white"
                : "bg-[#f0f0f0] text-[#555] hover:bg-[#e0e0e0]"
            }`}
          >
            📌 All ({leads.filter(l => l.status !== "lost" && l.status !== "closed").length})
          </button>
          <button
            onClick={() => setViewFilter("won")}
            className={`px-4 py-2 rounded-lg font-black text-sm transition-all ${
              viewFilter === "won"
                ? "bg-green-600 text-white"
                : "bg-green-100 text-green-700 hover:bg-green-200"
            }`}
          >
            ✅ Won ({leads.filter(l => l.status === "closed").length})
          </button>
          <button
            onClick={() => setViewFilter("lost")}
            className={`px-4 py-2 rounded-lg font-black text-sm transition-all ${
              viewFilter === "lost"
                ? "bg-red-600 text-white"
                : "bg-red-100 text-red-700 hover:bg-red-200"
            }`}
          >
            ❌ Lost ({leads.filter(l => l.status === "lost").length})
          </button>
        </div>

        {/* All Available Leads Table */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-[#e32028] border-t-transparent rounded-full" />
          </div>
        ) : filteredLeads.length === 0 ? (
          <div className="rounded-lg border border-[#e8e8e8] bg-[#f9f9f9] p-8 text-center">
            <p className="text-sm font-black text-[#555]">No leads found in this category</p>
          </div>
        ) : (
          <div className="rounded-lg border border-[#e8e8e8] overflow-hidden">
            <div className="bg-[#1a1a1a] text-white px-6 py-4">
              <h2 className="text-lg font-black">
                {viewFilter === "lost" ? "❌ Lost Leads" : viewFilter === "won" ? "✅ Won Leads" : "📌 All Available Leads"}
                ({filteredLeads.length})
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#f5f5f5] border-b border-[#e8e8e8]">
                  <tr>
                    <th className="px-4 py-3 text-left font-black text-[#555]">Client Name</th>
                    <th className="px-4 py-3 text-left font-black text-[#555]">Number</th>
                    <th className="px-4 py-3 text-left font-black text-[#555]">Company</th>
                    <th className="px-4 py-3 text-left font-black text-[#555]">Location</th>
                    <th className="px-4 py-3 text-left font-black text-[#555]">Stage</th>
                    <th className="px-4 py-3 text-left font-black text-[#555]">Status</th>
                    <th className="px-4 py-3 text-center font-black text-[#555]">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8e8e8]">
                  {filteredLeads.map((lead) => {
                    const stageNames = {
                      0: "Lead",
                      1: "Schedule",
                      2: "Meeting",
                      3: "Negotiation",
                      4: "Proposal",
                    };
                    return (
                      <tr key={lead._id} className="hover:bg-[#f9f9f9]">
                        <td className="px-4 py-3 font-black text-[#171717]">{lead.leadName || "-"}</td>
                        <td className="px-4 py-3 text-[#666]">
                          {lead.phone ? (
                            <a href={`tel:${lead.phone}`} className="text-blue-600 hover:text-blue-700 flex items-center gap-2">
                              {lead.phone}
                              <span className="text-lg">📞</span>
                            </a>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className="px-4 py-3 text-[#666]">{lead.companyName || "-"}</td>
                        <td className="px-4 py-3 text-[#666]">{lead.city || "-"}</td>
                        <td className="px-4 py-3 text-[#666]">
                          <span className="inline-block bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-black">
                            {stageNames[lead.followUpStage] || "Unknown"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[#666]">
                          <span className={`inline-block px-2 py-1 rounded text-xs font-black ${
                            lead.status === "closed"
                              ? "bg-green-100 text-green-700"
                              : lead.status === "lost"
                              ? "bg-red-100 text-red-700"
                              : "bg-gray-100 text-gray-700"
                          }`}>
                            {lead.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {lead.status !== "lost" && lead.status !== "closed" && (
                            <button
                              onClick={() => handleAssignClick(lead)}
                              className="text-blue-600 hover:text-blue-700 font-black text-sm bg-blue-50 px-3 py-1 rounded"
                            >
                              Assign
                            </button>
                          )}
                          {(lead.status === "lost" || lead.status === "closed") && (
                            <span className="text-[#999] text-xs">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <AssignLeadModal
        isOpen={assignModalOpen}
        onClose={() => {
          setAssignModalOpen(false);
          setSelectedLead(null);
        }}
        lead={selectedLead}
        onAssign={loadData}
      />
    </div>
  );
}
