import { useEffect, useState, useMemo } from "react";
import Avatar3D from "../../../../../Shared/UI/Avatar3D";
import { showErrorToast, showSuccessToast } from "../../../../../Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

function authHeaders(extra = {}) {
  let user = {};
  try {
    user = JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    user = {};
  }
  return {
    ...extra,
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-role": sessionStorage.getItem("gb_role") || "",
    "x-admin-type": user.adminType || "",
    "x-department": user.department || "",
    "x-user-name": user.name || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

const statusColors = {
  new: "bg-blue-100 text-blue-700",
  contacted: "bg-purple-100 text-purple-700",
  qualified: "bg-amber-100 text-amber-700",
  negotiation: "bg-orange-100 text-orange-700",
  closed: "bg-green-100 text-green-700",
  lost: "bg-red-100 text-red-700",
};

export default function Assign({ view = "assign-work" }) {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterEmployee, setFilterEmployee] = useState("all");
  const [salesEmployees, setSalesEmployees] = useState([]);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignLead, setAssignLead] = useState(null);
  const [assignEmployee, setAssignEmployee] = useState("");
  const [assignNotes, setAssignNotes] = useState("");
  const [assignLoading, setAssignLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      setLoading(true);
      const [leadsRes, employeesRes] = await Promise.all([
        fetch(`${API}/leads`, { headers: authHeaders() }),
        fetch(`${API}/employees`, { headers: authHeaders() }),
      ]);
      const leadsData = await leadsRes.json();
      const employeesData = await employeesRes.json();
      setLeads(leadsData.leads || []);

      let employees = [];
      if (employeesData.success && employeesData.employees) {
        employees = employeesData.employees;
      } else if (employeesData.data && Array.isArray(employeesData.data)) {
        employees = employeesData.data;
      } else if (Array.isArray(employeesData)) {
        employees = employeesData;
      }

      setSalesEmployees(employees.filter(e => e.id && e.name));
    } catch (error) {
      console.error("Error loading data:", error);
      showErrorToast("Failed to load data");
    } finally {
      setLoading(false);
    }
  }

  const employeesList = useMemo(() => {
    const map = new Map();
    leads.forEach((lead) => {
      if (lead.assignedTo && lead.assignedToName) {
        map.set(lead.assignedTo, lead.assignedToName);
      }
    });
    return Array.from(map.entries());
  }, [leads]);

  const filteredLeads = useMemo(() => {
    let result = leads;
    if (filterEmployee !== "all") {
      result = result.filter(l => l.assignedTo === filterEmployee);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(l =>
        l.leadName?.toLowerCase().includes(q) ||
        l.companyName?.toLowerCase().includes(q) ||
        l.phone?.includes(q) ||
        l.contactPerson?.toLowerCase().includes(q)
      );
    }
    return result;
  }, [leads, searchQuery, filterEmployee]);

  async function handleAssign() {
    if (!assignLead || !assignEmployee) {
      showErrorToast("Select employee");
      return;
    }
    try {
      setAssignLoading(true);
      const res = await fetch(`${API}/leads/assign`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          leadIds: [assignLead._id],
          assignedTo: assignEmployee,
          notes: assignNotes || undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showSuccessToast("Lead assigned successfully");
        const updated = data.leads?.[0];
        if (updated) {
          setLeads(current => current.map(l => l._id === updated._id ? updated : l));
        }
        const emp = salesEmployees.find(e => e.id === assignEmployee);
        fetch(`${API}/notifications`, {
          method: "POST",
          headers: authHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({
            executive: emp?.name || "Employee",
            title: "New Work Assigned",
            message: `${assignLead.leadName} assigned${assignNotes ? ` - ${assignNotes}` : ""}`,
            clientName: assignLead.leadName || "",
            areaLocality: assignLead.city || "",
            visitId: assignLead._id || "",
            type: "work_assigned",
          }),
        }).catch(e => console.error("Notification error:", e));
        setAssignModalOpen(false);
        setAssignLead(null);
        setAssignEmployee("");
        setAssignNotes("");
        window.dispatchEvent(new Event("gb-sales-work-updated"));
      } else {
        showErrorToast(data.message || "Assignment failed");
      }
    } catch (error) {
      console.error("Error assigning:", error);
      showErrorToast("Error assigning lead");
    } finally {
      setAssignLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-100">
        <p className="font-semibold text-gray-700">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 pb-20 md:pb-6">
      <div className="space-y-4 md:space-y-6 p-3 md:p-6 max-w-7xl mx-auto">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Assign Work</h1>
          <p className="text-sm md:text-base mt-1 md:mt-2 text-gray-600">Manage and assign leads to your team</p>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-3 md:p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
            <div>
              <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1 md:mb-2">Search</label>
              <input
                type="text"
                placeholder="Name, company, phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-3 md:px-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1 md:mb-2">Filter Employee</label>
              <select
                value={filterEmployee}
                onChange={(e) => setFilterEmployee(e.target.value)}
                className="w-full px-3 md:px-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Employees</option>
                {employeesList.map(([id, name]) => (
                  <option key={id} value={id}>{name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          {filteredLeads.length === 0 ? (
            <div className="p-4 md:p-8 text-center text-gray-500">
              <p className="text-base md:text-lg font-medium">No leads found</p>
              <p className="text-xs md:text-sm mt-1">Try adjusting your search or filters</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm md:text-base">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-2 md:px-6 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">Lead Name</th>
                    <th className="hidden sm:table-cell px-2 md:px-6 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">Company</th>
                    <th className="hidden md:table-cell px-2 md:px-6 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">Phone</th>
                    <th className="px-2 md:px-6 py-2 md:py-3 text-left text-xs md:text-sm font-semibold text-gray-700">Status</th>
                    <th className="px-2 md:px-6 py-2 md:py-3 text-right text-xs md:text-sm font-semibold text-gray-700">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredLeads.map((lead) => (
                    <tr key={lead._id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-2 md:px-6 py-3 md:py-4">
                        <div className="flex items-center gap-2 md:gap-3">
                          <Avatar3D name={lead.leadName} size="sm" />
                          <p className="font-medium text-gray-900 text-xs md:text-sm truncate">{lead.leadName}</p>
                        </div>
                      </td>
                      <td className="hidden sm:table-cell px-2 md:px-6 py-3 md:py-4 text-gray-700 text-xs md:text-sm">{lead.companyName || "-"}</td>
                      <td className="hidden md:table-cell px-2 md:px-6 py-3 md:py-4 text-gray-700 text-xs md:text-sm">{lead.phone || "-"}</td>
                      <td className="px-2 md:px-6 py-3 md:py-4">
                        <span className={`inline-flex items-center px-2 md:px-3 py-1 rounded-full text-xs md:text-sm font-medium ${statusColors[lead.status] || "bg-gray-100 text-gray-800"}`}>
                          {lead.status}
                        </span>
                      </td>
                      <td className="px-2 md:px-6 py-3 md:py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {(lead.phone || lead.contactNumber2) && (
                            <a
                              href={`tel:${lead.phone || lead.contactNumber2}`}
                              className="flex h-7 w-7 md:h-8 md:w-8 items-center justify-center rounded-full bg-green-100 text-green-700 hover:bg-green-200 transition"
                              title="Call"
                            >
                              <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                              </svg>
                            </a>
                          )}
                          {(lead.googleMapUrl || lead.googleMapUrl2) && (
                            <button
                              type="button"
                              onClick={() => window.open(lead.googleMapUrl || lead.googleMapUrl2, "_blank", "noopener,noreferrer")}
                              className="flex h-7 w-7 md:h-8 md:w-8 items-center justify-center rounded-full bg-blue-100 text-blue-700 hover:bg-blue-200 transition"
                              title="View Map"
                            >
                              <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5z" />
                              </svg>
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setAssignLead(lead);
                              setAssignModalOpen(true);
                            }}
                            className="inline-flex items-center px-3 md:px-4 py-1.5 md:py-2 text-xs md:text-sm bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors active:bg-blue-800"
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
      </div>

      {assignModalOpen && assignLead && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end md:items-center justify-center p-0 md:p-4 overflow-y-auto">
          <div className="bg-white rounded-t-lg md:rounded-lg shadow-xl max-w-2xl w-full md:h-auto h-[90vh] md:max-h-[90vh] flex flex-col">
            <div className="border-b border-gray-200 px-4 md:px-6 py-3 md:py-4 flex items-center justify-between bg-blue-50 flex-shrink-0">
              <div className="flex-1">
                <h2 className="text-xl md:text-2xl font-bold text-gray-900">Assign Lead</h2>
                <p className="text-xs md:text-sm text-gray-600 mt-0.5 md:mt-1">Assign to employee with optional notes</p>
              </div>
              <button
                onClick={() => {
                  setAssignModalOpen(false);
                  setAssignLead(null);
                  setAssignEmployee("");
                  setAssignNotes("");
                }}
                className="text-gray-500 hover:text-gray-700 text-2xl font-bold ml-2 flex-shrink-0"
              >
                ×
              </button>
            </div>

            <div className="px-4 md:px-6 py-3 md:py-4 space-y-3 md:space-y-4 overflow-y-auto flex-1">
              <div className="bg-gray-50 rounded-lg p-3 md:p-4 border border-gray-200">
                <h3 className="text-xs md:text-sm font-semibold text-gray-700 uppercase mb-2 md:mb-3">Lead Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                  <div>
                    <p className="text-xs text-gray-600">Lead Name</p>
                    <p className="text-sm md:text-base font-semibold text-gray-900 break-words">{assignLead.leadName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Company</p>
                    <p className="text-sm md:text-base font-semibold text-gray-900 break-words">{assignLead.companyName || "-"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Phone</p>
                    <p className="text-sm md:text-base font-semibold text-gray-900 break-words">{assignLead.phone || "-"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Location</p>
                    <p className="text-sm md:text-base font-semibold text-gray-900 break-words">{assignLead.city || "-"}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 md:space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1 md:mb-2">Assign to Employee</label>
                  <div className="grid grid-cols-1 gap-2 max-h-96 overflow-y-auto border border-gray-300 rounded-lg p-2">
                    {salesEmployees.length === 0 ? (
                      <p className="text-xs text-gray-500 p-2">No employees found</p>
                    ) : (
                      salesEmployees.map((emp) => (
                        <button
                          key={emp.id}
                          type="button"
                          onClick={() => setAssignEmployee(emp.id)}
                          className={`text-left p-3 rounded-lg border-2 transition-all ${
                            assignEmployee === emp.id
                              ? "border-blue-500 bg-blue-50"
                              : "border-gray-200 bg-white hover:border-blue-300"
                          }`}
                        >
                          <p className="font-bold text-gray-900">{emp.name || "-"}</p>
                          {emp.phone && <p className="text-xs text-gray-600 mt-0.5">📱 {emp.phone}</p>}
                          {emp.designation && <p className="text-xs text-gray-500 mt-0.5">🎯 {emp.designation}</p>}
                          {emp.bde && <p className="text-xs text-blue-600 mt-0.5">👤 BDE: {emp.bde}</p>}
                        </button>
                      ))
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1 md:mb-2">Notes (Optional)</label>
                  <textarea
                    value={assignNotes}
                    onChange={(e) => setAssignNotes(e.target.value.slice(0, 500))}
                    placeholder="Add any instructions..."
                    rows={3}
                    className="w-full px-3 md:px-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  />
                  <p className="text-xs text-gray-500 mt-1">{assignNotes.length}/500</p>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-200 px-4 md:px-6 py-3 md:py-4 bg-gray-50 flex gap-2 md:gap-3 justify-end flex-shrink-0">
              <button
                onClick={() => {
                  setAssignModalOpen(false);
                  setAssignLead(null);
                  setAssignEmployee("");
                  setAssignNotes("");
                }}
                className="px-4 md:px-6 py-2 text-sm border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-100 transition-colors active:bg-gray-200"
              >
                Cancel
              </button>
              <button
                onClick={handleAssign}
                disabled={assignLoading || !assignEmployee}
                className="px-4 md:px-6 py-2 text-sm bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors active:bg-blue-800"
              >
                {assignLoading ? "Assigning..." : "Assign"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
