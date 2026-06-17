import { useState, useEffect } from "react";
import { showErrorToast, showSuccessToast } from "../components/Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

function authHeaders() {
  let user = {};
  try {
    user = JSON.parse(sessionStorage.getItem("gb_user") || "{}");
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

export default function AssignWorkPage() {
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [workTitle, setWorkTitle] = useState("");
  const [workDescription, setWorkDescription] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [priority, setPriority] = useState("medium");
  const [loading, setLoading] = useState(false);
  const [assigning, setAssigning] = useState(false);

  const user = JSON.parse(sessionStorage.getItem("gb_user") || "{}");
  const managerId = user.employeeId || user.userId || "";

  // BDE employees (Business Development Executives)
  const BDE_EMPLOYEES = [
    { id: "GB2026001", name: "Thanga Durai", position: "Business Development Executive" },
    { id: "GB2026002", name: "Vignesh", position: "Web Developer" },
    { id: "GB2026003", name: "Praveen", position: "Content Creator" },
    { id: "GB2026004", name: "Bala Ganesan", position: "Video Editor" },
    { id: "GB2026005", name: "Fradrick", position: "Graphic Designer" },
    { id: "GB2026006", name: "Anbarasan", position: "IT Technician" },
    { id: "GB2026009", name: "Senior Login User", position: "Senior Employee" },
    { id: "GB2026010", name: "Junior Login User", position: "Junior Employee" },
  ];

  useEffect(() => {
    // Load employees from backend or use predefined list
    loadEmployees();
  }, []);

  async function loadEmployees() {
    try {
      setLoading(true);
      const res = await fetch(`${API}/employees`, { headers: authHeaders() });
      const data = await res.json();

      let empList = [];
      if (data.success && data.employees) {
        empList = data.employees;
      } else if (Array.isArray(data.data)) {
        empList = data.data;
      } else if (Array.isArray(data)) {
        empList = data;
      }

      // If no employees from API, use predefined BDE list
      if (empList.length === 0) {
        setEmployees(BDE_EMPLOYEES);
      } else {
        setEmployees(empList);
      }
    } catch (error) {
      console.error("Error loading employees:", error);
      // Fall back to predefined list
      setEmployees(BDE_EMPLOYEES);
    } finally {
      setLoading(false);
    }
  }

  async function handleAssignWork(e) {
    e.preventDefault();

    if (!selectedEmployee) {
      showErrorToast("Please select an employee");
      return;
    }

    if (!workTitle.trim()) {
      showErrorToast("Please enter work title");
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
          title: workTitle,
          description: workDescription,
          assignedTo: selectedEmployee.id,
          targetAmount: targetAmount ? parseInt(targetAmount) : 0,
          priority,
        }),
      });

      const data = await res.json();

      if (data.success) {
        showSuccessToast("Work assigned successfully!");
        setWorkTitle("");
        setWorkDescription("");
        setTargetAmount("");
        setPriority("medium");
        setSelectedEmployee(null);
      } else {
        showErrorToast(data.message || "Failed to assign work");
      }
    } catch (error) {
      console.error("Error assigning work:", error);
      showErrorToast("Failed to assign work");
    } finally {
      setAssigning(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f7f7] p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-black text-[#171717]">Assign Work</h1>
        <p className="mt-1 text-sm font-semibold text-[#666]">
          Assign work to your BDE team members
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Form */}
        <div className="lg:col-span-2">
          <form
            onSubmit={handleAssignWork}
            className="rounded-2xl border border-[#e8e8e8] bg-white p-6 shadow-sm"
          >
            {/* Work Title */}
            <div className="mb-4">
              <label className="block text-xs font-bold text-[#555] mb-2">
                Work Title *
              </label>
              <input
                type="text"
                value={workTitle}
                onChange={(e) => setWorkTitle(e.target.value)}
                placeholder="e.g., Close 5 deals, Follow up calls"
                className="w-full rounded-lg border border-[#ddd] px-4 py-3 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
                required
              />
            </div>

            {/* Description */}
            <div className="mb-4">
              <label className="block text-xs font-bold text-[#555] mb-2">
                Description
              </label>
              <textarea
                value={workDescription}
                onChange={(e) => setWorkDescription(e.target.value)}
                placeholder="Additional details about the work..."
                rows="3"
                className="w-full rounded-lg border border-[#ddd] px-4 py-3 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
              />
            </div>

            {/* Target Amount */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-bold text-[#555] mb-2">
                  Target Amount (₹)
                </label>
                <input
                  type="number"
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  placeholder="50000"
                  className="w-full rounded-lg border border-[#ddd] px-4 py-3 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
                />
              </div>

              {/* Priority */}
              <div>
                <label className="block text-xs font-bold text-[#555] mb-2">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full rounded-lg border border-[#ddd] px-4 py-3 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={assigning || !selectedEmployee}
              className="w-full rounded-lg bg-[#e32028] px-4 py-3 text-sm font-black text-white transition hover:bg-[#c91d24] disabled:opacity-60"
            >
              {assigning ? "Assigning..." : "Assign Work"}
            </button>
          </form>
        </div>

        {/* Employee Selection Sidebar */}
        <div className="rounded-2xl border border-[#e8e8e8] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-black text-[#171717] mb-4">
            Select Employee
          </h2>

          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin h-6 w-6 border-4 border-[#e32028] border-t-transparent rounded-full" />
            </div>
          ) : (
            <div className="space-y-2 max-h-[500px] overflow-y-auto">
              {employees.length === 0 ? (
                <p className="text-center text-sm text-[#999]">No employees found</p>
              ) : (
                employees.map((emp) => (
                  <button
                    key={emp.id}
                    onClick={() => setSelectedEmployee(emp)}
                    className={`w-full rounded-lg border-2 p-3 text-left transition ${
                      selectedEmployee?.id === emp.id
                        ? "border-[#e32028] bg-red-50"
                        : "border-[#e8e8e8] bg-[#f9f9f9] hover:border-[#e32028]"
                    }`}
                  >
                    <div>
                      <p className="font-black text-[#171717]">{emp.name}</p>
                      <p className="text-[11px] text-[#666]">
                        {emp.position || emp.designation || "Employee"}
                      </p>
                      <p className="text-[10px] text-[#999]">ID: {emp.id}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}

          {/* Selected Employee Summary */}
          {selectedEmployee && (
            <div className="mt-6 rounded-lg bg-emerald-50 p-4 border border-emerald-200">
              <p className="text-[11px] font-bold text-emerald-600 uppercase">
                Selected Employee
              </p>
              <p className="mt-2 font-black text-emerald-700">
                {selectedEmployee.name}
              </p>
              <p className="text-[11px] text-emerald-600">
                {selectedEmployee.position || "Employee"}
              </p>
              <p className="text-[10px] text-emerald-500 mt-1">
                ID: {selectedEmployee.id}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Info Section */}
      <div className="mt-6 rounded-2xl border border-blue-200 bg-blue-50 p-6">
        <h3 className="font-black text-blue-700">How to Assign Work</h3>
        <ol className="mt-3 space-y-2 text-sm text-blue-600">
          <li>1. <span className="font-semibold">Select an employee</span> from the list on the right</li>
          <li>2. <span className="font-semibold">Enter work title</span> (e.g., "Close 5 deals")</li>
          <li>3. <span className="font-semibold">Add description</span> (optional)</li>
          <li>4. <span className="font-semibold">Set target amount</span> (optional)</li>
          <li>5. <span className="font-semibold">Set priority</span> level</li>
          <li>6. <span className="font-semibold">Click Assign Work</span> to assign</li>
        </ol>
      </div>
    </div>
  );
}
