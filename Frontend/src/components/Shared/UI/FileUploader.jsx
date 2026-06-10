import { useState, useRef } from "react";
import { showSuccessToast, showErrorToast } from "./Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

export default function FileUploader({ leadId, onFileUploaded, category = "lead" }) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef(null);

  async function handleFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showErrorToast("✕ File size must be less than 5MB");
      window.playNotificationSound("error");
      return;
    }

    const allowedTypes = category === "profile"
      ? ["image/jpeg", "image/png", "image/gif"]
      : ["application/pdf", "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"];

    if (!allowedTypes.includes(file.type)) {
      showErrorToast(`✕ Invalid file type. Allowed: ${category === "profile" ? "JPG, PNG, GIF" : "PDF, Excel"}`);
      window.playNotificationSound("error");
      return;
    }

    await uploadFile(file);
  }

  async function uploadFile(file) {
    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", category);
      formData.append("leadId", leadId || "");

      const xhr = new XMLHttpRequest();
      xhr.upload.addEventListener("progress", (e) => {
        if (e.lengthComputable) {
          setProgress(Math.round((e.loaded / e.total) * 100));
        }
      });

      xhr.addEventListener("load", () => {
        if (xhr.status === 200) {
          const data = JSON.parse(xhr.responseText);
          if (data.success && onFileUploaded) {
            onFileUploaded(data.file);
            if (fileInputRef.current) fileInputRef.current.value = "";
            showSuccessToast(`✓ ${file.name} uploaded successfully!`);
            window.playNotificationSound("success");
          } else {
            showErrorToast("✕ Upload failed");
            window.playNotificationSound("error");
          }
        } else {
          showErrorToast("✕ Upload failed");
          window.playNotificationSound("error");
        }
      });

      xhr.open("POST", `${API}/uploads`);
      xhr.setRequestHeader("x-user-id", localStorage.getItem("employeeId") || "");
      xhr.setRequestHeader("x-user-role", localStorage.getItem("role") || "");
      xhr.send(formData);
    } catch (e) {
      console.error("Upload failed:", e);
      showErrorToast("✕ Upload failed: " + e.message);
      window.playNotificationSound("error");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <input
        ref={fileInputRef}
        type="file"
        onChange={handleFileSelect}
        disabled={uploading}
        className="hidden"
        accept={category === "profile" ? "image/*" : ".pdf,.xlsx,.xls,.csv"}
      />
      <button
        onClick={() => fileInputRef.current?.click()}
        disabled={uploading}
        className="flex items-center justify-center gap-2 rounded bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
      >
        📤 {uploading ? "Uploading..." : "Upload File"}
      </button>
      {uploading && (
        <div className="w-full bg-gray-200 rounded h-2">
          <div className="bg-blue-600 h-2 rounded transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}
    </div>
  );
}
