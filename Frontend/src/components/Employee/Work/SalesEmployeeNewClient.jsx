import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { showSuccessToast, showErrorToast } from "../../Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

function authHeaders(user, extra = {}) {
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

export default function SalesEmployeeNewClient() {
  const navigate = useNavigate();
  const [userInfo] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    leadName: "",
    companyName: "",
    contactPerson: "",
    email: "",
    phone: "",
    value: "",
    status: "new",
    description: "",
  });

  async function handleSubmit(e) {
    e.preventDefault();

    if (!formData.leadName.trim()) {
      showErrorToast("Lead name is required");
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`${API}/leads`, {
        method: "POST",
        headers: authHeaders(userInfo, { "Content-Type": "application/json" }),
        body: JSON.stringify({
          leadName: formData.leadName,
          companyName: formData.companyName,
          contactPerson: formData.contactPerson,
          email: formData.email,
          phone: formData.phone,
          value: formData.value,
          status: formData.status,
          description: formData.description,
          assignedTo: userInfo.employeeId || userInfo.userId,
          createdBy: userInfo.employeeId || userInfo.userId,
          leadId: `LEAD-${Date.now()}`,
        }),
      });

      const data = await res.json();
      if (data.success || data._id) {
        showSuccessToast("Lead created successfully!");
        setTimeout(() => {
          navigate("/employee/workspace/my-work/sales-employee-leads");
        }, 1500);
      } else {
        showErrorToast("Failed to create lead");
      }
    } catch (e) {
      console.error("Error:", e);
      showErrorToast("Error creating lead");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Add New Lead</h1>
          <p className="mt-2 text-sm sm:text-base text-gray-600">
            Create a new lead and start tracking the sales opportunity
          </p>
        </div>

        {/* Form Card */}
        <div className="rounded-xl bg-white p-6 sm:p-8 shadow-md border border-gray-200">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Lead Name */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Lead Name *
              </label>
              <input
                type="text"
                value={formData.leadName}
                onChange={(e) =>
                  setFormData({ ...formData, leadName: e.target.value })
                }
                placeholder="Enter lead name"
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-200 focus:outline-none transition-colors"
              />
            </div>

            {/* Company Name */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Company Name
              </label>
              <input
                type="text"
                value={formData.companyName}
                onChange={(e) =>
                  setFormData({ ...formData, companyName: e.target.value })
                }
                placeholder="Enter company name"
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-200 focus:outline-none transition-colors"
              />
            </div>

            {/* Contact Person */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Contact Person
              </label>
              <input
                type="text"
                value={formData.contactPerson}
                onChange={(e) =>
                  setFormData({ ...formData, contactPerson: e.target.value })
                }
                placeholder="Enter contact person name"
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-200 focus:outline-none transition-colors"
              />
            </div>

            {/* Email and Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="email@example.com"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-200 focus:outline-none transition-colors"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Phone
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  placeholder="+91 98765 43210"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-200 focus:outline-none transition-colors"
                />
              </div>
            </div>

            {/* Value and Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Deal Value
                </label>
                <input
                  type="number"
                  value={formData.value}
                  onChange={(e) =>
                    setFormData({ ...formData, value: e.target.value })
                  }
                  placeholder="0"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-200 focus:outline-none transition-colors"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-200 focus:outline-none transition-colors"
                >
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="qualified">Qualified</option>
                  <option value="negotiation">Negotiation</option>
                  <option value="closed">Closed</option>
                  <option value="lost">Lost</option>
                </select>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Add any notes about this lead..."
                rows={4}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-200 focus:outline-none transition-colors resize-none"
              />
            </div>

            {/* Buttons */}
            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white hover:bg-blue-700 transition-colors duration-200 disabled:opacity-50"
              >
                {loading ? "Creating..." : "Create Lead"}
              </button>
              <button
                type="button"
                onClick={() => navigate("/employee/workspace/my-work/sales-employee-leads")}
                className="flex-1 rounded-lg bg-gray-200 px-4 py-2.5 font-semibold text-gray-700 hover:bg-gray-300 transition-colors duration-200"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
