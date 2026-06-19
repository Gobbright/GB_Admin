import { useEffect, useState } from "react";
import { PROFILE_PHOTOS } from "../../../../components/Shared/Data/profilePhotos";
import { resolveAssetUrl } from "../../../../components/Shared/Data/assetUrl";
import { formatDate } from "../../../../utils/codeUtilities";
import BackButton from "../../../../components/Shared/Navigation/BackButton";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

export default function EmployeeProfilePage() {
  const [user] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });
  const employeeId = user.employeeId || user.userId;
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [emailForms, setEmailForms] = useState({
    personal: { email: "", otp: "", step: "request", message: "" },
    office: { email: "", otp: "", step: "request", message: "" },
  });
  const [emailMessage, setEmailMessage] = useState("");
  const [emailLoading, setEmailLoading] = useState(false);

  useEffect(() => {
    if (!employeeId) return;
    const controller = new AbortController();
    fetch(`${API}/employees/${employeeId}`, { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => setEmployee(data.employee || null))
      .catch(() => setEmployee(null))
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [employeeId]);

  useEffect(() => {
    if (employee) {
      setEmailForms((current) => ({
        personal: { ...current.personal, email: employee.personalEmail || employee.email || "" },
        office: { ...current.office, email: employee.officeEmail || "" },
      }));
    }
  }, [employee]);

  async function refreshProfile() {
    const response = await fetch(`${API}/employees/${employeeId}`);
    const data = await response.json();
    setEmployee(data.employee || null);
  }

  function updateEmailForm(type, values) {
    setEmailForms((current) => ({
      ...current,
      [type]: { ...current[type], ...values },
    }));
  }

  async function requestEmailOtp(event, type) {
    event.preventDefault();
    setEmailMessage("");
    setEmailLoading(true);
    try {
      const response = await fetch(`${API}/auth/email/request-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: employeeId,
          email: emailForms[type].email.trim(),
          emailType: type,
        }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "OTP send failed.");
      updateEmailForm(type, { step: "verify", message: "OTP sent. Enter it below to verify this email." });
    } catch (error) {
      updateEmailForm(type, { message: error.message || "OTP send failed." });
    } finally {
      setEmailLoading(false);
    }
  }

  async function verifyEmailOtp(event, type) {
    event.preventDefault();
    setEmailMessage("");
    setEmailLoading(true);
    try {
      const response = await fetch(`${API}/auth/email/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: employeeId,
          email: emailForms[type].email.trim(),
          emailType: type,
          otp: emailForms[type].otp.trim(),
        }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message || "OTP verification failed.");
      updateEmailForm(type, {
        otp: "",
        step: "request",
        message: `${type === "office" ? "Office" : "Personal"} email verified. Work assignment mails will use this address.`,
      });
      await refreshProfile();
    } catch (error) {
      updateEmailForm(type, { message: error.message || "OTP verification failed." });
    } finally {
      setEmailLoading(false);
    }
  }

  const details = employee ? [
    ["Employee ID", employee.employeeId],
    ["Full Name", employee.name],
    ["Position", employee.position],
    ["Designation", employee.designation || employee.position],
    ["Department", employee.department || "Not provided"],
    ["Joining Date", formatDate(employee.joiningDate)],
    ["Mobile Number", employee.mobile || "Not provided"],
    ["Personal Email", employee.personalEmail ? `${employee.personalEmail}${employee.personalEmailVerified ? " (Verified)" : " (Not verified)"}` : "Not provided"],
    ["Office Email", employee.officeEmail ? `${employee.officeEmail}${employee.officeEmailVerified ? " (Verified)" : " (Not verified)"}` : "Not provided"],
    ["Address", employee.address || "Not provided"],
    ["Role", employee.role],
    ["Account Status", employee.status],
  ] : [];
  const photo = resolveAssetUrl(user.profileImage || employee?.profileImage || PROFILE_PHOTOS[employeeId]);
  const emailVerificationOptions = employee ? [
    { type: "personal", label: "Personal Email", verified: employee.personalEmailVerified },
    { type: "office", label: "Office Email", verified: employee.officeEmailVerified },
  ] : [];

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6">
      <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.16em] text-[#e32028]">My Account</p>
          <h1 className="mt-1 text-2xl font-black text-[#171717] sm:text-3xl">Full Profile Details</h1>
        </div>
        <BackButton />
      </header>

      {loading ? <p className="py-16 text-center font-bold text-[#777]">Loading profile...</p> : null}
      {!loading && !employee ? <p className="rounded-2xl bg-red-50 p-5 text-center font-bold text-red-600">Profile data not found.</p> : null}

      {employee ? (
        <>
          <section className="flex flex-col items-center gap-4 rounded-3xl border border-[#e8e8e8] bg-white p-5 shadow-sm sm:flex-row">
            <span className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-3xl bg-red-50 text-2xl font-black text-[#e32028]">
              {photo ? <img src={photo} alt={`${employee.name} profile`} className="h-full w-full object-cover" /> : employee.name?.[0]}
            </span>
            <div className="text-center sm:text-left">
              <h2 className="text-2xl font-black text-[#171717]">{employee.name}</h2>
              <p className="mt-1 text-sm font-bold text-[#666]">{employee.position}</p>
              <span className="mt-3 inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-black capitalize text-emerald-700">{employee.status}</span>
            </div>
          </section>

          {emailVerificationOptions.length ? (
            <section className="mt-4 rounded-3xl border border-blue-100 bg-blue-50 p-5 shadow-sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.14em] text-blue-700"><i className="fas fa-envelope mr-1"></i>Email Verification</p>
                  <h2 className="mt-1 text-xl font-black text-[#171717]">Add and verify email</h2>
                  <p className="mt-1 text-sm font-semibold text-blue-900">
                    Work assignment mails are sent only to verified mail addresses. Add office mail here and verify it with OTP.
                  </p>
                </div>
                <span className="w-fit rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-700">
                  Personal / Office
                </span>
              </div>

              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                {emailVerificationOptions.map(({ type, label, verified }) => {
                  const form = emailForms[type];
                  return (
                    <form
                      key={type}
                      onSubmit={(event) => (form.step === "verify" ? verifyEmailOtp(event, type) : requestEmailOtp(event, type))}
                      className="rounded-2xl border border-blue-100 bg-white p-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-black text-[#171717]"><i className={`fas ${type === "office" ? "fa-building" : "fa-user"} mr-1`}></i>{label}</p>
                        <span className={`rounded-full px-2.5 py-1 text-[0.65rem] font-black flex items-center gap-1 ${verified ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                          {verified ? (
                            <>
                              <i className="fas fa-check-circle"></i> Verified
                            </>
                          ) : (
                            <>
                              <i className="fas fa-exclamation-circle"></i> Not Verified
                            </>
                          )}
                        </span>
                      </div>
                      <div className="mt-3 grid gap-3">
                        <input
                          type="email"
                          value={form.email}
                          onChange={(event) => updateEmailForm(type, { email: event.target.value })}
                          placeholder={type === "office" ? "Add office email address" : "Personal email address"}
                          className="min-h-11 rounded-xl border border-blue-100 bg-blue-50/50 px-3 text-sm font-semibold outline-none focus:border-blue-500"
                          required
                        />
                        {form.step === "verify" ? (
                          <input
                            value={form.otp}
                            onChange={(event) => updateEmailForm(type, { otp: event.target.value.replace(/\D/g, "").slice(0, 6) })}
                            placeholder="6 digit OTP"
                            inputMode="numeric"
                            className="min-h-11 rounded-xl border border-blue-100 bg-blue-50/50 px-3 text-sm font-semibold outline-none focus:border-blue-500"
                            required
                          />
                        ) : null}
                        <button
                          type="submit"
                          disabled={emailLoading}
                          className="min-h-11 rounded-xl bg-blue-700 px-4 text-sm font-black text-white transition hover:bg-blue-800 disabled:opacity-60"
                        >
                          {emailLoading ? "Please wait..." : form.step === "verify" ? "Verify OTP" : verified ? "Update & Send OTP" : type === "office" && !form.email.trim() ? "Add & Send OTP" : "Send OTP"}
                        </button>
                        {form.message ? (
                          <p className={`text-sm font-bold flex items-center gap-1 ${form.message.includes("successfully") ? "text-emerald-600" : "text-red-600"}`}>
                            <i className={`fas ${form.message.includes("successfully") ? "fa-check-circle" : "fa-exclamation-circle"}`}></i>
                            {form.message}
                          </p>
                        ) : null}
                      </div>
                    </form>
                  );
                })}
              </div>
              {emailMessage ? <p className="mt-3 text-sm font-bold text-blue-900">{emailMessage}</p> : null}
            </section>
          ) : null}

          <section className="mt-4 grid gap-3 sm:grid-cols-2">
            {details.map(([label, value]) => (
              <article key={label} className="rounded-2xl border border-[#e8e8e8] bg-white p-4 shadow-sm">
                <p className="text-[0.65rem] font-black uppercase tracking-[0.12em] text-[#999]">{label}</p>
                <p className="mt-1.5 break-words text-sm font-black capitalize text-[#222]">{value}</p>
              </article>
            ))}
          </section>
        </>
      ) : null}
    </div>
  );
}
