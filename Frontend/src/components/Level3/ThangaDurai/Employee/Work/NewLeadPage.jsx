import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { showErrorToast, showSuccessToast } from "../../../../Shared/UI/Toast";
import LeadEntryForm, { normalizeLeadEntryPayload } from "../../../../Shared/Features/Sales/LeadEntryForm";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

const EMPTY_FORM = {
  leadDate: new Date().toISOString().slice(0, 10),
  assignedToName: "",
  leadName: "",
  contactPerson: "",
  additionalContactName: "",
  phone: "",
  businessType: "",
  companyName: "",
  city: "",
  address: "",
  requirementDetails: "",
  nextMeetingDate: "",
  meetingNotes: "",
  lastFollowUpNote: "",
  workStatus: "follow_up",
  status: "contacted",
  statusAction: "follow_up_1",
  statusReason: "",
  followUpStage: 1,
  sourceBy: "Self",
  email: "",
  email2: "",
  googleMapUrl: "",
  profilePhoto: "",
  profilePhoto2: "",
  state: "",
  contactNumber2: "",
  googleMapUrl2: "",
  areaLocality: "",
  value: "",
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

export default function EmployeeNewLeadPage() {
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
      showErrorToast("Company Name is required");
      return;
    }
    if (saving) return;

    try {
      setSaving(true);
      const payload = normalizeLeadEntryPayload(formData, {
        assignedTo: user.employeeId || user.userId || "",
        assignedToName: user.name || "",
      });
      await readResponse(await fetch(`${API}/leads`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(payload),
      }));
      showSuccessToast("Lead created successfully.");
      setFormData({ ...EMPTY_FORM, assignedToName: user.name || "" });
      navigate(-1);
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f7f7] px-4 py-6 text-[#171717] md:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <button type="button" onClick={() => navigate(-1)} className="mb-3 text-sm font-bold text-[#e32028] hover:text-[#c80811]">
              Back
            </button>
            <h1 className="text-3xl font-black text-[#171717]">Add New Lead</h1>
            <p className="mt-2 text-sm text-[#666]">Create a new lead and add it to your work queue.</p>
          </div>
        </div>

        <section className="rounded-2xl border border-[#eeeeee] bg-white p-6 shadow-sm">
          <LeadEntryForm
            formData={formData}
            setFormData={setFormData}
            onSubmit={saveLead}
            onClose={() => navigate(-1)}
            saving={saving}
            submitLabel="Submit"
          />
        </section>
      </div>
    </div>
  );
}
