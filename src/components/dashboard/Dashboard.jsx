import { useEffect, useMemo, useState } from "react";
import axios from "axios";

import Sidebar from "./Sidebar";
import DashboardHeader from "./DashboardHeader";
import StatsCards from "./StatsCards";
import TaskOverview from "./TaskOverview";
import RecentActivity from "./RecentActivity";
import {
  fetchWorkspaceData,
  updateMockTaskStatus,
} from "../../services/mockApiService";

function Dashboard({ onCreateTask, onLogout, createdTasks = [] }) {
  const [activePage, setActivePage] = useState("Dashboard");
  const [apiTasks, setApiTasks] = useState([]);
  const [activities, setActivities] = useState([]);
  const [users, setUsers] = useState([]);
  const [taskLimit, setTaskLimit] = useState(12);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [lastSynced, setLastSynced] = useState(null);
  const [updatingTaskId, setUpdatingTaskId] = useState(null);
  const [statusOverrides, setStatusOverrides] = useState({});
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    fetchWorkspaceData({ limit: taskLimit, signal: controller.signal })
      .then((data) => {
        setApiTasks(data.tasks);
        setActivities(data.activities);
        setUsers(data.users);
        setLastSynced(data.fetchedAt);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (axios.isCancel(err) || err.code === "ERR_CANCELED") {
          return;
        }
        setError(err.message || "Failed to load workspace data from Mock API.");
        setLoading(false);
      });

    return () => controller.abort();
  }, [taskLimit, reloadTick]);

  const handleRefresh = () => {
    setLoading(true);
    setError(null);
    setActionError(null);
    setReloadTick((prev) => prev + 1);
  };

  const handleTaskLimitChange = (nextLimit) => {
    setLoading(true);
    setError(null);
    setTaskLimit(nextLimit);
  };

  const handleToggleStatus = async (task, nextStatus) => {
    setUpdatingTaskId(task.id);
    setActionError(null);

    try {
      await updateMockTaskStatus(task.id, nextStatus);
      setStatusOverrides((prev) => ({
        ...prev,
        [task.id]: nextStatus,
      }));
    } catch (err) {
      setActionError(err.message || "Could not update task status.");
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const tasks = useMemo(() => {
    const combined = [...createdTasks, ...apiTasks];
    return combined.map((task) =>
      statusOverrides[task.id]
        ? {
            ...task,
            status: statusOverrides[task.id],
            completed: statusOverrides[task.id] === "Completed",
          }
        : task
    );
  }, [createdTasks, apiTasks, statusOverrides]);

  return (
    <div className="min-h-screen bg-[#FAF3E1] flex">
      {/* SIDEBAR */}
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        onLogout={onLogout}
      />

      {/* MAIN CONTENT */}
      <div className="flex-1 min-w-0">
        {/* HEADER */}
        <DashboardHeader
          activePage={activePage}
          onCreateTask={onCreateTask}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        {/* DASHBOARD CONTENT */}
        <main className="p-6 md:p-10 space-y-8">
          {/* WELCOME & API CONTROLS */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-[#222222]">
                Good Morning! 👋
              </h2>

              <p className="text-gray-500 mt-2 text-sm">
                Connected to JSONPlaceholder Mock REST API via Axios.
                {lastSynced && (
                  <span className="ml-2 text-xs font-semibold text-[#FA8112]">
                    Last synced: {lastSynced}
                  </span>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 bg-white border border-[#F5E7C6] rounded-xl px-3.5 py-2 text-sm text-[#222222]">
                <span className="text-gray-500 font-medium">Fetch limit:</span>
                <select
                  value={taskLimit}
                  onChange={(e) => handleTaskLimitChange(Number(e.target.value))}
                  className="bg-transparent font-semibold outline-none"
                  aria-label="Task fetch limit"
                >
                  <option value={6}>6 tasks</option>
                  <option value={12}>12 tasks</option>
                  <option value={20}>20 tasks</option>
                </select>
              </label>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={loading}
                className="px-4 py-2.5 rounded-xl bg-white border border-[#F5E7C6] text-sm font-semibold text-[#222222] hover:bg-[#F5E7C6] transition disabled:opacity-60 flex items-center gap-2"
              >
                <span className={loading ? "animate-spin inline-block" : ""}>
                  ↻
                </span>
                {loading ? "Syncing..." : "Refresh Data"}
              </button>
            </div>
          </div>

          {/* INLINE ERROR BANNER */}
          {(error || actionError) && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <p className="text-sm font-medium text-red-700">
                {error || actionError}
              </p>

              <button
                type="button"
                onClick={handleRefresh}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition self-start sm:self-auto"
              >
                Retry Sync
              </button>
            </div>
          )}

          {/* TEAM VIEW */}
          {activePage === "Team" ? (
            <section className="bg-white rounded-2xl border border-[#F5E7C6] shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-[#222222]">
                    Workspace Team
                  </h2>
                  <p className="text-sm text-gray-500 mt-1">
                    Team directory fetched from Mock API `/users` endpoint.
                  </p>
                </div>
                <span className="text-sm font-semibold text-[#FA8112]">
                  {users.length} Members
                </span>
              </div>

              {loading && users.length === 0 ? (
                <p className="text-sm text-gray-500">Loading team members...</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {users.map((member) => (
                    <div
                      key={member.id}
                      className="p-4 rounded-xl border border-[#F5E7C6] bg-[#FAF3E1]/40"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#FA8112] to-[#f5a623] text-white font-bold flex items-center justify-center">
                          {member.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-[#222222] truncate">
                            {member.name}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {member.email}
                          </p>
                        </div>
                      </div>
                      <p className="mt-3 text-xs text-gray-600">
                        {member.company?.name} • {member.address?.city}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ) : (
            <>
              {/* STATISTICS */}
              <StatsCards tasks={tasks} loading={loading} />

              {/* TASK OVERVIEW */}
              <TaskOverview
                tasks={tasks}
                loading={loading}
                error={error}
                onRetry={handleRefresh}
                onToggleStatus={handleToggleStatus}
                updatingTaskId={updatingTaskId}
                searchQuery={searchQuery}
              />

              {/* RECENT ACTIVITY */}
              {activePage !== "My Tasks" && (
                <RecentActivity
                  activities={activities}
                  loading={loading}
                  error={error}
                  onRetry={handleRefresh}
                  searchQuery={searchQuery}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default Dashboard;
