import { useEffect, useState } from "react";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";
const OTP_EXPIRY_SECONDS = 600; // 10 minutes

export default function OtpVerification({ userId, onVerified, onBack, isLoading: parentLoading }) {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [emailType] = useState("primary");
  const [step, setStep] = useState("email"); // "email" | "otp"
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [expiryTime, setExpiryTime] = useState(null);
  const [canResend, setCanResend] = useState(false);
  const [countdown, setCountdown] = useState(0);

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

  async function handleRequestOtp(e) {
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
    setLoading(true);

    try {
      const response = await fetch(`${API}/auth/email/request-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: userId.trim(),
          email: email.trim(),
          emailType,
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
      setStep("otp");
      setError("");
      setOtp("");
    } catch {
      setError("Cannot connect to server.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e) {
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: userId.trim(),
          email: email.trim(),
          emailType,
          otp: otp.trim(),
        }),
      });
      const data = await response.json();

      if (!data.success) {
        setError(data.message || "OTP verification failed.");
        return;
      }

      setError("");
      onVerified(data.user);
    } catch {
      setError("Cannot connect to server.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    setOtp("");
    setError("");
    handleRequestOtp({ preventDefault: () => {} });
  }

  const isDisabled = loading || parentLoading;

  if (step === "email") {
    return (
      <div className="w-full max-w-sm space-y-4">
        <div className="text-center mb-6">
          <p className="text-xs font-bold text-[#666] uppercase tracking-wider">Step 3 of 4</p>
          <h2 className="mt-2 text-lg font-black text-[#171717]">Enter Your Email</h2>
          <p className="mt-1 text-sm font-medium text-[#666]">We'll send you an OTP to verify your email address</p>
        </div>

        <form onSubmit={handleRequestOtp} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#555]" htmlFor="email">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="your.email@example.com"
              autoComplete="email"
              className="min-h-12 w-full rounded-xl border border-[#dddddd] px-4 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
              required
              disabled={isDisabled}
            />
          </div>

          {error ? (
            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-xs font-bold text-red-600">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={isDisabled}
            className="min-h-12 w-full rounded-xl bg-[#e32028] text-sm font-black text-white shadow-[0_8px_18px_rgba(227,32,40,0.2)] transition hover:bg-[#c91d24] focus:outline-none focus:ring-4 focus:ring-red-100 disabled:opacity-60"
          >
            {loading ? "Sending OTP..." : "Request OTP"}
          </button>

          <button
            type="button"
            onClick={onBack}
            disabled={isDisabled}
            className="min-h-10 w-full rounded-xl border border-[#dddddd] bg-white text-sm font-bold text-[#555] transition hover:bg-[#f7f7f7] focus:outline-none focus:ring-4 focus:ring-gray-100 disabled:opacity-60"
          >
            Back to Login
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm space-y-4">
      <div className="text-center mb-6">
        <p className="text-xs font-bold text-[#666] uppercase tracking-wider">Step 4 of 4</p>
        <h2 className="mt-2 text-lg font-black text-[#171717]">Verify Your Email</h2>
        <p className="mt-1 text-sm font-medium text-[#666]">Enter the 6-digit OTP sent to</p>
        <p className="mt-1 text-xs font-bold text-[#171717] break-all">{email}</p>
      </div>

      <form onSubmit={handleVerifyOtp} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-bold text-[#555]" htmlFor="otp">
            One-Time Password (OTP)
          </label>
          <input
            id="otp"
            type="text"
            inputMode="numeric"
            value={otp}
            onChange={(event) => {
              const value = event.target.value.replace(/\D/g, "").slice(0, 6);
              setOtp(value);
            }}
            placeholder="000000"
            maxLength="6"
            className="min-h-12 w-full rounded-xl border border-[#dddddd] px-4 text-center text-2xl font-black tracking-widest outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
            required
            disabled={isDisabled}
          />
        </div>

        {expiryTime ? (
          <div className="rounded-lg bg-blue-50 px-3 py-2.5">
            <p className="text-xs font-bold text-blue-600">
              {countdown > 0 ? `OTP expires in ${countdown} seconds` : "OTP has expired"}
            </p>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-xs font-bold text-red-600">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={isDisabled || !otpSent}
          className="min-h-12 w-full rounded-xl bg-[#e32028] text-sm font-black text-white shadow-[0_8px_18px_rgba(227,32,40,0.2)] transition hover:bg-[#c91d24] focus:outline-none focus:ring-4 focus:ring-red-100 disabled:opacity-60"
        >
          {loading ? "Verifying OTP..." : "Verify Email"}
        </button>

        <button
          type="button"
          onClick={handleResendOtp}
          disabled={isDisabled || !canResend || countdown > 30}
          className="min-h-10 w-full rounded-xl border border-[#dddddd] bg-white text-xs font-bold text-[#666] transition hover:bg-[#f7f7f7] focus:outline-none focus:ring-4 focus:ring-gray-100 disabled:opacity-60"
        >
          {countdown > 30 ? `Resend OTP in ${countdown - 30}s` : "Resend OTP"}
        </button>

        <button
          type="button"
          onClick={onBack}
          disabled={isDisabled}
          className="min-h-10 w-full rounded-xl border border-[#dddddd] bg-white text-sm font-bold text-[#555] transition hover:bg-[#f7f7f7] focus:outline-none focus:ring-4 focus:ring-gray-100 disabled:opacity-60"
        >
          Back to Login
        </button>
      </form>
    </div>
  );
}
