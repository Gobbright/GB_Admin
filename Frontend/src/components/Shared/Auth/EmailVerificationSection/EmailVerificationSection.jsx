import { useEffect, useState } from "react";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";
const OTP_EXPIRY_SECONDS = 600; // 10 minutes

export default function EmailVerificationSection({ userId, currentEmail, onVerified, onEmailVerificationStatusChange }) {
  const [email, setEmail] = useState(currentEmail || "");
  const [isEditing, setIsEditing] = useState(false);
  const [showOtpForm, setShowOtpForm] = useState(false);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [expiryTime, setExpiryTime] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const [canResend, setCanResend] = useState(false);
  const [verificationData, setVerificationData] = useState({
    isVerified: false,
    verifiedAt: null,
  });

  // Fetch current verification status
  useEffect(() => {
    if (!userId) return;
    const fetchVerificationStatus = async () => {
      try {
        const response = await fetch(`${API}/auth/email/verification-status/${userId}`, {
          headers: {
            Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
          },
        });
        const data = await response.json();
        if (data.success && data.verification) {
          setVerificationData({
            isVerified: data.verification.isVerified || false,
            verifiedAt: data.verification.verifiedAt,
          });
          if (data.verification.email) {
            setEmail(data.verification.email);
          }
        }
      } catch (err) {
        console.error("Failed to fetch verification status:", err);
      }
    };
    fetchVerificationStatus();
  }, [userId]);

  // Countdown timer for OTP expiry
  useEffect(() => {
    if (!expiryTime) return;
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((expiryTime - Date.now()) / 1000));
      setCountdown(remaining);
      if (remaining === 0) {
        clearInterval(timer);
        setOtpSent(false);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [expiryTime]);

  // Auto-enable resend after 30 seconds
  useEffect(() => {
    if (!otpSent) {
      setCanResend(false);
      return;
    }
    const timer = setTimeout(() => {
      setCanResend(true);
    }, 30000);
    return () => clearTimeout(timer);
  }, [otpSent]);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Email is required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch(`${API}/auth/email/request-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
        },
        body: JSON.stringify({
          userId: userId.trim(),
          email: email.trim(),
        }),
      });
      const data = await response.json();

      if (!data.success) {
        setError(data.message || "Failed to send OTP.");
        return;
      }

      setOtpSent(true);
      setExpiryTime(Date.now() + OTP_EXPIRY_SECONDS * 1000);
      setCountdown(OTP_EXPIRY_SECONDS);
      setShowOtpForm(true);
      setError("");
      setOtp("");
      setSuccess("OTP sent to your email successfully.");
    } catch (err) {
      setError("Cannot connect to server.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otp.trim()) {
      setError("OTP is required.");
      return;
    }
    if (!/^\d{6}$/.test(otp.trim())) {
      setError("OTP must be a 6-digit number.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API}/auth/email/verify-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
        },
        body: JSON.stringify({
          userId: userId.trim(),
          email: email.trim(),
          otp: otp.trim(),
        }),
      });
      const data = await response.json();

      if (!data.success) {
        setError(data.message || "OTP verification failed.");
        return;
      }

      setError("");
      setVerificationData({
        isVerified: true,
        verifiedAt: new Date().toISOString(),
      });
      setShowOtpForm(false);
      setOtpSent(false);
      setIsEditing(false);
      setSuccess("Email verified successfully!");
      setOtp("");

      // Call callback if provided
      if (onVerified) {
        onVerified(data.user || { email, isVerified: true });
      }
      if (onEmailVerificationStatusChange) {
        onEmailVerificationStatusChange({ email, isVerified: true, verifiedAt: new Date().toISOString() });
      }

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError("Cannot connect to server.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setOtp("");
    setError("");
    handleRequestOtp({ preventDefault: () => {} });
  };

  const handleCancel = () => {
    setIsEditing(false);
    setShowOtpForm(false);
    setOtp("");
    setError("");
    setSuccess("");
    setOtpSent(false);
    setEmail(currentEmail || "");
  };

  const isDisabled = loading;

  return (
    <div className="rounded-2xl border border-[#e8e8e8] bg-white p-5">
      <h3 className="text-sm font-black text-[#171717]">Email Verification</h3>

      {success ? (
        <div className="mt-3 rounded-xl bg-green-50 px-3 py-3 text-sm font-bold text-green-600">
          {success}
        </div>
      ) : null}

      {error ? (
        <div className="mt-3 rounded-xl bg-red-50 px-3 py-3 text-sm font-bold text-red-600">
          {error}
        </div>
      ) : null}

      {!isEditing && !showOtpForm ? (
        <div className="mt-4">
          <div className="rounded-xl bg-[#f7f7f7] p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#777]">Current Email</p>
                <p className="mt-1 break-all text-sm font-black text-[#171717]">{email || "--"}</p>
              </div>
              <div className="shrink-0">
                {verificationData.isVerified ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1.5 text-xs font-black text-green-700">
                    <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    Verified
                  </span>
                ) : (
                  <span className="inline-flex rounded-full bg-amber-100 px-3 py-1.5 text-xs font-black text-amber-700">
                    Pending
                  </span>
                )}
              </div>
            </div>

            {verificationData.isVerified && verificationData.verifiedAt ? (
              <p className="mt-3 text-xs font-semibold text-[#777]">
                Verified on {new Date(verificationData.verifiedAt).toLocaleDateString("en-IN", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            ) : null}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {!verificationData.isVerified ? (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="rounded-xl bg-[#e32028] px-3 py-2 text-xs font-black text-white transition hover:bg-[#c91d24]"
              >
                Verify Email
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="rounded-xl bg-[#171717] px-3 py-2 text-xs font-black text-white transition hover:bg-[#333]"
              >
                Update Email
              </button>
            )}
          </div>
        </div>
      ) : null}

      {isEditing && !showOtpForm ? (
        <form onSubmit={handleRequestOtp} className="mt-4 space-y-3">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#555]" htmlFor="email-verify">
              Email Address
            </label>
            <input
              id="email-verify"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your.email@example.com"
              autoComplete="email"
              className="min-h-10 w-full rounded-xl border border-[#dddddd] px-3 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
              disabled={isDisabled}
            />
          </div>

          <button
            type="submit"
            disabled={isDisabled}
            className="min-h-10 w-full rounded-xl bg-[#e32028] text-sm font-black text-white transition hover:bg-[#c91d24] disabled:opacity-60"
          >
            {loading ? "Sending OTP..." : "Request OTP"}
          </button>

          <button
            type="button"
            onClick={handleCancel}
            disabled={isDisabled}
            className="min-h-10 w-full rounded-xl border border-[#dddddd] bg-white text-sm font-bold text-[#555] transition hover:bg-[#f7f7f7]"
          >
            Cancel
          </button>
        </form>
      ) : null}

      {showOtpForm ? (
        <form onSubmit={handleVerifyOtp} className="mt-4 space-y-3">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#555]" htmlFor="otp-verify">
              Enter 6-Digit OTP
            </label>
            <p className="mb-2 text-xs font-semibold text-[#777]">
              Sent to: <span className="break-all font-black text-[#171717]">{email}</span>
            </p>
            <input
              id="otp-verify"
              type="text"
              inputMode="numeric"
              value={otp}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, "").slice(0, 6);
                setOtp(value);
              }}
              placeholder="000000"
              maxLength="6"
              className="min-h-10 w-full rounded-xl border border-[#dddddd] px-3 text-center text-2xl font-black tracking-widest outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
              disabled={isDisabled}
            />
          </div>

          {expiryTime ? (
            <div className="rounded-lg bg-blue-50 px-3 py-2.5">
              <p className="text-xs font-bold text-blue-600">
                {countdown > 0 ? `OTP expires in ${countdown}s` : "OTP has expired"}
              </p>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={isDisabled || !otpSent || countdown <= 0}
            className="min-h-10 w-full rounded-xl bg-[#e32028] text-sm font-black text-white transition hover:bg-[#c91d24] disabled:opacity-60"
          >
            {loading ? "Verifying..." : "Verify Email"}
          </button>

          <button
            type="button"
            onClick={handleResendOtp}
            disabled={isDisabled || !canResend || countdown > 30}
            className="min-h-10 w-full rounded-xl border border-[#dddddd] bg-white text-xs font-bold text-[#666] transition hover:bg-[#f7f7f7]"
          >
            {countdown > 30 ? `Resend OTP in ${countdown - 30}s` : "Resend OTP"}
          </button>

          <button
            type="button"
            onClick={handleCancel}
            disabled={isDisabled}
            className="min-h-10 w-full rounded-xl border border-[#dddddd] bg-white text-sm font-bold text-[#555] transition hover:bg-[#f7f7f7]"
          >
            Cancel
          </button>
        </form>
      ) : null}
    </div>
  );
}
