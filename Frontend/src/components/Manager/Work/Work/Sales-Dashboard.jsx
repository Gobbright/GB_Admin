import { useEffect, useMemo, useState } from "react";
import {
  LEAD_STATUS_LABELS,
  WORK_STATUS_LABELS,
  exportLeadsCsv,
  fetchLeads,
  formatDate,
  normalizeWorkStatus,
  statusClass,
} from "../salesLeadApi";
import { showErrorToast } from "../../../Shared/UI/Toast";

export default function SalesDashboard() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchLeads()
      .then((records) => active && setLeads(records))
      .catch((error) => showErrorToast(error.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const summary = useMemo(() => {
    const ready = leads.filter((lead) => normalizeWorkStatus(lead) === "ready");
    const assigned = leads.filter((lead) => lead.assignedTo);
    const inProcess = leads.filter((lead) => normalizeWorkStatus(lead) === "in_process");
    const completed = leads.filter((lead) => normalizeWorkStatus(lead) === "completed" || lead.status === "closed");
    const pending = leads.filter((lead) => normalizeWorkStatus(lead) === "pending");
    return [
      { label: "Overall Leads", value: leads.length },
      { label: "New Lead Create/Add", value: leads.filter((lead) => lead.status === "new").length },
      { label: "Ready To Assign", value: ready.length },
      { label: "Assigned Works", value: assigned.length },
      { label: "In Process", value: inProcess.length },
      { label: "Completed", value: completed.length },
      { label: "Pending", value: pending.length },
    ];
  }, [leads]);

  const employeeRows = useMemo(() => {
    const grouped = leads.reduce((acc, lead) => {
      const name = lead.assignedToName || "Unassigned";
      acc[name] ||= [];
      acc[name].push(lead);
      return acc;
    }, {});
    return Object.entries(grouped).map(([name, records]) => ({
      name,
      total: records.length,
      inProcess: records.filter((lead) => normalizeWorkStatus(lead) === "in_process").length,
      pending: records.filter((lead) => normalizeWorkStatus(lead) === "pending").length,
      completed: records.filter((lead) => normalizeWorkStatus(lead) === "completed" || lead.status === "closed").length,
    }));
  }, [leads]);

  const recentLeads = useMemo(
    () => [...leads].sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt)).slice(0, 8),
    [leads],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-950">Sales Manager Dashboard</h1>
          <p className="mt-1 text-sm text-gray-600">Overview of all uploaded leads, assignments, follow-up progress and completion.</p>
        </div>
        <button
          type="button"
          onClick={() => exportLeadsCsv(leads, "overall-sales-leads.csv")}
          disabled={!leads.length}
          className="rounded-md bg-blue-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
        >
          Export Overall Report
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-7">
        {summary.map((item) => (
          <section key={item.label} className="border border-gray-200 bg-white p-4 shadow-sm">
            <p className="text-2xl font-black text-gray-950">{loading ? "-" : item.value}</p>
            <p className="mt-1 text-xs font-bold uppercase text-gray-500">{item.label}</p>
          </section>
        ))}
      </div>

      <section className="overflow-hidden border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-4 py-3">
          <h2 className="font-bold text-gray-950">Employee Work Overview</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-gray-950 text-white">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Assigned</th>
                <th className="px-4 py-3">Start/In Process</th>
                <th className="px-4 py-3">Pending</th>
                <th className="px-4 py-3">Completed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {employeeRows.map((row) => (
                <tr key={row.name}>
                  <td className="px-4 py-3 font-bold text-gray-950">{row.name}</td>
                  <td className="px-4 py-3">{row.total}</td>
                  <td className="px-4 py-3">{row.inProcess}</td>
                  <td className="px-4 py-3">{row.pending}</td>
                  <td className="px-4 py-3">{row.completed}</td>
                </tr>
              ))}
              {!employeeRows.length && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">No lead data yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-4 py-3">
          <h2 className="font-bold text-gray-950">Recent Lead Movement</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[940px] text-left text-sm">
            <thead className="bg-gray-100 text-gray-700">
              <tr>
                <th className="px-4 py-3">Lead</th>
                <th className="px-4 py-3">Assigned To</th>
                <th className="px-4 py-3">Lead Status</th>
                <th className="px-4 py-3">Work Status</th>
                <th className="px-4 py-3">Follow Up</th>
                <th className="px-4 py-3">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recentLeads.map((lead) => {
                const workStatus = normalizeWorkStatus(lead);
                return (
                  <tr key={lead._id}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-gray-950">{lead.leadName}</p>
                      <p className="text-xs text-gray-500">{lead.companyName || lead.phone || "-"}</p>
                    </td>
                    <td className="px-4 py-3">{lead.assignedToName || "Ready to assign"}</td>
                    <td className="px-4 py-3"><span className={`rounded px-2 py-1 text-xs font-bold ${statusClass(lead.status)}`}>{LEAD_STATUS_LABELS[lead.status] || lead.status}</span></td>
                    <td className="px-4 py-3"><span className={`rounded px-2 py-1 text-xs font-bold ${statusClass(workStatus)}`}>{WORK_STATUS_LABELS[workStatus]}</span></td>
                    <td className="px-4 py-3 max-w-xs truncate">{lead.lastFollowUpNote || "-"}</td>
                    <td className="px-4 py-3">{formatDate(lead.updatedAt || lead.createdAt)}</td>
                  </tr>
                );
              })}
              {!recentLeads.length && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">No recent leads.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
