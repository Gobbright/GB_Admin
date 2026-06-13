import { useRef, useState } from "react";
import { showErrorToast } from "../../UI/Toast";

export const TAMIL_NADU_CITIES = [
  "Tiruchirappalli",
  "Karur",
  "Ariyalur",
  "Chengalpattu",
  "Chennai",
  "Coimbatore",
  "Cuddalore",
  "Dharmapuri",
  "Dindigul",
  "Erode",
  "Kallakurichi",
  "Kanchipuram",
  "Kanniyakumari",
  "Krishnagiri",
  "Madurai",
  "Mayiladuthurai",
  "Nagapattinam",
  "Namakkal",
  "Nilgiris",
  "Perambalur",
  "Pudukkottai",
  "Ramanathapuram",
  "Ranipet",
  "Salem",
  "Sivaganga",
  "Tenkasi",
  "Thanjavur",
  "Theni",
  "Thoothukudi",
  "Tirunelveli",
  "Tirupathur",
  "Tiruppur",
  "Tiruvallur",
  "Tiruvannamalai",
  "Tiruvarur",
  "Vellore",
  "Viluppuram",
  "Virudhunagar",
];

export const LEAD_STATUS_OPTIONS = [
  ["follow_up_1", "Follow Up 1"],
  ["follow_up_2", "Follow Up 2"],
  ["follow_up_3", "Follow Up 3"],
  ["close_won", "Close Won"],
  ["close_lost", "Close Lost"],
];

const fieldClass = "mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-semibold text-gray-800 shadow-sm outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100";
const selectClass = `${fieldClass} cursor-pointer appearance-none bg-[linear-gradient(45deg,transparent_50%,#555_50%),linear-gradient(135deg,#555_50%,transparent_50%)] bg-[length:6px_6px,6px_6px] bg-[position:calc(100%-18px)_50%,calc(100%-13px)_50%] bg-no-repeat pr-9`;
const dateClass = `${fieldClass} cursor-pointer uppercase`;
const labelClass = "text-xs font-black uppercase tracking-wide text-gray-600";

function Field({ label, children, className = "" }) {
  return (
    <label className={`block ${className}`}>
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  );
}

function readPhoto(file, onReady) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (event) => onReady(event.target?.result || "");
  reader.readAsDataURL(file);
}

function sourceMode(sourceBy = "") {
  return String(sourceBy).toLowerCase().startsWith("refer") ? "refer" : "self";
}

function referName(sourceBy = "") {
  return String(sourceBy).replace(/^refer\s*-?\s*/i, "");
}

export function normalizeLeadEntryPayload(formData, fallback = {}) {
  const action = formData.statusAction || "follow_up_1";
  const isFollowUp = action.startsWith("follow_up");
  const followUpStage = isFollowUp ? Number(action.match(/[1-3]/)?.[0] || formData.followUpStage || 1) : 0;
  const source = sourceMode(formData.sourceBy) === "refer"
    ? `Refer - ${referName(formData.sourceBy).trim()}`
    : "Self";
  return {
    ...formData,
    leadDate: formData.leadDate || new Date().toISOString().slice(0, 10),
    companyName: formData.companyName || formData.leadName,
    address: formData.address || formData.googleMapUrl || "",
    sourceBy: source,
    status: action === "close_won" ? "closed" : action === "close_lost" ? "lost" : "contacted",
    workStatus: action === "close_won" ? "completed" : action === "close_lost" ? "pending" : "follow_up",
    followUpStage,
    statusAction: action,
    lastFollowUpNote: formData.statusReason || formData.lastFollowUpNote || formData.meetingNotes || "",
    assignedTo: formData.assignedTo || fallback.assignedTo || "",
    assignedToName: formData.assignedToName || fallback.assignedToName || "",
    nextMeetingDate: isFollowUp ? formData.nextMeetingDate : "",
  };
}

export default function LeadEntryForm({
  formData,
  setFormData,
  onSubmit,
  onClose,
  saving = false,
  editingLead = null,
  salesEmployees = [],
  showAssign = false,
  submitLabel,
}) {
  const photo1CameraRef = useRef(null);
  const photo1UploadRef = useRef(null);
  const photo2CameraRef = useRef(null);
  const photo2UploadRef = useRef(null);
  const [showPhoto2, setShowPhoto2] = useState(Boolean(formData.profilePhoto2));
  const [showSecondContactName, setShowSecondContactName] = useState(Boolean(formData.additionalContactName));
  const [showSecondContactNumber, setShowSecondContactNumber] = useState(Boolean(formData.contactNumber2));
  const [showSecondMail, setShowSecondMail] = useState(Boolean(formData.email2));
  const action = formData.statusAction || "follow_up_1";
  const showNextMeeting = action.startsWith("follow_up");
  const currentSourceMode = sourceMode(formData.sourceBy);

  function update(field, value) {
    setFormData((current) => ({ ...current, [field]: value }));
  }

  function setAction(nextAction) {
    setFormData((current) => ({
      ...current,
      statusAction: nextAction,
      status: nextAction === "close_won" ? "closed" : nextAction === "close_lost" ? "lost" : "contacted",
      workStatus: nextAction === "close_won" ? "completed" : nextAction === "close_lost" ? "pending" : "follow_up",
      followUpStage: nextAction.startsWith("follow_up") ? Number(nextAction.match(/[1-3]/)?.[0] || current.followUpStage || 1) : 0,
      nextMeetingDate: nextAction.startsWith("follow_up") ? current.nextMeetingDate : "",
    }));
  }

  function useLiveLocation() {
    if (!navigator.geolocation) {
      showErrorToast("Live location is not supported in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        update("googleMapUrl", `https://www.google.com/maps?q=${latitude},${longitude}`);
      },
      () => showErrorToast("Location permission denied or unavailable."),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5 animate-fade-up">
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 transition hover:border-gray-300">
        <p className="text-xs font-black uppercase tracking-wide text-gray-500">Lead ID</p>
        <p className="mt-1 text-sm font-bold text-gray-900">
          {editingLead?.leadId || "Auto generated after submit"}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Current Date">
          <input
            type="date"
            value={formData.leadDate || new Date().toISOString().slice(0, 10)}
            readOnly
            disabled
            className={`${dateClass} cursor-not-allowed bg-gray-100 font-bold text-gray-700`}
          />
        </Field>
        {showAssign ? (
          <Field label="Manager Assigned Lead - Sales Executive">
            <select
              value={formData.assignedTo || ""}
              onChange={(event) => {
                const employee = salesEmployees.find((item) => item.id === event.target.value);
                setFormData((current) => ({
                  ...current,
                  assignedTo: event.target.value,
                  assignedToName: employee?.name || "",
                }));
              }}
              className={selectClass}
            >
              <option value="">Select Team Member</option>
              {salesEmployees.map((employee) => (
                <option key={employee.id} value={employee.id}>{employee.name}</option>
              ))}
            </select>
          </Field>
        ) : null}
        <Field label="Company Name">
          <input value={formData.leadName || ""} onChange={(event) => update("leadName", event.target.value)} placeholder="Company name" className={fieldClass} />
        </Field>
        <Field label="Client Person 1">
          <div className="mt-1.5 grid grid-cols-[minmax(0,1fr)_42px] gap-2">
            <input value={formData.contactPerson || ""} onChange={(event) => update("contactPerson", event.target.value)} placeholder="Client person name" className={fieldClass.replace("mt-1.5 ", "")} />
            <button type="button" onClick={() => setShowSecondContactName((current) => !current)} className={`rounded-lg text-lg font-black transition ${showSecondContactName ? "rotate-45 bg-gray-950 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>
              +
            </button>
          </div>
        </Field>
        {showSecondContactName ? (
          <Field label="Client Person 2">
            <input value={formData.additionalContactName || ""} onChange={(event) => update("additionalContactName", event.target.value)} placeholder="Second client person" className={fieldClass} />
          </Field>
        ) : null}
        <Field label="Contact Number 1">
          <div className="mt-1.5 grid grid-cols-[minmax(0,1fr)_42px] gap-2">
            <input type="tel" value={formData.phone || ""} onChange={(event) => update("phone", event.target.value)} placeholder="Primary number" className={fieldClass.replace("mt-1.5 ", "")} />
            <button type="button" onClick={() => setShowSecondContactNumber((current) => !current)} className={`rounded-lg text-lg font-black transition ${showSecondContactNumber ? "rotate-45 bg-gray-950 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>
              +
            </button>
          </div>
        </Field>
        {showSecondContactNumber ? (
          <Field label="Contact Number 2">
            <input type="tel" value={formData.contactNumber2 || ""} onChange={(event) => update("contactNumber2", event.target.value)} placeholder="Second number" className={fieldClass} />
          </Field>
        ) : null}
        <Field label="Business Type">
          <input value={formData.businessType || ""} onChange={(event) => update("businessType", event.target.value)} placeholder="Business type" className={fieldClass} />
        </Field>
        <Field label="City">
          <select value={formData.city || ""} onChange={(event) => update("city", event.target.value)} className={selectClass}>
            <option value="" disabled>Select</option>
            {TAMIL_NADU_CITIES.map((city) => <option key={city} value={city}>{city}</option>)}
          </select>
        </Field>
        <div className="grid gap-3 sm:col-span-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:col-span-2">
          <Field label="Area">
            <input value={formData.areaLocality || ""} onChange={(event) => update("areaLocality", event.target.value)} placeholder="Area / locality" className={fieldClass} />
          </Field>
          <Field label="Address / Google Map Live Location">
            <div className="mt-1.5 grid gap-2 sm:grid-cols-[minmax(0,1fr)_150px]">
              <input value={formData.googleMapUrl || ""} onChange={(event) => update("googleMapUrl", event.target.value)} placeholder="Paste Google Map link or use live location" className={fieldClass.replace("mt-1.5 ", "")} />
              <button type="button" onClick={useLiveLocation} className="rounded-lg bg-blue-100 px-3 py-2.5 text-sm font-black text-blue-700 hover:bg-blue-200">
                Live Location
              </button>
            </div>
          </Field>
        </div>
        <Field label="Requirements" className="sm:col-span-2">
          <textarea value={formData.requirementDetails || ""} onChange={(event) => update("requirementDetails", event.target.value)} placeholder="Requirements" className={`${fieldClass} min-h-24`} />
        </Field>
        <Field label="Meeting Note" className="sm:col-span-2">
          <textarea value={formData.meetingNotes || ""} onChange={(event) => update("meetingNotes", event.target.value)} placeholder="Meeting note" className={`${fieldClass} min-h-24`} />
        </Field>
        <Field label="Source By">
          <select
            value={currentSourceMode}
            onChange={(event) => update("sourceBy", event.target.value === "self" ? "Self" : "Refer - ")}
            className={selectClass}
          >
            <option value="self">Self</option>
            <option value="refer">Refer</option>
          </select>
        </Field>
        {currentSourceMode === "refer" ? (
          <Field label="Refer Name">
            <input value={referName(formData.sourceBy)} onChange={(event) => update("sourceBy", `Refer - ${event.target.value}`)} placeholder="Refer person name" className={fieldClass} />
          </Field>
        ) : null}
        <Field label="Status">
          <select value={action} onChange={(event) => setAction(event.target.value)} className={selectClass}>
            {LEAD_STATUS_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </Field>
        {showNextMeeting ? (
          <Field label="Next Meeting Date">
            <input type="date" value={formData.nextMeetingDate || ""} onChange={(event) => update("nextMeetingDate", event.target.value)} className={dateClass} />
          </Field>
        ) : null}
        {!action.startsWith("follow_up") ? (
          <Field label="Reason" className="sm:col-span-2">
            <textarea value={formData.statusReason || ""} onChange={(event) => update("statusReason", event.target.value)} placeholder="Reason" className={`${fieldClass} min-h-24`} />
          </Field>
        ) : null}
        <Field label="Mail 1">
          <div className="mt-1.5 grid grid-cols-[minmax(0,1fr)_42px] gap-2">
            <input type="email" value={formData.email || ""} onChange={(event) => update("email", event.target.value)} placeholder="Mail 1" className={fieldClass.replace("mt-1.5 ", "")} />
            <button type="button" onClick={() => setShowSecondMail((current) => !current)} className={`rounded-lg text-lg font-black transition ${showSecondMail ? "rotate-45 bg-gray-950 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>
              +
            </button>
          </div>
        </Field>
        {showSecondMail ? (
          <Field label="Mail 2">
            <input type="email" value={formData.email2 || ""} onChange={(event) => update("email2", event.target.value)} placeholder="Mail 2" className={fieldClass} />
          </Field>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["profilePhoto", "Photo 1", photo1CameraRef, photo1UploadRef],
          ...(showPhoto2 ? [["profilePhoto2", "Photo 2", photo2CameraRef, photo2UploadRef]] : []),
        ].map(([field, label, cameraRef, uploadRef]) => (
          <div key={field} className="rounded-lg border border-gray-200 bg-gray-50 p-2.5 shadow-sm transition hover:border-gray-300 hover:bg-white">
            <p className={labelClass}>{label}</p>
            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(event) => readPhoto(event.target.files?.[0], (value) => update(field, value))}
            />
            <input
              ref={uploadRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => readPhoto(event.target.files?.[0], (value) => update(field, value))}
            />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => cameraRef.current?.click()} className="rounded-md bg-gray-950 px-2 py-1.5 text-xs font-black text-white shadow-sm transition hover:bg-gray-800">
                Camera
              </button>
              <button type="button" onClick={() => uploadRef.current?.click()} className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-xs font-black text-gray-700 shadow-sm transition hover:bg-gray-100">
                Upload
              </button>
            </div>
            {formData[field] ? <img src={formData[field]} alt={label} className="mt-2 h-16 w-16 rounded-lg border border-gray-200 object-cover" /> : null}
          </div>
        ))}
        {!showPhoto2 ? (
          <button
            type="button"
            onClick={() => setShowPhoto2(true)}
            className="flex min-h-24 items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 bg-white p-3 text-sm font-black text-gray-700 shadow-sm transition hover:border-gray-500 hover:bg-gray-50"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-lg">+</span>
            Photo 2
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap justify-end gap-2 border-t border-gray-200 pt-4">
        <button type="button" onClick={() => setFormData((current) => ({ ...current, ...Object.fromEntries(Object.keys(current).map((key) => [key, ""])), leadDate: new Date().toISOString().slice(0, 10), statusAction: "follow_up_1", status: "contacted", workStatus: "follow_up", followUpStage: 1, sourceBy: "Self" }))} disabled={saving} className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-black text-gray-700 hover:bg-gray-50 disabled:opacity-50">
          Clear All
        </button>
        <button type="button" onClick={onClose} disabled={saving} className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-black text-gray-700 hover:bg-gray-50 disabled:opacity-50">
          Close
        </button>
        <button type="submit" disabled={saving || !String(formData.leadName || "").trim()} className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-black text-white hover:bg-emerald-700 disabled:opacity-50">
          {saving ? "Submitting..." : submitLabel || (editingLead ? "Update" : "Submit")}
        </button>
      </div>
    </form>
  );
}
