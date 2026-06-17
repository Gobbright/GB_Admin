import { useEffect, useState } from "react";
import { showErrorToast, showSuccessToast } from "../../../../../Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

const ALL_EMPLOYEES = [
  { id: "GB2026001", name: "Thanga Durai" },
  { id: "GB2026002", name: "Vignesh" },
  { id: "GB2026005", name: "Fradrick" },
  { id: "GB2026006", name: "Anbarasan" },
  { id: "GB2026003", name: "Praveen" },
  { id: "GB2026004", name: "Bala Ganesan" },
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
          description: `Lead Assignment\nCompany: ${lead.companyName}\nContact: ${lead.phone}\nMeeting Date: ${lead.requiredMeetingDate || "Not set"}\nNotes: ${notes}`,
          assignedTo: selectedEmployee.id,
          priority: "high",
          dueDate: new Date().toISOString().split("T")[0],
          leadId: lead._id,
        }),
      });

      const data = await res.json();
      if (data.success) {
        showSuccessToast(`✓ Assigned to ${selectedEmployee.name}`);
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
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="border-b border-[#e8e8e8] bg-gradient-to-r from-blue-50 to-blue-100 px-6 py-4 flex justify-between items-center sticky top-0">
          <div>
            <h2 className="text-lg font-black text-[#171717]">Assign Lead</h2>
            <p className="text-xs text-[#666] mt-1">{lead.companyName}</p>
          </div>
          <button onClick={onClose} className="text-[#999] hover:text-[#171717] text-2xl">✕</button>
        </div>

        <div className="p-6 space-y-4">
          <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
            <p className="text-xs font-black text-blue-600 mb-2">DETAILS</p>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between"><span className="text-[#666]">Company:</span><span className="font-bold">{lead.companyName}</span></div>
              <div className="flex justify-between"><span className="text-[#666]">Phone:</span><span className="font-bold">{lead.phone || "-"}</span></div>
              <div className="flex justify-between"><span className="text-[#666]">Meeting:</span><span className="font-bold">{lead.requiredMeetingDate || "-"}</span></div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-black text-[#555] mb-2">SELECT EMPLOYEE *</label>
            <div className="space-y-1 max-h-[200px] overflow-y-auto">
              {ALL_EMPLOYEES.map((emp) => (
                <button
                  key={emp.id}
                  onClick={() => setSelectedEmployee(emp)}
                  className={`w-full rounded p-2 text-left text-xs font-bold transition-all ${
                    selectedEmployee?.id === emp.id
                      ? "border-2 border-[#e32028] bg-red-50"
                      : "border border-[#ddd] bg-white hover:border-[#e32028]"
                  }`}
                >
                  {emp.name} ({emp.id})
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-black text-[#555] mb-1">NOTES (OPTIONAL)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value.slice(0, 200))}
              placeholder="Notes..."
              rows="2"
              className="w-full rounded border border-[#ddd] px-2 py-1.5 text-xs outline-none focus:border-[#e32028]"
            />
          </div>
        </div>

        <div className="flex gap-2 border-t border-[#e8e8e8] p-4 bg-gray-50">
          <button onClick={onClose} className="flex-1 border border-[#ddd] px-3 py-2 text-xs font-black text-[#555] rounded hover:bg-gray-100">
            Cancel
          </button>
          <button
            onClick={handleAssign}
            disabled={assigning || !selectedEmployee}
            className="flex-1 bg-[#e32028] text-white px-3 py-2 text-xs font-black rounded hover:bg-[#c91d24] disabled:opacity-50"
          >
            {assigning ? "..." : "Assign"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Assign() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all"); // all, assigned, won, lost
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);

  useEffect(() => {
    loadLeads();
  }, []);

  async function loadLeads() {
    setLoading(true);
    try {
      const res = await fetch(`${API}/leads`, { headers: authHeaders() });
      const data = await res.json();
      setLeads(data.leads || []);
    } catch (error) {
      console.error("Error loading leads:", error);
      showErrorToast("Failed to load leads");
    } finally {
      setLoading(false);
    }
  }

  const getFilteredLeads = () => {
    switch (activeTab) {
      case "won":
        return leads.filter(l => l.status === "closed");
      case "lost":
        return leads.filter(l => l.status === "lost");
      case "assigned":
        return leads.filter(l => l.status !== "lost" && l.status !== "closed");
      default: // all
        return leads;
    }
  };

  const filteredLeads = getFilteredLeads();

  const getStatusBadge = (status) => {
    if (status === "closed") return <span className="inline-flex px-2 py-0.5 rounded text-xs font-black bg-green-100 text-green-700">✅ won</span>;
    if (status === "lost") return <span className="inline-flex px-2 py-0.5 rounded text-xs font-black bg-red-100 text-red-700">❌ lost</span>;
    return <span className="inline-flex px-2 py-0.5 rounded text-xs font-black bg-blue-100 text-blue-700">📋 {status}</span>;
  };

  return (
    <div className="min-h-screen bg-white p-4 sm:p-6">
      {/* Tabs */}
      <div className="mb-4 flex gap-2 flex-wrap">
        <button
          onClick={() => setActiveTab("all")}
          className={`px-3 py-1.5 rounded text-xs font-black transition-all ${
            activeTab === "all"
              ? "bg-[#171717] text-white"
              : "bg-[#f0f0f0] text-[#555] hover:bg-[#e0e0e0]"
          }`}
        >
          All ({leads.length})
        </button>
        <button
          onClick={() => setActiveTab("assigned")}
          className={`px-3 py-1.5 rounded text-xs font-black transition-all ${
            activeTab === "assigned"
              ? "bg-[#171717] text-white"
              : "bg-[#f0f0f0] text-[#555] hover:bg-[#e0e0e0]"
          }`}
        >
          Assigned ({leads.filter(l => l.status !== "lost" && l.status !== "closed").length})
        </button>
        <button
          onClick={() => setActiveTab("won")}
          className={`px-3 py-1.5 rounded text-xs font-black transition-all ${
            activeTab === "won"
              ? "bg-green-600 text-white"
              : "bg-green-100 text-green-700 hover:bg-green-200"
          }`}
        >
          Won ({leads.filter(l => l.status === "closed").length})
        </button>
        <button
          onClick={() => setActiveTab("lost")}
          className={`px-3 py-1.5 rounded text-xs font-black transition-all ${
            activeTab === "lost"
              ? "bg-red-600 text-white"
              : "bg-red-100 text-red-700 hover:bg-red-200"
          }`}
        >
          Lost ({leads.filter(l => l.status === "lost").length})
        </button>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin h-8 w-8 border-4 border-[#e32028] border-t-transparent rounded-full" />
        </div>
      ) : filteredLeads.length === 0 ? (
        <div className="rounded border border-[#e8e8e8] bg-[#f9f9f9] p-8 text-center">
          <p className="text-sm font-black text-[#555]">No leads found</p>
        </div>
      ) : (
        <div className="rounded border border-[#e8e8e8] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#f9f9f9] border-b border-[#e8e8e8]">
                <tr>
                  <th className="px-4 py-2 text-left font-black text-[#555] text-xs">Company</th>
                  <th className="px-4 py-2 text-left font-black text-[#555] text-xs">Phone</th>
                  <th className="px-4 py-2 text-left font-black text-[#555] text-xs">Date</th>
                  <th className="px-4 py-2 text-left font-black text-[#555] text-xs">Status</th>
                  <th className="px-4 py-2 text-center font-black text-[#555] text-xs">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8e8e8]">
                {filteredLeads.map((lead) => (
                  <tr key={lead._id} className="hover:bg-[#f9f9f9]">
                    <td className="px-4 py-2 font-semibold text-[#171717]">{lead.companyName || lead.leadName}</td>
                    <td className="px-4 py-2 text-[#666]">{lead.phone || "-"}</td>
                    <td className="px-4 py-2 text-[#666]">
                      {lead.leadDate ? new Date(lead.leadDate).toLocaleDateString("en-IN") : "-"}
                    </td>
                    <td className="px-4 py-2">{getStatusBadge(lead.status)}</td>
                    <td className="px-4 py-2 text-center">
                      {lead.status !== "lost" && lead.status !== "closed" && (
                        <button
                          onClick={() => {
                            setSelectedLead(lead);
                            setAssignModalOpen(true);
                          }}
                          className="bg-blue-600 text-white px-3 py-1 rounded text-xs font-black hover:bg-blue-700"
                        >
                          Assign
                        </button>
                      )}
                      {(lead.status === "lost" || lead.status === "closed") && (
                        <span className="text-[#999] text-xs">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <AssignLeadModal
        isOpen={assignModalOpen}
        onClose={() => {
          setAssignModalOpen(false);
          setSelectedLead(null);
        }}
        lead={selectedLead}
        onAssign={loadLeads}
      />
    </div>
  );
}
