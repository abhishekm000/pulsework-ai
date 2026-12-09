import { useEffect, useState } from "react";

import Sidebar from "./Sidebar";
import DashboardHeader from "./DashboardHeader";
import StatsCards from "./StatsCards";
import TaskOverview from "./TaskOverview";
import RecentActivity from "./RecentActivity";
import UserManager from "../UserManager";
import AiAssistant from "../AiAssistant";
import NewTask from "../NewTask";
import AuditLogsView from "./AuditLogsView";
import TaskLogsView from "./TaskLogsView";
import NotificationsView from "./NotificationsView";
import SettingsView from "./SettingsView";
import ProjectsCalendarPanel from "./ProjectsCalendarPanel";
import AnalyticsPanel from "./AnalyticsPanel";
import TeamsView from "./TeamsView";
import { useAuth } from "../../context/AuthContext";
import { getAdminOverview } from "../../services/adminService";
import { getNotifications } from "../../services/notificationService";
import { connectSocket } from "../../services/socketService";
import {
  deleteTask,
  getTasks,
  updateTask,
} from "../../services/taskService";

function Dashboard({ onCreateTask, onLogout, onBackHome }) {
  const { user, isAdmin } = useAuth();
  const [activePage, setActivePage] = useState("Dashboard");
  const [tasks, setTasks] = useState([]);
  const [adminOverview, setAdminOverview] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [lastSynced, setLastSynced] = useState(null);
  const [busyTaskId, setBusyTaskId] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [liveToast, setLiveToast] = useState(null);

  useEffect(() => {
    const socket = connectSocket();

    const onTaskCreated = (task) => {
      if (!task?._id) return;
      setTasks((prev) =>
        prev.some((t) => t._id === task._id) ? prev : [task, ...prev]
      );
    };

    const onTaskUpdated = (task) => {
      if (!task?._id) return;
      setTasks((prev) => prev.map((t) => (t._id === task._id ? task : t)));
    };

    const onTaskDeleted = ({ _id }) => {
      if (!_id) return;
      setTasks((prev) => prev.filter((t) => t._id !== _id));
    };

    const onNotification = (notif) => {
      setUnreadCount((prev) => prev + 1);
      if (notif?.title) {
        setLiveToast(`${notif.title}: ${notif.message || ""}`);
        setTimeout(() => setLiveToast(null), 5000);
      }
    };

    socket.on("task:created", onTaskCreated);
    socket.on("task:updated", onTaskUpdated);
    socket.on("task:deleted", onTaskDeleted);
    socket.on("notification:new", onNotification);

    return () => {
      socket.off("task:created", onTaskCreated);
      socket.off("task:updated", onTaskUpdated);
      socket.off("task:deleted", onTaskDeleted);
      socket.off("notification:new", onNotification);
    };
  }, []);

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        const list = await getTasks();
        if (!active) return;
        setTasks(list);

        if (isAdmin) {
          const ov = await getAdminOverview().catch(() => null);
          if (active && ov?.overview) {
            setAdminOverview(ov.overview);
          }
        } else {
          const notif = await getNotifications().catch(() => null);
          if (active && notif) {
            setUnreadCount(notif.unreadCount || 0);
          }
        }

        setLastSynced(
          new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        );
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err.response?.data?.message ||
            "Could not connect to the backend (/api/tasks). Ensure backend and MongoDB Atlas are running."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadData();
    return () => {
      active = false;
    };
  }, [reloadTick, isAdmin]);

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
      {/* SIDEBAR (Sticky with permanent Logout at bottom) */}
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        onLogout={onLogout}
        isAdmin={isAdmin}
        unreadCount={unreadCount}
      />

      {/* MAIN CONTENT */}
      <div className="flex-1 min-w-0">
        <DashboardHeader
          activePage={activePage}
          onCreateTask={() => setActivePage("Create Task")}
          onBackHome={onBackHome}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          user={user}
        />

        <main className="p-6 md:p-10 space-y-8">
          {/* WELCOME & API CONTROLS */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-[#222222]">
                Welcome, {user?.name || "User"} 👋
              </h2>

              <p className="text-gray-500 mt-1 text-sm">
                {isAdmin
                  ? "Admin Control Center — manage employees, tasks, audit logs, and task logs."
                  : "Employee Workspace — manage your tasks, AI assistant, and notifications."}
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

          {/* LIVE SOCKET.IO TOAST */}
          {liveToast && (
            <div
              role="status"
              className="rounded-2xl border border-[#FA8112]/40 bg-white px-5 py-3.5 shadow-md flex items-center justify-between gap-3"
            >
              <p className="text-sm font-semibold text-[#222222]">
                🔔 {liveToast}
              </p>
              <button
                type="button"
                onClick={() => setLiveToast(null)}
                className="text-xs font-bold text-[#FA8112] hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}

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
          {activePage === "Create Task" ? (
            <NewTask
              onGoToDashboard={() => setActivePage("Tasks")}
              onTaskCreated={() => handleRefresh()}
            />
          ) : activePage === "Tasks" ? (
            <div className="space-y-6">
              <TaskOverview
                tasks={tasks}
                loading={loading}
                error={error}
                onRetry={handleRefresh}
                onUpdateTask={handleUpdateTask}
                onDeleteTask={handleDeleteTask}
                busyTaskId={busyTaskId}
                searchQuery={searchQuery}
                isAdmin={isAdmin}
              />
              <ProjectsCalendarPanel
                tasks={tasks}
                isAdmin={isAdmin}
                onUpdateTask={handleUpdateTask}
              />
            </div>
          ) : activePage === "Teams" ? (
            <TeamsView isAdmin={isAdmin} onTasksChanged={handleRefresh} />
          ) : activePage === "AI Assistant" ? (
            <AiAssistant tasks={tasks} onTasksCreated={handleRefresh} />
          ) : activePage === "Employees" && isAdmin ? (
            <UserManager />
          ) : activePage === "Audit Logs" && isAdmin ? (
            <AuditLogsView />
          ) : activePage === "Task Logs" && isAdmin ? (
            <TaskLogsView />
          ) : activePage === "Notifications" && !isAdmin ? (
            <NotificationsView onUnreadChange={setUnreadCount} />
          ) : activePage === "Settings" ? (
            <SettingsView />
          ) : (
            <>
              {/* ADMIN OVERVIEW CARDS */}
              {isAdmin && adminOverview && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white rounded-2xl border border-[#F5E7C6] p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase text-gray-500">
                      Total Employees
                    </p>
                    <p className="text-3xl font-extrabold text-[#222222] mt-2">
                      {adminOverview.totalEmployees}
                    </p>
                    <p className="text-xs text-green-600 mt-1">
                      {adminOverview.activeEmployees} active
                    </p>
                  </div>
                  <div className="bg-white rounded-2xl border border-[#F5E7C6] p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase text-gray-500">
                      Total Tasks
                    </p>
                    <p className="text-3xl font-extrabold text-[#222222] mt-2">
                      {adminOverview.totalTasks}
                    </p>
                    <p className="text-xs text-blue-600 mt-1">
                      {adminOverview.inProgressTasks} in progress
                    </p>
                  </div>
                  <div className="bg-white rounded-2xl border border-[#F5E7C6] p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase text-gray-500">
                      Completed Tasks
                    </p>
                    <p className="text-3xl font-extrabold text-green-700 mt-2">
                      {adminOverview.completedTasks}
                    </p>
                  </div>
                  <div className="bg-white rounded-2xl border border-[#F5E7C6] p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase text-gray-500">
                      Overdue Tasks
                    </p>
                    <p className="text-3xl font-extrabold text-red-600 mt-2">
                      {adminOverview.overdueTasks}
                    </p>
                  </div>
                </div>
              )}

              {/* STATISTICS */}
              <StatsCards tasks={tasks} loading={loading} />

              {/* PRODUCTIVITY ANALYTICS */}
              <AnalyticsPanel />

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
                isAdmin={isAdmin}
              />

              {/* RECENT ACTIVITY */}
              <RecentActivity
                tasks={tasks}
                loading={loading}
                error={error}
                onRetry={handleRefresh}
                searchQuery={searchQuery}
              />
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default Dashboard;
