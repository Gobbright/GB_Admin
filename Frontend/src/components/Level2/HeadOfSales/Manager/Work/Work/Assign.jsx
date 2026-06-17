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

const SALES_TEAM = [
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl max-h-[90vh] overflow-y-auto">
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

        <div className="p-6 space-y-6">
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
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

          <div>
            <label className="block text-xs font-black text-[#555] mb-3 uppercase">
              Select Employee *
            </label>
            <div className="space-y-2 max-h-[250px] overflow-y-auto">
              {ALL_EMPLOYEES.map((emp) => (
                <button
                  key={emp.id}
                  onClick={() => setSelectedEmployee(emp)}
                  className={`w-full rounded-lg border-2 p-3 text-left transition-all duration-200 ${
                    selectedEmployee?.id === emp.id
                      ? "border-[#e32028] bg-red-50"
                      : "border-[#e8e8e8] bg-white hover:border-[#e32028]"
                  }`}
                >
                  <p className="font-black text-[#171717] text-sm">{emp.name}</p>
                  <p className="text-[11px] text-[#666]">{emp.position}</p>
                  <p className="text-[10px] text-[#999] mt-1">{emp.id}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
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

        <div className="mt-6 flex gap-3 border-t border-[#e8e8e8] p-6 bg-gradient-to-r from-gray-50 to-gray-100">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border border-[#ddd] px-4 py-2 text-sm font-black text-[#555] transition hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            onClick={handleAssign}
            disabled={assigning || !selectedEmployee}
            className="flex-1 rounded-lg bg-gradient-to-r from-[#e32028] to-[#c91d24] px-4 py-2 text-sm font-black text-white transition hover:shadow-lg disabled:opacity-60"
          >
            {assigning ? "Assigning..." : "✓ Assign"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Assign() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedSalesperson, setSelectedSalesperson] = useState("all");
  const [sortBy, setSortBy] = useState("date-desc"); // date-desc, date-asc, name-az, name-za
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

  const getFilteredAndSortedLeads = () => {
    let filtered = leads;

    // Status filter
    if (statusFilter === "lost") {
      filtered = filtered.filter((l) => l.status === "lost");
    } else if (statusFilter === "won") {
      filtered = filtered.filter((l) => l.status === "closed");
    } else {
      filtered = filtered.filter((l) => l.status !== "lost" && l.status !== "closed");
    }

    // Salesperson filter
    if (selectedSalesperson !== "all") {
      filtered = filtered.filter((l) => l.assignedToName === selectedSalesperson || l.salesExecutive === selectedSalesperson);
    }

    // Sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "date-asc":
          return new Date(a.leadDate || 0) - new Date(b.leadDate || 0);
        case "date-desc":
          return new Date(b.leadDate || 0) - new Date(a.leadDate || 0);
        case "name-az":
          return (a.companyName || "").localeCompare(b.companyName || "");
        case "name-za":
          return (b.companyName || "").localeCompare(a.companyName || "");
        default:
          return 0;
      }
    });

    return filtered;
  };

  const filteredLeads = getFilteredAndSortedLeads();

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f7f7f7] to-[#efefef] p-4 sm:p-6">
      {/* Top Status Navigation */}
      <div className="mb-4 flex gap-2 flex-wrap bg-white rounded-lg p-3 shadow-sm">
        <button
          onClick={() => setStatusFilter("all")}
          className={`px-3 py-1.5 rounded-lg font-bold text-xs transition-all ${
            statusFilter === "all"
              ? "bg-[#171717] text-white"
              : "bg-white text-[#555] border border-[#ddd] hover:border-[#171717]"
          }`}
        >
          📊 All
        </button>
        <button
          onClick={() => setStatusFilter("lost")}
          className={`px-3 py-1.5 rounded-lg font-bold text-xs transition-all ${
            statusFilter === "lost"
              ? "bg-[#171717] text-white"
              : "bg-white text-[#555] border border-[#ddd] hover:border-[#171717]"
          }`}
        >
          ❌ Lost
        </button>
        <button
          onClick={() => setStatusFilter("won")}
          className={`px-3 py-1.5 rounded-lg font-bold text-xs transition-all ${
            statusFilter === "won"
              ? "bg-[#171717] text-white"
              : "bg-white text-[#555] border border-[#ddd] hover:border-[#171717]"
          }`}
        >
          ✅ Won
        </button>
      </div>

      {/* Sales Person Filter */}
      <div className="mb-4 flex gap-2 flex-wrap bg-white rounded-lg p-3 shadow-sm">
        <select
          value={selectedSalesperson}
          onChange={(e) => setSelectedSalesperson(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-[#ddd] text-xs font-bold text-[#555] outline-none"
        >
          <option value="all">👥 All Sales Team</option>
          {SALES_TEAM.map((emp) => (
            <option key={emp.id} value={emp.name}>
              {emp.name}
            </option>
          ))}
        </select>

        {/* Sort Options */}
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-[#ddd] text-xs font-bold text-[#555] outline-none"
        >
          <option value="date-desc">📅 Latest First</option>
          <option value="date-asc">📅 Oldest First</option>
          <option value="name-az">A-Z</option>
          <option value="name-za">Z-A</option>
        </select>
      </div>

      {/* Leads Table */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin h-8 w-8 border-4 border-[#e32028] border-t-transparent rounded-full" />
        </div>
      ) : filteredLeads.length === 0 ? (
        <div className="rounded-2xl border border-[#e8e8e8] bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-black text-[#555]">No leads found</p>
        </div>
      ) : (
        <div className="rounded-xl border border-[#e8e8e8] bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#f9f9f9] border-b border-[#e8e8e8]">
                <tr>
                  <th className="px-4 py-3 text-left font-black text-[#555] text-xs">Company</th>
                  <th className="px-4 py-3 text-left font-black text-[#555] text-xs">Phone</th>
                  <th className="px-4 py-3 text-left font-black text-[#555] text-xs">Date</th>
                  <th className="px-4 py-3 text-left font-black text-[#555] text-xs">Status</th>
                  <th className="px-4 py-3 text-left font-black text-[#555] text-xs">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8e8e8]">
                {filteredLeads.map((lead) => (
                  <tr key={lead._id} className="hover:bg-[#f9f9f9] transition-colors">
                    <td className="px-4 py-3 font-semibold text-[#171717]">
                      {lead.companyName || lead.leadName || "-"}
                    </td>
                    <td className="px-4 py-3 text-[#666]">{lead.phone || "-"}</td>
                    <td className="px-4 py-3 text-[#666]">
                      {lead.leadDate ? new Date(lead.leadDate).toLocaleDateString("en-IN") : "-"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded text-xs font-black ${
                          lead.status === "lost"
                            ? "bg-red-100 text-red-700"
                            : lead.status === "closed"
                            ? "bg-green-100 text-green-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {lead.status === "lost" ? "❌" : lead.status === "closed" ? "✅" : "📋"} {lead.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => {
                          setSelectedLead(lead);
                          setAssignModalOpen(true);
                        }}
                        className="bg-blue-600 text-white px-3 py-1 rounded text-xs font-black hover:bg-blue-700 transition-colors"
                      >
                        Assign
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="mt-4 text-center text-xs font-bold text-[#999]">
        Showing {filteredLeads.length} leads
      </div>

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
