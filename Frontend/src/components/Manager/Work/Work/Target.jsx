import { useEffect, useMemo, useState } from "react";
import { showErrorToast, showSuccessToast } from "../../../Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";
const EXECUTIVES = ["Thangadurai", "Vignesh"];
const TARGET_TYPES = ["Visits", "Converted", "Follow-ups", "Proposal Sent"];

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function authHeaders(extra = {}) {
  let user = {};
  try {
    user = JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    user = {};
  }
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

function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function countTargetProgress(target, leads) {
  const employeeLeads = leads.filter((lead) => lead.assignedToName === target.executive);
  const scoped = employeeLeads.filter((lead) => {
    const date = String(lead.updatedAt || lead.createdAt || "").slice(0, 10);
    return date >= target.fromDate && date <= target.toDate;
  });
  if (target.targetType === "Converted") return scoped.filter((lead) => lead.status === "closed" || lead.workStatus === "completed").length;
  if (target.targetType === "Follow-ups") return scoped.filter((lead) => lead.lastFollowUpNote || lead.workStatus === "pending").length;
  if (target.targetType === "Proposal Sent") return scoped.filter((lead) => lead.status === "negotiation").length;
  return scoped.length;
}

export default function Target() {
  const [targets, setTargets] = useState([]);
  const [leads, setLeads] = useState([]);
  const [filterExecutive, setFilterExecutive] = useState("All Executives");
  const [editingTarget, setEditingTarget] = useState(null);
  const [form, setForm] = useState({
    executive: "Vignesh",
    targetType: "Visits",
    targetValue: "",
    fromDate: todayStr(),
    toDate: todayStr(),
    notes: "",
  });

  async function loadData() {
    try {
      const [targetData, leadData] = await Promise.all([
        readResponse(await fetch(`${API}/sales-work/targets`, { headers: authHeaders() })),
        readResponse(await fetch(`${API}/leads`, { headers: authHeaders() })),
      ]);
      setTargets(targetData.records || []);
      setLeads(leadData.leads || []);
    } catch (error) {
      showErrorToast(error.message);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const executives = useMemo(
    () => ["All Executives", ...new Set([...EXECUTIVES, ...targets.map((target) => target.executive)].filter(Boolean))],
    [targets],
  );

  const filteredTargets = useMemo(
    () => targets.filter((target) => filterExecutive === "All Executives" || target.executive === filterExecutive),
    [filterExecutive, targets],
  );

  async function saveTarget(event) {
    event.preventDefault();
    try {
      await readResponse(await fetch(editingTarget ? `${API}/sales-work/targets/${editingTarget._id}` : `${API}/sales-work/targets`, {
        method: editingTarget ? "PUT" : "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(form),
      }));
      showSuccessToast(editingTarget ? "Target updated successfully." : "Target assigned successfully.");
      setEditingTarget(null);
      setForm({
        executive: "Vignesh",
        targetType: "Visits",
        targetValue: "",
        fromDate: todayStr(),
        toDate: todayStr(),
        notes: "",
      });
      loadData();
    } catch (error) {
      showErrorToast(error.message);
    }
  }

  function startEditTarget(target) {
    setEditingTarget(target);
    setForm({
      executive: target.executive || "Vignesh",
      targetType: target.targetType || "Visits",
      targetValue: target.targetValue || "",
      fromDate: target.fromDate ? String(target.fromDate).slice(0, 10) : todayStr(),
      toDate: target.toDate ? String(target.toDate).slice(0, 10) : todayStr(),
      notes: target.notes || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEditTarget() {
    setEditingTarget(null);
    setForm({
      executive: "Vignesh",
      targetType: "Visits",
      targetValue: "",
      fromDate: todayStr(),
      toDate: todayStr(),
      notes: "",
    });
  }

  async function removeTarget(id) {
    if (!window.confirm("Delete this target?")) return;
    try {
      await readResponse(await fetch(`${API}/sales-work/targets/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      }));
      setTargets((current) => current.filter((target) => target._id !== id));
      showSuccessToast("Target deleted.");
    } catch (error) {
      showErrorToast(error.message);
    }
  }

  return (
    <div className="min-h-full bg-[#fbf7f7] px-4 py-6 md:px-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-950">Employee Targets</h1>
          <p className="mt-1 text-sm text-gray-600">Only Sales Manager can assign and update employee target count.</p>
        </div>

        <form onSubmit={saveTarget} className="border border-gray-200 bg-white p-5 shadow-sm md:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-gray-950">{editingTarget ? "Edit Target" : "Assign Target"}</h2>
            {editingTarget ? (
              <button type="button" onClick={cancelEditTarget} className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-bold text-gray-700">
                Cancel Edit
              </button>
            ) : null}
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <select value={form.executive} onChange={(event) => setForm({ ...form, executive: event.target.value })} className="h-11 rounded-md border border-gray-300 px-3 text-sm">
              {EXECUTIVES.map((executive) => <option key={executive}>{executive}</option>)}
            </select>
            <select value={form.targetType} onChange={(event) => setForm({ ...form, targetType: event.target.value })} className="h-11 rounded-md border border-gray-300 px-3 text-sm">
              {TARGET_TYPES.map((type) => <option key={type}>{type}</option>)}
            </select>
            <input type="number" min="1" value={form.targetValue} onChange={(event) => setForm({ ...form, targetValue: event.target.value })} required placeholder="Target Count" className="h-11 rounded-md border border-gray-300 px-3 text-sm" />
            <input type="date" value={form.fromDate} onChange={(event) => setForm({ ...form, fromDate: event.target.value })} className="h-11 rounded-md border border-gray-300 px-3 text-sm" />
            <input type="date" value={form.toDate} onChange={(event) => setForm({ ...form, toDate: event.target.value })} className="h-11 rounded-md border border-gray-300 px-3 text-sm" />
            <input value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Notes" className="h-11 rounded-md border border-gray-300 px-3 text-sm" />
          </div>
          <button type="submit" className="mt-4 rounded-md bg-blue-700 px-5 py-2.5 text-sm font-bold text-white">
            {editingTarget ? "Update Target" : "Assign Target"}
          </button>
        </form>

        <section className="border border-gray-200 bg-white p-5 shadow-sm md:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-gray-950">Assigned Targets</h2>
              <p className="mt-1 text-sm text-gray-600">{filteredTargets.length} targets found</p>
            </div>
            <select value={filterExecutive} onChange={(event) => setFilterExecutive(event.target.value)} className="h-11 rounded-md border border-gray-300 px-3 text-sm">
              {executives.map((executive) => <option key={executive}>{executive}</option>)}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-gray-950 text-white">
                <tr>
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3">Progress</th>
                  <th className="px-4 py-3">Notes</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredTargets.map((target) => {
                  const progress = countTargetProgress(target, leads);
                  const targetValue = Number(target.targetValue) || 0;
                  const percent = targetValue ? Math.min(100, Math.round((progress / targetValue) * 100)) : 0;
                  return (
                    <tr key={target._id}>
                      <td className="px-4 py-4 font-bold text-gray-950">{target.executive}</td>
                      <td className="px-4 py-4">{target.targetValue} {target.targetType}</td>
                      <td className="px-4 py-4">{formatDate(target.fromDate)} - {formatDate(target.toDate)}</td>
                      <td className="px-4 py-4">
                        <p className="mb-1 text-xs font-bold text-gray-600">{progress}/{target.targetValue} completed</p>
                        <div className="h-2 rounded-full bg-gray-100">
                          <div className="h-full rounded-full bg-blue-700" style={{ width: `${percent}%` }} />
                        </div>
                      </td>
                      <td className="px-4 py-4">{target.notes || "-"}</td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button type="button" onClick={() => startEditTarget(target)} className="rounded bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-700">
                            Edit
                          </button>
                          <button type="button" onClick={() => removeTarget(target._id)} className="rounded bg-red-100 px-3 py-1.5 text-xs font-bold text-red-700">
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredTargets.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-gray-500">No targets assigned.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
