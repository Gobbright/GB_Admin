import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { resolveAssetUrl } from "../../../../components/Shared/Data/assetUrl";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

async function readResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    throw new Error(data.message || `Request failed (${response.status}).`);
  }
  return data;
}

const TEAMS = ["IT Team", "Creative Team", "Digital Marketing Team", "Sales Team", "CRM Team", "Administration", "Management"];
const ACCESS_ROLES = [
  { label: "Employee", value: "employee" },
  { label: "Manager", value: "manager" },
  { label: "Admin", value: "admin" },
  { label: "HR", value: "hr" },
  { label: "Administrative", value: "administrative" },
];

function dateInputValue(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

function accessRoleFor(person = {}, fallback = "employee") {
  if (person.role === "admin") return person.adminType || "admin";
  return fallback;
}

function payloadForAccessRole(accessRole) {
  if (accessRole === "employee") return { role: "employee", adminType: "" };
  return { role: "admin", adminType: accessRole };
}

function Field({ label, name, value, onChange, type = "text", required = false, options }) {
  const className = "min-h-11 w-full rounded-xl border border-[#dddddd] px-3 text-sm font-semibold outline-none focus:border-[#e32028] focus:ring-4 focus:ring-red-50";
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-black text-[#555]">{label}</span>
      {options ? (
        <select name={name} value={value} onChange={onChange} required={required} className={className}>
          <option value="">Select {label}</option>
          {options.map((item) => {
            const option = typeof item === "string" ? { label: item, value: item } : item;
            return <option key={option.value} value={option.value}>{option.label}</option>;
          })}
        </select>
      ) : (
        <input name={name} value={value} onChange={onChange} type={type} required={required} className={className} />
      )}
    </label>
  );
}

export default function SuperAdminAddEmployeePage({ accountType = "employee", mode = "add" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { employeeId } = useParams();
  const isManager = accountType === "manager";
  const isEdit = mode === "edit";
  const basePath = location.pathname.startsWith("/manager/workspace") ? "/manager/workspace" : "/super-admin/workspace";
  const [form, setForm] = useState({
    employeeId: "",
    name: "",
    position: "",
    department: "",
    mobile: "",
    email: "",
    personalEmail: "",
    officeEmail: "",
    salary: "",
    address: "",
    joiningDate: "",
    bde: "",
    profileImage: "",
    password: "",
    accessRole: isManager ? "manager" : "employee",
  });
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [activeUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });
  const needsApproval = activeUser.role === "admin"
    && ["hr", "administrative"].includes(activeUser.adminType || "");
  const canEditImage = activeUser.role === "super_admin" || activeUser.adminType === "admin" || activeUser.adminType === "hr";

  useEffect(() => {
    if (!isEdit || !employeeId) return undefined;
    const controller = new AbortController();
    fetch(`${API}/employees/users/all`, { signal: controller.signal })
      .then(readResponse)
      .then((data) => {
        const person = (data.users || []).find((item) => item.employeeId === employeeId);
        if (!person) throw new Error("User not found.");
        setForm({
          employeeId: person.employeeId || "",
          name: person.name || "",
          position: person.position || "",
          department: person.department || person.team || "",
          mobile: person.mobile || "",
          email: person.email || "",
          personalEmail: person.personalEmail || "",
          officeEmail: person.officeEmail || "",
          salary: person.salary || "",
          address: person.address || "",
          joiningDate: dateInputValue(person.joiningDate),
          bde: person.bde || "",
          profileImage: person.profileImage || "",
          password: "",
          accessRole: accessRoleFor(person, isManager ? "manager" : "employee"),
        });
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setMessage(error.message || "Unable to load details.");
        }
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [employeeId, isEdit]);

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function changePhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
      setMessage("Profile image must be an image file under 10MB.");
      return;
    }
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  function refreshActiveUser(savedPerson, profileImage) {
    const activeId = activeUser.employeeId || activeUser.userId;
    if (!savedPerson || !activeId || savedPerson.employeeId !== activeId) return;
    const nextUser = {
      ...activeUser,
      ...savedPerson,
      ...payloadForAccessRole(form.accessRole),
      profileImage: savedPerson.profileImage || profileImage || form.profileImage || "",
    };
    sessionStorage.setItem("gb_user", JSON.stringify(nextUser));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    let uploadedProfile = null;
    try {
      let profileImage = form.profileImage || "";
      if (photoFile) {
        const uploadForm = new FormData();
        uploadForm.append("category", "profile");
        uploadForm.append("relatedTo", isEdit ? employeeId : form.employeeId);
        uploadForm.append("file", photoFile);
        const uploadResponse = await fetch(`${API}/uploads`, {
          method: "POST",
          headers: {
            "x-user-id": activeUser.employeeId || activeUser.userId || "",
            "x-user-role": activeUser.role || "",
            "x-admin-type": activeUser.adminType || "",
            "x-department": activeUser.department || "",
            Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
          },
          body: uploadForm,
        });
        const uploadData = await readResponse(uploadResponse);
        uploadedProfile = uploadData.file;
        profileImage = uploadData.file.fileUrl;
      }
      const response = await fetch(isEdit ? `${API}/employees/${employeeId}` : `${API}/employees`, {
        method: isEdit ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
        },
        body: JSON.stringify({
          ...form,
          profileImage,
          employeeId: isEdit ? employeeId : form.employeeId,
          ...payloadForAccessRole(form.accessRole),
          status: "active",
          requestApproval: needsApproval,
          actorId: activeUser.employeeId || activeUser.userId || "",
          actorRole: activeUser.role || "",
          actorAdminType: activeUser.adminType || "",
        }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "Save failed.");
      setForm((current) => ({ ...current, profileImage }));
      setPhotoFile(null);
      if (photoPreview) URL.revokeObjectURL(photoPreview);
      setPhotoPreview("");
      if (data.pendingApproval) {
        setMessage(`${isEdit ? "Update" : "Add"} request sent to Super Admin for approval.`);
        setTimeout(() => navigate(`${basePath}/hr-administrative-approval`), 700);
        return;
      }
      refreshActiveUser(data.employee, profileImage);
      const savedAccessLabel = ACCESS_ROLES.find((role) => role.value === form.accessRole)?.label || "Employee";
      setMessage(`${savedAccessLabel} access ${isEdit ? "updated" : "added"} successfully.`);
      const managerListPath = basePath === "/manager/workspace" ? `${basePath}/employees/manager-details` : `${basePath}/admins/manager-details`;
      setTimeout(() => navigate(isManager ? managerListPath : `${basePath}/employees/employee-list`), 700);
    } catch (error) {
      if (uploadedProfile?._id) {
        fetch(`${API}/uploads/${uploadedProfile._id}`, {
          method: "DELETE",
          headers: {
            "x-user-id": activeUser.employeeId || activeUser.userId || "",
            "x-user-role": activeUser.role || "",
            Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
          },
        }).catch(() => {});
      }
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="p-10 text-center text-sm font-bold text-[#777]">Loading details...</p>;
  }

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-6">
      <header className="mb-5">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">Category 1 Access</p>
        <h1 className="mt-1 text-2xl font-black text-[#171717] sm:text-3xl">
          {isEdit ? "Edit" : "Add"} {isManager ? "Manager" : "Employee"}
        </h1>
        <p className="mt-1 text-sm font-medium text-[#777]">
          {isManager ? "Create or update manager login and team details." : "Create or update employee details and login access."}
        </p>
      </header>

      <form onSubmit={submit} className="rounded-3xl border border-[#e8e8e8] bg-white p-4 shadow-sm sm:p-6">
        {canEditImage ? (
          <div className="mb-5 flex flex-wrap items-center gap-4 rounded-2xl border border-[#eeeeee] bg-[#fbfbfb] p-4">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-red-100 bg-white text-xl font-black text-[#e32028]">
              {photoPreview || form.profileImage ? <img src={photoPreview || resolveAssetUrl(form.profileImage)} alt="" className="h-full w-full object-cover" /> : (form.name?.[0] || "U")}
            </div>
            <label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl bg-[#171717] px-4 text-sm font-black text-white hover:bg-[#333] transition-colors">
              {(photoPreview || form.profileImage) && isEdit ? "Change Photo" : "Add Photo"}
              <input type="file" accept="image/*" onChange={changePhoto} className="hidden" />
            </label>
            <p className="text-xs font-bold text-[#777]">
              {isEdit ? (photoPreview || form.profileImage ? "New image will be stored securely when saved." : "No image uploaded yet.") : "Profile image is optional."}
            </p>
          </div>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={isManager ? "Manager ID" : "Employee ID"} name="employeeId" value={form.employeeId} onChange={change} required />
          <Field label="Full Name" name="name" value={form.name} onChange={change} required />
          <Field label="Position" name="position" value={form.position} onChange={change} required />
          <Field label="Department / Team" name="department" value={form.department} onChange={change} options={TEAMS} required />
          <Field label="Access Role" name="accessRole" value={form.accessRole} onChange={change} options={ACCESS_ROLES} required />
          <Field label="Mobile" name="mobile" value={form.mobile} onChange={change} />
          <Field label="Primary Email" name="email" value={form.email} onChange={change} type="email" />
          <Field label="Personal Email" name="personalEmail" value={form.personalEmail} onChange={change} type="email" />
          <Field label="Office Email" name="officeEmail" value={form.officeEmail} onChange={change} type="email" />
          <Field label="Salary" name="salary" value={form.salary} onChange={change} />
          <Field label="Joining Date" name="joiningDate" value={form.joiningDate} onChange={change} type="date" />
          <Field label="BDE / Reporting Tag" name="bde" value={form.bde} onChange={change} />
          <Field label={isEdit ? "New Password" : "Password"} name="password" value={form.password} onChange={change} type="password" required={!isEdit} />
        </div>
        <label className="mt-4 block">
          <span className="mb-1.5 block text-xs font-black text-[#555]">Address</span>
          <textarea name="address" value={form.address} onChange={change} rows={3} className="w-full rounded-xl border border-[#dddddd] px-3 py-3 text-sm font-semibold outline-none focus:border-[#e32028] focus:ring-4 focus:ring-red-50" />
        </label>
        {message ? <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-[#e32028]">{message}</p> : null}
        <button disabled={saving} className="mt-5 min-h-11 rounded-xl bg-[#e32028] px-5 text-sm font-black text-white disabled:opacity-60">
          {saving ? "Saving..." : `${isEdit ? "Update" : "Add"} ${isManager ? "Manager" : "Employee"}`}
        </button>
      </form>
    </div>
  );
}
