import { useRef, useState } from "react";
import { showErrorToast, showSuccessToast } from "./Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";

function currentUser() {
  try {
    return JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    return {};
  }
}

export default function FileUploader({ leadId, onFileUploaded, category = "lead" }) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef(null);

  async function handleFileSelect(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const maxSize = category === "video" ? 100 * 1024 * 1024 : 20 * 1024 * 1024;
    if (file.size > maxSize) {
      showErrorToast(`File size must be ${category === "video" ? "100MB" : "20MB"} or less.`);
      return;
    }

    const imageTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
    const documentTypes = [
      ...imageTypes,
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "text/csv",
    ];
    const allowedTypes = category === "profile" ? imageTypes : documentTypes;
    if (!allowedTypes.includes(file.type)) {
      showErrorToast(`Invalid file type for ${category}.`);
      return;
    }

    const formData = new FormData();
    formData.append("category", category);
    formData.append("leadId", leadId || "");
    formData.append("file", file);
    const user = currentUser();

    setUploading(true);
    setProgress(0);
    try {
      const uploaded = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.upload.addEventListener("progress", (progressEvent) => {
          if (progressEvent.lengthComputable) {
            setProgress(Math.round((progressEvent.loaded / progressEvent.total) * 100));
          }
        });
        xhr.addEventListener("load", () => {
          let data = {};
          try { data = JSON.parse(xhr.responseText); } catch { data = {}; }
          if (xhr.status >= 200 && xhr.status < 300 && data.success) resolve(data.file);
          else reject(new Error(data.message || `Upload failed (${xhr.status}).`));
        });
        xhr.addEventListener("error", () => reject(new Error("Network error during upload.")));
        xhr.open("POST", `${API}/uploads`);
        xhr.setRequestHeader("x-user-id", user.employeeId || user.userId || "");
        xhr.setRequestHeader("x-user-role", sessionStorage.getItem("gb_role") || user.role || "");
        xhr.setRequestHeader("x-admin-type", user.adminType || "");
        xhr.setRequestHeader("x-department", user.department || "");
        xhr.setRequestHeader("Authorization", `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`);
        xhr.send(formData);
      });
      if (onFileUploaded) onFileUploaded(uploaded);
      if (fileInputRef.current) fileInputRef.current.value = "";
      showSuccessToast(`${file.name} uploaded successfully.`);
    } catch (error) {
      showErrorToast(error.message);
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
        accept={category === "profile" ? "image/*" : ".pdf,.xlsx,.xls,.csv,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp"}
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={uploading}
        className="flex items-center justify-center gap-2 rounded bg-blue-600 px-3 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {uploading ? "Uploading..." : "Upload File"}
      </button>
      {uploading ? (
        <div className="h-2 w-full rounded bg-gray-200">
          <div className="h-2 rounded bg-blue-600 transition-all" style={{ width: `${progress}%` }} />
        </div>
      ) : null}
    </div>
  );
}
