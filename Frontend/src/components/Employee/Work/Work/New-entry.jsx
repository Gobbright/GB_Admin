import { useState } from "react";
import {
  BUSINESS_TYPES,
  LEAD_STATUSES,
  SOURCE_BY,
  addVisit,
  emptyVisitForm,
} from "../salesVisitStore";
import BottomDropdown from "../BottomDropdown";

function buildMapsLink(latitude, longitude) {
  if (!latitude || !longitude) return "";
  return `https://www.google.com/maps?q=${latitude},${longitude}`;
}

function buildMapEmbedUrl(form) {
  const query =
    form.locationLatitude && form.locationLongitude
      ? `${form.locationLatitude},${form.locationLongitude}`
      : form.locationDetails || form.areaLocality;

  return query ? `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed` : "";
}

async function getAreaFromCoordinates(latitude, longitude) {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
    );
    const data = await response.json();
    const address = data.address || {};

    return [
      address.neighbourhood || address.suburb || address.city_district || address.town || address.village,
      address.city || address.town || address.village || address.county,
      address.state,
    ]
      .filter(Boolean)
      .filter((value, index, values) => values.indexOf(value) === index)
      .join(", ");
  } catch {
    return "";
  }
}

export default function NewEntry() {
  const [form, setForm] = useState(emptyVisitForm);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");

  function set(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
    setSubmitted(false);
  }

  function captureLiveLocation() {
    setLocationMessage("");

    if (!navigator.geolocation) {
      setLocationMessage("Live location is not supported in this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const latitude = position.coords.latitude.toFixed(6);
        const longitude = position.coords.longitude.toFixed(6);
        const mapsLink = buildMapsLink(latitude, longitude);
        const areaLocality = await getAreaFromCoordinates(latitude, longitude);

        setForm((current) => ({
          ...current,
          locationLatitude: latitude,
          locationLongitude: longitude,
          locationDetails: mapsLink,
          areaLocality: areaLocality || current.areaLocality,
        }));
        setSubmitted(false);
        setLocationMessage(areaLocality ? "Live location and area added." : "Live location added. Please enter area manually.");
      },
      () => setLocationMessage("Unable to get live location. Please allow location permission."),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  function setLocationCoordinate(key, value) {
    setForm((current) => {
      const next = { ...current, [key]: value };
      const mapsLink = buildMapsLink(next.locationLatitude, next.locationLongitude);

      return {
        ...next,
        locationDetails: mapsLink || next.locationDetails,
      };
    });
    setSubmitted(false);
    setLocationMessage("");
  }

  function setBusinessType(value) {
    setForm((current) => ({
      ...current,
      businessType: value,
      businessTypeOther: value === "Other" ? current.businessTypeOther : "",
    }));
    setSubmitted(false);
  }

  function setSourceBy(value) {
    setForm((current) => ({
      ...current,
      sourceBy: value,
      sourceByOther: value === "Others" ? current.sourceByOther : "",
    }));
    setSubmitted(false);
  }

  function handlePhoto(file) {
    if (!file) {
      setPhotoPreview(null);
      set("photoPreview", "");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setPhotoPreview(reader.result);
      set("photoPreview", reader.result);
    };
    reader.readAsDataURL(file);
  }

  function reset() {
    setForm(emptyVisitForm());
    setPhotoPreview(null);
    setLocationMessage("");
  }

  function saveEntry() {
    addVisit(form);
    setSubmitted(true);
  }

  function handleSubmit(e) {
    e.preventDefault();
    saveEntry();
  }

  function handleSaveAndAddNew(e) {
    e.preventDefault();
    saveEntry();
    reset();
  }

  const labelCls = "text-[#7a3b3b] text-[11px] uppercase tracking-wider font-semibold mb-1.5 block";
  const inputCls = "w-full bg-[#f3ece6] border border-transparent rounded-xl px-3.5 py-2.5 text-[#3a2c2c] text-sm placeholder-[#a99a93] focus:outline-none focus:border-[#7a3b3b]/40 transition-colors";
  const mapEmbedUrl = buildMapEmbedUrl(form);

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-2 mb-5">
        <span className="text-[#6b46c1] text-xl font-bold leading-none">+</span>
        <h2 className="text-[#5c1f1f] font-bold text-lg">New Client Entry</h2>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm p-5 md:p-6 space-y-5">
        <div className="flex items-center gap-2">
          <span className="text-base">📋</span>
          <h3 className="text-[#5c1f1f] font-bold text-sm">Client &amp; Visit Information</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
          <div>
            <label className={labelCls}>Date</label>
            <input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Sales Executive</label>
            <input type="text" value={form.salesExecutive} disabled className={`${inputCls} text-[#a99a93] cursor-not-allowed`} />
          </div>

          <div>
            <label className={labelCls}>Client Name *</label>
            <input type="text" placeholder="Client / organization name" value={form.clientName}
              onChange={(e) => set("clientName", e.target.value)} required className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Contact Person *</label>
            <input type="text" placeholder="Decision maker name" value={form.contactPerson}
              onChange={(e) => set("contactPerson", e.target.value)} required className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>Contact Number *</label>
            <input type="tel" placeholder="Mobile number" value={form.contactNumber}
              onChange={(e) => set("contactNumber", e.target.value)} required className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Business Type</label>
            <BottomDropdown value={form.businessType} options={BUSINESS_TYPES} onChange={setBusinessType} className={inputCls} ariaLabel="Business type" />
          </div>
          {form.businessType === "Other" && (
            <div>
              <label className={labelCls}>Mention Business Type *</label>
              <input
                type="text"
                placeholder="Enter business type"
                value={form.businessTypeOther || ""}
                onChange={(e) => set("businessTypeOther", e.target.value)}
                required
                className={inputCls}
              />
            </div>
          )}

          <div>
            <label className={labelCls}>Business Name (Company)</label>
            <input type="text" placeholder="Company / shop name" value={form.businessName}
              onChange={(e) => set("businessName", e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Area / Locality *</label>
            <input type="text" placeholder="Area, locality" value={form.areaLocality}
              onChange={(e) => set("areaLocality", e.target.value)} required className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>Lead Status</label>
            <select value={form.leadStatus} onChange={(e) => set("leadStatus", e.target.value)} className={inputCls}>
              {LEAD_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Next Meeting Date</label>
            <input type="date" value={form.nextMeetingDate} onChange={(e) => set("nextMeetingDate", e.target.value)} className={inputCls} />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap mb-1.5">
            <label className={labelCls}>Client Exact Location</label>
            <button
              type="button"
              onClick={captureLiveLocation}
              className="bg-[#7a1f1f] hover:bg-[#651919] text-white text-xs font-semibold rounded-full px-3 py-1.5 transition-colors"
            >
              Use Live Location
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
            <div>
              <label className={labelCls}>Latitude</label>
              <input
                type="number"
                step="any"
                placeholder="e.g. 13.082680"
                value={form.locationLatitude}
                onChange={(e) => setLocationCoordinate("locationLatitude", e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Longitude</label>
              <input
                type="number"
                step="any"
                placeholder="e.g. 80.270721"
                value={form.locationLongitude}
                onChange={(e) => setLocationCoordinate("locationLongitude", e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Map Link / Location Notes</label>
            <input
              type="text"
              placeholder="Paste Google Maps link or add nearby landmark"
              value={form.locationDetails}
              onChange={(e) => set("locationDetails", e.target.value)}
              className={inputCls}
            />
          </div>

          {mapEmbedUrl ? (
            <div className="overflow-hidden rounded-xl border border-[#eee2db] bg-[#f3ece6]">
              <iframe
                title="Client exact location map"
                src={mapEmbedUrl}
                className="h-64 w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          ) : (
            <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-[#d8cfc8] bg-[#f3ece6] px-4 text-center text-sm text-[#a99a93]">
              Capture live location or enter coordinates to preview the client location on the map.
            </div>
          )}

          {form.locationLatitude && form.locationLongitude ? (
            <div className="rounded-xl bg-[#f3ece6] px-3.5 py-2.5 text-xs text-[#3a2c2c]">
              <p className="font-semibold">Exact place: {form.locationLatitude}, {form.locationLongitude}</p>
              <a href={buildMapsLink(form.locationLatitude, form.locationLongitude)} target="_blank" rel="noreferrer" className="text-[#7a1f1f] underline">Open in Google Maps</a>
            </div>
          ) : (
            <p className="text-[#a99a93] text-xs">Capture current location at the client's place or paste a map link above.</p>
          )}
          {locationMessage && <p className="text-[#7a3b3b] text-xs mt-1.5">{locationMessage}</p>}
        </div>

        <div>
          <label className={labelCls}>Requirement Details</label>
          <textarea rows={4} placeholder="What does the client need?" value={form.requirementDetails}
            onChange={(e) => set("requirementDetails", e.target.value)} className={`${inputCls} resize-y`} />
        </div>

        <div>
          <label className={labelCls}>Meeting Notes</label>
          <textarea rows={4} placeholder="Key discussion points, feedback, commitments..." value={form.meetingNotes}
            onChange={(e) => set("meetingNotes", e.target.value)} className={`${inputCls} resize-y`} />
        </div>

        <div>
          <label className={labelCls}>Source By</label>
          <select value={form.sourceBy} onChange={(e) => setSourceBy(e.target.value)} className={inputCls}>
            {SOURCE_BY.map((source) => <option key={source} value={source}>{source}</option>)}
          </select>
        </div>
        {form.sourceBy === "Others" && (
          <div>
            <label className={labelCls}>Mention Source *</label>
            <input
              type="text"
              placeholder="Enter source name"
              value={form.sourceByOther || ""}
              onChange={(e) => set("sourceByOther", e.target.value)}
              required
              className={inputCls}
            />
          </div>
        )}

        <div>
          <label className={`${labelCls} flex items-center gap-1.5`}>
            <span>📷</span> Client Visit Photo
          </label>
          <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-[#d8cfc8] rounded-xl py-10 cursor-pointer hover:border-[#7a3b3b]/40 transition-colors text-center">
            <input type="file" accept="image/*" capture="environment" className="hidden"
              onChange={(e) => handlePhoto(e.target.files?.[0])} />
            {photoPreview ? (
              <img src={photoPreview} alt="Client visit" className="max-h-40 rounded-lg object-cover" />
            ) : (
              <span className="text-[#a99a93] text-sm">📷 Tap to capture or upload photo from gallery</span>
            )}
          </label>
        </div>

        <hr className="border-[#eee2db]" />

        <div className="flex items-center gap-3 pt-1 flex-wrap">
          <button type="submit"
            className="flex items-center gap-2 bg-[#7a1f1f] hover:bg-[#651919] text-white text-sm font-semibold rounded-xl px-5 py-2.5 transition-colors">
            💾 Save Entry
          </button>
          <button type="button" onClick={handleSaveAndAddNew}
            className="flex items-center gap-2 bg-[#1f7a3a] hover:bg-[#19632f] text-white text-sm font-semibold rounded-xl px-5 py-2.5 transition-colors">
            <span className="font-bold">+</span> Save &amp; Add New
          </button>
          {submitted && <span className="text-green-700 text-xs font-medium">Entry saved.</span>}
        </div>
      </form>
    </div>
  );
}
