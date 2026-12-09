import { useEffect, useState } from "react";
import { getTaskLogs } from "../../services/adminService";

function TaskLogsView() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchTaskLogs = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getTaskLogs(100);
      setLogs(data.taskLogs || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load task logs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTaskLogs();
  }, []);

  return (
    <section className="bg-white rounded-2xl border border-[#F5E7C6] p-6 shadow-sm space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#222222]">Task Activity Logs</h2>
          <p className="text-sm text-gray-500 mt-1">
            Complete history of task creation, status changes, updates, and deletions.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchTaskLogs}
          className="px-4 py-2 rounded-xl bg-[#FAF3E1] text-sm font-semibold text-[#222222] hover:bg-[#F5E7C6]"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-500 py-8 text-center">Loading task logs...</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#F5E7C6] text-gray-500 text-xs uppercase">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Task</th>
                <th className="py-3 px-4">Performed By</th>
                <th className="py-3 px-4">Assigned To</th>
                <th className="py-3 px-4">Changes / Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5E7C6]/60">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-gray-500">
                    No task logs recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log._id} className="hover:bg-[#FAF3E1]/40">
                    <td className="py-3 px-4 text-gray-600 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          log.action === "CREATED"
                            ? "bg-green-100 text-green-700"
                            : log.action === "DELETED"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#222222]">
                      {log.taskTitle}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#222222]">
                        {log.actorName}
                      </div>
                      <div className="text-xs text-gray-500">
                        {log.actorEmail} ({log.actorRole})
                      </div>
                    </td>
                    <td className="py-3 px-4 text-gray-700">
                      {log.targetUser || "—"}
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
    </section>
  );
}

export default TaskLogsView;
