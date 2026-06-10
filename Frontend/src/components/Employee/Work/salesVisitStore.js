const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";
const VISITS_KEY = "gb_employee_sales_visits";
const NOTIFICATIONS_KEY = "gb_employee_sales_notifications";
const TARGETS_KEY = "gb_employee_sales_targets";

export const SALES_EXECUTIVES = ["Thangadurai", "Vignesh"];
export const BUSINESS_TYPES = ["Retail", "Distributor", "Dealer", "Corporate", "Service", "Other"];
export const LEAD_STATUSES = ["New Lead", "Follow-up", "Interested", "Proposal Sent", "Converted", "Closed Won", "Not Interested"];
export const SOURCE_BY = ["Self", "Referral", "Google", "Social Media", "Existing Client", "Others"];
export const STATUS_STYLES = {
  "New Lead": "bg-blue-50 text-blue-700",
  "Follow-up": "bg-amber-50 text-amber-700",
  Interested: "bg-violet-50 text-violet-700",
  "Proposal Sent": "bg-indigo-50 text-indigo-700",
  Converted: "bg-emerald-50 text-emerald-700",
  "Closed Won": "bg-emerald-50 text-emerald-700",
  "Not Interested": "bg-rose-50 text-rose-700",
};

let visitsCache = readStoredList(VISITS_KEY);
let notificationsCache = readStoredList(NOTIFICATIONS_KEY);
let targetsCache = readStoredList(TARGETS_KEY);
const loaded = { visits: false, notifications: false, targets: false };
const loading = { visits: false, notifications: false, targets: false };

function authHeaders(json = false) {
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

function activeEmployee() {
  try {
    return JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    return {};
  }
}

export function canonicalExecutive(value = "") {
  const text = String(value).toLowerCase();
  if (text.includes("gb2026001") || text.includes("thanga")) return "Thangadurai";
  if (text.includes("gb2026002") || text.includes("vignesh")) return "Vignesh";
  if (text.includes("sales001") || text.includes("sridhar")) return "Sridhar";
  return "";
}

export const CURRENT_EXECUTIVE = canonicalExecutive(`${activeEmployee().employeeId || activeEmployee().userId || ""} ${activeEmployee().name || ""}`) || "Employee";

function readStoredList(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(parsed) ? parsed.map(normalizeRecord) : [];
  } catch {
    return [];
  }
}

function storeList(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function normalizeRecord(record = {}) {
  return {
    ...record,
    id: record.id || record._id || crypto.randomUUID(),
  };
}

function sortByDate(records) {
  return [...records].sort((a, b) => String(b.date || b.createdAt || "").localeCompare(String(a.date || a.createdAt || "")));
}

function emit(eventName) {
  window.dispatchEvent(new Event(eventName));
}

async function request(path, options = {}) {
  const response = await fetch(`${API}/sales-work${path}`, {
    ...options,
    headers: {
      ...authHeaders(Boolean(options.body)),
      ...(options.headers || {}),
    },
  });
  const data = await response.json();
  if (!data.success) throw new Error(data.message || "Sales work request failed.");
  return data;
}

async function loadVisits(force = false) {
  if (loading.visits || (loaded.visits && !force)) return;
  loading.visits = true;
  try {
    const data = await request("/visits");
    visitsCache = sortByDate((data.records || []).map(normalizeRecord));
    storeList(VISITS_KEY, visitsCache);
    loaded.visits = true;
    emit("sales-visits-updated");
  } catch (error) {
    console.error(error.message);
  } finally {
    loading.visits = false;
  }
}

async function loadNotifications(force = false) {
  if (loading.notifications || (loaded.notifications && !force)) return;
  loading.notifications = true;
  try {
    const data = await request("/notifications");
    notificationsCache = sortByDate((data.records || []).map(normalizeRecord));
    storeList(NOTIFICATIONS_KEY, notificationsCache);
    loaded.notifications = true;
    emit("sales-notifications-updated");
  } catch (error) {
    console.error(error.message);
  } finally {
    loading.notifications = false;
  }
}

async function loadTargets(force = false) {
  if (loading.targets || (loaded.targets && !force)) return;
  loading.targets = true;
  try {
    const data = await request("/targets");
    targetsCache = sortByDate((data.records || []).map(normalizeRecord));
    storeList(TARGETS_KEY, targetsCache);
    loaded.targets = true;
    emit("sales-targets-updated");
  } catch (error) {
    console.error(error.message);
  } finally {
    loading.targets = false;
  }
}

function refreshVisits() {
  loaded.visits = false;
  loadVisits(true);
}

function refreshNotifications() {
  loaded.notifications = false;
  loadNotifications(true);
}

function refreshTargets() {
  loaded.targets = false;
  loadTargets(true);
}

export function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export function formatDisplayDate(value) {
  if (!value) return "-";
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDisplayDateTime(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export function emptyVisitForm() {
  return {
    id: "",
    date: todayStr(),
    salesExecutive: SALES_EXECUTIVES.includes(CURRENT_EXECUTIVE) ? CURRENT_EXECUTIVE : "Vignesh",
    clientName: "",
    contactPerson: "",
    contactNumber: "",
    email: "",
    address: "",
    city: "",
    googleMapUrl: "",
    businessType: BUSINESS_TYPES[0],
    businessTypeOther: "",
    businessName: "",
    areaLocality: "",
    locationLatitude: "",
    locationLongitude: "",
    locationDetails: "",
    leadStatus: LEAD_STATUSES[0],
    nextMeetingDate: "",
    requirementDetails: "",
    meetingNotes: "",
    sourceBy: SOURCE_BY[0],
    sourceByOther: "",
    photoPreview: "",
  };
}

export function getExecutiveVisits(executive = CURRENT_EXECUTIVE) {
  loadVisits();
  const normalized = canonicalExecutive(executive) || executive;
  return sortByDate(visitsCache.filter((visit) => !normalized || visit.salesExecutive === normalized));
}

export function getVisits() {
  loadVisits();
  return sortByDate(visitsCache);
}

export function addVisit(visit) {
  const now = new Date().toISOString();
  const next = normalizeRecord({
    ...emptyVisitForm(),
    ...visit,
    salesExecutive: canonicalExecutive(visit.salesExecutive) || visit.salesExecutive || CURRENT_EXECUTIVE,
    createdAt: visit.createdAt || now,
    updatedAt: now,
  });
  visitsCache = sortByDate([next, ...visitsCache]);
  storeList(VISITS_KEY, visitsCache);
  emit("sales-visits-updated");
  request("/visits", { method: "POST", body: JSON.stringify(next) })
    .then(() => refreshVisits())
    .catch((error) => console.error(error.message));
  return next;
}

export function updateVisit(id, updates) {
  const nextUpdates = {
    ...updates,
    salesExecutive: canonicalExecutive(updates.salesExecutive) || updates.salesExecutive,
    updatedAt: new Date().toISOString(),
  };
  visitsCache = sortByDate(visitsCache.map((visit) => (visit.id === id ? { ...visit, ...nextUpdates } : visit)));
  storeList(VISITS_KEY, visitsCache);
  emit("sales-visits-updated");
  request(`/visits/${id}`, { method: "PUT", body: JSON.stringify(nextUpdates) })
    .then(() => refreshVisits())
    .catch((error) => console.error(error.message));
}

export function deleteVisit(id) {
  visitsCache = visitsCache.filter((visit) => visit.id !== id);
  storeList(VISITS_KEY, visitsCache);
  emit("sales-visits-updated");
  request(`/visits/${id}`, { method: "DELETE" })
    .then(() => refreshVisits())
    .catch((error) => console.error(error.message));
}

export function getVisitMapLink(visit) {
  if (visit.locationLatitude && visit.locationLongitude) return `https://www.google.com/maps?q=${visit.locationLatitude},${visit.locationLongitude}`;
  return visit.locationDetails || "";
}

export function exportVisitsCsv(records, filename = "employee_visits.csv") {
  const headers = ["Date", "Executive", "Client", "Contact", "Phone", "Area", "Status", "Next Meeting", "Notes"];
  const rows = records.map((visit) => [
    visit.date,
    visit.salesExecutive,
    visit.clientName,
    visit.contactPerson,
    visit.contactNumber,
    visit.areaLocality,
    visit.leadStatus,
    visit.nextMeetingDate,
    visit.meetingNotes,
  ]);
  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => `"${String(cell || "").replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function getExecutiveNotifications(executive = CURRENT_EXECUTIVE) {
  loadNotifications();
  const normalized = canonicalExecutive(executive) || executive;
  return notificationsCache.filter((notification) => !normalized || notification.executive === normalized);
}

export function addNotification(notification) {
  const next = normalizeRecord({
    read: false,
    createdAt: new Date().toISOString(),
    ...notification,
    executive: canonicalExecutive(notification.executive) || notification.executive,
  });
  notificationsCache = sortByDate([next, ...notificationsCache]);
  storeList(NOTIFICATIONS_KEY, notificationsCache);
  emit("sales-notifications-updated");
  request("/notifications", { method: "POST", body: JSON.stringify(next) })
    .then(() => refreshNotifications())
    .catch((error) => console.error(error.message));
  return next;
}

export function markNotificationRead(id) {
  notificationsCache = notificationsCache.map((notification) => (notification.id === id ? { ...notification, read: true } : notification));
  storeList(NOTIFICATIONS_KEY, notificationsCache);
  emit("sales-notifications-updated");
  request(`/notifications/${id}/read`, { method: "PUT", body: JSON.stringify({ read: true }) })
    .then(() => refreshNotifications())
    .catch((error) => console.error(error.message));
}

export function getExecutiveTargets(executive = CURRENT_EXECUTIVE) {
  loadTargets();
  const normalized = canonicalExecutive(executive) || executive;
  return targetsCache.filter((target) => !normalized || target.executive === normalized);
}

export function getTargets() {
  loadTargets();
  return targetsCache;
}

export function addTarget(target) {
  const next = normalizeRecord({
    createdAt: new Date().toISOString(),
    ...target,
    executive: canonicalExecutive(target.executive) || target.executive,
  });
  targetsCache = sortByDate([next, ...targetsCache]);
  storeList(TARGETS_KEY, targetsCache);
  emit("sales-targets-updated");
  request("/targets", { method: "POST", body: JSON.stringify(next) })
    .then(() => refreshTargets())
    .catch((error) => console.error(error.message));
  return next;
}

export function deleteTarget(id) {
  targetsCache = targetsCache.filter((target) => target.id !== id);
  storeList(TARGETS_KEY, targetsCache);
  emit("sales-targets-updated");
  request(`/targets/${id}`, { method: "DELETE" })
    .then(() => refreshTargets())
    .catch((error) => console.error(error.message));
}
