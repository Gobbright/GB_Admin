import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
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

function startOfRange(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(0, 0, 0, 0);
  return date;
}

export default function Reports() {
  const location = useLocation();
  const isPendingPage = location.pathname.includes("/pending");
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [employee, setEmployee] = useState("All Employees");
  const [workStatus, setWorkStatus] = useState("All Work Status");
  const [leadStatus, setLeadStatus] = useState("All Lead Status");
  const [range, setRange] = useState("all");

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

  const employees = useMemo(() => ["All Employees", ...new Set(leads.map((lead) => lead.assignedToName).filter(Boolean))], [leads]);
  const filteredLeads = useMemo(() => {
    const rangeStart = range === "daily" ? startOfRange(0) : range === "weekly" ? startOfRange(6) : range === "monthly" ? startOfRange(29) : null;
    return leads.filter((lead) => {
      const updated = new Date(lead.updatedAt || lead.createdAt);
      return (
        (employee === "All Employees" || lead.assignedToName === employee) &&
        (workStatus === "All Work Status" || normalizeWorkStatus(lead) === workStatus) &&
        (leadStatus === "All Lead Status" || lead.status === leadStatus) &&
        (!rangeStart || updated >= rangeStart)
      );
    });
  }, [employee, leadStatus, leads, range, workStatus]);

  const reportCards = useMemo(() => {
    const byWork = (status) => filteredLeads.filter((lead) => normalizeWorkStatus(lead) === status);
    return [
      { title: "Assigned Work", records: filteredLeads.filter((lead) => lead.assignedTo), filename: "assigned-work-report.csv" },
      { title: "Start / In Process", records: byWork("in_process"), filename: "in-process-work-report.csv" },
      { title: "Completed", records: filteredLeads.filter((lead) => ["completed", "report"].includes(normalizeWorkStatus(lead))), filename: "completed-work-report.csv" },
      { title: "Pending", records: byWork("pending"), filename: "pending-work-report.csv" },
      { title: "Overall Report", records: filteredLeads, filename: "overall-sales-report.csv" },
    ];
  }, [filteredLeads]);

  const employeeRows = useMemo(() => {
    const grouped = filteredLeads.reduce((acc, lead) => {
      const name = lead.assignedToName || "Unassigned";
      acc[name] ||= [];
      acc[name].push(lead);
      return acc;
    }, {});
    return Object.entries(grouped).map(([name, records]) => ({
      name,
      assigned: records.filter((lead) => lead.assignedTo).length,
      inProcess: records.filter((lead) => normalizeWorkStatus(lead) === "in_process").length,
      completed: records.filter((lead) => ["completed", "report"].includes(normalizeWorkStatus(lead))).length,
      pending: records.filter((lead) => normalizeWorkStatus(lead) === "pending").length,
    }));
  }, [filteredLeads]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-950">{isPendingPage ? "Employee Work" : "Sales Reports"}</h1>
        <p className="mt-1 text-sm text-gray-600">
          {isPendingPage ? "View every employee lead with assigned, start process, pending and completed status." : "Employee assigned work, start process, completed, pending status and overall report."}
        </p>
      </div>

      <section className="border border-gray-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-4">
          <select value={employee} onChange={(event) => setEmployee(event.target.value)} className="rounded-md border border-gray-300 px-3 py-2 text-sm">
            {employees.map((item) => <option key={item}>{item}</option>)}
          </select>
          <select value={workStatus} onChange={(event) => setWorkStatus(event.target.value)} className="rounded-md border border-gray-300 px-3 py-2 text-sm">
            <option>All Work Status</option>
            {Object.entries(WORK_STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <select value={leadStatus} onChange={(event) => setLeadStatus(event.target.value)} className="rounded-md border border-gray-300 px-3 py-2 text-sm">
            <option>All Lead Status</option>
            {Object.entries(LEAD_STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <select value={range} onChange={(event) => setRange(event.target.value)} className="rounded-md border border-gray-300 px-3 py-2 text-sm">
            <option value="all">All Dates</option>
            <option value="daily">Today</option>
            <option value="weekly">Last 7 Days</option>
            <option value="monthly">Last 30 Days</option>
          </select>
        </div>
      </section>

      <div className="grid gap-3 md:grid-cols-5">
        {reportCards.map((card) => (
          <section key={card.title} className="border border-gray-200 bg-white p-4 shadow-sm">
            <p className="text-2xl font-black text-gray-950">{loading ? "-" : card.records.length}</p>
            <p className="mt-1 text-xs font-bold uppercase text-gray-500">{card.title}</p>
            <button
              type="button"
              onClick={() => exportLeadsCsv(card.records, card.filename)}
              disabled={!card.records.length}
              className="mt-3 rounded-md bg-gray-950 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
            >
              Export
            </button>
          </section>
        ))}
      </div>

      <section className="overflow-hidden border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-4 py-3">
          <h2 className="font-bold text-gray-950">Employee-wise Report</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-gray-950 text-white">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Assigned</th>
                <th className="px-4 py-3">Start/In Process</th>
                <th className="px-4 py-3">Completed</th>
                <th className="px-4 py-3">Pending</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {employeeRows.map((row) => (
                <tr key={row.name}>
                  <td className="px-4 py-3 font-bold text-gray-950">{row.name}</td>
                  <td className="px-4 py-3">{row.assigned}</td>
                  <td className="px-4 py-3">{row.inProcess}</td>
                  <td className="px-4 py-3">{row.completed}</td>
                  <td className="px-4 py-3">{row.pending}</td>
                </tr>
              ))}
              {!employeeRows.length && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">No report data.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-4 py-3">
          <h2 className="font-bold text-gray-950">Lead Status Report</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="bg-gray-100 text-gray-700">
              <tr>
                <th className="px-4 py-3">Lead</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Lead Status</th>
                <th className="px-4 py-3">Work Status</th>
                <th className="px-4 py-3">Follow Up Note</th>
                <th className="px-4 py-3">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredLeads.map((lead) => {
                const currentWorkStatus = normalizeWorkStatus(lead);
                return (
                  <tr key={lead._id}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-gray-950">{lead.leadName}</p>
                      <p className="text-xs text-gray-500">{lead.phone || lead.email || "-"}</p>
                    </td>
                    <td className="px-4 py-3">{lead.assignedToName || "Unassigned"}</td>
                    <td className="px-4 py-3"><span className={`rounded px-2 py-1 text-xs font-bold ${statusClass(lead.status)}`}>{LEAD_STATUS_LABELS[lead.status] || lead.status}</span></td>
                    <td className="px-4 py-3"><span className={`rounded px-2 py-1 text-xs font-bold ${statusClass(currentWorkStatus)}`}>{WORK_STATUS_LABELS[currentWorkStatus]}</span></td>
                    <td className="px-4 py-3 max-w-sm truncate">{lead.lastFollowUpNote || "-"}</td>
                    <td className="px-4 py-3">{formatDate(lead.updatedAt || lead.createdAt)}</td>
                  </tr>
                );
              })}
              {!filteredLeads.length && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">No leads match this report filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
