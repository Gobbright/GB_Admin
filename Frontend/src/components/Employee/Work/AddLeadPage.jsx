import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { showErrorToast, showSuccessToast } from "../../Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

const EMPTY_FORM = {
  leadDate: new Date().toISOString().slice(0, 10),
  assignedToName: "",
  leadName: "",
  contactPerson: "",
  phone: "",
  businessType: "",
  companyName: "",
  city: "",
  address: "",
  requirementDetails: "",
  nextMeetingDate: "",
  meetingNotes: "",
  lastFollowUpNote: "",
  workStatus: "assigned",
  sourceBy: "",
  email: "",
  googleMapUrl: "",
  profilePhoto: "",
  state: "",
  contactNumber2: "",
  googleMapUrl2: "",
  areaLocality: "",
  value: "",
};

const WORK_STATUS_OPTIONS = [
  "assigned",
  "progress",
  "follow_up_1",
  "follow_up_2",
  "follow_up_3",
  "follow_up_4",
  "follow_up_5",
  "pending",
  "completed",
];

const WORK_STATUS_LABELS = {
  assigned: "Assigned",
  progress: "Progress",
  follow_up_1: "Follow-up 1",
  follow_up_2: "Follow-up 2",
  follow_up_3: "Follow-up 3",
  follow_up_4: "Follow-up 4",
  follow_up_5: "Follow-up 5",
  pending: "Pending Work",
  completed: "Completed",
};

function getUser() {
  try {
    return JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    return {};
  }
}

function authHeaders(extra = {}) {
  const user = getUser();
  return {
    ...extra,
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-role": sessionStorage.getItem("gb_role") || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

async function readResponse(response) {
  const data = await response.json();
  if (!response.ok || !data.success) throw new Error(data.message || "Request failed.");
  return data;
}

export default function AddLeadPageEmployee() {
  const navigate = useNavigate();
  const user = getUser();
  const [formData, setFormData] = useState({
    ...EMPTY_FORM,
    assignedToName: user.name || "",
  });
  const [saving, setSaving] = useState(false);

  async function saveLead(event) {
    event.preventDefault();
    if (!formData.leadName.trim()) {
      showErrorToast("Client Name is required");
      return;
    }
    if (saving) return;

    try {
      setSaving(true);
      // Ensure workStatus is set
      const leadData = { ...formData };
      if (!leadData.workStatus) {
        leadData.workStatus = "assigned";
      }
      const data = await readResponse(
        await fetch(`${API}/leads`, {
          method: "POST",
          headers: authHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify(leadData),
        })
      );
      showSuccessToast("Lead created successfully!");
      setFormData({ ...EMPTY_FORM, assignedToName: user.name || "" });
      setTimeout(() => navigate(-1), 1500);
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setSaving(false);
    }
  }

  function resetForm() {
    setFormData({ ...EMPTY_FORM, assignedToName: user.name || "" });
  }

  return (
    <div className="min-h-screen bg-[#f7f7f7] px-4 py-6 text-[#171717] md:px-6">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-6">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="mb-3 flex items-center gap-2 text-sm font-bold text-[#e32028] hover:text-[#c80811]"
          >
            ← Back
          </button>
          <h1 className="text-3xl font-black text-[#171717]">Add New Lead</h1>
          <p className="mt-2 text-sm text-[#666]">
            Create a new lead and add it to your work queue.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={saveLead} className="rounded-2xl border border-[#eeeeee] bg-white p-6 shadow-sm">
          {/* Main Fields - 5 columns */}
          <h2 className="mb-4 text-lg font-bold text-[#171717]">Lead Information</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5 mb-6">
            {[
              ["leadDate", "Date", "date"],
              ["assignedToName", "Sales Executive", "text"],
              ["leadName", "Client Name", "text"],
              ["contactPerson", "Contact Person", "text"],
              ["phone", "Contact Number", "tel"],
              ["businessType", "Business Type", "text"],
              ["companyName", "Business Name", "text"],
              ["city", "City", "text"],
              ["address", "Address", "text"],
              ["requirementDetails", "Requirement", "text"],
              ["nextMeetingDate", "Meeting Date", "date"],
              ["meetingNotes", "Meeting Notes", "text"],
              ["lastFollowUpNote", "Next Meeting Notes", "text"],
              ["sourceBy", "Source By", "text"],
              ["email", "Mail", "email"],
              ["googleMapUrl", "Google Map", "url"],
              ["profilePhoto", "Photo", "url"],
            ].map(([field, placeholder, type]) => (
              <div key={field} className="flex flex-col">
                <label className="mb-1.5 text-xs font-bold uppercase text-[#666]">
                  {placeholder}
                </label>
                <input
                  type={type}
                  placeholder={placeholder}
                  value={formData[field] || ""}
                  onChange={(event) =>
                    setFormData((current) => ({
                      ...current,
                      [field]: event.target.value,
                    }))
                  }
                  disabled={field === "assignedToName"}
                  className="rounded-lg border border-[#ddd] px-3 py-2.5 text-sm outline-none focus:border-[#e32028] disabled:bg-[#f5f5f5] disabled:text-[#999]"
                />
              </div>
            ))}

            {/* Work Status Select */}
            <div key="workStatus" className="flex flex-col">
              <label className="mb-1.5 text-xs font-bold uppercase text-[#666]">
                Work Status
              </label>
              <select
                value={formData.workStatus}
                onChange={(event) =>
                  setFormData((current) => ({
                    ...current,
                    workStatus: event.target.value,
                  }))
                }
                className="rounded-lg border border-[#ddd] px-3 py-2.5 text-sm outline-none focus:border-[#e32028]"
              >
                {WORK_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {WORK_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Additional Fields - 4 columns */}
          <h2 className="mb-4 text-lg font-bold text-[#171717]">Additional Information</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
            {[
              ["state", "State", "text"],
              ["areaLocality", "Area/Locality", "text"],
              ["contactNumber2", "Contact Number 2", "tel"],
              ["googleMapUrl2", "Google Map URL 2", "url"],
              ["value", "Lead Value", "number"],
            ].map(([field, placeholder, type]) => (
              <div key={field} className="flex flex-col">
                <label className="mb-1.5 text-xs font-bold uppercase text-[#666]">
                  {placeholder}
                </label>
                <input
                  type={type}
                  placeholder={placeholder}
                  value={formData[field] || ""}
                  onChange={(event) =>
                    setFormData((current) => ({
                      ...current,
                      [field]: event.target.value,
                    }))
                  }
                  className="rounded-lg border border-[#ddd] px-3 py-2.5 text-sm outline-none focus:border-[#e32028]"
                />
              </div>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving || !formData.leadName.trim()}
              className="rounded-lg bg-[#e32028] px-6 py-3 font-bold text-white hover:bg-[#c80811] disabled:opacity-50"
            >
              {saving ? "Creating..." : "Create Lead"}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-[#ddd] px-6 py-3 font-bold text-[#666] hover:bg-[#f2f2f2]"
            >
              Reset Form
            </button>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="rounded-lg border border-[#ddd] px-6 py-3 font-bold text-[#666] hover:bg-[#f2f2f2]"
            >
              Cancel
            </button>
          </div>

          {/* Field Info */}
          <div className="mt-6 rounded-lg border border-blue-200 bg-blue-50 p-4">
            <p className="text-xs text-blue-700">
              <strong>Required Field:</strong> Client Name (all other fields are optional)
            </p>
            <p className="mt-2 text-xs text-blue-700">
              <strong>Your Name:</strong> Auto-filled as Sales Executive
            </p>
            <p className="mt-2 text-xs text-blue-700">
              <strong>Date Format:</strong> YYYY-MM-DD (e.g., 2026-06-12)
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
