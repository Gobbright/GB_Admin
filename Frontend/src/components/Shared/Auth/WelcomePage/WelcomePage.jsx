import { useNavigate } from "react-router-dom";
import { useNotification } from "../../../../hooks/useNotification";
import logo from "../../../../assets/img/logo.png";

const ROLES = [
  {
    id: "admin",
    title: "Admin",
    subtitle: "Owner + HR + Administrative",
    description: "Owner, HR demo, admin and administrative Akila access",
    loginNames: ["Super Admin Owner", "HR Demo User", "Administrative Akila"],
    icon: "owner",
    iconStyle: "bg-[#ffe8e8] text-[#ed1c24]",
  },
  {
    id: "staff",
    title: "Staff",
    subtitle: "Managers + Employees",
    description: "Managers and employees can sign in from one login form",
    loginNames: ["IT Manager", "Creative", "Sales", "CRM", "Thanga Durai", "Vignesh", "Praveen", "Anbarasan"],
    icon: "management",
    iconStyle: "bg-[#e7f1ff] text-[#075ab5]",
  },
];

function LoginIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path d="M10 17l5-5-5-5m5 5H3m11-8h5a2 2 0 012 2v12a2 2 0 01-2 2h-5" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
    </svg>
  );
}

function OwnerIcon() {
  return (
    <svg aria-hidden="true" className="h-7 w-7 sm:h-10 sm:w-10" viewBox="0 0 64 64">
      <path d="M18 13l6 5 8-10 8 10 6-5-2 13H20l-2-13z" fill="currentColor" />
      <path d="M15 27h34v15c0 9-7 14-17 18-10-4-17-9-17-18V27z" fill="currentColor" />
      <path d="M32 31l3.3 6.6 7.3 1-5.3 5.1 1.3 7.3-6.6-3.4-6.6 3.4 1.3-7.3-5.3-5.1 7.3-1L32 31z" fill="white" />
    </svg>
  );
}

function ManagementIcon() {
  return (
    <svg aria-hidden="true" className="h-8 w-8 sm:h-11 sm:w-11" viewBox="0 0 64 64">
      <circle cx="32" cy="19" r="9" fill="currentColor" />
      <circle cx="14" cy="25" r="7" fill="currentColor" opacity=".9" />
      <circle cx="50" cy="25" r="7" fill="currentColor" opacity=".9" />
      <path d="M20 48c0-12 5-19 12-19s12 7 12 19H20z" fill="currentColor" />
      <path d="M3 49c0-10 4-16 11-16 4 0 7 2 9 6-3 4-4 8-4 13H6a3 3 0 01-3-3zm58 0c0-10-4-16-11-16-4 0-7 2-9 6 3 4 4 8 4 13h13a3 3 0 003-3z" fill="currentColor" opacity=".9" />
      <path d="M29 31h6l-1.5 5 2.5 12-4 5-4-5 2.5-12-1.5-5z" fill="white" />
    </svg>
  );
}

function EmployeeIcon() {
  return (
    <svg aria-hidden="true" className="h-8 w-8 sm:h-11 sm:w-11" viewBox="0 0 64 64">
      <circle cx="27" cy="18" r="10" fill="currentColor" />
      <path d="M8 51c0-14 7-23 19-23 9 0 15 5 18 13H34a5 5 0 00-5 5v10H13a5 5 0 01-5-5z" fill="currentColor" />
      <rect x="33" y="39" width="27" height="19" rx="4" fill="currentColor" />
      <path d="M41 39v-3a3 3 0 013-3h5a3 3 0 013 3v3M33 47h27" fill="none" stroke="white" strokeWidth="2.5" />
      <rect x="44" y="45" width="5" height="5" rx="1" fill="white" />
    </svg>
  );
}

function RoleIcon({ name }) {
  if (name === "owner") return <OwnerIcon />;
  if (name === "management") return <ManagementIcon />;
  return <EmployeeIcon />;
}

function BuildingIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4 text-[#e32028]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path d="M5 21V7l7-4 7 4v14M3 21h18M9 9h1m4 0h1m-6 4h1m4 0h1m-6 4h1m4 0h1" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} />
    </svg>
  );
}

export default function WelcomePage() {
  const navigate = useNavigate();

  return (
    <main className="gb-welcome-shell bg-white text-[#111]">
      <div className="mx-auto flex h-full w-full max-w-5xl flex-col">
        <div className="flex min-h-0 flex-1 flex-col justify-center px-2.5 py-2 sm:px-8 sm:py-5">
          <header className="gb-welcome-header shrink-0 text-center">
            <img src={logo} alt="GoBright" className="mx-auto h-16 w-auto object-contain sm:h-24" />
            <div className="mx-auto mt-1.5 flex max-w-80 items-center gap-2 sm:mt-2.5 sm:max-w-md sm:gap-3">
              <span className="h-px flex-1 bg-[#dddddd]" />
              <span className="whitespace-nowrap text-[9px] font-semibold uppercase tracking-[0.13em] text-[#666] sm:text-[12px]">
                Employee Management Portal
              </span>
              <span className="h-px flex-1 bg-[#dddddd]" />
            </div>
          </header>

          <section className="gb-welcome-intro mt-3 shrink-0 text-center sm:mt-5">
            <h1 className="text-[28px] font-black tracking-[-0.04em] sm:text-[44px]">Welcome to GoBright</h1>
            <p className="mt-0.5 text-[11px] font-medium text-[#666] sm:mt-1.5 sm:text-[15px]">
              Please select your role to access your dashboard
            </p>
          </section>

          <section aria-label="Choose your role" className="gb-welcome-role-grid mx-auto mt-3 grid w-full max-w-3xl grid-cols-2 gap-2 overflow-hidden sm:mt-5 sm:gap-4">
            {ROLES.map((role) => (
              <article
                key={`${role.id}-${role.title}`}
                className="gb-welcome-card flex min-w-0 overflow-hidden flex-col items-center rounded-[5px] border border-[#e8e8e8] bg-white px-1.5 py-1.5 text-center shadow-[0_4px_14px_rgba(17,17,17,0.05)] sm:rounded-xl sm:px-3 sm:py-3.5"
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full sm:h-16 sm:w-16 ${role.iconStyle}`}>
                  <RoleIcon name={role.icon} />
                </span>

                <div className="mt-1 flex min-h-[34px] flex-col justify-center sm:mt-2 sm:min-h-[44px]">
                  <h2 className="text-[10px] font-black leading-[1.12] sm:text-[16px]">
                    {role.title}
                    {role.subtitle ? <span className="block">{role.subtitle}</span> : null}
                  </h2>
                </div>

                <p className="gb-welcome-description mt-0.5 min-h-[26px] text-[7.5px] font-medium leading-[1.3] text-[#555] sm:mt-1 sm:min-h-[38px] sm:text-[12px] sm:leading-[1.35]">
                  {role.description}
                </p>

                <div className="mt-1.5 flex min-h-[42px] w-full flex-wrap justify-center gap-1 sm:mt-2 sm:min-h-[48px]">
                  {role.loginNames.map((name) => (
                    <span key={name} className="max-w-full truncate rounded-full bg-[#f4f4f4] px-1.5 py-0.5 text-[7px] font-black text-[#555] sm:px-2 sm:text-[10px]">
                      {name}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => navigate(`/login/${role.id}`)}
                  className="mt-1.5 flex min-h-7 w-full items-center justify-center gap-1 rounded-[3px] bg-[#e50914] px-1 text-[9px] font-black text-white shadow-[0_3px_8px_rgba(229,9,20,0.24)] transition hover:bg-[#c80811] focus:outline-none focus:ring-4 focus:ring-red-100 sm:mt-2.5 sm:min-h-10 sm:gap-2 sm:rounded-md sm:text-[13px]"
                >
                  <LoginIcon />
                  Login
                </button>
              </article>
            ))}
          </section>
        </div>

        <footer className="gb-welcome-footer flex shrink-0 items-center justify-center gap-1.5 border-t border-[#e5e5e5] px-2 py-2 text-center text-[8px] font-medium text-[#666] sm:gap-3 sm:px-6 sm:py-3 sm:text-[11px]">
          <BuildingIcon />
          <span>© 2026 <strong className="text-[#e32028]">GoBright</strong> Solutions. All rights reserved.</span>
          <span className="h-3 w-px bg-[#d8d8d8]" />
          <span>Smart Management. Better Workplace.</span>
        </footer>
      </div>
    </main>
  );
}
