import { useState } from "react";
import { useNavigate } from "react-router-dom";
import LeadEntryForm, { normalizeLeadEntryPayload } from "../../../../Shared/Features/Sales/LeadEntryForm";
import { showErrorToast, showSuccessToast } from "../../../../Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

const EMPTY_FORM = {
  leadDate: new Date().toISOString().slice(0, 10),
  companyName: "",
  clientName: "",
  clientNumber: "",
  leadName: "",
  businessType: "",
  leadSource: "Digital",
  leadType: "Warm Lead",
  contacts: [{ contactPersonName: "", designation: "", mobileNumber: "", emailAddress: "" }],
  city: "",
  areaLocality: "",
  fullAddress: "",
  googleMapLocationLink: "",
  requirementDetails: "",
  feedbackNotes: "",
  estimatedBudget: "",
  leadStatusValue: "schedule",
  nextMeetingDate: "",
  followUpNotes: "",
  mediaPhotos: [""],
  referralFile: null,
};

const SALES_EMPLOYEES = [
  { id: "GB2026001", name: "Thanga Durai" },
  { id: "GB2026002", name: "Vignesh" },
];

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
    "x-admin-type": user.adminType || "",
    "x-department": user.department || "",
    "x-user-name": user.name || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

async function readResponse(response) {
  const data = await response.json();
  if (!response.ok || !data.success) throw new Error(data.message || "Request failed.");
  return data;
}

export default function AddLeadPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  async function saveLead(event) {
    event.preventDefault();
      const payload = normalizeLeadEntryPayload(formData);
      if (!payload.leadName.trim()) {
        showErrorToast("Client name or company name is required.");
        return;
    }
    if (saving) return;

    try {
      setSaving(true);
      const data = await readResponse(await fetch(`${API}/leads`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload),
      }));
      if (payload.assignedTo && data.lead?._id) {
        await readResponse(await fetch(`${API}/leads/assign`, {
          method: "POST",
          headers: authHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({ leadIds: [data.lead._id], assignedTo: payload.assignedTo }),
        }));
      }
      showSuccessToast("Lead created successfully!");
      setFormData(EMPTY_FORM);
      setTimeout(() => navigate(-1), 900);
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f7f7] px-3 py-4 text-[#171717] sm:px-5 lg:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black sm:text-3xl">Add Lead</h1>
            <p className="mt-1 text-sm font-semibold text-[#666]">New lead data will be stored in CRM and visible to managers.</p>
          </div>
          <button type="button" onClick={() => navigate(-1)} className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-black text-gray-700 hover:bg-gray-50">
            Close
          </button>
        </div>
        <LeadEntryForm
          formData={formData}
          setFormData={setFormData}
          onSubmit={saveLead}
          onClose={() => navigate(-1)}
          saving={saving}
          salesEmployees={SALES_EMPLOYEES}
          showAssign
          submitLabel="Submit Lead"
        />
      </div>
    </div>
  );
}
