import { useRef, useState } from "react";
import { showErrorToast, showSuccessToast } from "../UI/Toast";
import { uploadFile, formatFileSize } from "../../../utils/codeUtilities";

export default function ProfilePhotoUpload({
  currentPhotoUrl,
  employeeId,
  onUploadSuccess,
  onUploadStart,
}) {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(currentPhotoUrl || null);
  const [selectedFile, setSelectedFile] = useState(null);

  const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

  function getAuthHeaders() {
    let user = {};
    try {
      user = JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      user = {};
    }

    return {
      "x-user-id": user.employeeId || user.userId || "",
      "x-user-role": sessionStorage.getItem("gb_role") || "",
      "x-admin-type": user.adminType || "",
      "x-user-name": user.name || "",
      Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
    };
  }

  function handleFileSelect(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      showErrorToast("Only JPG and PNG files are allowed");
      return;
    }

    // Validate file size (2MB max)
    if (file.size > 2 * 1024 * 1024) {
      showErrorToast("File size must be 2MB or less");
      return;
    }

    setSelectedFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(file);
  }

  async function handleUpload() {
    if (!selectedFile) {
      showErrorToast("Please select a file first");
      return;
    }

    setUploading(true);
    if (onUploadStart) onUploadStart();

    try {
      const result = await uploadFile(selectedFile, {
        endpoint: `${API}/uploads/profile-photo`,
        allowedTypes: ["image/jpeg", "image/png"],
        maxSize: 2 * 1024 * 1024,
        headers: getAuthHeaders(),
      });

      if (!result.success) {
        showErrorToast(result.error || "Upload failed");
        setUploading(false);
        return;
      }

      showSuccessToast("Profile photo uploaded successfully!");
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";

      if (onUploadSuccess) {
        onUploadSuccess(result.url, result.data);
      }
    } catch (error) {
      showErrorToast(error.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  function handleCancel() {
    setSelectedFile(null);
    setPreview(currentPhotoUrl || null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <div className="rounded-2xl border border-[#e8e8e8] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-black text-[#171717]">
          <i className="fas fa-image mr-2"></i>Profile Photo
        </h3>
        {preview && (
          <button
            onClick={() => {
              fileInputRef.current?.click();
            }}
            className="text-sm font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
            disabled={uploading}
          >
            <i className="fas fa-edit"></i> Change
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Current Photo */}
        <div className="flex flex-col items-center">
          <p className="text-xs font-bold text-[#999] mb-3 uppercase">
            Current Photo
          </p>
          <div className="h-40 w-40 rounded-2xl border-2 border-dashed border-[#ddd] bg-[#f9f9f9] flex items-center justify-center overflow-hidden">
            {currentPhotoUrl || preview ? (
              <img
                src={currentPhotoUrl || preview}
                alt="Current profile"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="text-center">
                <i className="fas fa-user text-4xl text-[#999] mb-2"></i>
                <p className="text-xs text-[#999]">No photo</p>
              </div>
            )}
          </div>
        </div>

        {/* Preview / Upload */}
        <div className="flex flex-col items-center">
          <p className="text-xs font-bold text-[#999] mb-3 uppercase">
            {selectedFile ? "Preview" : "Upload New"}
          </p>
          <div className="h-40 w-40 rounded-2xl border-2 border-dashed border-blue-300 bg-blue-50 flex items-center justify-center overflow-hidden cursor-pointer relative group">
            {preview && selectedFile ? (
              <>
                <img
                  src={preview}
                  alt="Preview"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                  <p className="text-white text-xs font-bold text-center px-2">
                    Change photo
                  </p>
                </div>
              </>
            ) : (
              <div
                className="text-center p-4 cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <i className="fas fa-cloud-upload-alt text-3xl text-blue-400 mb-2"></i>
                <p className="text-xs font-bold text-[#555]">
                  Click to upload
                </p>
                <p className="text-[10px] text-[#999] mt-1">JPG or PNG</p>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>
          {selectedFile && (
            <p className="text-xs text-[#666] mt-2">
              {selectedFile.name} ({formatFileSize(selectedFile.size)})
            </p>
          )}
        </div>
      </div>

      {/* Actions */}
      {selectedFile && (
        <div className="mt-6 flex gap-3 border-t border-[#e8e8e8] pt-4">
          <button
            onClick={handleCancel}
            disabled={uploading}
            className="flex-1 rounded-lg border border-[#ddd] px-4 py-2 text-sm font-bold text-[#555] hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleUpload}
            disabled={uploading}
            className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {uploading ? (
              <>
                <i className="fas fa-spinner fa-spin"></i> Uploading...
              </>
            ) : (
              <>
                <i className="fas fa-upload"></i> Upload Photo
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
