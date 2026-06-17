import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { showErrorToast, showSuccessToast } from "../../../../Shared/UI/Toast";
import LeadEntryForm, { normalizeLeadEntryPayload } from "../../../../Shared/Features/Sales/LeadEntryForm";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

const DEFAULT_SALES_EMPLOYEES = [
  { id: "GB2026001", name: "Thanga Durai" },
  { id: "GB2026002", name: "Vignesh" },
];

const EMPTY_FORM = {
  leadDate: new Date().toISOString().slice(0, 10),
  assignedTo: "",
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
  status: "contacted",
  statusAction: "follow_up_1",
  statusReason: "",
  workStatus: "follow_up",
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

function getActorId() {
  try {
    const user = JSON.parse(sessionStorage.getItem("gb_user")) || {};
    return user.employeeId || user.userId || sessionStorage.getItem("gb_employee_id") || "";
  } catch {
    return sessionStorage.getItem("gb_employee_id") || "";
  }
}

function authHeaders(extra = {}) {
  return {
    ...extra,
    "x-user-id": getActorId(),
    "x-user-role": sessionStorage.getItem("gb_role") || "",
    "x-admin-type": (() => {
      try { return JSON.parse(sessionStorage.getItem("gb_user"))?.adminType || ""; } catch { return ""; }
    })(),
    "x-department": (() => {
      try { return JSON.parse(sessionStorage.getItem("gb_user"))?.department || ""; } catch { return ""; }
    })(),
    "x-user-name": (() => {
      try { return JSON.parse(sessionStorage.getItem("gb_user"))?.name || ""; } catch { return ""; }
    })(),
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

async function readResponse(response) {
  const data = await response.json();
  if (!response.ok || !data.success) throw new Error(data.message || "Request failed.");
  return data;
}

export default function ManagerNewLeadPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ ...EMPTY_FORM });
  const [savingLead, setSavingLead] = useState(false);
  const [salesEmployees, setSalesEmployees] = useState(DEFAULT_SALES_EMPLOYEES);

  useEffect(() => {
    fetch(`${API}/leads/assignees/list`, { headers: authHeaders() })
      .then((response) => response.json())
      .then((data) => {
        const employees = data.success && data.employees?.length ? data.employees : DEFAULT_SALES_EMPLOYEES;
        const normalized = employees
          .map((employee) => ({
            ...employee,
            id: employee.id || employee.employeeId || employee.userId || "",
            name: employee.name || employee.employeeName || employee.fullName || employee.id || employee.employeeId || "",
          }))
          .filter((employee) => employee.id && employee.name);
        setSalesEmployees(normalized.length ? normalized : DEFAULT_SALES_EMPLOYEES);
      })
      .catch(() => setSalesEmployees(DEFAULT_SALES_EMPLOYEES));
  }, []);

  async function saveLead(event) {
    event.preventDefault();
    if (!formData.leadName.trim()) {
      showErrorToast("Company Name is required");
      return;
    }
    if (savingLead) return;

    try {
      setSavingLead(true);
      const payload = normalizeLeadEntryPayload(formData);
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
      showSuccessToast("Lead created successfully.");
      window.dispatchEvent(new Event("gb-sales-work-updated"));
      setFormData({ ...EMPTY_FORM });
      navigate(-1);
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setSavingLead(false);
    }
  }

  return (
    <div className="min-h-full bg-[#f7f7f7]">
      <section className="border-b border-[#eeeeee] bg-white px-4 py-4 md:px-6">
        <div className="mx-auto flex max-w-7xl items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Sales Manager</p>
            <h1 className="mt-1 text-2xl font-black text-[#171717]">New Lead</h1>
            <p className="mt-1 text-sm font-semibold text-[#666]">Create a new client/lead and assign it to a sales executive.</p>
          </div>
          <button type="button" onClick={() => navigate(-1)} className="rounded-md border border-[#ddd] bg-white px-4 py-2 text-sm font-bold text-[#666] hover:bg-[#f2f2f2]">
            Back
          </button>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-6 md:px-6 md:py-8">
        <section className="rounded-lg border border-[#e8e8e8] bg-white p-6 shadow-sm">
          <LeadEntryForm
            formData={formData}
            setFormData={setFormData}
            onSubmit={saveLead}
            onClose={() => navigate(-1)}
            saving={savingLead}
            salesEmployees={salesEmployees}
            showAssign
            submitLabel="Submit"
          />
        </section>
      </div>
    </div>
  );
}
