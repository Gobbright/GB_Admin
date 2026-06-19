import { useMemo, useRef } from "react";
import { showErrorToast } from "../../../../components/Shared/UI/Toast";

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

export const LEAD_SOURCE_OPTIONS = [
  "Digital",
  "Self",
  "Referral",
  "Other",
];

export const LEAD_TYPE_OPTIONS = ["Hot Lead", "Warm Lead", "Cold Lead"];

export const LEAD_STATUS_OPTIONS = [
  ["schedule", "Schedule"],
];

export const LEAD_STATUS_OPTIONS_FULL = [
  ["schedule", "Schedule"],
  ["meeting", "Meeting"],
  ["negotiation", "Negotiation"],
  ["proposal_sent", "Proposal / Quotation Sent"],
  ["converted_won", "Converted / Won"],
  ["lost_future", "Not Interested / Lost / Future Opportunity"],
];

const fieldClass = "mt-1.5 w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm font-semibold text-gray-800 outline-none transition focus:border-[#e32028] focus:ring-2 focus:ring-red-100 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500";
const selectClass = `${fieldClass} cursor-pointer`;
const labelClass = "text-xs font-black uppercase tracking-wide text-gray-600";
const DEFAULT_SALES_EMPLOYEES = [
  { id: "GB2026001", name: "Thanga Durai" },
  { id: "GB2026002", name: "Vignesh" },
];

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function getActiveUser() {
  try {
    return JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    return {};
  }
}

function defaultContact(formData = {}) {
  return {
    contactPersonName: formData.contactPerson || "",
    designation: "",
    mobileNumber: formData.phone || "",
    emailAddress: formData.email || "",
  };
}

function getContacts(formData = {}) {
  const contacts = Array.isArray(formData.contacts) && formData.contacts.length
    ? formData.contacts
    : [defaultContact(formData)];
  return contacts.map((contact) => ({
    contactPersonName: contact.contactPersonName || "",
    designation: contact.designation || "",
    mobileNumber: contact.mobileNumber || "",
    emailAddress: contact.emailAddress || "",
  }));
}

function getPhotos(formData = {}) {
  const photos = Array.isArray(formData.mediaPhotos) && formData.mediaPhotos.length
    ? formData.mediaPhotos
    : [formData.profilePhoto || ""];
  return photos.length ? photos : [""];
}

function readPhoto(file, onReady) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (event) => onReady(event.target?.result || "");
  reader.readAsDataURL(file);
}

function statusToPayload(statusValue) {
  const statusMap = {
    "schedule": "contacted",
    "meeting": "qualified",
    "negotiation": "negotiation",
    "proposal_sent": "negotiation",
    "converted_won": "closed",
    "lost_future": "lost",
  };
  return { status: statusMap[statusValue] || "contacted" };
}

function statusLabel(value) {
  return LEAD_STATUS_OPTIONS.find(([key]) => key === value)?.[1] || "Contacted / Interested";
}

export function normalizeLeadEntryPayload(formData, fallback = {}) {
  const contacts = getContacts(formData);
  const photos = getPhotos(formData).filter(Boolean);
  const primaryContact = contacts[0] || {};
  const leadStatusValue = formData.leadStatusValue || "meeting";
  const statusPayload = statusToPayload(leadStatusValue);
  const activeUser = getActiveUser();
  const createdByName = activeUser.name || formData.createdByName || "";
  const fullAddress = formData.fullAddress || formData.address || "";
  const mapLink = formData.googleMapLocationLink || formData.googleMapUrl || "";
  const estimatedBudget = formData.estimatedBudget || formData.value || "";

  return {
    leadDate: formData.leadDate || todayKey(),
    companyName: formData.companyName || "",
    clientName: formData.clientName || formData.leadName || "",
    clientNumber: formData.clientNumber || formData.phone || primaryContact.mobileNumber || "",
    leadName: formData.leadName || formData.clientName || formData.companyName || "",
    contactPerson: formData.contactPerson || primaryContact.contactPersonName || "",
    phone: formData.phone || formData.clientNumber || primaryContact.mobileNumber || "",
    email: formData.email || primaryContact.emailAddress || "",
    contacts,
    businessType: formData.businessType || "",
    city: formData.city || "",
    areaLocality: formData.areaLocality || "",
    address: fullAddress,
    fullAddress,
    googleMapUrl: mapLink,
    googleMapLocationLink: mapLink,
    requirementDetails: formData.requirementDetails || "",
    feedbackNotes: formData.feedbackNotes || "",
    estimatedBudget,
    value: estimatedBudget,
    nextMeetingDate: formData.nextMeetingDate || "",
    followUpNotes: formData.followUpNotes || "",
    leadSource: formData.leadSource || "",
    leadType: formData.leadType || "Warm Lead",
    profilePhoto: photos[0] || "",
    profilePhoto2: photos[1] || "",
    mediaPhotos: photos,
    createdBy: createdByName,
    createdByName,
    assignedTo: formData.assignedTo || fallback.assignedTo || "",
    assignedToName: formData.assignedToName || fallback.assignedToName || "",
    ...statusPayload,
  };
}

function Section({ number, title, children }) {
  return (
    <section className="rounded-md border border-gray-200 bg-white p-3 shadow-sm sm:p-4">
      <div className="mb-3 flex items-center gap-2 border-b border-gray-100 pb-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e32028] text-xs font-black text-white">{number}</span>
        <h3 className="text-sm font-black uppercase tracking-wide text-gray-900">{title}</h3>
      </div>
      {children}
    </section>
  );
}

function Field({ label, children, className = "" }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  );
}

export default function LeadEntryForm({
  formData,
  setFormData,
  onSubmit,
  onClose,
  saving = false,
  editingLead = null,
  submitLabel,
  salesEmployees = DEFAULT_SALES_EMPLOYEES,
  showAssign = false,
}) {
  const activeUser = useMemo(getActiveUser, []);
  const cameraRefs = useRef([]);
  const uploadRefs = useRef([]);
  const contacts = getContacts(formData);
  const photos = getPhotos(formData);
  const createdByName = activeUser.name || formData.createdByName || "-";
  const assignableEmployees = showAssign
    ? (Array.isArray(salesEmployees) && salesEmployees.length ? salesEmployees : DEFAULT_SALES_EMPLOYEES)
      .map((employee) => ({
        id: employee.id || employee.employeeId || employee.userId || "",
        name: employee.name || employee.employeeName || employee.fullName || employee.id || employee.employeeId || "",
      }))
      .filter((employee) => employee.id && employee.name)
    : [];

  function update(field, value) {
    setFormData((current) => ({ ...current, [field]: value }));
  }

  function updateContact(index, field, value) {
    const next = contacts.map((contact, contactIndex) => (
      contactIndex === index ? { ...contact, [field]: value } : contact
    ));
    setFormData((current) => ({
      ...current,
      contacts: next,
      contactPerson: next[0]?.contactPersonName || "",
      phone: current.clientNumber || next[0]?.mobileNumber || "",
      email: next[0]?.emailAddress || "",
    }));
  }

  function addContact() {
    setFormData((current) => ({
      ...current,
      contacts: [...getContacts(current), { contactPersonName: "", designation: "", mobileNumber: "", emailAddress: "" }],
    }));
  }

  function updatePhoto(index, value) {
    const next = [...photos];
    next[index] = value;
    setFormData((current) => ({
      ...current,
      mediaPhotos: next,
      profilePhoto: next[0] || "",
      profilePhoto2: next[1] || "",
    }));
  }

  function addPhoto() {
    setFormData((current) => ({ ...current, mediaPhotos: [...getPhotos(current), ""] }));
  }

  function useLiveLocation() {
    if (!navigator.geolocation) {
      showErrorToast("Live location is not supported in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const link = `https://www.google.com/maps?q=${latitude},${longitude}`;
        setFormData((current) => ({ ...current, googleMapLocationLink: link, googleMapUrl: link }));
      },
      () => showErrorToast("Location permission denied or unavailable."),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    );
  }

  function resetForm() {
    setFormData((current) => ({
      ...Object.fromEntries(Object.keys(current).map((key) => [key, ""])),
      leadDate: todayKey(),
      contacts: [{ contactPersonName: "", designation: "", mobileNumber: "", emailAddress: "" }],
      mediaPhotos: [""],
      referralFile: null,
      leadSource: "Digital",
      leadType: "Warm Lead",
      leadStatusValue: "schedule",
    }));
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Section number="1" title="Lead Information">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Lead ID">
            <input value={editingLead?.leadId || "Auto Generate"} readOnly className={fieldClass} disabled />
          </Field>
          <Field label="Current Date">
            <input type="date" value={formData.leadDate || todayKey()} readOnly disabled className={fieldClass} />
          </Field>
          <Field label="Company Name">
            <input value={formData.companyName || ""} onChange={(event) => update("companyName", event.target.value)} className={fieldClass} placeholder="Company name" />
          </Field>
          <Field label="Client Name">
            <input value={formData.clientName || formData.leadName || ""} onChange={(event) => {
              update("clientName", event.target.value);
              update("leadName", event.target.value);
            }} className={fieldClass} placeholder="Client name" />
          </Field>
          <Field label="Client Number">
            <input type="tel" value={formData.clientNumber || formData.phone || ""} onChange={(event) => {
              update("clientNumber", event.target.value);
              update("phone", event.target.value);
            }} className={fieldClass} placeholder="Client number" />
          </Field>
          <Field label="Business Type">
            <input value={formData.businessType || ""} onChange={(event) => update("businessType", event.target.value)} className={fieldClass} placeholder="Business type" />
          </Field>
          <Field label="Lead Source">
            <select value={formData.leadSource || formData.sourceBy || "ALL"} onChange={(event) => update("leadSource", event.target.value)} className={selectClass}>
              {LEAD_SOURCE_OPTIONS.map((source) => <option key={source} value={source}>{source}</option>)}
            </select>
          </Field>
          <Field label="Lead Type">
            <select value={formData.leadType || "Warm Lead"} onChange={(event) => update("leadType", event.target.value)} className={selectClass}>
              {LEAD_TYPE_OPTIONS.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
          </Field>
        </div>
      </Section>

      <Section number="2" title="Client Contact Details">
        <div className="space-y-3">
          {contacts.map((contact, index) => (
            <div key={`contact-${index}`} className="grid gap-3 rounded-md bg-gray-50 p-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label={`Contact Person Name ${index + 1}`}>
                <input value={contact.contactPersonName} onChange={(event) => updateContact(index, "contactPersonName", event.target.value)} className={fieldClass} placeholder="Name" />
              </Field>
              <Field label="Designation">
                <input value={contact.designation} onChange={(event) => updateContact(index, "designation", event.target.value)} className={fieldClass} placeholder="Designation" />
              </Field>
              <Field label="Mobile Number">
                <input type="tel" value={contact.mobileNumber} onChange={(event) => updateContact(index, "mobileNumber", event.target.value)} className={fieldClass} placeholder="Mobile number" />
              </Field>
              <Field label="Email Address">
                <input type="email" value={contact.emailAddress} onChange={(event) => updateContact(index, "emailAddress", event.target.value)} className={fieldClass} placeholder="Email address" />
              </Field>
            </div>
          ))}
          <button type="button" onClick={addContact} className="rounded-md border border-dashed border-[#e32028] px-4 py-2 text-sm font-black text-[#e32028] hover:bg-red-50">
            + Add More Contact Person
          </button>
        </div>
      </Section>

      <Section number="3" title="Location Details">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="City">
            <select value={formData.city || ""} onChange={(event) => update("city", event.target.value)} className={selectClass}>
              <option value="">Select City</option>
              {TAMIL_NADU_CITIES.map((city) => <option key={city} value={city}>{city}</option>)}
            </select>
          </Field>
          <Field label="Area / Locality">
            <input value={formData.areaLocality || ""} onChange={(event) => update("areaLocality", event.target.value)} className={fieldClass} placeholder="Area / locality" />
          </Field>
          <Field label="Full Address" className="sm:col-span-2">
            <textarea value={formData.fullAddress || formData.address || ""} onChange={(event) => update("fullAddress", event.target.value)} className={`${fieldClass} min-h-20`} placeholder="Full address" />
          </Field>
          <Field label="Google Map Location Link" className="sm:col-span-2">
            <div className="mt-1.5 grid gap-2 sm:grid-cols-[minmax(0,1fr)_160px]">
              <input value={formData.googleMapLocationLink || formData.googleMapUrl || ""} onChange={(event) => update("googleMapLocationLink", event.target.value)} className={fieldClass.replace("mt-1.5 ", "")} placeholder="Paste Google Map link" />
              <button type="button" onClick={useLiveLocation} className="rounded-md bg-blue-100 px-3 py-2.5 text-sm font-black text-blue-700 hover:bg-blue-200">
                Live Location
              </button>
            </div>
          </Field>
        </div>
      </Section>

      <Section number="4" title="Requirement Details">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Requirements" className="sm:col-span-2">
            <textarea value={formData.requirementDetails || ""} onChange={(event) => update("requirementDetails", event.target.value)} className={`${fieldClass} min-h-24`} placeholder="Requirements" />
          </Field>
          <Field label="Feedback / Discussion Notes" className="sm:col-span-2">
            <textarea value={formData.feedbackNotes || formData.meetingNotes || ""} onChange={(event) => update("feedbackNotes", event.target.value)} className={`${fieldClass} min-h-24`} placeholder="Feedback / discussion notes" />
          </Field>
          <Field label="Estimated Budget (Optional)">
            <input type="number" min="0" value={formData.estimatedBudget || formData.value || ""} onChange={(event) => update("estimatedBudget", event.target.value)} className={fieldClass} placeholder="Estimated budget" />
          </Field>
        </div>
      </Section>

      <Section number="5" title="Lead Status">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {LEAD_STATUS_OPTIONS.map(([value, label]) => (
            <label key={value} className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm font-bold transition ${formData.leadStatusValue === value || (!formData.leadStatusValue && value === "contacted_interested") ? "border-[#e32028] bg-red-50 text-[#e32028]" : "border-gray-200 bg-white text-gray-700 hover:border-red-200"}`}>
              <input
                type="radio"
                name="leadStatusValue"
                value={value}
                checked={formData.leadStatusValue === value || (!formData.leadStatusValue && value === "contacted_interested")}
                onChange={(event) => update("leadStatusValue", event.target.value)}
                className="h-4 w-4 accent-[#e32028]"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </Section>

      <Section number="6" title="Meeting & Follow-up Details">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="1st Meeting Date">
            <input type="date" value={formData.nextMeetingDate || ""} onChange={(event) => update("nextMeetingDate", event.target.value)} className={fieldClass} />
          </Field>
          {formData.leadSource === "Referral" && (
            <Field label="Referral Contact File" className="sm:col-span-2">
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.txt,.pdf"
                onChange={(event) => update("referralFile", event.target.files?.[0] || null)}
                className={fieldClass}
              />
              {formData.referralFile && <p className="mt-1 text-xs text-green-600">✓ {formData.referralFile.name}</p>}
            </Field>
          )}
          <Field label="Follow-up Notes" className="sm:col-span-2">
            <textarea value={formData.followUpNotes || formData.lastFollowUpNote || ""} onChange={(event) => update("followUpNotes", event.target.value)} className={`${fieldClass} min-h-20`} placeholder="Follow-up notes" />
          </Field>
        </div>
      </Section>

      <Section number="7" title="Media Upload">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {photos.map((photo, index) => (
            <div key={`photo-${index}`} className="rounded-md border border-gray-200 bg-gray-50 p-3">
              <p className={labelClass}>Photo {index + 1} (Camera / Upload)</p>
              <input ref={(node) => { cameraRefs.current[index] = node; }} type="file" accept="image/*" capture="environment" className="hidden" onChange={(event) => readPhoto(event.target.files?.[0], (value) => updatePhoto(index, value))} />
              <input ref={(node) => { uploadRefs.current[index] = node; }} type="file" accept="image/*" className="hidden" onChange={(event) => readPhoto(event.target.files?.[0], (value) => updatePhoto(index, value))} />
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => cameraRefs.current[index]?.click()} className="rounded-md bg-gray-950 px-2 py-2 text-xs font-black text-white hover:bg-gray-800">Camera</button>
                <button type="button" onClick={() => uploadRefs.current[index]?.click()} className="rounded-md border border-gray-300 bg-white px-2 py-2 text-xs font-black text-gray-700 hover:bg-gray-100">Upload</button>
              </div>
              {photo ? <img src={photo} alt={`Lead photo ${index + 1}`} className="mt-3 h-20 w-20 rounded-md border border-gray-200 object-cover" /> : null}
            </div>
          ))}
          <button type="button" onClick={addPhoto} className="flex min-h-28 items-center justify-center rounded-md border border-dashed border-[#e32028] bg-white p-3 text-sm font-black text-[#e32028] hover:bg-red-50">
            + Add More Photos
          </button>
        </div>
      </Section>

      <Section number="8" title="System Information">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Created By">
            <input value={createdByName} readOnly disabled className={fieldClass} />
          </Field>
          {showAssign ? (
            <Field label="Assign To Employee">
              <select
                value={formData.assignedTo || ""}
                onChange={(event) => {
                  const employee = assignableEmployees.find((item) => item.id === event.target.value);
                  update("assignedTo", event.target.value);
                  update("assignedToName", employee?.name || "");
                }}
                className={selectClass}
              >
                <option value="">Unassigned</option>
                {assignableEmployees.map((employee) => (
                  <option key={employee.id} value={employee.id}>{employee.name}</option>
                ))}
              </select>
            </Field>
          ) : null}
        </div>
      </Section>

      <div className="sticky bottom-0 z-10 flex flex-col gap-2 border-t border-gray-200 bg-white/95 py-3 backdrop-blur sm:flex-row sm:justify-end">
        <button type="submit" disabled={saving || !String(formData.leadName || formData.clientName || formData.companyName || "").trim()} className="rounded-md bg-[#e32028] px-5 py-3 text-sm font-black text-white hover:bg-[#c80811] disabled:opacity-50">
          {saving ? "Submitting..." : submitLabel || (editingLead ? "Update Lead" : "Submit Lead")}
        </button>
        <button type="button" onClick={resetForm} disabled={saving} className="rounded-md border border-gray-300 bg-white px-5 py-3 text-sm font-black text-gray-700 hover:bg-gray-50 disabled:opacity-50">
          Reset Form
        </button>
        <button type="button" onClick={onClose} disabled={saving} className="rounded-md border border-gray-300 bg-white px-5 py-3 text-sm font-black text-gray-700 hover:bg-gray-50 disabled:opacity-50">
          Close / Cancel
        </button>
      </div>
    </form>
  );
}
