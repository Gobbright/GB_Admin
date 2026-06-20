import { useState, useEffect } from "react";
import { showErrorToast, showSuccessToast } from "../../../../../components/Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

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
  const [workType, setWorkType] = useState("lead");
  const [workTitle, setWorkTitle] = useState("");
  const [workDescription, setWorkDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [loading, setLoading] = useState(false);
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    loadEmployees();
  }, []);

  async function loadEmployees() {
    try {
      setLoading(true);
      const res = await fetch(`${API}/employees`, { headers: authHeaders() });
      const data = await res.json();

      const empList = data.employees || data.data || data || [];
      setEmployees(Array.isArray(empList) ? empList : []);
    } catch (error) {
      console.error("Error loading employees:", error);
      showErrorToast("Failed to load employees");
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
          workType,
          assignedTo: selectedEmployee.id,
          deadline: deadline || null,
        }),
      });

      const data = await res.json();
      if (data.success) {
        showSuccessToast("Work assigned successfully!");
        setWorkTitle("");
        setWorkDescription("");
        setWorkType("lead");
        setDeadline("");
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
      <div className="mb-8">
        <h1 className="text-3xl font-black text-[#171717]">Assign Work</h1>
        <p className="mt-2 text-sm font-semibold text-[#666]">
          Create and assign work tasks to your team members
        </p>
      </div>

      {/* Form Card */}
      <div className="max-w-2xl mx-auto rounded-2xl border border-[#e8e8e8] bg-white p-6 shadow-sm">
        <form onSubmit={handleAssignWork} className="space-y-4">
          {/* Employee Selection */}
          <div>
            <label className="block text-xs font-bold text-[#555] mb-2 uppercase">
              <i className="fas fa-user mr-2 text-[#e32028]"></i>Select Employee *
            </label>
            {loading ? (
              <div className="flex justify-center py-4">
                <div className="animate-spin h-5 w-5 border-2 border-[#e32028] border-t-transparent rounded-full" />
              </div>
            ) : (
              <select
                value={selectedEmployee?.id || ""}
                onChange={(e) => {
                  const emp = employees.find(emp => emp.id === e.target.value);
                  setSelectedEmployee(emp || null);
                }}
                className="w-full rounded-lg border border-[#ddd] px-4 py-2.5 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
                required
              >
                <option value="">Choose an employee...</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.id}) - {emp.position || emp.designation || "Employee"}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Work Type */}
          <div>
            <label className="block text-xs font-bold text-[#555] mb-2 uppercase">
              <i className="fas fa-briefcase mr-2 text-[#e32028]"></i>Work Type
            </label>
            <select
              value={workType}
              onChange={(e) => setWorkType(e.target.value)}
              className="w-full rounded-lg border border-[#ddd] px-4 py-2.5 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
            >
              <option value="lead">Lead Follow-up</option>
              <option value="task">General Task</option>
              <option value="report">Report</option>
              <option value="meeting">Meeting</option>
            </select>
          </div>

          {/* Work Title */}
          <div>
            <label className="block text-xs font-bold text-[#555] mb-2 uppercase">
              <i className="fas fa-heading mr-2 text-[#e32028]"></i>Work Title *
            </label>
            <input
              type="text"
              value={workTitle}
              onChange={(e) => setWorkTitle(e.target.value)}
              placeholder="e.g., Follow up with ABC Corp"
              className="w-full rounded-lg border border-[#ddd] px-4 py-2.5 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-[#555] mb-2 uppercase">
              <i className="fas fa-align-left mr-2 text-[#e32028]"></i>Description
            </label>
            <textarea
              value={workDescription}
              onChange={(e) => setWorkDescription(e.target.value)}
              placeholder="Additional details about the work..."
              rows="3"
              className="w-full rounded-lg border border-[#ddd] px-4 py-2.5 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
            />
          </div>

          {/* Deadline */}
          <div>
            <label className="block text-xs font-bold text-[#555] mb-2 uppercase">
              <i className="fas fa-calendar mr-2 text-[#e32028]"></i>Deadline
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full rounded-lg border border-[#ddd] px-4 py-2.5 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={assigning || !selectedEmployee}
            className="w-full rounded-lg bg-[#e32028] px-4 py-2.5 text-sm font-black text-white transition hover:bg-[#c91d24] disabled:opacity-60 flex items-center justify-center gap-2"
          >
            <i className="fas fa-paper-plane"></i>
            {assigning ? "Assigning..." : "Assign Work"}
          </button>
        </form>
      </div>
    </div>
  );
}
