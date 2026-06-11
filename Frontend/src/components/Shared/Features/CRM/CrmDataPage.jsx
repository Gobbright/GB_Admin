import { useCallback, useEffect, useMemo, useState } from "react";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

function authHeaders() {
  let user = {};
  try {
    user = JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    user = {};
  }
  return {
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-role": sessionStorage.getItem("gb_role") || user.role || "",
    "x-admin-type": user.adminType || "",
    "x-department": user.department || "",
    "x-user-name": user.name || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

function formatDate(value) {
  return value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "--";
}

export default function CrmDataPage() {
  const [user] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });
  const userId = String(user.employeeId || user.userId || "").toUpperCase();
  const isCrmHead = userId === "CRM001";
  const isSalesHead = userId === "SALES001";
  const [batches, setBatches] = useState([]);
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [batch, setBatch] = useState(null);
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);

  const loadBatches = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API}/crm-data/batches`, { headers: authHeaders() });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Unable to load CRM imports.");
      setBatches(data.batches || []);
      setSelectedBatchId((current) => current || data.batches?.[0]?._id || "");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadRows = useCallback(async () => {
    if (!selectedBatchId) {
      setBatch(null);
      setRows([]);
      return;
    }
    try {
      const response = await fetch(`${API}/crm-data/batches/${selectedBatchId}/rows?page=${page}&limit=100`, {
        headers: authHeaders(),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Unable to load CRM rows.");
      setBatch(data.batch);
      setRows(data.rows || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (error) {
      setMessage(error.message);
    }
  }, [page, selectedBatchId]);

  useEffect(() => {
    loadBatches();
  }, [loadBatches]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const columns = useMemo(() => batch?.columns || [], [batch]);

  async function uploadFile(event) {
    event.preventDefault();
    if (!file) return;
    setWorking(true);
    setMessage("");
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch(`${API}/crm-data/upload`, {
        method: "POST",
        headers: authHeaders(),
        body,
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Upload failed.");
      setFile(null);
      setSelectedBatchId(data.batch._id);
      setPage(1);
      setMessage(`${data.batch.rowCount} rows imported and stored in database.`);
      await loadBatches();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setWorking(false);
    }
  }

  async function sendToSales() {
    if (!batch || !window.confirm(`Send ${batch.rowCount} rows to Sales Head?`)) return;
    setWorking(true);
    setMessage("");
    try {
      const response = await fetch(`${API}/crm-data/batches/${batch._id}/send-sales`, {
        method: "POST",
        headers: authHeaders(),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Send failed.");
      setMessage("CRM data sent to Sales Head.");
      await Promise.all([loadBatches(), loadRows()]);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="mx-auto max-w-[95rem] p-4 sm:p-6">
      <header className="mb-5">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">CRM Database</p>
        <h1 className="mt-1 text-2xl font-black text-[#171717] sm:text-3xl">
          {isCrmHead ? "CRM Excel Import" : isSalesHead ? "Sales Received Data" : "CRM / Sales Data"}
        </h1>
        <p className="mt-1 text-sm font-medium text-[#777]">
          Excel rows are organized into tables and permanently stored in MongoDB.
        </p>
      </header>

      {message ? <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-[#e32028]">{message}</p> : null}

      {isCrmHead ? (
        <form onSubmit={uploadFile} className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm sm:flex-row sm:items-center">
          <input
            type="file"
            accept=".xlsx"
            onChange={(event) => setFile(event.target.files?.[0] || null)}
            className="min-h-11 flex-1 rounded-xl border border-[#dddddd] p-2 text-sm font-semibold"
            required
          />
          <button disabled={working} className="min-h-11 rounded-xl bg-[#e32028] px-5 text-sm font-black text-white disabled:opacity-60">
            {working ? "Importing..." : "Upload Excel"}
          </button>
        </form>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[20rem_minmax(0,1fr)]">
        <aside className="rounded-2xl border border-[#e8e8e8] bg-white p-3 shadow-sm">
          <h2 className="px-2 py-2 text-sm font-black">Import Batches</h2>
          {loading ? <p className="p-3 text-sm font-bold text-[#777]">Loading...</p> : null}
          <div className="space-y-2">
            {batches.map((item) => (
              <button
                key={item._id}
                type="button"
                onClick={() => { setSelectedBatchId(item._id); setPage(1); }}
                className={`w-full rounded-xl p-3 text-left ${selectedBatchId === item._id ? "bg-[#171717] text-white" : "bg-[#f7f7f7] text-[#333]"}`}
              >
                <p className="truncate text-sm font-black">{item.fileName}</p>
                <p className="mt-1 text-xs font-bold opacity-70">{item.rowCount} rows | {formatDate(item.createdAt)}</p>
                <p className="mt-1 text-xs font-black uppercase">{item.status === "sent_to_sales" ? "Sent to Sales" : "Imported"}</p>
              </button>
            ))}
          </div>
        </aside>

        <section className="min-w-0 rounded-2xl border border-[#e8e8e8] bg-white shadow-sm">
          {batch ? (
            <>
              <div className="flex flex-col gap-3 border-b border-[#eeeeee] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-black">{batch.fileName}</h2>
                  <p className="mt-1 text-xs font-bold text-[#777]">{batch.rowCount} rows | Sheet: {batch.sheetName || "--"}</p>
                </div>
                {isCrmHead && batch.status !== "sent_to_sales" ? (
                  <button type="button" onClick={sendToSales} disabled={working} className="min-h-10 rounded-xl bg-emerald-600 px-4 text-xs font-black text-white disabled:opacity-60">
                    Send to Sales Head
                  </button>
                ) : (
                  <span className="w-fit rounded-full bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-700">
                    {batch.status === "sent_to_sales" ? `Sent ${formatDate(batch.sentAt)}` : "Stored in Database"}
                  </span>
                )}
              </div>

              <div className="max-h-[62vh] overflow-auto">
                <table className="min-w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 z-10 bg-[#171717] text-white">
                    <tr>
                      <th className="whitespace-nowrap px-3 py-3">#</th>
                      {columns.map((column) => <th key={column} className="whitespace-nowrap px-3 py-3">{column}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eeeeee]">
                    {rows.map((row) => (
                      <tr key={row._id} className="hover:bg-red-50/40">
                        <td className="whitespace-nowrap px-3 py-3 font-black">{row.rowNumber}</td>
                        {columns.map((column) => (
                          <td key={`${row._id}-${column}`} className="max-w-xs whitespace-nowrap px-3 py-3 font-semibold text-[#555]">
                            {String(row.values?.[column] ?? "")}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between border-t border-[#eeeeee] p-4">
                <p className="text-xs font-bold text-[#777]">Page {pagination.page} of {pagination.pages || 1} | {pagination.total} rows</p>
                <div className="flex gap-2">
                  <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="rounded-lg border px-3 py-2 text-xs font-black disabled:opacity-40">Previous</button>
                  <button type="button" disabled={page >= pagination.pages} onClick={() => setPage((value) => value + 1)} className="rounded-lg border px-3 py-2 text-xs font-black disabled:opacity-40">Next</button>
                </div>
              </div>
            </>
          ) : (
            <p className="p-10 text-center text-sm font-bold text-[#777]">No CRM data available.</p>
          )}
        </section>
      </div>
    </div>
  );
}
