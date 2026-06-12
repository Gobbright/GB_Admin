import { useEffect, useMemo, useState } from "react";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";
const API_ORIGIN = API.replace(/\/api\/?$/, "");
const MAX_VIDEO_SIZE = 100 * 1024 * 1024;

function getUser() {
  try {
    return JSON.parse(sessionStorage.getItem("gb_user")) || {};
  } catch {
    return {};
  }
}

function authHeaders(extra = {}) {
  const user = getUser();
  return {
    ...extra,
    "x-user-id": user.employeeId || user.userId || "",
    "x-user-role": sessionStorage.getItem("gb_role") || user.role || "",
    "x-admin-type": user.adminType || "",
    "x-department": user.department || "",
    "x-user-name": user.name || "",
    Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
  };
}

function formatDate(value) {
  if (!value) return "--";
  return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function viewUrl(fileUrl = "") {
  const path = fileUrl.replace("/download/", "/view/");
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

function downloadUrl(fileUrl = "") {
  const path = fileUrl.replace("/view/", "/download/");
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

function isCreativeTeam(user = {}) {
  return [
    user.department,
    user.team,
    user.position,
    user.designation,
    user.reportsTo,
  ].join(" ").toLowerCase().includes("creative");
}

export default function VideoLibraryPage({ scope = "team" }) {
  const user = useMemo(getUser, []);
  const [videos, setVideos] = useState([]);
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("error");
  const canAccess = user.role === "super_admin" || isCreativeTeam(user);

  async function loadVideos() {
    if (!canAccess) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setMessage("");
    try {
      const response = await fetch(`${API}/uploads/category/video`, { headers: authHeaders() });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Unable to load videos.");
      setVideos(data.files || []);
    } catch (error) {
      setMessageType("error");
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadVideos();
  }, [canAccess]);

  async function uploadVideo(event) {
    event.preventDefault();
    if (!file || saving) return;
    if (file.size > MAX_VIDEO_SIZE) {
      setMessageType("error");
      setMessage("Video size must be 100MB or less.");
      return;
    }
    setSaving(true);
    setMessage("");
    try {
      const formData = new FormData();
      formData.append("category", "video");
      formData.append("relatedTo", title || scope);
      formData.append("file", file);
      const response = await fetch(`${API}/uploads`, {
        method: "POST",
        headers: authHeaders(),
        body: formData,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error(data.message || "Video upload failed.");
      setVideos((current) => [data.file, ...current]);
      setTitle("");
      setFile(null);
      event.target.reset();
      setMessageType("success");
      setMessage("Video uploaded successfully.");
    } catch (error) {
      setMessageType("error");
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  const canUpload = canAccess;

  if (!canAccess) {
    return (
      <div className="mx-auto max-w-7xl p-4 sm:p-6">
        <section className="rounded-2xl border border-red-100 bg-white p-10 text-center shadow-sm">
          <h1 className="text-xl font-black text-[#171717]">Videos</h1>
          <p className="mt-2 text-sm font-semibold text-[#777]">Only Creative team and Super Admin can view videos.</p>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <header className="mb-5 rounded-2xl border border-[#eeeeee] bg-white p-5 shadow-sm">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Videos</p>
        <h1 className="mt-1 text-2xl font-black text-[#171717] sm:text-3xl">Video Uploads</h1>
        <p className="mt-2 max-w-2xl text-sm font-semibold text-[#666]">
          Creative team and Super Admin can upload and view work videos here.
        </p>
      </header>

      {canUpload ? (
        <form onSubmit={uploadVideo} className="mb-5 rounded-2xl border border-[#eeeeee] bg-white p-5 shadow-sm">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
            <label className="text-sm font-black text-[#333]">
              Video Title
              <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Campaign video, client edit, training..." className="mt-2 min-h-11 w-full rounded-xl border border-[#dddddd] px-3 text-sm font-semibold outline-none focus:border-[#e32028]" />
            </label>
            <label className="text-sm font-black text-[#333]">
              Video File
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime,.m4v"
                onChange={(event) => {
                  const selected = event.target.files?.[0] || null;
                  setFile(selected);
                  if (selected && selected.size > MAX_VIDEO_SIZE) {
                    setMessageType("error");
                    setMessage("Video size must be 100MB or less.");
                  } else {
                    setMessage("");
                  }
                }}
                required
                className="mt-2 block min-h-11 w-full rounded-xl border border-[#dddddd] bg-white px-3 py-2 text-sm font-semibold"
              />
              <span className="mt-1 block text-xs font-bold text-[#777]">MP4, WebM, MOV or M4V. Maximum 100MB.</span>
            </label>
            <button disabled={saving || !file || file.size > MAX_VIDEO_SIZE} className="min-h-11 rounded-xl bg-[#e32028] px-5 text-sm font-black text-white disabled:opacity-60">
              {saving ? "Uploading..." : "Upload"}
            </button>
          </div>
        </form>
      ) : null}

      {message ? (
        <p className={`mb-4 rounded-xl border px-4 py-3 text-sm font-bold ${
          messageType === "success"
            ? "border-emerald-100 bg-emerald-50 text-emerald-700"
            : "border-red-100 bg-red-50 text-[#e32028]"
        }`}>
          {message}
        </p>
      ) : null}
      {loading ? <p className="rounded-2xl bg-white p-10 text-center text-sm font-bold text-[#777]">Loading videos...</p> : null}
      {!loading && videos.length === 0 ? <p className="rounded-2xl bg-white p-10 text-center text-sm font-bold text-[#777]">No videos uploaded yet.</p> : null}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {videos.map((video) => (
          <article key={video._id} className="overflow-hidden rounded-2xl border border-[#eeeeee] bg-white shadow-sm">
            <video src={viewUrl(video.fileUrl)} controls preload="metadata" playsInline className="aspect-video w-full bg-black object-contain" />
            <div className="p-4">
              <h2 className="truncate text-sm font-black text-[#171717]">{video.relatedTo || video.fileName}</h2>
              <p className="mt-1 text-xs font-bold text-[#777]">By {video.uploadedBy} | {formatDate(video.uploadedAt)}</p>
              <a href={downloadUrl(video.fileUrl)} className="mt-3 inline-flex min-h-10 items-center rounded-xl bg-[#171717] px-3 py-2 text-xs font-black text-white">
                Download
              </a>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
