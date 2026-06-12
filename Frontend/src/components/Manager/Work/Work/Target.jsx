import { Fragment, useEffect, useMemo, useState } from "react";
import { showErrorToast, showSuccessToast } from "../../../Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";
const DEFAULT_EXECUTIVES = [
  { id: "GB2026001", name: "Thanga Durai" },
  { id: "GB2026002", name: "Vignesh" },
];

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

function monthRange(month) {
  const [year, monthNumber] = String(month || currentMonth()).split("-").map(Number);
  const fromDate = new Date(Date.UTC(year, monthNumber - 1, 1)).toISOString().slice(0, 10);
  const toDate = new Date(Date.UTC(year, monthNumber, 0)).toISOString().slice(0, 10);
  return { fromDate, toDate };
}

function currentMonthTarget(employee) {
  const range = monthRange(currentMonth());
  return {
    _id: `current-month-${employee.id}`,
    assigneeId: employee.id,
    employeeId: employee.id,
    employeeName: employee.name,
    executive: employee.name,
    month: currentMonth(),
    ...range,
    notes: "Current month completed work",
    fallback: true,
  };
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
  const from = String(target.fromDate || "0000-00-00").slice(0, 10);
  const to = String(target.toDate || "9999-99-99").slice(0, 10);
  const employeeId = target.assigneeId || target.employeeId || "";
  const employeeName = target.executive || target.employeeName || "";
  const employeeLeads = leads.filter((lead) => (
    (employeeId && lead.assignedTo === employeeId)
    || (!employeeId && lead.assignedToName === employeeName)
  ));
  const scoped = employeeLeads.filter((lead) => {
    const date = String(lead.completedAt || lead.updatedAt || lead.createdAt || "").slice(0, 10);
    return date >= from && date <= to;
  });
  return scoped.filter((lead) => lead.workStatus === "completed").length;
}

function targetCompletedLeads(target, leads) {
  const from = String(target.fromDate || "0000-00-00").slice(0, 10);
  const to = String(target.toDate || "9999-99-99").slice(0, 10);
  const employeeId = target.assigneeId || target.employeeId || "";
  const employeeName = target.executive || target.employeeName || "";
  return leads.filter((lead) => {
    const date = String(lead.completedAt || lead.updatedAt || lead.createdAt || "").slice(0, 10);
    const isEmployee = (employeeId && lead.assignedTo === employeeId)
      || (!employeeId && lead.assignedToName === employeeName);
    return isEmployee && lead.workStatus === "completed" && date >= from && date <= to;
  });
}

function getLast3Months() {
  const months = [];
  const now = new Date();
  for (let i = 2; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(date.toISOString().slice(0, 7));
  }
  return months;
}

function getEmployeeMonthlyStats(employeeId, employeeName, months, targets, leads) {
  return months.map((month) => {
    const range = monthRange(month);
    const target = targets.find(t =>
      (t.assigneeId === employeeId || t.employeeId === employeeId) && t.month === month
    );
    const completedLeads = leads.filter((lead) => {
      const date = String(lead.completedAt || lead.updatedAt || lead.createdAt || "").slice(0, 10);
      const isEmployee = lead.assignedTo === employeeId || lead.assignedToName === employeeName;
      return isEmployee && lead.workStatus === "completed" && date >= range.fromDate && date <= range.toDate;
    });
    return {
      month,
      target: target?.targetValue || 0,
      completed: completedLeads.length,
      leads: completedLeads,
    };
  });
}

export default function Target() {
  const [targets, setTargets] = useState([]);
  const [leads, setLeads] = useState([]);
  const [filterExecutive, setFilterExecutive] = useState("All Executives");
  const [viewMode, setViewMode] = useState("monthly"); // "monthly" or "last3months"
  const [editingTarget, setEditingTarget] = useState(null);
  const [savingTarget, setSavingTarget] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);
  const [salesEmployees, setSalesEmployees] = useState(DEFAULT_EXECUTIVES);
  const [form, setForm] = useState({
    assigneeId: "GB2026002",
    targetType: "Converted",
    targetValue: "",
    month: currentMonth(),
    fromDate: monthRange(currentMonth()).fromDate,
    toDate: monthRange(currentMonth()).toDate,
    notes: "",
  });

  function updateMonth(month) {
    const range = monthRange(month);
    setForm((current) => {
      const completedCount = countTargetProgress({ ...current, month, ...range }, leads);
      return { ...current, month, ...range, targetValue: completedCount.toString() };
    });
  }

  function handleEmployeeChange(employeeId) {
    const completedCount = countTargetProgress({ ...form, assigneeId: employeeId }, leads);
    setForm((current) => ({ ...current, assigneeId: employeeId, targetValue: completedCount.toString() }));
  }

  async function loadData() {
    try {
      const [targetData, leadData, employeeData] = await Promise.all([
        readResponse(await fetch(`${API}/sales-work/targets`, { headers: authHeaders() })),
        readResponse(await fetch(`${API}/leads`, { headers: authHeaders() })),
        readResponse(await fetch(`${API}/leads/assignees/list`, { headers: authHeaders() })),
      ]);
      setTargets(targetData.records || []);
      setLeads(leadData.leads || []);
      if (employeeData.employees?.length) {
        setSalesEmployees(employeeData.employees);
        setForm((current) => ({
          ...current,
          assigneeId: employeeData.employees.some((employee) => employee.id === current.assigneeId)
            ? current.assigneeId
            : employeeData.employees[0].id,
        }));
      }
    } catch (error) {
      showErrorToast(error.message);
    }
  }

  async function exportToExcel() {
    try {
      setExporting(true);
      const response = await fetch(`${API}/sales-targets/export`, { headers: authHeaders() });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Export failed with status ${response.status}`);
      }
      const blob = await response.blob();
      if (blob.size === 0) throw new Error("Generated file is empty");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `targets-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showSuccessToast("Targets exported to Excel successfully.");
      setExportDropdownOpen(false);
    } catch (error) {
      showErrorToast(error.message || "Excel export failed");
    } finally {
      setExporting(false);
    }
  }

  async function exportToPDF() {
    try {
      setExporting(true);
      const response = await fetch(`${API}/sales-targets/export-pdf`, { headers: authHeaders() });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Export failed with status ${response.status}`);
      }
      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/pdf")) {
        throw new Error("Invalid response format - expected PDF file");
      }
      const blob = await response.blob();
      if (blob.size === 0) throw new Error("Generated PDF is empty");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `targets-report-${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showSuccessToast("Targets exported to PDF successfully.");
      setExportDropdownOpen(false);
    } catch (error) {
      showErrorToast(error.message || "PDF export failed");
    } finally {
      setExporting(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const executives = useMemo(
    () => ["All Executives", ...new Set([
      ...salesEmployees.map((employee) => employee.name),
      ...targets.map((target) => target.executive || target.employeeName),
    ].filter(Boolean))],
    [salesEmployees, targets],
  );

  const filteredTargets = useMemo(
    () => targets.filter((target) => filterExecutive === "All Executives" || target.executive === filterExecutive),
    [filterExecutive, targets],
  );
  const displayTargets = useMemo(() => {
    const rows = [...filteredTargets];
    salesEmployees.forEach((employee) => {
      const hasMonthTarget = rows.some((target) => (
        String(target.assigneeId || target.employeeId || "").toUpperCase() === employee.id
        && String(target.month || "") === currentMonth()
      ));
      if (!hasMonthTarget && (filterExecutive === "All Executives" || filterExecutive === employee.name)) {
        rows.push(currentMonthTarget(employee));
      }
    });
    return rows;
  }, [filterExecutive, filteredTargets, salesEmployees]);

  async function saveTarget(event) {
    event.preventDefault();
    if (savingTarget) return;
    try {
      setSavingTarget(true);
      const data = await readResponse(await fetch(editingTarget ? `${API}/sales-work/targets/${editingTarget._id}` : `${API}/sales-work/targets`, {
        method: editingTarget ? "PUT" : "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(form),
      }));
      if (data.record) {
        setTargets((current) => {
          const exists = current.some((target) => target._id === data.record._id);
          return exists
            ? current.map((target) => target._id === data.record._id ? data.record : target)
            : [data.record, ...current];
        });
      }
      showSuccessToast(editingTarget ? "Target updated successfully." : "Target assigned successfully.");
      setEditingTarget(null);
      setForm({
        assigneeId: salesEmployees[0]?.id || "GB2026002",
        targetType: "Converted",
        targetValue: "",
        month: currentMonth(),
        fromDate: monthRange(currentMonth()).fromDate,
        toDate: monthRange(currentMonth()).toDate,
        notes: "",
      });
      loadData();
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setSavingTarget(false);
    }
  }

  function startEditTarget(target) {
    setEditingTarget(target);
    setForm({
      assigneeId: target.assigneeId || target.employeeId || salesEmployees[0]?.id || "GB2026002",
      targetType: "Converted",
      targetValue: target.targetValue || "",
      month: target.month || currentMonth(),
      fromDate: target.fromDate ? String(target.fromDate).slice(0, 10) : todayStr(),
      toDate: target.toDate ? String(target.toDate).slice(0, 10) : todayStr(),
      notes: target.notes || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEditTarget() {
    setEditingTarget(null);
    setForm({
      assigneeId: salesEmployees[0]?.id || "GB2026002",
      targetType: "Converted",
      targetValue: "",
      month: currentMonth(),
      fromDate: monthRange(currentMonth()).fromDate,
      toDate: monthRange(currentMonth()).toDate,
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
    <div className="min-h-full bg-[#f7f7f7] px-4 py-6 text-[#171717] md:px-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Sales Work</p>
          <h1 className="mt-1 text-2xl font-black text-[#171717]">Employee Targets</h1>
          <p className="mt-1 text-sm font-semibold text-[#666]">Sales Manager can assign target counts directly to each employee.</p>
        </div>

        <form onSubmit={saveTarget} className="rounded-2xl border border-[#eeeeee] bg-white p-5 shadow-sm md:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-black text-[#171717]">{editingTarget ? "Edit Target" : "Assign Target"}</h2>
            {editingTarget ? (
              <button type="button" onClick={cancelEditTarget} disabled={savingTarget} className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-bold text-gray-700 disabled:opacity-50">
                Cancel Edit
              </button>
            ) : null}
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className="text-xs font-black uppercase text-[#666]">
              Employee Name
              <select value={form.assigneeId} onChange={(event) => handleEmployeeChange(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-[#dddddd] px-3 text-sm font-semibold outline-none focus:border-[#e32028]">
              {salesEmployees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
              </select>
            </label>
            <label className="text-xs font-black uppercase text-[#666]">
              Target Count
              <input type="number" min="1" value={form.targetValue} onChange={(event) => setForm({ ...form, targetValue: event.target.value })} required placeholder="Target Count (Auto-filled)" className="mt-2 h-11 w-full rounded-xl border border-[#dddddd] px-3 text-sm font-semibold outline-none focus:border-[#e32028]" />
              <p className="mt-1 text-xs text-[#666]">Auto-filled based on completed leads</p>
            </label>
            <label className="text-xs font-black uppercase text-[#666]">
              Month
              <input type="month" value={form.month} onChange={(event) => updateMonth(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-[#dddddd] px-3 text-sm font-semibold outline-none focus:border-[#e32028]" />
            </label>
            <label className="text-xs font-black uppercase text-[#666]">
              Notes
              <input value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Notes" className="mt-2 h-11 w-full rounded-xl border border-[#dddddd] px-3 text-sm font-semibold outline-none focus:border-[#e32028]" />
            </label>
          </div>
          <button type="submit" disabled={savingTarget || !form.targetValue} className="mt-4 rounded-xl bg-[#e32028] px-5 py-2.5 text-sm font-black text-white hover:bg-[#c9151d] disabled:opacity-50">
            {savingTarget ? "Submitting..." : editingTarget ? "Update Target" : "Assign Target"}
          </button>
        </form>

        <section className="rounded-2xl border border-[#eeeeee] bg-white p-5 shadow-sm md:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-black text-[#171717]">Assigned Targets</h2>
              <p className="mt-1 text-sm font-semibold text-[#666]">{viewMode === "monthly" ? `${displayTargets.length} target views found` : `${salesEmployees.length} employees - Last 3 months`}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="flex gap-2 rounded-xl border border-[#dddddd] p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("monthly")}
                  className={`rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
                    viewMode === "monthly"
                      ? "bg-[#e32028] text-white"
                      : "text-[#666] hover:text-[#171717]"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("last3months")}
                  className={`rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
                    viewMode === "last3months"
                      ? "bg-[#e32028] text-white"
                      : "text-[#666] hover:text-[#171717]"
                  }`}
                >
                  Last 3 Months
                </button>
              </div>
              <select value={filterExecutive} onChange={(event) => setFilterExecutive(event.target.value)} className="h-11 rounded-xl border border-[#dddddd] px-3 text-sm font-semibold">
                {executives.map((executive) => <option key={executive}>{executive}</option>)}
              </select>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setExportDropdownOpen(!exportDropdownOpen)}
                  disabled={exporting || displayTargets.length === 0}
                  className="h-11 rounded-xl bg-[#19864a] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#12693a] disabled:opacity-50 flex items-center gap-2 whitespace-nowrap"
                >
                  {exporting ? "Exporting..." : "📊 Export"}
                  <span className="text-xs">▼</span>
                </button>
                {exportDropdownOpen && !exporting && displayTargets.length > 0 && (
                  <div className="absolute right-0 mt-1 w-48 rounded-md border border-[#ddd] bg-white shadow-lg z-10">
                    <button
                      type="button"
                      onClick={exportToExcel}
                      className="w-full px-4 py-3 text-left text-sm font-bold text-[#171717] hover:bg-[#f2f2f2] border-b border-[#eee] flex items-center gap-2"
                    >
                      📑 Export to Excel
                    </button>
                    <button
                      type="button"
                      onClick={exportToPDF}
                      className="w-full px-4 py-3 text-left text-sm font-bold text-[#171717] hover:bg-[#f2f2f2] flex items-center gap-2"
                    >
                      📄 Export to PDF
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {viewMode === "monthly" ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead className="bg-[#171717] text-white">
                  <tr>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Month</th>
                    <th className="px-4 py-3">Completed Work</th>
                    <th className="px-4 py-3">Notes</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {displayTargets.map((target) => {
                    const completed = targetCompletedLeads(target, leads);
                    const achieved = completed.length;
                    const targetValue = Number(target.targetValue || target.targetAmount || 0);
                    const percentage = targetValue > 0 ? Math.round((achieved / targetValue) * 100) : 0;
                    return (
                      <Fragment key={target._id}>
                        <tr>
                          <td className="px-4 py-4 font-bold text-gray-950">{target.executive || target.employeeName}</td>
                          <td className="px-4 py-4">{target.month || `${formatDate(target.fromDate)} - ${formatDate(target.toDate)}`}</td>
                          <td className="min-w-48 px-4 py-4">
                            <div className="flex items-center justify-between gap-2 text-xs font-bold">
                              <span className="text-emerald-700">{achieved} / {targetValue || "-"}</span>
                              <span className="text-gray-600">{percentage}%</span>
                            </div>
                            <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-200">
                              <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${Math.min(100, percentage)}%` }} />
                            </div>
                          </td>
                          <td className="px-4 py-4">{target.notes || "-"}</td>
                          <td className="px-4 py-4">
                            {target.fallback ? (
                              <span className="rounded bg-gray-100 px-3 py-1.5 text-xs font-bold text-gray-600">Auto View</span>
                            ) : (
                              <div className="flex flex-wrap gap-2">
                                <button type="button" onClick={() => startEditTarget(target)} className="rounded bg-red-50 px-3 py-1.5 text-xs font-bold text-[#e32028]">
                                  Edit
                                </button>
                                <button type="button" onClick={() => removeTarget(target._id)} className="rounded bg-red-100 px-3 py-1.5 text-xs font-bold text-red-700">
                                  Delete
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                        <tr>
                          <td colSpan={5} className="bg-gray-50 px-4 py-4">
                            <p className="mb-3 text-xs font-black uppercase tracking-wide text-gray-600">Completed Work Auto Fill</p>
                            {completed.length === 0 ? (
                              <p className="rounded border border-gray-200 bg-white p-4 text-sm font-semibold text-gray-500">No completed work for this target month.</p>
                            ) : (
                              <div className="overflow-x-auto rounded border border-gray-200 bg-white">
                                <table className="w-full min-w-[760px] text-left text-xs">
                                  <thead className="bg-gray-950 text-white">
                                    <tr>
                                      <th className="px-3 py-2">Client</th>
                                      <th className="px-3 py-2">Contact</th>
                                      <th className="px-3 py-2">Requirement</th>
                                      <th className="px-3 py-2">Completed Date</th>
                                      <th className="px-3 py-2">Note</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-gray-100">
                                    {completed.map((lead) => (
                                      <tr key={lead._id}>
                                        <td className="px-3 py-2">
                                          <p className="font-bold text-gray-950">{lead.leadName || "-"}</p>
                                          <p className="text-[11px] text-gray-500">{lead.companyName || lead.city || "-"}</p>
                                        </td>
                                        <td className="px-3 py-2">{lead.phone || lead.contactNumber2 || "-"}</td>
                                        <td className="max-w-xs truncate px-3 py-2">{lead.requirementDetails || "-"}</td>
                                        <td className="px-3 py-2">{formatDate(lead.completedAt || lead.updatedAt)}</td>
                                        <td className="max-w-xs truncate px-3 py-2">{lead.lastFollowUpNote || lead.meetingNotes || "-"}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </td>
                        </tr>
                      </Fragment>
                    );
                  })}
                  {displayTargets.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-gray-500">No targets assigned.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="space-y-6">
              {salesEmployees.map((employee) => {
                const months = getLast3Months();
                const stats = getEmployeeMonthlyStats(employee.id, employee.name, months, targets, leads);
                return (
                  <div key={employee.id} className="rounded-lg border border-gray-200 bg-white overflow-hidden">
                    <div className="bg-gradient-to-r from-[#171717] to-[#333] px-4 py-3">
                      <h3 className="font-bold text-white">{employee.name}</h3>
                      <p className="text-xs text-gray-300">Last 3 months performance</p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-100">
                          <tr>
                            <th className="px-4 py-3 text-left font-bold text-gray-700">Month</th>
                            <th className="px-4 py-3 text-center font-bold text-gray-700">Target</th>
                            <th className="px-4 py-3 text-center font-bold text-gray-700">Completed</th>
                            <th className="px-4 py-3 text-center font-bold text-gray-700">Achievement %</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {stats.map((stat) => {
                            const percentage = stat.target > 0 ? Math.round((stat.completed / stat.target) * 100) : 0;
                            const statusColor = percentage >= 100 ? "text-green-700" : percentage >= 75 ? "text-yellow-700" : "text-red-700";
                            return (
                              <tr key={stat.month} className="hover:bg-gray-50">
                                <td className="px-4 py-3 font-semibold text-gray-900">{new Date(`${stat.month}-01`).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</td>
                                <td className="px-4 py-3 text-center"><span className="rounded bg-blue-100 px-2 py-1 font-bold text-blue-700">{stat.target}</span></td>
                                <td className="px-4 py-3 text-center"><span className="rounded bg-emerald-100 px-2 py-1 font-bold text-emerald-700">{stat.completed}</span></td>
                                <td className={`px-4 py-3 text-center font-bold ${statusColor}`}>{percentage}%</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
