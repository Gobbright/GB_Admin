import { useEffect, useState } from "react";
import { showErrorToast, showSuccessToast } from "../../../../../Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

const ALL_EMPLOYEES = [
  { id: "GB2026001", name: "Thanga Durai", position: "Business Development Executive" },
  { id: "GB2026002", name: "Vignesh", position: "Business Development Executive" },
  { id: "GB2026005", name: "Fradrick", position: "Full Stack Developer" },
  { id: "GB2026006", name: "Anbarasan", position: "Full Stack Developer" },
  { id: "GB2026003", name: "Praveen", position: "Content Creator" },
  { id: "GB2026004", name: "Bala Ganesan", position: "Video Editor" },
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

// Assign Lead Modal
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
        showSuccessToast(`Assigned to ${selectedEmployee.name}!`);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fade-in">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl animate-slide-up max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="border-b border-[#e8e8e8] bg-gradient-to-r from-blue-50 to-blue-100 px-6 py-4 flex justify-between items-center sticky top-0">
          <div>
            <h2 className="text-xl font-black text-[#171717]">Assign Lead</h2>
            <p className="text-sm text-[#666] mt-1">{lead.companyName || lead.leadName}</p>
          </div>
          <button
            onClick={onClose}
            className="text-[#999] hover:text-[#171717] text-2xl transition-transform hover:rotate-90"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Lead Details */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200 animate-fade-in">
            <h3 className="text-xs font-black text-blue-600 uppercase mb-3">Lead Details</h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-[#666]">Company:</span>
                <span className="font-bold text-[#171717]">{lead.companyName || "-"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-[#666]">Phone:</span>
                <span className="font-bold text-[#171717]">{lead.phone || "-"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-[#666]">Meeting Date:</span>
                <span className="font-bold text-[#171717]">{lead.requiredMeetingDate || "-"}</span>
              </div>
            </div>
          </div>

          {/* Employee Selection */}
          <div className="animate-fade-in animation-delay-100">
            <label className="block text-xs font-black text-[#555] mb-3 uppercase">
              Select Employee *
            </label>
            <div className="space-y-2 max-h-[250px] overflow-y-auto">
              {ALL_EMPLOYEES.map((emp) => (
                <button
                  key={emp.id}
                  onClick={() => setSelectedEmployee(emp)}
                  className={`w-full rounded-lg border-2 p-3 text-left transition-all duration-200 transform hover:scale-102 ${
                    selectedEmployee?.id === emp.id
                      ? "border-[#e32028] bg-red-50 scale-102 shadow-md"
                      : "border-[#e8e8e8] bg-white hover:border-[#e32028] hover:shadow-sm"
                  }`}
                >
                  <p className="font-black text-[#171717] text-sm">{emp.name}</p>
                  <p className="text-[11px] text-[#666]">{emp.position}</p>
                  <p className="text-[10px] text-[#999] mt-1">{emp.id}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div className="animate-fade-in animation-delay-200">
            <label className="block text-xs font-black text-[#555] mb-2 uppercase">
              Notes (Optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value.slice(0, 200))}
              placeholder="Additional notes..."
              rows="3"
              className="w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50 resize-none"
            />
            <p className="text-[10px] text-[#999] mt-1">{notes.length}/200</p>
          </div>
        </div>

        {/* Buttons */}
        <div className="mt-6 flex gap-3 border-t border-[#e8e8e8] p-6 bg-gradient-to-r from-gray-50 to-gray-100">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border border-[#ddd] px-4 py-2 text-sm font-black text-[#555] transition hover:bg-gray-100 transform hover:scale-105"
          >
            Cancel
          </button>
          <button
            onClick={handleAssign}
            disabled={assigning || !selectedEmployee}
            className="flex-1 rounded-lg bg-gradient-to-r from-[#e32028] to-[#c91d24] px-4 py-2 text-sm font-black text-white transition hover:shadow-lg disabled:opacity-60 transform hover:scale-105 active:scale-95"
          >
            {assigning ? "Assigning..." : "✓ Assign"}
          </button>
        </div>
      </div>
    </div>
  );
}

// Lead Card
function LeadCard({ lead, onAssign }) {
  const [assignModalOpen, setAssignModalOpen] = useState(false);

  const statusBadge = (status) => {
    const styles = {
      lost: "bg-red-100 text-red-700",
      closed: "bg-green-100 text-green-700",
      default: "bg-blue-100 text-blue-700",
    };
    const labels = {
      lost: "❌ Lost",
      closed: "✅ Won",
      default: "📋 Assigned",
    };
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-black ${styles[status] || styles.default}`}>
        {labels[status] || labels.default}
      </span>
    );
  };

  return (
    <>
      <div className="rounded-xl border border-[#e8e8e8] bg-white shadow-sm hover:shadow-lg transition-all duration-300 transform hover:scale-105 hover:-translate-y-1 animate-slide-up overflow-hidden">
        {/* Card Header */}
        <div className="border-b border-[#e8e8e8] bg-gradient-to-r from-gray-50 to-gray-100 px-4 py-3 flex justify-between items-start">
          <div className="flex-1">
            <p className="font-black text-[#171717] text-sm line-clamp-1">
              {lead.companyName || lead.leadName || "Unknown"}
            </p>
            <p className="text-[10px] text-[#999] mt-1">Lead ID: {lead._id?.slice(-6)}</p>
          </div>
          {statusBadge(lead.status)}
        </div>

        {/* Card Content */}
        <div className="p-4 space-y-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-lg">📞</span>
              <div>
                <p className="text-[10px] text-[#999] uppercase">Phone</p>
                <p className="font-black text-[#171717] text-sm">{lead.phone || "-"}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-lg">📅</span>
              <div>
                <p className="text-[10px] text-[#999] uppercase">Required Meeting</p>
                <p className="font-black text-[#171717] text-sm">
                  {lead.requiredMeetingDate ? new Date(lead.requiredMeetingDate).toLocaleDateString("en-IN") : "-"}
                </p>
              </div>
            </div>
          </div>

          {/* Assign Button */}
          <button
            onClick={() => setAssignModalOpen(true)}
            className="w-full mt-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-black py-2 rounded-lg transition-all duration-200 hover:shadow-lg transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
          >
            👉 View & Assign
          </button>
        </div>
      </div>

      <AssignLeadModal
        isOpen={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        lead={lead}
        onAssign={onAssign}
      />
    </>
  );
}

export default function Assign() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("assigned"); // assigned, schedule, meeting, negotiation, proposal
  const [statusFilter, setStatusFilter] = useState("all"); // all, lost, won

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
    let filtered = leads;

    // Filter by status
    if (statusFilter === "lost") {
      filtered = filtered.filter((l) => l.status === "lost");
    } else if (statusFilter === "won") {
      filtered = filtered.filter((l) => l.status === "closed");
    } else {
      // All - show assigned/active leads (not lost/won)
      filtered = filtered.filter((l) => l.status !== "lost" && l.status !== "closed");
    }

    // Filter by tab (followUpStage)
    switch (activeTab) {
      case "schedule":
        filtered = filtered.filter((l) => l.followUpStage === 1);
        break;
      case "meeting":
        filtered = filtered.filter((l) => l.followUpStage === 2);
        break;
      case "negotiation":
        filtered = filtered.filter((l) => l.followUpStage === 3);
        break;
      case "proposal":
        filtered = filtered.filter((l) => l.followUpStage === 4);
        break;
      case "assigned":
      default:
        // All assigned leads (stages 0-4)
        break;
    }

    return filtered.slice(0, 5); // Show 5 leads per view
  };

  const filteredLeads = getFilteredLeads();

  const TabButton = ({ id, label, icon }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`px-4 py-2 rounded-lg font-black transition-all duration-200 transform hover:scale-105 flex items-center gap-2 ${
        activeTab === id
          ? "bg-[#e32028] text-white shadow-lg"
          : "bg-white text-[#555] border border-[#e8e8e8] hover:border-[#e32028]"
      }`}
    >
      <span>{icon}</span>
      {label}
    </button>
  );

  const StatusButton = ({ id, label, icon }) => (
    <button
      onClick={() => setStatusFilter(id)}
      className={`px-3 py-1.5 rounded-lg font-bold text-xs transition-all duration-200 ${
        statusFilter === id
          ? "bg-[#171717] text-white"
          : "bg-white text-[#555] border border-[#ddd] hover:border-[#171717]"
      }`}
    >
      <span>{icon}</span> {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f7f7f7] to-[#efefef] p-4 sm:p-6">
      {/* Header with Status Filter */}
      <div className="mb-6 animate-fade-in">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h1 className="text-3xl font-black text-[#171717]">Lead Management</h1>
            <p className="mt-1 text-sm font-semibold text-[#666]">View & Assign Leads</p>
          </div>
        </div>

        {/* Status Filter - Top Navigation */}
        <div className="flex gap-2 flex-wrap animate-fade-in animation-delay-100 bg-white rounded-lg p-3 shadow-sm">
          <StatusButton id="all" label="All Leads" icon="📊" />
          <StatusButton id="lost" label="Lost" icon="❌" />
          <StatusButton id="won" label="Won" icon="✅" />
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="mb-6 flex gap-2 flex-wrap animate-fade-in animation-delay-100">
        <TabButton id="assigned" label="All Assigned" icon="📌" />
        <TabButton id="schedule" label="Schedule" icon="📅" />
        <TabButton id="meeting" label="Meeting" icon="🤝" />
        <TabButton id="negotiation" label="Negotiation" icon="💬" />
        <TabButton id="proposal" label="Proposal" icon="📋" />
      </div>

      {/* Leads Grid */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin h-8 w-8 border-4 border-[#e32028] border-t-transparent rounded-full" />
        </div>
      ) : filteredLeads.length === 0 ? (
        <div className="rounded-2xl border border-[#e8e8e8] bg-white p-12 text-center shadow-sm">
          <p className="text-lg font-black text-[#555]">No leads found</p>
          <p className="text-sm text-[#999] mt-2">Try adjusting your filters or status selection</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 animate-fade-in animation-delay-200">
          {filteredLeads.map((lead, idx) => (
            <div
              key={lead._id}
              style={{ animationDelay: `${idx * 50}ms` }}
            >
              <LeadCard lead={lead} onAssign={loadLeads} />
            </div>
          ))}
        </div>
      )}

      {/* Animations */}
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slide-up {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fade-in {
          animation: fade-in 0.5s ease-out forwards;
          opacity: 0;
        }
        .animate-slide-up {
          animation: slide-up 0.5s ease-out forwards;
          opacity: 0;
        }
        .animation-delay-100 {
          animation-delay: 100ms;
        }
        .animation-delay-200 {
          animation-delay: 200ms;
        }
        .hover\:scale-102:hover {
          transform: scale(1.02);
        }
        .scale-102 {
          transform: scale(1.02);
        }
      `}</style>
    </div>
  );
}
