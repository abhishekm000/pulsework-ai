import { useEffect, useState } from "react";
import { getAuditLogs } from "../../services/adminService";

function AuditLogsView() {
  const [auditLogs, setAuditLogs] = useState([]);
  const [loginHistory, setLoginHistory] = useState([]);
  const [tab, setTab] = useState("sessions"); // "sessions" | "actions"
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAuditLogs(100);
      setAuditLogs(data.auditLogs || []);
      setLoginHistory(data.loginHistory || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load audit logs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  return (
    <section className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#F5E7C6] p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-[#222222]">
              Audit & Session Logs
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Track who logged in, logout times, and all actions performed across the platform.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("sessions")}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                tab === "sessions"
                  ? "bg-[#FA8112] text-white"
                  : "bg-[#FAF3E1] text-[#222222] hover:bg-[#F5E7C6]"
              }`}
            >
              Login & Logout Times ({loginHistory.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("actions")}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                tab === "actions"
                  ? "bg-[#FA8112] text-white"
                  : "bg-[#FAF3E1] text-[#222222] hover:bg-[#F5E7C6]"
              }`}
            >
              Activity Audit ({auditLogs.length})
            </button>
            <button
              type="button"
              onClick={fetchLogs}
              className="px-4 py-2 rounded-xl bg-white border border-[#F5E7C6] text-sm font-semibold hover:bg-[#FAF3E1]"
            >
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-gray-500 py-8 text-center">Loading logs...</p>
        ) : tab === "sessions" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#F5E7C6] text-gray-500 text-xs uppercase">
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Login Time</th>
                  <th className="py-3 px-4">Logout Time</th>
                  <th className="py-3 px-4">Device / IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5E7C6]/60">
                {loginHistory.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-gray-500">
                      No login history recorded yet.
                    </td>
                  </tr>
                ) : (
                  loginHistory.map((item) => (
                    <tr key={item._id} className="hover:bg-[#FAF3E1]/40">
                      <td className="py-3 px-4 font-semibold text-[#222222]">
                        {item.email}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-bold capitalize ${
                            item.status === "success"
                              ? "bg-green-100 text-green-700"
                              : item.status === "blocked"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {item.status}
                        </span>
                        {item.failureReason && (
                          <span className="ml-2 text-xs text-gray-500">
                            ({item.failureReason})
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-700">
                        {new Date(item.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-gray-700">
                        {item.logoutAt
                          ? new Date(item.logoutAt).toLocaleString()
                          : item.status === "success"
                          ? "Active / Not logged out"
                          : "—"}
                      </td>
                      <td className="py-3 px-4 text-xs text-gray-500">
                        {item.deviceName} • {item.ipAddress}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#F5E7C6] text-gray-500 text-xs uppercase">
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Resource</th>
                  <th className="py-3 px-4">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5E7C6]/60">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-gray-500">
                      No audit events recorded yet.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log._id} className="hover:bg-[#FAF3E1]/40">
                      <td className="py-3 px-4 text-gray-600 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#222222]">
                          {log.actorEmail}
                        </div>
                        <div className="text-xs text-gray-500 capitalize">
                          {log.actorRole}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-1 rounded-lg bg-[#FAF3E1] text-[#222222] text-xs font-bold">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-700">
                        {log.resourceType}
                      </td>
                      <td className="py-3 px-4 text-xs text-gray-500 max-w-xs truncate">
                        {log.details && Object.keys(log.details).length > 0
                          ? JSON.stringify(log.details)
                          : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

export default AuditLogsView;
