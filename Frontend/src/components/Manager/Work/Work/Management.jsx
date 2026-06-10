import { useEffect, useState } from "react";

const STORAGE_KEY = "gb_sales_accounts";

const INITIAL_ACCOUNTS = [
  { id: "account-admin", name: "Admin", username: "admin", role: "Admin", type: "Fixed", protected: true },
  { id: "account-thangadurai", name: "Thangadurai", username: "thangadurai", role: "Executive", type: "Fixed" },
  { id: "account-vignesh", name: "Vignesh", username: "vignesh", role: "Executive", type: "Fixed" },
];

const MANAGEMENT_TABS = [
  { id: "accounts", label: "User Accounts", icon: "👥" },
  { id: "create", label: "Create Account", icon: "+" },
];

const emptyAccount = {
  name: "",
  username: "",
  password: "",
  role: "Executive",
  type: "Fixed",
};

const inputCls =
  "h-12 w-full rounded-xl border border-[#eadcda] bg-[#fbf7f7] px-4 text-base text-black outline-none transition placeholder:text-[#6f7278] focus:border-[#a00000] focus:ring-2 focus:ring-[#a00000]/10";

function loadAccounts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_ACCOUNTS));
      return INITIAL_ACCOUNTS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_ACCOUNTS;
  } catch {
    return INITIAL_ACCOUNTS;
  }
}

function RoleBadge({ role }) {
  const cls = role === "Admin" ? "bg-[#e7f1fb] text-[#00507f]" : "bg-[#e6f7ef] text-[#007847]";
  return <span className={`rounded-full px-3 py-1 text-sm font-bold ${cls}`}>{role}</span>;
}

export default function Management() {
  const [activeTab, setActiveTab] = useState("accounts");
  const [accounts, setAccounts] = useState([]);
  const [form, setForm] = useState(emptyAccount);
  const [editingAccount, setEditingAccount] = useState(null);

  useEffect(() => {
    setAccounts(loadAccounts());
  }, []);

  function saveAccounts(nextAccounts) {
    setAccounts(nextAccounts);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextAccounts));
  }

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleCreate(e) {
    e.preventDefault();
    const nextAccount = {
      ...form,
      id: crypto.randomUUID(),
      username: form.username.trim().toLowerCase(),
      type: form.role === "Admin" ? "Fixed" : form.type,
    };
    saveAccounts([...accounts, nextAccount]);
    setForm(emptyAccount);
    setActiveTab("accounts");
  }

  function handleEdit(account) {
    setEditingAccount({ ...account });
    setActiveTab("accounts");
  }

  function handleUpdate(e) {
    e.preventDefault();
    saveAccounts(accounts.map((account) => (account.id === editingAccount.id ? editingAccount : account)));
    setEditingAccount(null);
  }

  function handleDelete(account) {
    if (account.protected) return;
    if (!window.confirm(`Delete account ${account.name}?`)) return;
    saveAccounts(accounts.filter((item) => item.id !== account.id));
  }

  return (
    <div className="min-h-full bg-[#fbf7f7] px-4 py-6 md:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-7 flex items-center gap-2">
          <span className="text-2xl" aria-hidden="true">⚙️</span>
          <h2 className="text-2xl font-bold text-[#5a0000]">Admin Management</h2>
        </div>

        <div className="mb-5 border-b border-[#eadcda]">
          <div className="flex flex-wrap items-center gap-5">
            {MANAGEMENT_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex h-12 items-center gap-2 border-b-2 px-2 text-base font-semibold transition-colors ${
                  activeTab === tab.id
                    ? "border-[#a00000] text-[#a00000]"
                    : "border-transparent text-[#5d4650] hover:text-[#a00000]"
                }`}
              >
                <span aria-hidden="true">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {editingAccount && (
          <section className="mb-5 rounded-2xl border border-[#f1dfdd] bg-white p-6 shadow-[0_8px_22px_rgba(90,0,0,0.12)]">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h3 className="text-xl font-bold text-[#5a0000]">Edit Account</h3>
              <button type="button" onClick={() => setEditingAccount(null)} className="rounded-full border border-[#eadcda] px-4 py-1.5 text-sm font-bold text-black">Cancel</button>
            </div>
            <form onSubmit={handleUpdate} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-bold uppercase tracking-wide text-[#5d4650]">Full Name</label>
                <input value={editingAccount.name} onChange={(e) => setEditingAccount({ ...editingAccount, name: e.target.value })} className={inputCls} required />
              </div>
              <div>
                <label className="mb-2 block text-sm font-bold uppercase tracking-wide text-[#5d4650]">Username</label>
                <input value={editingAccount.username} onChange={(e) => setEditingAccount({ ...editingAccount, username: e.target.value })} className={inputCls} required disabled={editingAccount.protected} />
              </div>
              <div>
                <label className="mb-2 block text-sm font-bold uppercase tracking-wide text-[#5d4650]">Role</label>
                <select value={editingAccount.role} onChange={(e) => setEditingAccount({ ...editingAccount, role: e.target.value })} className={inputCls} disabled={editingAccount.protected}>
                  <option>Executive</option>
                  <option>Admin</option>
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-bold uppercase tracking-wide text-[#5d4650]">Type</label>
                <select value={editingAccount.type} onChange={(e) => setEditingAccount({ ...editingAccount, type: e.target.value })} className={inputCls}>
                  <option>Fixed</option>
                  <option>Open/Flexible</option>
                </select>
              </div>
              <button type="submit" className="rounded-xl bg-[#a00000] px-6 py-3 text-base font-bold text-white transition hover:bg-[#7d0000] sm:col-span-2">
                Save Account
              </button>
            </form>
          </section>
        )}

        {activeTab === "accounts" && (
          <section className="rounded-2xl border border-[#f1dfdd] bg-white p-6 shadow-[0_8px_22px_rgba(90,0,0,0.12)]">
            <div className="mb-6 flex items-center gap-2">
              <span className="text-xl" aria-hidden="true">👥</span>
              <h3 className="text-xl font-bold text-[#5a0000]">Active Accounts</h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] overflow-hidden rounded-xl text-left">
                <thead>
                  <tr className="bg-[#a00000] text-sm uppercase text-white">
                    <th className="rounded-tl-xl px-4 py-4 font-bold">Name</th>
                    <th className="px-4 py-4 font-bold">Username</th>
                    <th className="px-4 py-4 font-bold">Role</th>
                    <th className="px-4 py-4 font-bold">Type</th>
                    <th className="rounded-tr-xl px-4 py-4 font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eadcda]">
                  {accounts.map((account) => (
                    <tr key={account.id}>
                      <td className="px-4 py-4 text-base font-bold text-black">{account.name}</td>
                      <td className="px-4 py-4 font-mono text-sm text-black">{account.username}</td>
                      <td className="px-4 py-4"><RoleBadge role={account.role} /></td>
                      <td className="px-4 py-4 text-base text-[#5d4650]">{account.type}</td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button type="button" onClick={() => handleEdit(account)} className="rounded-full border border-[#eadcda] px-4 py-1.5 text-sm font-bold text-black transition hover:bg-[#fff7f7]">
                            Edit
                          </button>
                          {account.protected ? (
                            <span className="px-2 py-1.5 text-sm text-[#a56f6f]">Protected</span>
                          ) : (
                            <button type="button" onClick={() => handleDelete(account)} className="rounded-full bg-[#c9342c] px-4 py-1.5 text-sm font-bold text-white transition hover:bg-[#a92b25]">
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === "create" && (
          <section className="rounded-2xl border border-[#f1dfdd] bg-white p-6 shadow-[0_8px_22px_rgba(90,0,0,0.12)]">
            <div className="mb-7 flex items-center gap-2">
              <span className="text-2xl font-bold text-[#6b46c1]" aria-hidden="true">+</span>
              <h3 className="text-xl font-bold text-[#5a0000]">Create New Account</h3>
            </div>

            <form onSubmit={handleCreate} className="max-w-[625px]">
              <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-bold uppercase tracking-wide text-[#5d4650]">Full Name</label>
                  <input className={inputCls} type="text" placeholder="Employee full name" value={form.name} onChange={(e) => setField("name", e.target.value)} required />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-bold uppercase tracking-wide text-[#5d4650]">Username</label>
                  <input className={inputCls} type="text" placeholder="Login username" value={form.username} onChange={(e) => setField("username", e.target.value)} required />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-bold uppercase tracking-wide text-[#5d4650]">Password</label>
                  <input className={inputCls} type="password" placeholder="Set password" value={form.password} onChange={(e) => setField("password", e.target.value)} required />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-bold uppercase tracking-wide text-[#5d4650]">Role</label>
                  <select className={inputCls} value={form.role} onChange={(e) => setField("role", e.target.value)}>
                    <option>Executive</option>
                    <option>Admin</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-bold uppercase tracking-wide text-[#5d4650]">Type</label>
                  <select className={inputCls} value={form.type} onChange={(e) => setField("type", e.target.value)}>
                    <option>Fixed</option>
                    <option>Open/Flexible</option>
                  </select>
                </div>
              </div>

              <hr className="my-6 border-[#eadcda]" />

              <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#a00000] px-6 py-3 text-base font-bold text-white transition hover:bg-[#7d0000]">
                <span className="text-xl text-[#7c5cff]" aria-hidden="true">+</span>
                Create Account
              </button>
            </form>
          </section>
        )}
      </div>
    </div>
  );
}
