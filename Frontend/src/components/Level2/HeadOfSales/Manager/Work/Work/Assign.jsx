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

function LeadDetailModal({ isOpen, onClose, lead }) {
  if (!isOpen || !lead) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="border-b border-[#e8e8e8] bg-gradient-to-r from-green-50 to-green-100 px-6 py-4 flex justify-between items-center sticky top-0">
          <div>
            <h2 className="text-lg font-black text-[#171717]">Lead Details</h2>
            <p className="text-xs text-[#666] mt-1">{lead.companyName}</p>
          </div>
          <button onClick={onClose} className="text-[#999] hover:text-[#171717] text-2xl">✕</button>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#f9f9f9] p-4 rounded">
              <p className="text-xs text-[#666] font-black mb-2">Client Name</p>
              <p className="font-black text-[#171717]">{lead.leadName || "-"}</p>
            </div>
            <div className="bg-[#f9f9f9] p-4 rounded">
              <p className="text-xs text-[#666] font-black mb-2">Company</p>
              <p className="font-black text-[#171717]">{lead.companyName || "-"}</p>
            </div>
            <div className="bg-[#f9f9f9] p-4 rounded">
              <p className="text-xs text-[#666] font-black mb-2">Phone</p>
              <p className="font-black text-[#171717]">{lead.phone || "-"}</p>
            </div>
            <div className="bg-[#f9f9f9] p-4 rounded">
              <p className="text-xs text-[#666] font-black mb-2">Location</p>
              <p className="font-black text-[#171717]">{lead.city || "-"}</p>
            </div>
            <div className="bg-[#f9f9f9] p-4 rounded">
              <p className="text-xs text-[#666] font-black mb-2">Contact Person</p>
              <p className="font-black text-[#171717]">{lead.contactPerson || "-"}</p>
            </div>
            <div className="bg-[#f9f9f9] p-4 rounded">
              <p className="text-xs text-[#666] font-black mb-2">Status</p>
              <p className="font-black text-[#171717]">{lead.status || "-"}</p>
            </div>
            <div className="col-span-2 bg-[#f9f9f9] p-4 rounded">
              <p className="text-xs text-[#666] font-black mb-2">Email</p>
              <p className="font-black text-[#171717]">{lead.email || "-"}</p>
            </div>
            <div className="col-span-2 bg-[#f9f9f9] p-4 rounded">
              <p className="text-xs text-[#666] font-black mb-2">Requirements</p>
              <p className="font-black text-[#171717]">{lead.requirementDetails || "-"}</p>
            </div>
            <div className="col-span-2 bg-[#f9f9f9] p-4 rounded">
              <p className="text-xs text-[#666] font-black mb-2">Notes</p>
              <p className="font-black text-[#171717]">{lead.notes || "-"}</p>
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
          description: `Lead Assignment\nCompany: ${lead.companyName}\nContact: ${lead.phone}\nLocation: ${lead.city || "-"}\nRequirements: ${lead.requirementDetails || "-"}\nNotes: ${notes}`,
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
              <div className="flex justify-between"><span className="text-[#666]">Location:</span><span className="font-bold">{lead.city || "-"}</span></div>
              <div className="flex justify-between"><span className="text-[#666]">Requirements:</span><span className="font-bold">{lead.requirementDetails || "-"}</span></div>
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
  const [yesterdayWork, setYesterdayWork] = useState([]);
  const [loading, setLoading] = useState(true);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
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

        const yesterdayItems = workData.workItems.filter((w) => {
          const wDate = new Date(w.createdAt);
          wDate.setHours(0, 0, 0, 0);
          return wDate.getTime() === yesterday.getTime();
        });

        setYesterdayWork(yesterdayItems);
      }
    } catch (error) {
      console.error("Error loading data:", error);
      showErrorToast("Failed to load data");
    } finally {
      setLoading(false);
    }
  }

  const handleViewClick = (lead) => {
    setSelectedLead(lead);
    setDetailModalOpen(true);
  };

  const handleAssignClick = (lead) => {
    setSelectedLead(lead);
    setAssignModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-white p-4 sm:p-6">
      <div className="max-w-full">
        <h1 className="text-2xl font-black text-[#171717] mb-6">Lead Assignment</h1>

        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-[#e32028] border-t-transparent rounded-full" />
          </div>
        ) : (
          <div className="space-y-8">
            {/* All Available Leads - FIRST SECTION */}
            <div className="rounded-lg border border-[#e8e8e8] overflow-hidden">
              <div className="bg-[#1a1a1a] text-white px-6 py-4">
                <h2 className="text-lg font-black">🔗 All Available Leads ({leads.length})</h2>
              </div>

              {leads.length === 0 ? (
                <div className="p-6 text-center text-[#999]">
                  <p>No leads found</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#f5f5f5] border-b border-[#e8e8e8]">
                      <tr>
                        <th className="px-4 py-3 text-left font-black text-[#555]">Client Name</th>
                        <th className="px-4 py-3 text-left font-black text-[#555]">Number</th>
                        <th className="px-4 py-3 text-left font-black text-[#555]">Company</th>
                        <th className="px-4 py-3 text-left font-black text-[#555]">Location</th>
                        <th className="px-4 py-3 text-left font-black text-[#555]">Requirement</th>
                        <th className="px-4 py-3 text-left font-black text-[#555]">Notes</th>
                        <th className="px-4 py-3 text-left font-black text-[#555]">Date</th>
                        <th className="px-4 py-3 text-center font-black text-[#555]">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e8e8e8]">
                      {leads.map((lead) => (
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
                          <td className="px-4 py-3 text-[#666] text-xs">
                            {lead.requirementDetails ? lead.requirementDetails.substring(0, 30) + "..." : "-"}
                          </td>
                          <td className="px-4 py-3 text-[#666]">
                            {lead.notes ? lead.notes.substring(0, 20) + "..." : "-"}
                          </td>
                          <td className="px-4 py-3 text-[#666]">
                            {lead.leadDate ? new Date(lead.leadDate).toLocaleDateString("en-IN") : "-"}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <div className="flex gap-2 justify-center">
                              <button
                                onClick={() => handleViewClick(lead)}
                                className="text-blue-600 hover:text-blue-700 font-black text-sm"
                              >
                                View
                              </button>
                              <button
                                onClick={() => handleAssignClick(lead)}
                                className="text-blue-600 hover:text-blue-700 font-black text-sm bg-blue-50 px-3 py-1 rounded"
                              >
                                Assign
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Yesterday's Assigned Leads - LAST SECTION */}
            <div className="rounded-lg border border-[#e8e8e8] overflow-hidden">
              <div className="bg-[#1a1a1a] text-white px-6 py-4">
                <h2 className="text-lg font-black">📅 Yesterday's Assigned Leads ({yesterdayWork.length})</h2>
              </div>

              {yesterdayWork.length === 0 ? (
                <div className="p-6 text-center text-[#999]">
                  <p>No leads assigned yesterday</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#f5f5f5] border-b border-[#e8e8e8]">
                      <tr>
                        <th className="px-4 py-3 text-left font-black text-[#555]">Client Name</th>
                        <th className="px-4 py-3 text-left font-black text-[#555]">Company</th>
                        <th className="px-4 py-3 text-left font-black text-[#555]">Location</th>
                        <th className="px-4 py-3 text-left font-black text-[#555]">Assigned By</th>
                        <th className="px-4 py-3 text-left font-black text-[#555]">Notes</th>
                        <th className="px-4 py-3 text-left font-black text-[#555]">Date</th>
                        <th className="px-4 py-3 text-center font-black text-[#555]">Status</th>
                        <th className="px-4 py-3 text-center font-black text-[#555]">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e8e8e8]">
                      {yesterdayWork.map((work) => {
                        const lead = leads.find((l) => l._id === work.leadId) || {};
                        return (
                          <tr key={work.id} className="hover:bg-[#f9f9f9]">
                            <td className="px-4 py-3 font-black text-[#171717]">{lead.leadName || "-"}</td>
                            <td className="px-4 py-3 text-[#666]">{lead.companyName || "-"}</td>
                            <td className="px-4 py-3 text-[#666]">{lead.city || "-"}</td>
                            <td className="px-4 py-3 text-[#666]">{work.assignedBy || "-"}</td>
                            <td className="px-4 py-3 text-[#666]">-</td>
                            <td className="px-4 py-3 text-[#666]">
                              {new Date(work.createdAt).toLocaleDateString("en-IN")}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className={`inline-flex px-2 py-1 rounded text-xs font-black ${
                                work.status === "completed"
                                  ? "bg-green-100 text-green-700"
                                  : "bg-yellow-100 text-yellow-700"
                              }`}>
                                {work.status === "completed" ? "✅ Done" : "⏳ Pending"}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <button
                                onClick={() => handleViewClick(lead)}
                                className="text-blue-600 hover:text-blue-700 font-black text-sm"
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <LeadDetailModal
        isOpen={detailModalOpen}
        onClose={() => {
          setDetailModalOpen(false);
          setSelectedLead(null);
        }}
        lead={selectedLead}
      />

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
