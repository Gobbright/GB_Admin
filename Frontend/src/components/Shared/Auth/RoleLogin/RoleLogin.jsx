import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import logo from "../../../../assets/img/logo.png";
import OtpVerification from "../OtpVerification/OtpVerification";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";
const AUTH_SESSION_KEYS = ["gb_role", "gb_user", "gb_employee_id", "gb_admin", "gb_category", "gb_auth_token"];
const SHOW_DEMO_CREDENTIALS = import.meta.env.DEV
  || import.meta.env.VITE_SHOW_DEMO_CREDENTIALS === "true";
const REQUIRE_OTP_FOR_USERS = import.meta.env.VITE_REQUIRE_OTP_FOR_USERS === "true";
const SUPER_ADMIN_REQUIRE_OTP = import.meta.env.VITE_SUPER_ADMIN_REQUIRE_OTP === "true"; // Default false

// Credential modal for showing demo user details
function CredentialModal({ user, onClose }) {
  if (!user) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
        <h2 className="text-xl font-black text-[#171717]">{user[0]}</h2>
        <div className="mt-4 space-y-3">
          <div className="rounded-lg bg-[#f7f7f7] p-3">
            <p className="text-xs font-bold text-[#666]">User ID</p>
            <p className="mt-1 text-sm font-bold text-[#171717]">{user[1]}</p>
          </div>
          <div className="rounded-lg bg-[#f7f7f7] p-3">
            <p className="text-xs font-bold text-[#666]">Password</p>
            <p className="mt-1 text-sm font-mono font-bold text-[#171717]">{user[2]}</p>
          </div>
          <div className="rounded-lg bg-[#f7f7f7] p-3">
            <p className="text-xs font-bold text-[#666]">Role</p>
            <p className="mt-1 text-sm font-bold text-[#171717]">{user[3]}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="mt-4 w-full rounded-lg bg-[#e32028] px-4 py-2 text-xs font-black text-white transition hover:bg-[#c91d24]"
        >
          Close
        </button>
      </div>
    </div>
  );
}

function clearAuthSession() {
  AUTH_SESSION_KEYS.forEach((key) => sessionStorage.removeItem(key));
}

const LEVEL_1_MANAGEMENT = [
  ["Chairman / Super Admin", "GB-SA-001", "GBOwner@2025", "Full Access"],
  ["Managing Director", "GB-MD-001", "MD@2026", "Full Access"],
  ["Executive Director", "GB-ED-001", "ED@2026", "Full Access"],
];

const LEVEL_2_MANAGEMENT = [
  ["Head of Sales", "SALES001", "sales@123", "Department Head"],
  ["Creative Head", "CRE001", "creative@123", "Department Head"],
  ["IT Head", "IT001", "it@123", "Department Head"],
  ["Digital Marketing Head", "DM001", "dm@123", "Department Head"],
  ["CRM Head", "CRM001", "crm@123", "Department Head"],
  ["HR", "HR001", "hr@123", "Admin"],
  ["Administration", "ADMIN-AKILA", "Akila@Admin2026", "Admin"],
];

const LEVEL_3_EMPLOYEES = [
  ["Thanga Durai", "GB2026001", "Thanga@GB2026001", "Business Development Executive"],
  ["Vignesh", "GB2026002", "Vignesh@GB2026002", "Web Developer"],
  ["Praveen", "GB2026003", "Praveen@GB2026003", "Content Creator"],
  ["Bala Ganesan", "GB2026004", "Bala@GB2026004", "Video Editor"],
  ["Fradrick", "GB2026005", "Fradrick@GB2026005", "Graphic Designer"],
  ["Anbarasan", "GB2026006", "Anbu@GB2026006", "IT Technician"],
  ["Social Media Marketer", "GB2026007", "DemoDM@GB2026007", "Social Media Marketer"],
  ["CRM Employee", "GB2026008", "CrmEmp@GB2026008", "CRM Employee"],
  ["Senior Login User", "GB2026009", "Senior@GB2026009", "Senior Employee"],
  ["Junior Login User", "GB2026010", "Junior@GB2026010", "Junior Employee"],
  ["Cinematographer", "GB2026011", "Cinema@GB2026011", "Cinematographer"],
  ["SEO Executive", "GB2026012", "SEO@GB2026012", "SEO Executive"],
  ["Performance Marketer", "GB2026013", "Performance@GB2026013", "Performance Marketer"],
];

const ROLE_CONFIG = {
  management: {
    allowedRoles: ["super_admin", "admin"],
    adminTypes: ["manager", "hr", "administrative", "admin", ""],
    category: 1,
    categoryLabel: "Level 1-3",
    title: "Management Login",
    description: "Top management, department heads, HR and administration access.",
    userLabel: "Management User ID",
    placeholder: "GB-SA-001 or SALES001",
    dashboard: "/manager/workspace",
    iconStyle: "bg-red-50 text-[#e32028]",
    credentialGroups: [
      {
        title: "Level 1 - Chairman",
        access: "Chairman full access.",
        credentials: LEVEL_1_MANAGEMENT.filter(([, id]) => id === "GB-SA-001"),
      },
      {
        title: "Level 2 - Directors / HR / Administration",
        access: "Managing Director, Executive Director, HR and Administration.",
        credentials: [
          ...LEVEL_1_MANAGEMENT.filter(([, id]) => ["GB-MD-001", "GB-ED-001"].includes(id)),
          ...LEVEL_2_MANAGEMENT.filter(([, id]) => ["HR001", "ADMIN-AKILA"].includes(id)),
        ],
      },
      {
        title: "Level 3 - Department Heads",
        access: "Department employees, attendance, leave management, work assignment, reports and team performance.",
        credentials: LEVEL_2_MANAGEMENT.filter(([, id]) => !["HR001", "ADMIN-AKILA"].includes(id)),
      },
    ],
  },
  employees: {
    apiRole: "employee",
    category: 4,
    categoryLabel: "Level 4",
    title: "Employee Login",
    description: "Employee access for profile, attendance, leave, assigned work, reports, documents and announcements.",
    userLabel: "Employee User ID",
    placeholder: "GB2026001",
    dashboard: "/employee/workspace",
    iconStyle: "bg-emerald-50 text-emerald-600",
    credentialGroups: [
      {
        title: "Level 4 - Employees",
        access: "My profile, my attendance, my leave, assigned work, submit reports, documents and announcements.",
        credentials: LEVEL_3_EMPLOYEES,
      },
    ],
  },
  "super-admin": {
    apiRole: "super_admin",
    category: 1,
    categoryLabel: "Level 1",
    title: "Super Admin Login",
    description: "Owner access for the complete GoBright system.",
    userLabel: "Super Admin Name / User ID",
    placeholder: "GB-SA-001",
    dashboard: "/super-admin/workspace",
    iconStyle: "bg-red-50 text-[#e32028]",
  },
  admin: {
    allowedRoles: ["super_admin", "admin"],
    adminTypes: ["admin", "hr", "administrative", ""],
    category: 2,
    categoryLabel: "Level 2 Admin",
    title: "Admin Login",
    description: "Super Admin Owner, HR Demo User and Administrative Akila can sign in here.",
    userLabel: "User ID",
    placeholder: "GB-SA-001 or HR001",
    dashboard: "/manager/workspace",
    iconStyle: "bg-blue-50 text-blue-600",
    credentialGroups: [
      { title: "Management Roles", access: "Top management, HR and administration.", credentials: [...LEVEL_1_MANAGEMENT, ...LEVEL_2_MANAGEMENT.filter(([, id]) => ["HR001", "ADMIN-AKILA"].includes(id))] },
    ],
  },
  managers: {
    allowedRoles: ["admin"],
    adminTypes: ["manager"],
    category: 3,
    categoryLabel: "Level 3 Heads",
    title: "Managers Login",
    description: "5 team managers can sign in here.",
    userLabel: "Manager ID",
    placeholder: "GB-MGR-IT",
    dashboard: "/manager/workspace",
    iconStyle: "bg-blue-50 text-blue-600",
    credentialGroups: [
      { title: "Department Heads", access: "Team attendance, work, reports and performance.", credentials: LEVEL_2_MANAGEMENT.filter(([, id]) => !["HR001", "ADMIN-AKILA"].includes(id)) },
    ],
  },
  employee: {
    apiRole: "employee",
    category: 4,
    categoryLabel: "Level 4",
    title: "Employee Login",
    description: "Open your personal attendance and work dashboard.",
    userLabel: "User ID",
    placeholder: "GB2026001",
    dashboard: "/employee/workspace",
    iconStyle: "bg-emerald-50 text-emerald-600",
    credentialGroups: [
      { title: "Employee Roles", access: "Personal profile, attendance, leave, work and reports.", credentials: LEVEL_3_EMPLOYEES },
    ],
  },
  staff: {
    allowedRoles: ["admin", "employee"],
    adminTypes: ["manager", ""],
    category: 4,
    categoryLabel: "Staff",
    title: "Staff Login",
    description: "Managers and employees can use this same login form.",
    userLabel: "Manager / Employee ID",
    placeholder: "IT001 or GB2026001",
    dashboard: "/employee/workspace",
    iconStyle: "bg-emerald-50 text-emerald-600",
    credentialGroups: [
      { title: "Management Roles", access: "Department heads and admin users.", credentials: LEVEL_2_MANAGEMENT },
      { title: "Employee Roles", access: "Level 4 employee access.", credentials: LEVEL_3_EMPLOYEES },
    ],
  },
};

export default function RoleLogin() {
  const navigate = useNavigate();
  const { role } = useParams();
  const roleConfig = useMemo(() => ROLE_CONFIG[role], [role]);
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedCredential, setSelectedCredential] = useState(null);
  const [showOtpVerification, setShowOtpVerification] = useState(false);
  const [otpVerificationUserId, setOtpVerificationUserId] = useState("");
  const [verifiedUser, setVerifiedUser] = useState(null);

  useEffect(() => {
    clearAuthSession();
  }, [role]);

  if (!roleConfig) {
    return <Navigate to="/" replace />;
  }

  function shouldRequireOtp(user) {
    // Super Admin always requires OTP if enabled
    if (SUPER_ADMIN_REQUIRE_OTP && user.role === "super_admin") {
      return true;
    }
    // Other management users require OTP if enabled
    if (REQUIRE_OTP_FOR_USERS && ["admin", "super_admin"].includes(user.role)) {
      return true;
    }
    return false;
  }

  async function loginWithCredentials(loginUserId, loginPassword) {
    clearAuthSession();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API}/auth/role-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: loginUserId.trim(), password: loginPassword }),
      });
      const data = await response.json();

      if (!data.success) {
        setError(data.message || "Login failed.");
        return;
      }

      const allowedRoles = roleConfig.allowedRoles || [roleConfig.apiRole];
      const allowedAdminTypes = roleConfig.adminTypes;
      if (!allowedRoles.includes(data.user.role) || (allowedAdminTypes && !allowedAdminTypes.includes(data.user.adminType || ""))) {
        setError(`This account does not have ${roleConfig.title.replace(" Login", "")} access.`);
        return;
      }

      // Check if OTP verification is required
      if (shouldRequireOtp(data.user)) {
        setVerifiedUser(data);
        setOtpVerificationUserId(loginUserId.trim());
        setShowOtpVerification(true);
        setError("");
        return;
      }

      // Complete login without OTP
      completeLogin(data);
    } catch {
      setError("Cannot connect to server.");
    } finally {
      setLoading(false);
    }
  }

  function completeLogin(data) {
    sessionStorage.setItem("gb_role", data.user.role);
    sessionStorage.setItem("gb_user", JSON.stringify(data.user));
    sessionStorage.setItem("gb_auth_token", data.authToken || "");
    sessionStorage.setItem("gb_category", String(data.user.category || roleConfig.category));
    if (data.user.employeeId) sessionStorage.setItem("gb_employee_id", data.user.employeeId);
    if (data.user.role === "super_admin") sessionStorage.setItem("gb_admin", "1");
    const dashboard = data.user.role === "super_admin"
      ? "/super-admin/workspace"
      : ["admin", "hr", "administrative"].includes(data.user.adminType || "")
        ? "/super-admin/workspace"
        : data.user.adminType === "manager"
        ? "/manager/workspace"
        : roleConfig.dashboard;
    navigate(dashboard, { replace: true });
  }

  function handleOtpVerified(verificationData) {
    // After successful OTP verification, complete the login
    completeLogin(verifiedUser);
  }

  function handleBackFromOtp() {
    setShowOtpVerification(false);
    setVerifiedUser(null);
    setOtpVerificationUserId("");
    setError("");
    clearAuthSession();
  }

  function handleSubmit(event) {
    event.preventDefault();
    loginWithCredentials(userId, password);
  }

  function loginDemoAccount(id, pass) {
    setUserId(id);
    setPassword(pass);
    setError("");
    loginWithCredentials(id, pass);
  }

  const credentialGroups = roleConfig.credentialGroups
    || (roleConfig.credentials?.length ? [{ title: "Quick Login", access: "", credentials: roleConfig.credentials }] : []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f7f7] p-3 sm:p-4">
      <section className="w-full max-w-5xl overflow-hidden rounded-2xl border border-[#e8e8e8] bg-white shadow-[0_20px_60px_rgba(17,24,39,0.1)] sm:rounded-3xl">
        <div className="px-5 pt-5">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="flex min-h-10 items-center gap-2 rounded-xl px-2 text-sm font-bold text-[#555] transition hover:bg-red-50 hover:text-[#e32028]"
          >
            <svg aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M19 12H5m6 6-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
            </svg>
            Back
          </button>
        </div>

        <div className="px-6 pb-2 pt-3 text-center">
          <img src={logo} alt="GoBright" className="mx-auto h-12 w-auto object-contain" />
          <span className={`mx-auto mt-5 flex h-14 w-14 items-center justify-center rounded-2xl ${roleConfig.iconStyle}`}>
            <svg aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M12 12a4 4 0 100-8 4 4 0 000 8zm7 9a7 7 0 00-14 0M19 8h4m-2-2v4" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
            </svg>
          </span>
          <p className="mx-auto mt-4 inline-flex rounded-full bg-[#171717] px-3 py-1 text-xs font-black text-white">
            {roleConfig.categoryLabel}
          </p>
          <h1 className="mt-4 text-2xl font-black text-[#171717]">{roleConfig.title}</h1>
          <p className="mt-2 text-sm font-medium leading-6 text-[#666]">{roleConfig.description}</p>
        </div>

        <form onSubmit={handleSubmit} className="flex justify-center p-4 sm:p-6">
          {showOtpVerification ? (
            <OtpVerification
              userId={otpVerificationUserId}
              onVerified={handleOtpVerified}
              onBack={handleBackFromOtp}
              isLoading={loading}
            />
          ) : (
            <div className="w-full max-w-sm space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#555]" htmlFor="user-id">{roleConfig.userLabel}</label>
                <input
                  id="user-id"
                  value={userId}
                  onChange={(event) => setUserId(event.target.value)}
                  placeholder={roleConfig.placeholder}
                  autoComplete="username"
                  className="min-h-12 w-full rounded-xl border border-[#dddddd] px-4 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#555]" htmlFor="password">Password</label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter password"
                    autoComplete="current-password"
                    className="min-h-12 w-full rounded-xl border border-[#dddddd] px-4 pr-20 text-sm font-semibold outline-none transition focus:border-[#e32028] focus:ring-4 focus:ring-red-50"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#e32028]"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {error ? (
                <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-xs font-bold text-red-600">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="min-h-12 w-full rounded-xl bg-[#e32028] text-sm font-black text-white shadow-[0_8px_18px_rgba(227,32,40,0.2)] transition hover:bg-[#c91d24] focus:outline-none focus:ring-4 focus:ring-red-100 disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Login to Dashboard"}
              </button>

            </div>
          )}
        </form>

        {SHOW_DEMO_CREDENTIALS && credentialGroups.length ? (
          <section className="rounded-2xl border-t border-[#eeeeee] bg-[#fafafa] p-4 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-2 mb-4">
              <div>
                <h2 className="text-xs font-black uppercase tracking-[0.12em] text-[#555]">Quick Demo Users</h2>
                <p className="mt-1 text-xs font-bold text-[#777]">Click name to view details. Auto-login or enter manually.</p>
              </div>
            </div>
            <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
              {credentialGroups.map((group) => (
                <div key={group.title} className="rounded-xl border border-[#e8e8e8] bg-white p-3">
                  <div className="mb-2">
                    <p className="text-xs font-black text-[#171717]">{group.title}</p>
                    {group.access ? <p className="mt-1 text-[11px] font-semibold leading-5 text-[#666]">{group.access}</p> : null}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {group.credentials.map((cred) => (
                      <div key={`${cred[0]}-${cred[1]}`} className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedCredential(cred)}
                          className="flex-1 rounded-lg border border-[#efefef] bg-[#fbfbfb] px-2 py-2 text-center text-xs font-black text-[#171717] transition hover:border-blue-300 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-200"
                        >
                          {cred[0]}
                        </button>
                        <button
                          type="button"
                          onClick={() => loginDemoAccount(cred[1], cred[2])}
                          disabled={loading}
                          title="Auto-login"
                          className="rounded-lg border border-[#efefef] bg-[#fbfbfb] px-2 py-2 text-center text-xs font-black text-[#e32028] transition hover:border-[#e32028] hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-200 disabled:opacity-60"
                        >
                          →
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <CredentialModal user={selectedCredential} onClose={() => setSelectedCredential(null)} />
      </section>
    </main>
  );
}
