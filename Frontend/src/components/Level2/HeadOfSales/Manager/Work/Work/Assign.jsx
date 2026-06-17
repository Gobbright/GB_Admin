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

function LeadDetailModal({ isOpen, onClose, lead }) {
  if (!isOpen || !lead) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
        <div className="border-b border-[#e8e8e8] bg-gradient-to-r from-green-50 to-green-100 px-6 py-4 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-black text-[#171717]">Lead Details</h2>
            <p className="text-xs text-[#666] mt-1">{lead.companyName}</p>
          </div>
          <button onClick={onClose} className="text-[#999] hover:text-[#171717] text-2xl">✕</button>
        </div>

        <div className="p-6 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#f9f9f9] p-3 rounded">
              <p className="text-xs text-[#666] mb-1">Company</p>
              <p className="font-black text-[#171717]">{lead.companyName}</p>
            </div>
            <div className="bg-[#f9f9f9] p-3 rounded">
              <p className="text-xs text-[#666] mb-1">Phone</p>
              <p className="font-black text-[#171717]">{lead.phone || "-"}</p>
            </div>
            <div className="bg-[#f9f9f9] p-3 rounded">
              <p className="text-xs text-[#666] mb-1">Meeting Date</p>
              <p className="font-black text-[#171717]">{lead.requiredMeetingDate || "-"}</p>
            </div>
            <div className="bg-[#f9f9f9] p-3 rounded">
              <p className="text-xs text-[#666] mb-1">Status</p>
              <p className="font-black text-[#171717]">{lead.status}</p>
            </div>
            <div className="col-span-2 bg-[#f9f9f9] p-3 rounded">
              <p className="text-xs text-[#666] mb-1">Contact Person</p>
              <p className="font-black text-[#171717]">{lead.contactPerson || "-"}</p>
            </div>
          </div>
        </div>

        <div className="flex gap-2 border-t border-[#e8e8e8] p-4 bg-gray-50">
          <button onClick={onClose} className="flex-1 border border-[#ddd] px-3 py-2 text-xs font-black text-[#555] rounded hover:bg-gray-100">
            Close
          </button>
          {lead.phone && (
            <a href={`tel:${lead.phone}`} className="flex-1 bg-green-600 text-white px-3 py-2 text-xs font-black rounded hover:bg-green-700 text-center">
              📞 Call
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

function LeadCard({ lead, onView, onAssign }) {
  return (
    <div className="rounded-lg border border-[#e8e8e8] bg-white p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start gap-4">
        {/* Left: View */}
        <button
          onClick={() => onView(lead)}
          className="flex-shrink-0 flex flex-col items-center gap-1 p-2 rounded hover:bg-[#f9f9f9] transition-colors"
          title="View details"
        >
          <span className="text-lg">👁️</span>
          <span className="text-[10px] font-black text-[#666]">View</span>
        </button>

        {/* Middle: Lead Info */}
        <div className="flex-1">
          <p className="font-black text-[#171717] text-sm">{lead.companyName || lead.leadName}</p>
          <div className="mt-2 space-y-1">
            <div className="flex items-center gap-2 text-xs">
              <span>📞</span>
              <span className="text-[#666]">{lead.phone || "-"}</span>
              {lead.phone && (
                <a href={`tel:${lead.phone}`} className="text-blue-600 hover:text-blue-700 font-bold">
                  Call
                </a>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span>📅</span>
              <span className="text-[#666]">{lead.requiredMeetingDate ? new Date(lead.requiredMeetingDate).toLocaleDateString("en-IN") : "-"}</span>
            </div>
          </div>
        </div>

        {/* Right: Assign */}
        <button
          onClick={() => onAssign(lead)}
          className="flex-shrink-0 bg-[#e32028] text-white px-3 py-2 rounded text-xs font-black hover:bg-[#c91d24] transition-colors"
        >
          → Assign
        </button>
      </div>
    </div>
  );
}

export default function Assign() {
  const [leads, setLeads] = useState([]);
  const [yesterdayWork, setYesterdayWork] = useState([]);
  const [todayWork, setTodayWork] = useState([]);
  const [loading, setLoading] = useState(true);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      // Get all leads
      const leadsRes = await fetch(`${API}/leads`, { headers: authHeaders() });
      const leadsData = await leadsRes.json();
      setLeads(leadsData.leads || []);

      // Get manager's assigned work
      const workRes = await fetch(`${API}/work/manager/assigned`, { headers: authHeaders() });
      const workData = await workRes.json();

      if (workData.workItems) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        const todayItems = workData.workItems.filter((w) => {
          const wDate = new Date(w.createdAt);
          wDate.setHours(0, 0, 0, 0);
          return wDate.getTime() === today.getTime();
        });

        const yesterdayItems = workData.workItems.filter((w) => {
          const wDate = new Date(w.createdAt);
          wDate.setHours(0, 0, 0, 0);
          return wDate.getTime() === yesterday.getTime();
        });

        setTodayWork(todayItems);
        setYesterdayWork(yesterdayItems);
      }
    } catch (error) {
      console.error("Error loading data:", error);
      showErrorToast("Failed to load data");
    } finally {
      setLoading(false);
    }
  }

  const handleAssignClick = (lead) => {
    setSelectedLead(lead);
    setAssignModalOpen(true);
  };

  const handleViewClick = (lead) => {
    setSelectedLead(lead);
    setViewModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f7f7f7] to-[#efefef] p-4 sm:p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-black text-[#171717] mb-6">Lead Assignment</h1>

        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-[#e32028] border-t-transparent rounded-full" />
          </div>
        ) : (
          <div className="space-y-8">
            {/* Yesterday's Work Section */}
            <div className="rounded-2xl border border-[#e8e8e8] bg-white shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-orange-50 to-orange-100 border-b border-[#e8e8e8] px-6 py-4">
                <h2 className="text-lg font-black text-[#171717]">📅 Yesterday's Assigned Leads ({yesterdayWork.length})</h2>
              </div>
              <div className="p-4">
                {yesterdayWork.length === 0 ? (
                  <p className="text-sm text-[#999] py-4">No leads assigned yesterday</p>
                ) : (
                  <div className="space-y-3">
                    {yesterdayWork.map((work) => {
                      const lead = leads.find((l) => l._id === work.leadId) || { companyName: work.title, _id: work.leadId };
                      return (
                        <div
                          key={work.id}
                          className="rounded-lg border border-[#e8e8e8] bg-[#f9f9f9] p-4"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-black text-[#171717]">{lead.companyName}</p>
                              <p className="text-xs text-[#666] mt-1">Status: <span className="font-bold">{work.status}</span></p>
                              {work.completionPoints > 0 && (
                                <p className="text-xs text-green-600 mt-1">Points: <span className="font-bold">{work.completionPoints}</span></p>
                              )}
                            </div>
                            <span className={`px-3 py-1 rounded text-xs font-black ${
                              work.status === "completed"
                                ? "bg-green-100 text-green-700"
                                : "bg-blue-100 text-blue-700"
                            }`}>
                              {work.status === "completed" ? "✅ Done" : "⏳ Pending"}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Today's Work Section */}
            <div className="rounded-2xl border border-[#e8e8e8] bg-white shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-blue-50 to-blue-100 border-b border-[#e8e8e8] px-6 py-4">
                <h2 className="text-lg font-black text-[#171717]">📌 Today's Assigned Leads ({todayWork.length})</h2>
              </div>
              <div className="p-4">
                {todayWork.length === 0 ? (
                  <p className="text-sm text-[#999] py-4">No leads assigned today</p>
                ) : (
                  <div className="space-y-3">
                    {todayWork.map((work) => {
                      const lead = leads.find((l) => l._id === work.leadId) || { companyName: work.title, _id: work.leadId };
                      return (
                        <div
                          key={work.id}
                          className="rounded-lg border border-[#e8e8e8] bg-[#f9f9f9] p-4"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-black text-[#171717]">{lead.companyName}</p>
                              <p className="text-xs text-[#666] mt-1">Assigned to: <span className="font-bold">{work.assignedTo}</span></p>
                            </div>
                            <span className={`px-3 py-1 rounded text-xs font-black ${
                              work.status === "completed"
                                ? "bg-green-100 text-green-700"
                                : "bg-yellow-100 text-yellow-700"
                            }`}>
                              {work.status === "completed" ? "✅ Done" : "🔄 New"}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* All Available Leads Section */}
            <div className="rounded-2xl border border-[#e8e8e8] bg-white shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-purple-50 to-purple-100 border-b border-[#e8e8e8] px-6 py-4">
                <h2 className="text-lg font-black text-[#171717]">🔗 All Available Leads ({leads.length})</h2>
              </div>
              <div className="p-4 space-y-3">
                {leads.length === 0 ? (
                  <p className="text-sm text-[#999] py-4">No leads found</p>
                ) : (
                  leads.map((lead) => (
                    <LeadCard
                      key={lead._id}
                      lead={lead}
                      onView={handleViewClick}
                      onAssign={handleAssignClick}
                    />
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <AssignLeadModal
        isOpen={assignModalOpen}
        onClose={() => {
          setAssignModalOpen(false);
          setSelectedLead(null);
        }}
        lead={selectedLead}
        onAssign={loadData}
      />

      <LeadDetailModal
        isOpen={viewModalOpen}
        onClose={() => {
          setViewModalOpen(false);
          setSelectedLead(null);
        }}
        lead={selectedLead}
      />
    </div>
  );
}
