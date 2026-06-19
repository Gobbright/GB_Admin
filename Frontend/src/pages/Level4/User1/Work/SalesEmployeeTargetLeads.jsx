import { useEffect, useState, useMemo } from "react";
import Avatar3D from "../../../../components/Shared/UI/Avatar3D";
import { showErrorToast } from "../../../../components/Shared/UI/Toast";

const API = import.meta.env.VITE_ATTENDANCE_API_URL || "/api";

function formatDate(date) {
  if (!date) return "--";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const statusColors = {
  new: "bg-blue-100 text-blue-700",
  contacted: "bg-purple-100 text-purple-700",
  qualified: "bg-amber-100 text-amber-700",
  negotiation: "bg-orange-100 text-orange-700",
  closed: "bg-green-100 text-green-700",
  lost: "bg-red-100 text-red-700",
};

export default function SalesEmployeeTargetLeads() {
  const [userInfo] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("gb_user")) || {};
    } catch {
      return {};
    }
  });

  const [activeTab, setActiveTab] = useState("target");
  const [leads, setLeads] = useState([]);
  const [target, setTarget] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [userInfo]);

  async function fetchData() {
    try {
      setLoading(true);
      const userId = userInfo.employeeId || userInfo.userId;

      // Fetch leads
      const leadsRes = await fetch(`${API}/leads?employeeId=${userId}`, {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
        },
      });
      const leadsData = await leadsRes.json();
      setLeads(leadsData.leads || []);

      // Fetch target (if exists)
      try {
        const targetRes = await fetch(`${API}/sales-targets/${userId}`, {
          headers: {
            Authorization: `Bearer ${sessionStorage.getItem("gb_auth_token") || ""}`,
          },
        });
        const targetData = await targetRes.json();
        if (targetData.success && targetData.target) {
          setTarget(targetData.target);
        }
      } catch (e) {
        console.log("No target found or error:", e.message);
      }
    } catch (e) {
      console.error("Failed to fetch data:", e);
      showErrorToast("Failed to load data");
    } finally {
      setLoading(false);
    }
  }

  const leadsStats = useMemo(() => {
    const total = leads.length;
    const closed = leads.filter(l => l.status === "closed").length;
    const qualified = leads.filter(l => l.status === "qualified").length;
    const totalValue = leads.reduce((sum, l) => sum + (Number(l.value) || 0), 0);

    return { total, closed, qualified, totalValue };
  }, [leads]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-100">
        <p className="font-semibold text-gray-700">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Target & My Leads</h1>
          <p className="mt-2 text-sm sm:text-base text-gray-600">
            View your sales target and track all your leads progress
          </p>
        </div>

        {/* Tabs */}
        <div className="mb-6 grid grid-cols-2 sm:grid-cols-2 gap-3 sm:gap-4">
          <button
            onClick={() => setActiveTab("target")}
            className={`px-4 py-3 rounded-lg font-semibold text-sm sm:text-base transition-all duration-200 ${
              activeTab === "target"
                ? "bg-blue-600 text-white shadow-lg"
                : "bg-white text-gray-700 border border-gray-300 hover:border-gray-400"
            }`}
          >
            Target
          </button>
          <button
            onClick={() => setActiveTab("leads")}
            className={`px-4 py-3 rounded-lg font-semibold text-sm sm:text-base transition-all duration-200 ${
              activeTab === "leads"
                ? "bg-blue-600 text-white shadow-lg"
                : "bg-white text-gray-700 border border-gray-300 hover:border-gray-400"
            }`}
          >
            My Leads ({leads.length})
          </button>
        </div>

        {/* Target Tab */}
        {activeTab === "target" && (
          <div className="space-y-6">
            {target ? (
              <>
                {/* Target Card */}
                <div className="rounded-xl bg-white p-6 sm:p-8 shadow-md border border-gray-200">
                  <h2 className="text-xl font-bold text-gray-900 mb-6">Sales Target</h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {/* Target Amount */}
                    <div className="rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 p-6 border border-blue-200">
                      <p className="text-sm font-semibold text-blue-700 uppercase">Target Amount</p>
                      <p className="text-3xl sm:text-4xl font-bold text-blue-900 mt-2">
                        ₹{Number(target.targetAmount || 0).toLocaleString("en-IN")}
                      </p>
                      <p className="text-xs text-blue-600 mt-2">{target.month || "Current Month"}</p>
                    </div>

                    {/* Achieved Amount */}
                    <div className="rounded-lg bg-gradient-to-br from-green-50 to-green-100 p-6 border border-green-200">
                      <p className="text-sm font-semibold text-green-700 uppercase">Achieved</p>
                      <p className="text-3xl sm:text-4xl font-bold text-green-900 mt-2">
                        ₹{leadsStats.totalValue.toLocaleString("en-IN")}
                      </p>
                      <p className="text-xs text-green-600 mt-2">
                        {leadsStats.closed} Closed Deals
                      </p>
                    </div>

                    {/* Progress */}
                    <div className="sm:col-span-2 rounded-lg bg-gradient-to-br from-amber-50 to-amber-100 p-6 border border-amber-200">
                      <p className="text-sm font-semibold text-amber-700 uppercase">Progress</p>
                      <div className="mt-4">
                        <div className="flex justify-between mb-2">
                          <span className="font-bold text-amber-900">
                            {Math.round((leadsStats.totalValue / (target.targetAmount || 1)) * 100)}%
                          </span>
                          <span className="text-sm text-amber-700">
                            of ₹{Number(target.targetAmount || 0).toLocaleString("en-IN")}
                          </span>
                        </div>
                        <div className="w-full bg-amber-200 rounded-full h-3">
                          <div
                            className="bg-amber-600 h-3 rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.min(
                                (leadsStats.totalValue / (target.targetAmount || 1)) * 100,
                                100
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Remaining */}
                    <div className="sm:col-span-2 rounded-lg bg-gradient-to-br from-purple-50 to-purple-100 p-6 border border-purple-200">
                      <p className="text-sm font-semibold text-purple-700 uppercase">Remaining</p>
                      <p className="text-2xl sm:text-3xl font-bold text-purple-900 mt-2">
                        ₹{Math.max(0, (target.targetAmount || 0) - leadsStats.totalValue).toLocaleString("en-IN")}
                      </p>
                      <p className="text-xs text-purple-600 mt-2">
                        {Math.max(0, leadsStats.total - leadsStats.closed)} Potential Deals
                      </p>
                    </div>
                  </div>

                  {/* Statistics */}
                  <div className="mt-8 pt-8 border-t border-gray-200">
                    <h3 className="font-bold text-gray-900 mb-4">Lead Statistics</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div className="rounded-lg bg-gray-50 p-4 border border-gray-200">
                        <p className="text-xs font-semibold text-gray-600 uppercase">Total Leads</p>
                        <p className="text-2xl font-bold text-gray-900 mt-1">{leadsStats.total}</p>
                      </div>
                      <div className="rounded-lg bg-green-50 p-4 border border-green-200">
                        <p className="text-xs font-semibold text-green-600 uppercase">Closed</p>
                        <p className="text-2xl font-bold text-green-700 mt-1">{leadsStats.closed}</p>
                      </div>
                      <div className="rounded-lg bg-amber-50 p-4 border border-amber-200">
                        <p className="text-xs font-semibold text-amber-600 uppercase">Qualified</p>
                        <p className="text-2xl font-bold text-amber-700 mt-1">{leadsStats.qualified}</p>
                      </div>
                      <div className="rounded-lg bg-blue-50 p-4 border border-blue-200">
                        <p className="text-xs font-semibold text-blue-600 uppercase">Avg Value</p>
                        <p className="text-2xl font-bold text-blue-700 mt-1">
                          ₹{leadsStats.total > 0
                            ? Math.round(leadsStats.totalValue / leadsStats.total).toLocaleString("en-IN")
                            : 0}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-xl bg-white p-8 sm:p-12 shadow-md border border-gray-200 text-center">
                <p className="font-semibold text-gray-900">No target assigned yet</p>
                <p className="text-sm text-gray-600 mt-2">Please contact your manager to get assigned a target</p>
              </div>
            )}
          </div>
        )}

        {/* My Leads Tab */}
        {activeTab === "leads" && (
          <div className="rounded-xl bg-white shadow-md border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-700">Lead Info</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-700">Company</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-700">Contact</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-700">Value</th>
                    <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-700">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {leads.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 sm:px-6 py-8 text-center text-gray-600">
                        No leads yet. Create one to get started!
                      </td>
                    </tr>
                  ) : (
                    leads.map((lead) => (
                      <tr key={lead._id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 sm:px-6 py-4">
                          <div className="flex items-center gap-3">
                            <Avatar3D name={lead.leadName} size="sm" />
                            <div>
                              <p className="font-semibold text-gray-900">{lead.leadName}</p>
                              <p className="text-xs text-gray-600">{formatDate(lead.createdAt)}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 sm:px-6 py-4">
                          <p className="text-sm text-gray-700">{lead.companyName || "-"}</p>
                        </td>
                        <td className="px-4 sm:px-6 py-4">
                          <div className="text-sm text-gray-700">
                            <p>{lead.contactPerson || "-"}</p>
                            <p className="text-xs text-gray-600">{lead.email || "-"}</p>
                          </div>
                        </td>
                        <td className="px-4 sm:px-6 py-4">
                          <p className="text-sm font-semibold text-gray-900">₹{Number(lead.value || 0).toLocaleString("en-IN")}</p>
                        </td>
                        <td className="px-4 sm:px-6 py-4">
                          <span
                            className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                              statusColors[lead.status] || statusColors.new
                            }`}
                          >
                            {lead.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
