import { useEffect, useState, useRef } from "react";
import { showSuccessToast, showErrorToast } from "../../UI/Toast";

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

function formatDate(date) {
  if (!date) return "--";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatFileSize(bytes) {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i];
}

export default function CrmAllLeads() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchFiles();
  }, []);

  async function fetchFiles() {
    try {
      setLoading(true);
      const res = await fetch(`${API}/crm-data/leads`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (data.success) {
        setFiles(data.files || []);
      }
    } catch (e) {
      console.error("Failed to fetch files:", e);
      showErrorToast("✕ Failed to load files");
    } finally {
      setLoading(false);
    }
  }

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = [
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "text/csv",
    ];

    if (!validTypes.includes(file.type)) {
      showErrorToast("✕ Only Excel and CSV files allowed");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showErrorToast("✕ File size must be less than 5MB");
      return;
    }

    await uploadFile(file);
  }

  async function uploadFile(file) {
    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`${API}/crm-data/leads/upload`, {
        method: "POST",
        headers: authHeaders(),
        body: formData,
      });

      const data = await res.json();
      if (data.success) {
        showSuccessToast("✓ File uploaded successfully!");
        setSelectedFile(null);
        fileInputRef.current.value = "";
        fetchFiles();
      } else {
        showErrorToast("✕ Upload failed: " + data.message);
      }
    } catch (e) {
      console.error("Upload error:", e);
      showErrorToast("✕ Upload failed: " + e.message);
    } finally {
      setUploading(false);
    }
  }

  async function downloadFile(file) {
    try {
      const res = await fetch(`${API}/crm-data/leads/download/${file._id}`, {
        headers: authHeaders(),
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = file.fileName;
        a.click();
        URL.revokeObjectURL(url);
        showSuccessToast("✓ File downloaded!");
      }
    } catch (e) {
      showErrorToast("✕ Download failed");
    }
  }

  async function deleteFile(id) {
    if (!confirm("Delete this file?")) return;
    try {
      const res = await fetch(`${API}/crm-data/leads/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = await res.json();
      if (data.success) {
        showSuccessToast("✓ File deleted!");
        fetchFiles();
      }
    } catch (e) {
      showErrorToast("✕ Delete failed");
    }
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f7f7f7]">
        <p className="font-bold text-[#666]">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f7f7] p-6">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-black text-[#171717]">📊 CRM Leads Management</h1>
          <p className="mt-1 text-sm text-[#666]">Upload and manage Excel files containing customer leads data</p>
        </div>

        {/* Upload Section */}
        <div className="mb-6 rounded-lg bg-white p-6 shadow-sm">
          <h2 className="mb-4 font-bold text-[#171717]">📤 Upload Excel File</h2>
          <div className="rounded-lg border-2 border-dashed border-[#ddd] p-6 text-center">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileUpload}
              disabled={uploading}
              className="hidden"
            />
            <div>
              <p className="text-5xl mb-3">📄</p>
              <p className="font-bold text-[#171717]">
                {uploading ? "Uploading..." : "Choose Excel or CSV file"}
              </p>
              <p className="mt-1 text-xs text-[#666]">Max 5MB • .xlsx, .xls, or .csv</p>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="mt-4 rounded-lg bg-[#e32028] px-6 py-2 font-bold text-white hover:bg-[#c80811] disabled:opacity-50"
              >
                {uploading ? "Uploading..." : "Select File"}
              </button>
            </div>
          </div>
        </div>

        {/* Files List */}
        <div className="rounded-lg bg-white shadow-sm">
          <div className="border-b border-[#e8e8e8] p-6">
            <h2 className="font-bold text-[#171717]">📁 Uploaded Files ({files.length})</h2>
          </div>

          {files.length === 0 ? (
            <div className="p-8 text-center text-[#666]">
              <p className="font-semibold">No files uploaded yet</p>
              <p className="text-sm">Upload an Excel file to get started</p>
            </div>
          ) : (
            <div className="divide-y divide-[#e8e8e8]">
              {files.map((file) => (
                <div key={file._id} className="flex items-center justify-between p-6 hover:bg-[#f9f9f9]">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">📊</span>
                      <div>
                        <p className="font-bold text-[#171717]">{file.fileName}</p>
                        <p className="text-xs text-[#999]">
                          📅 {formatDate(file.uploadedAt)} | 📦 {formatFileSize(file.fileSize)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => downloadFile(file)}
                      className="rounded-lg bg-blue-100 px-4 py-2 font-bold text-blue-700 hover:bg-blue-200"
                      title="Download"
                    >
                      📥 Download
                    </button>
                    <button
                      onClick={() => deleteFile(file._id)}
                      className="rounded-lg bg-red-100 px-4 py-2 font-bold text-red-700 hover:bg-red-200"
                      title="Delete"
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
