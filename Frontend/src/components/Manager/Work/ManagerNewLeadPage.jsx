import { useEffect, useState, useRef } from "react";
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
  status: "new",
  sourceBy: "",
  email: "",
  googleMapUrl: "",
  profilePhoto: "",
  profilePhotoFile: null,
  state: "",
  contactNumber2: "",
  googleMapUrl2: "",
  areaLocality: "",
  value: "",
  customFields: [],
  meetings: [],
};

const STATUS_OPTIONS = ["new", "contacted", "qualified", "negotiation", "closed", "lost"];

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
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [savingLead, setSavingLead] = useState(false);
  const [salesEmployees, setSalesEmployees] = useState([]);
  const photoInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  useEffect(() => {
    fetch(`${API}/leads/assignees/list`, { headers: authHeaders() })
      .then((response) => response.json())
      .then((data) => {
        if (data.success && data.employees?.length) setSalesEmployees(data.employees);
      })
      .catch(() => {});
  }, []);

  function handlePhotoCapture(event) {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setFormData((current) => ({
          ...current,
          profilePhoto: e.target?.result || "",
          profilePhotoFile: file,
        }));
      };
      reader.readAsDataURL(file);
    }
  }

  async function saveLead() {
    if (savingLead) return;
    try {
      setSavingLead(true);
      const data = await readResponse(await fetch(`${API}/leads`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(formData),
      }));
      if (formData.assignedTo && data.lead?._id) {
        await readResponse(await fetch(`${API}/leads/assign`, {
          method: "POST",
          headers: authHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({ leadIds: [data.lead._id], assignedTo: formData.assignedTo }),
        }));
      }
      showSuccessToast("Lead created successfully.");
      window.dispatchEvent(new Event("gb-sales-work-updated"));
      navigate(-1);
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setSavingLead(false);
    }
  }

  function updateCustomField(index, key, value) {
    setFormData((current) => ({
      ...current,
      customFields: current.customFields.map((field, fieldIndex) => (
        fieldIndex === index ? { ...field, [key]: value } : field
      )),
    }));
  }

  function updateMeeting(index, key, value) {
    setFormData((current) => ({
      ...current,
      meetings: current.meetings.map((meeting, meetingIndex) => (
        meetingIndex === index ? { ...meeting, [key]: value } : meeting
      )),
    }));
  }

  return (
    <div className="min-h-full bg-[#f7f7f7]">
      <section className="border-b border-[#eeeeee] bg-white px-4 py-4 md:px-6">
        <div className="mx-auto flex max-w-7xl items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Sales Manager</p>
            <h1 className="mt-1 text-2xl font-black text-[#171717]">New Lead</h1>
            <p className="mt-1 text-sm font-semibold text-[#666]">Create a new client/lead for your team.</p>
          </div>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded-md border border-[#ddd] bg-white px-4 py-2 text-sm font-bold text-[#666] hover:bg-[#f2f2f2]"
          >
            ← Back
          </button>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-6 md:px-6 md:py-8">
        <section className="rounded-lg border border-[#e8e8e8] bg-white p-6 shadow-sm">
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-[#171717]">Lead Information</h3>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ["leadDate", "Date", "date"],
                  ["assignedTo", "Sales Executive", "select"],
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
                  ["lastFollowUpNote", "Next Meeting Date", "date"],
                  ["lastFollowUpNote", "Next Meeting Notes", "text"],
                  ["status", "Lead Status", "select"],
                  ["sourceBy", "Source By", "text"],
                  ["email", "Mail", "email"],
                  ["googleMapUrl", "Google Map", "url"],
                ].map(([field, label, type]) => (
                  <div key={`${field}-${label}`} className="flex flex-col">
                    <label className="mb-1.5 text-xs font-bold uppercase text-[#666]">{label}</label>
                    {type === "select" ? (
                      field === "assignedTo" ? (
                        <select
                          value={formData.assignedTo || ""}
                          onChange={(event) => {
                            const employee = salesEmployees.find((emp) => emp.id === event.target.value);
                            setFormData((current) => ({
                              ...current,
                              assignedTo: event.target.value,
                              assignedToName: employee?.name || "",
                            }));
                          }}
                          className="rounded border border-[#ddd] px-3 py-2.5 text-sm outline-none focus:border-[#e32028]"
                        >
                          <option value="">-- Select Sales Executive --</option>
                          {salesEmployees.map((employee) => (
                            <option key={employee.id} value={employee.id}>{employee.name}</option>
                          ))}
                        </select>
                      ) : (
                        <select
                          value={formData[field] || "new"}
                          onChange={(event) => setFormData((current) => ({ ...current, [field]: event.target.value }))}
                          className="rounded border border-[#ddd] px-3 py-2.5 text-sm outline-none focus:border-[#e32028]"
                        >
                          {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status}</option>)}
                        </select>
                      )
                    ) : (
                      <input
                        type={type}
                        placeholder={label}
                        value={formData[field] || ""}
                        onChange={(event) => setFormData((current) => ({ ...current, [field]: event.target.value }))}
                        className="rounded border border-[#ddd] px-3 py-2.5 text-sm outline-none focus:border-[#e32028]"
                      />
                    )}
                  </div>
                ))}

                <div className="flex flex-col">
                  <label className="mb-1.5 text-xs font-bold uppercase text-[#666]">Photo</label>
                  <div className="flex gap-2">
                    <input
                      ref={cameraInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handlePhotoCapture}
                      className="hidden"
                    />
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoCapture}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="flex-1 rounded border border-[#ddd] bg-white px-3 py-2.5 text-sm font-bold text-[#666] hover:bg-[#f2f2f2]"
                    >
                      📷 Camera
                    </button>
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="flex-1 rounded border border-[#ddd] bg-white px-3 py-2.5 text-sm font-bold text-[#666] hover:bg-[#f2f2f2]"
                    >
                      📁 Upload
                    </button>
                  </div>
                  {formData.profilePhoto && (
                    <img src={formData.profilePhoto} alt="preview" className="mt-2 h-20 w-20 rounded border border-[#ddd] object-cover" />
                  )}
                </div>
              </div>
            </div>

          </div>

          <div className="mt-6 flex gap-2">
            <button
              type="button"
              onClick={saveLead}
              disabled={!formData.leadName.trim() || savingLead}
              className="rounded bg-[#19864a] px-6 py-2 text-sm font-bold text-white disabled:opacity-50"
            >
              {savingLead ? "Creating..." : "Create Lead"}
            </button>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="rounded border border-[#ddd] px-6 py-2 text-sm font-bold text-[#666] hover:bg-[#f2f2f2]"
            >
              Cancel
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
