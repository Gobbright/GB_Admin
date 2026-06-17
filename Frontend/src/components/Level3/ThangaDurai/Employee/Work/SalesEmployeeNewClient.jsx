import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { showSuccessToast, showErrorToast } from "../../../../Shared/UI/Toast";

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
    contactNumber2: "",
    businessType: "",
    address: "",
    city: "",
    state: "",
    leadDate: new Date().toISOString().slice(0, 10),
    googleMapUrl: "",
    requirementDetails: "",
    sourceBy: "",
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
          contactNumber2: formData.contactNumber2,
          businessType: formData.businessType,
          address: formData.address,
          city: formData.city,
          state: formData.state,
          leadDate: formData.leadDate,
          googleMapUrl: formData.googleMapUrl,
          requirementDetails: formData.requirementDetails,
          sourceBy: formData.sourceBy,
          value: formData.value,
          status: formData.status,
          description: formData.description,
          notes: formData.description,
          assignedTo: userInfo.employeeId || userInfo.userId,
          assignedToName: userInfo.name || "",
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
    <div className="min-h-screen bg-[#f7f7f7] px-4 py-6 text-[#171717] sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Sales Work</p>
          <h1 className="mt-1 text-2xl font-black text-[#171717] sm:text-3xl">Add New Lead</h1>
          <p className="mt-2 text-sm font-semibold text-[#666] sm:text-base">
            Create a new lead and start tracking the sales opportunity
          </p>
        </div>

        <div className="rounded-2xl border border-[#eeeeee] bg-white p-5 shadow-sm sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ["companyName", "Client Company Name", "text"],
                ["leadName", "Client Name *", "text"],
                ["contactPerson", "Contact Person", "text"],
                ["phone", "Client Phone Number 1", "tel"],
                ["contactNumber2", "Client Phone Number 2", "tel"],
                ["businessType", "Business Type", "text"],
                ["email", "Mail ID", "email"],
                ["address", "Full Address", "text"],
                ["city", "City", "text"],
                ["state", "State", "text"],
                ["leadDate", "Date", "date"],
                ["requirementDetails", "Requirements", "text"],
                ["sourceBy", "Source By", "text"],
                ["googleMapUrl", "Google Map URL", "url"],
                ["value", "Lead Value", "number"],
              ].map(([field, label, type]) => (
                <label key={field} className="block text-sm font-black text-[#555]">
                  {label}
                  <input
                    type={type}
                    value={formData[field]}
                    onChange={(event) => setFormData({ ...formData, [field]: event.target.value })}
                    placeholder={label}
                    className="mt-2 h-11 w-full rounded-xl border border-[#dddddd] px-3 text-sm font-semibold outline-none transition-colors focus:border-[#e32028]"
                  />
                </label>
              ))}
              <label className="block text-sm font-black text-[#555]">
                Status
                <select
                  value={formData.status}
                  onChange={(event) => setFormData({ ...formData, status: event.target.value })}
                  className="mt-2 h-11 w-full rounded-xl border border-[#dddddd] px-3 text-sm font-semibold outline-none focus:border-[#e32028]"
                >
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="qualified">Qualified</option>
                  <option value="negotiation">Negotiation</option>
                  <option value="closed">Closed</option>
                  <option value="lost">Lost</option>
                </select>
              </label>
            </div>

            <div>
              <label className="mb-2 block text-sm font-black text-[#555]">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Add any notes about this lead..."
                rows={4}
                className="w-full resize-none rounded-xl border border-[#dddddd] px-4 py-2.5 text-sm font-semibold outline-none transition-colors focus:border-[#e32028]"
              />
            </div>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <button
                type="submit"
                disabled={loading}
                className="min-h-11 flex-1 rounded-xl bg-[#e32028] px-4 py-2.5 font-black text-white transition-colors hover:bg-[#c9151d] disabled:opacity-50"
              >
                {loading ? "Submitting..." : "Create Lead"}
              </button>
              <button
                type="button"
                onClick={() => navigate("/employee/workspace/my-work/sales-employee-leads")}
                disabled={loading}
                className="min-h-11 flex-1 rounded-xl border border-[#dddddd] bg-white px-4 py-2.5 font-black text-[#555] transition-colors hover:bg-[#f2f2f2] disabled:opacity-50"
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
