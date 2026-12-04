import { useEffect, useState } from "react";

import Sidebar from "./Sidebar";
import DashboardHeader from "./DashboardHeader";
import StatsCards from "./StatsCards";
import TaskOverview from "./TaskOverview";
import RecentActivity from "./RecentActivity";
import UserManager from "../UserManager";
import Employee from "../Employee";
import AiAssistant from "../AiAssistant";
import {
  deleteTask,
  getTasks,
  updateTask,
} from "../../services/taskService";

function Dashboard({ onCreateTask, onLogout }) {
  const [activePage, setActivePage] = useState("Dashboard");
  const [tasks, setTasks] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [lastSynced, setLastSynced] = useState(null);
  const [busyTaskId, setBusyTaskId] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;

    getTasks()
      .then((list) => {
        if (!active) return;
        setTasks(list);
        setLastSynced(
          new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        );
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.response?.data?.message ||
            "Could not connect to the backend (/api/tasks). Ensure backend and MongoDB Atlas are running."
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadTick]);

  const handleRefresh = () => {
    setLoading(true);
    setError(null);
    setActionError(null);
    setReloadTick((prev) => prev + 1);
  };

  const handleUpdateTask = async (taskId, payload) => {
    setBusyTaskId(taskId);
    setActionError(null);

    try {
      const updated = await updateTask(taskId, payload);
      setTasks((prev) =>
        prev.map((item) => (item._id === taskId ? updated : item))
      );
      return true;
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Could not update task in MongoDB."
      );
      return false;
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm("Are you sure you want to delete this task?")) {
      return;
    }

    setBusyTaskId(taskId);
    setActionError(null);

    try {
      await deleteTask(taskId);
      setTasks((prev) => prev.filter((item) => item._id !== taskId));
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Could not delete task from MongoDB."
      );
    } finally {
      setBusyTaskId(null);
    }
  };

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
          onBackHome={onLogout}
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
                Connected to MongoDB Atlas (pulseworksDB) via Express & Axios.
                {lastSynced && (
                  <span className="ml-2 text-xs font-semibold text-[#FA8112]">
                    Last synced: {lastSynced}
                  </span>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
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

          {/* TAB VIEWS */}
          {activePage === "AI Assistant" ? (
            <AiAssistant tasks={tasks} />
          ) : activePage === "Team" ? (
            <UserManager />
          ) : activePage === "Employees" ? (
            <Employee />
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
                onUpdateTask={handleUpdateTask}
                onDeleteTask={handleDeleteTask}
                busyTaskId={busyTaskId}
                searchQuery={searchQuery}
              />

              {/* RECENT ACTIVITY */}
              {activePage !== "My Tasks" && (
                <RecentActivity
                  tasks={tasks}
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
