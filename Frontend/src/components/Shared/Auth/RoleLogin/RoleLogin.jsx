import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import logo from "../../../../assets/img/logo.png";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "http://localhost:5001/api";
const AUTH_SESSION_KEYS = ["gb_role", "gb_user", "gb_employee_id", "gb_admin", "gb_category", "gb_auth_token"];
const SHOW_DEMO_CREDENTIALS = import.meta.env.DEV
  || import.meta.env.VITE_SHOW_DEMO_CREDENTIALS === "true";

function clearAuthSession() {
  AUTH_SESSION_KEYS.forEach((key) => sessionStorage.removeItem(key));
}

const ROLE_CONFIG = {
  "super-admin": {
    apiRole: "super_admin",
    category: 1,
    categoryLabel: "Category 1",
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
    category: 1,
    categoryLabel: "Category 1 Admin",
    title: "Admin Login",
    description: "Super Admin Owner, HR Demo User and Administrative Akila can sign in here.",
    userLabel: "User ID",
    placeholder: "GB-SA-001 or HR001",
    dashboard: "/manager/workspace",
    iconStyle: "bg-blue-50 text-blue-600",
    credentials: [
      ["Super Admin Owner", "GB-SA-001", "GBOwner@2025"],
      ["HR Demo User", "HR001", "hr@123"],
      ["Administrative Akila", "ADMIN-AKILA", "Akila@Admin2026"],
    ],
  },
  managers: {
    allowedRoles: ["admin"],
    adminTypes: ["manager"],
    category: 2,
    categoryLabel: "Managers",
    title: "Managers Login",
    description: "5 team managers can sign in here.",
    userLabel: "Manager ID",
    placeholder: "GB-MGR-IT",
    dashboard: "/manager/workspace",
    iconStyle: "bg-blue-50 text-blue-600",
    credentials: [
      ["IT Manager", "IT001", "it@123"],
      ["Creative Manager", "CRE001", "creative@123"],
      ["Digital Marketing", "DM001", "dm@123"],
      ["Sales Manager", "SALES001", "sales@123"],
      ["CRM Head", "CRM001", "crm@123"],
    ],
  },
  employee: {
    apiRole: "employee",
    category: 3,
    categoryLabel: "Category 3",
    title: "Employee Login",
    description: "Open your personal attendance and work dashboard.",
    userLabel: "User ID",
    placeholder: "GB2026001",
    dashboard: "/employee/workspace",
    iconStyle: "bg-emerald-50 text-emerald-600",
    credentials: [
      ["Thanga Durai", "GB2026001", "Thanga@GB2026001"],
      ["Vignesh", "GB2026002", "Vignesh@GB2026002"],
      ["Praveen", "GB2026003", "Praveen@GB2026003"],
      ["Bala Ganesan", "GB2026004", "Bala@GB2026004"],
      ["Fradrick", "GB2026005", "Fradrick@GB2026005"],
      ["Anbarasan", "GB2026006", "Anbu@GB2026006"],
    ],
  },
  staff: {
    allowedRoles: ["admin", "employee"],
    adminTypes: ["manager", ""],
    category: 3,
    categoryLabel: "Staff",
    title: "Staff Login",
    description: "Managers and employees can use this same login form.",
    userLabel: "Manager / Employee ID",
    placeholder: "IT001 or GB2026001",
    dashboard: "/employee/workspace",
    iconStyle: "bg-emerald-50 text-emerald-600",
    credentials: [
      ["IT Manager", "IT001", "it@123"],
      ["Creative Manager", "CRE001", "creative@123"],
      ["Digital Marketing", "DM001", "dm@123"],
      ["Sales Manager", "SALES001", "sales@123"],
      ["CRM Head", "CRM001", "crm@123"],
      ["Thanga Durai", "GB2026001", "Thanga@GB2026001"],
      ["Vignesh", "GB2026002", "Vignesh@GB2026002"],
      ["Praveen", "GB2026003", "Praveen@GB2026003"],
      ["Bala Ganesan", "GB2026004", "Bala@GB2026004"],
      ["Fradrick", "GB2026005", "Fradrick@GB2026005"],
      ["Anbarasan", "GB2026006", "Anbu@GB2026006"],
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

  useEffect(() => {
    clearAuthSession();
  }, [role]);

  if (!roleConfig) {
    return <Navigate to="/" replace />;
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
    } catch {
      setError("Cannot connect to server.");
    } finally {
      setLoading(false);
    }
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

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f7f7] p-4">
      <section className="w-full max-w-md overflow-hidden rounded-3xl border border-[#e8e8e8] bg-white shadow-[0_20px_60px_rgba(17,24,39,0.1)]">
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

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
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

          {SHOW_DEMO_CREDENTIALS && roleConfig.credentials?.length ? (
            <section className="rounded-2xl border border-[#eeeeee] bg-[#fafafa] p-3">
              <h2 className="text-xs font-black uppercase tracking-[0.12em] text-[#555]">Demo User ID / Password</h2>
              <div className="mt-3 max-h-52 space-y-2 overflow-y-auto pr-1">
                {roleConfig.credentials.map(([name, id, pass]) => (
                  <button
                    key={`${name}-${id}`}
                    type="button"
                    onClick={() => loginDemoAccount(id, pass)}
                    disabled={loading}
                    className="w-full rounded-xl bg-white px-3 py-2 text-left text-xs shadow-sm transition hover:bg-red-50 focus:outline-none focus:ring-4 focus:ring-red-100"
                  >
                    <p className="font-black text-[#171717]">{name}</p>
                    <p className="mt-1 font-mono font-bold text-[#555]">ID: {id}</p>
                    <p className="font-mono font-bold text-[#e32028]">Pass: {pass}</p>
                    <p className="mt-1 font-black text-emerald-700">Click to login</p>
                  </button>
                ))}
              </div>
            </section>
          ) : null}
        </form>
      </section>
    </main>
  );
}
