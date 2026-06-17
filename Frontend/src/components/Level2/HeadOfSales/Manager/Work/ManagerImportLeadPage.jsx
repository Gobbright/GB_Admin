import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { showErrorToast, showSuccessToast } from "../../../../Shared/UI/Toast";
import { LEAD_STATUS_OPTIONS, remainingLeadImportRows, validateLeadImportRows } from "../../../../Shared/Features/Sales/leadImportValidation";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

const DEFAULT_SALES_EMPLOYEES = [
  { id: "GB2026001", name: "Thanga Durai" },
  { id: "GB2026002", name: "Vignesh" },
];

const IMPORT_COLUMNS = [
  ["rowNumber", "S.No"],
  ["leadDate", "Date"],
  ["assignedTo", "Sales Executive"],
  ["leadName", "Company Name"],
  ["contactPerson", "Client Person 1"],
  ["additionalContactName", "Client Person 2"],
  ["phone", "Contact Number 1"],
  ["contactNumber2", "Contact Number 2"],
  ["businessType", "Business Type"],
  ["city", "City"],
  ["areaLocality", "Area"],
  ["googleMapUrl", "Address / Google Map Live Location"],
  ["requirementDetails", "Requirement"],
  ["meetingNotes", "Meeting Notes"],
  ["nextMeetingDate", "Next Meeting Date"],
  ["status", "Lead Status"],
  ["statusReason", "Reason"],
  ["sourceBy", "Source By"],
  ["email", "Mail 1"],
  ["email2", "Mail 2"],
  ["profilePhoto", "Photo 1"],
  ["profilePhoto2", "Photo 2"],
];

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
  if (!response.ok || !data.success) {
    const error = new Error(data.message || "Request failed.");
    error.data = data;
    throw error;
  }
  return data;
}

export default function ManagerImportLeadPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [importRows, setImportRows] = useState([]);
  const [importing, setImporting] = useState(false);
  const [importFileName, setImportFileName] = useState("");
  const [salesEmployees, setSalesEmployees] = useState(DEFAULT_SALES_EMPLOYEES);
  const [importProgress, setImportProgress] = useState(null);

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

  async function downloadFormat() {
    try {
      const response = await fetch(`${API}/leads/import/template?manager=true`, { headers: authHeaders() });
      if (!response.ok) throw new Error("Format download failed.");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = "lead-import-format.xlsx";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      showErrorToast(error.message);
    }
  }

  async function previewExcel(file) {
    if (!file) return;
    const body = new FormData();
    body.append("file", file);
    try {
      setImporting(true);
      const data = await readResponse(await fetch(`${API}/leads/import/preview`, {
        method: "POST",
        headers: authHeaders(),
        body,
      }));
      setImportFileName(data.fileName);
      setImportRows(data.rows || []);
      showSuccessToast(`${data.readyCount} new row(s) ready. ${data.duplicateCount} duplicate(s) found.`);
    } catch (error) {
      showErrorToast(error.message);
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function updateImportRow(index, field, value) {
    setImportRows((current) => current.map((row, rowIndex) => (
      rowIndex === index ? { ...row, [field]: value, validationErrors: [], duplicateMessages: [], importStatus: "ready" } : row
    )));
  }

  function deleteAllRows() {
    setImportRows([]);
    setImportFileName("");
  }

  async function saveImportRows() {
    if (!importRows.length) return;
    try {
      setImporting(true);
      setImportProgress({ stage: "Checking", current: 0, total: importRows.length });
      const localErrors = await validateLeadImportRows(importRows, (current, total) => {
        setImportProgress({ stage: "Checking", current, total });
      });
      if (localErrors.length) {
        const errorsByRow = new Map(localErrors.map((item) => [item.rowNumber, item.messages]));
        setImportRows((current) => current.map((row) => ({
          ...row,
          validationErrors: errorsByRow.get(row.importRowNumber) || [],
        })));
        showErrorToast(`${localErrors.length} row(s) have invalid or duplicate phone numbers; valid rows will continue.`);
      }
      setImportProgress({ stage: "Saving", current: importRows.length, total: importRows.length });
      const data = await readResponse(await fetch(`${API}/leads/import`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          fileName: importFileName,
          rows: importRows,
        }),
      }));
      setImportRows(remainingLeadImportRows(importRows, data));
      if (!(data.failed?.length || data.duplicates?.length)) setImportFileName("");
      showSuccessToast(data.message);
      window.dispatchEvent(new Event("gb-sales-work-updated"));
    } catch (error) {
      const errorsByRow = new Map((error.data?.failed || []).map((item) => [item.rowNumber, item.messages || [item.message]]));
      if (errorsByRow.size) {
        setImportRows((current) => current.map((row) => ({
          ...row,
          validationErrors: errorsByRow.get(row.importRowNumber) || [],
        })));
      }
      showErrorToast(error.message);
    } finally {
      setImporting(false);
      setImportProgress(null);
    }
  }

  return (
    <div className="min-h-full bg-[#f7f7f7]">
      <section className="border-b border-[#eeeeee] bg-white px-4 py-4 md:px-6">
        <div className="mx-auto flex max-w-7xl items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Sales Manager</p>
            <h1 className="mt-1 text-2xl font-black text-[#171717]">Import Leads</h1>
            <p className="mt-1 text-sm font-semibold text-[#666]">Import leads from an Excel file.</p>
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

      <div className="mx-auto max-w-7xl px-4 py-6 md:px-6 md:py-8">
        <section className="rounded-lg border border-[#d9e7dd] bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-[#12693a]">Import leads from Excel</h2>
              <p className="mt-1 text-xs text-[#666]">Only a valid 10-digit phone number is required. New numbers import; duplicate numbers stay visible and are skipped.</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={downloadFormat}
                disabled={importing}
                className="rounded-md border border-blue-600 bg-white px-4 py-2 text-sm font-bold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
              >
                Download Excel Format
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx"
                className="hidden"
                onChange={(event) => previewExcel(event.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={importing}
                className="rounded-md bg-[#19864a] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
              >
                {importing && !importRows.length ? "Reading..." : "Choose Excel"}
              </button>
              {importRows.length > 0 && (
                <>
                  <button type="button" onClick={deleteAllRows} disabled={importing} className="rounded-md border border-[#e32028] bg-white px-4 py-2 text-sm font-bold text-[#e32028] disabled:opacity-50">
                    Delete All
                  </button>
                  <button type="button" onClick={saveImportRows} disabled={importing} className="rounded-md bg-[#171717] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                    {importProgress
                      ? `${importProgress.stage} ${importProgress.current}/${importProgress.total}`
                      : "Save All"}
                  </button>
                </>
              )}
            </div>
          </div>

          {importProgress && (
            <div className="mt-4">
              <div className="mb-1 flex justify-between text-xs font-bold text-[#555]">
                <span>{importProgress.stage} all leads</span>
                <span>{importProgress.current}/{importProgress.total}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#e5e5e5]">
                <div className="h-full bg-[#19864a] transition-all" style={{ width: `${Math.round((importProgress.current / Math.max(importProgress.total, 1)) * 100)}%` }} />
              </div>
            </div>
          )}

          {importRows.length > 0 && (
            <div className="mt-4 overflow-x-auto border border-[#e8e8e8]">
              <table className="w-full min-w-[1450px] text-left text-xs">
                <thead className="bg-[#f1f5f2] text-[#31523a]">
                  <tr>
                    <th className="px-3 py-3">Excel Row</th>
                    {IMPORT_COLUMNS.map(([, label]) => <th key={label} className="px-3 py-3">{label}</th>)}
                    <th className="px-3 py-3">Validation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ececec]">
                  {importRows.map((row, index) => {
                    const hasErrors = row.validationErrors?.length > 0;
                    const isDuplicate = row.duplicateMessages?.length > 0;
                    return (
                      <tr key={`${row.importRowNumber}-${index}`} className={hasErrors ? "bg-red-50" : isDuplicate ? "bg-amber-50" : "bg-white"}>
                        <td className="px-3 py-2 font-mono">{row.importRowNumber}</td>
                        {IMPORT_COLUMNS.map(([field]) => (
                          <td key={field} className="px-2 py-2">
                            {field === "status" ? (
                              <select
                                value={row[field] || "follow_up_1"}
                                onChange={(event) => updateImportRow(index, field, event.target.value)}
                                className="w-full min-w-28 border border-[#ddd] bg-white px-2 py-2"
                              >
                                {LEAD_STATUS_OPTIONS.map(([status, label]) => (
                                  <option key={status} value={status}>{label}</option>
                                ))}
                              </select>
                            ) : field === "assignedTo" ? (
                              <select
                                value={row.assignedTo || ""}
                                onChange={(event) => {
                                  const employee = salesEmployees.find((item) => item.id === event.target.value);
                                  updateImportRow(index, "assignedTo", event.target.value);
                                  updateImportRow(index, "assignedToName", employee?.name || "");
                                }}
                                className="w-full min-w-40 border border-[#ddd] bg-white px-2 py-2"
                              >
                                <option value="">Unassigned</option>
                                {salesEmployees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
                              </select>
                            ) : field === "workStatus" ? (
                              <select
                                value={row.workStatus || (row.assignedTo ? "assigned" : "ready")}
                                onChange={(event) => updateImportRow(index, field, event.target.value)}
                                className="w-full min-w-32 border border-[#ddd] bg-white px-2 py-2"
                              >
                                <option value="ready">Ready</option>
                                <option value="assigned">Assigned</option>
                                <option value="in_process">Progress</option>
                                <option value="follow_up">Follow-up</option>
                                <option value="pending">Pending</option>
                                <option value="completed">Completed</option>
                              </select>
                            ) : (
                              <input
                                value={row[field] || ""}
                                onChange={(event) => updateImportRow(index, field, event.target.value)}
                                className="w-full min-w-32 border border-[#ddd] px-2 py-2"
                              />
                            )}
                          </td>
                        ))}
                        <td className="px-3 py-2">
                          {hasErrors
                            ? <span className="font-bold text-red-600">{row.validationErrors.join(" ")}</span>
                            : isDuplicate
                              ? <span className="font-bold text-amber-700">{row.duplicateMessages.join(" ")}</span>
                            : <span className="font-bold text-emerald-700">Ready</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
