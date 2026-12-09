import { useEffect, useState } from "react";
import {
  Users,
  Plus,
  CheckCircle2,
  Clock,
  Calendar,
  Pencil,
  Trash2,
  RefreshCw,
  ClipboardList,
  Search,
  Sparkles,
  Play,
  RotateCcw,
  X,
} from "lucide-react";
import {
  assignTeamTask,
  createTeam,
  deleteTeam,
  getTeams,
  updateTeam,
} from "../../services/workspaceService";
import { getAdminEmployees } from "../../services/adminService";
import { deleteTask, updateTask } from "../../services/taskService";
import { connectSocket } from "../../services/socketService";

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "U";

const priorityBadge = (priority) => {
  switch (priority) {
    case "High":
      return "bg-red-50 text-red-700 border border-red-200";
    case "Medium":
      return "bg-amber-50 text-amber-800 border border-amber-200";
    default:
      return "bg-emerald-50 text-emerald-700 border border-emerald-200";
  }
};

const statusBadge = (status) => {
  switch (status) {
    case "Completed":
      return "bg-emerald-100 text-emerald-800";
    case "In Progress":
      return "bg-blue-100 text-blue-800";
    default:
      return "bg-orange-100 text-orange-800";
  }
};

function TeamsView({ isAdmin = false, onTasksChanged }) {
  const [teams, setTeams] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedTeamId, setSelectedTeamId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [memberSearch, setMemberSearch] = useState("");
  const [showTeamForm, setShowTeamForm] = useState(false);

  // Admin: Team create/edit form
  const [editTeamId, setEditTeamId] = useState(null);
  const [teamName, setTeamName] = useState("");
  const [teamDesc, setTeamDesc] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);

  // Admin: Assign task to team form
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskPriority, setTaskPriority] = useState("Medium");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [editTaskId, setEditTaskId] = useState(null);
  const [editTaskStatus, setEditTaskStatus] = useState("Pending");

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [teamsResult, empResult] = await Promise.allSettled([
        getTeams(),
        isAdmin ? getAdminEmployees({ limit: 100 }) : Promise.resolve(null),
      ]);

      if (teamsResult.status === "fulfilled") {
        const list = teamsResult.value?.teams || [];
        setTeams(list);
        if (
          list.length > 0 &&
          (!selectedTeamId || !list.some((t) => t._id === selectedTeamId))
        ) {
          setSelectedTeamId(list[0]._id);
        }
      } else {
        const msg =
          teamsResult.reason?.response?.data?.message || "Failed to load teams.";
        setError(
          msg.includes("Route not found")
            ? "Backend server needs a restart to load /api/teams. Restart `npm run dev` in backend/."
            : msg
        );
      }

      if (isAdmin && empResult.status === "fulfilled" && empResult.value) {
        setEmployees(
          (empResult.value.users || []).filter((u) => u.role === "user")
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    const socket = connectSocket();
    const refresh = () => loadData();

    socket.on("team:created", refresh);
    socket.on("team:updated", refresh);
    socket.on("team:deleted", refresh);
    socket.on("task:created", refresh);
    socket.on("task:updated", refresh);
    socket.on("task:deleted", refresh);

    return () => {
      socket.off("team:created", refresh);
      socket.off("team:updated", refresh);
      socket.off("team:deleted", refresh);
      socket.off("task:created", refresh);
      socket.off("task:updated", refresh);
      socket.off("task:deleted", refresh);
    };
  }, [isAdmin]);

  const selectedTeam = teams.find((t) => t._id === selectedTeamId) || null;

  const allTeamTasks = teams.flatMap((t) => t.tasks || []);
  const completedTeamTasks = allTeamTasks.filter(
    (t) => t.status === "Completed"
  ).length;
  const activeTeamTasks = allTeamTasks.length - completedTeamTasks;

  const filteredEmployees = employees.filter((emp) => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (emp.name || "").toLowerCase().includes(q) ||
      (emp.email || "").toLowerCase().includes(q) ||
      (emp.department || "").toLowerCase().includes(q)
    );
  });

  const toggleMember = (empId) => {
    setSelectedMembers((prev) =>
      prev.includes(empId) ? prev.filter((id) => id !== empId) : [...prev, empId]
    );
  };

  const resetTeamForm = () => {
    setEditTeamId(null);
    setTeamName("");
    setTeamDesc("");
    setSelectedMembers([]);
    setShowTeamForm(false);
  };

  const handleSaveTeam = async (e) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (!teamName.trim()) {
      setError("Team name is required.");
      return;
    }
    try {
      if (editTeamId) {
        await updateTeam(editTeamId, {
          name: teamName.trim(),
          description: teamDesc.trim(),
          members: selectedMembers,
        });
        setMessage("Team updated successfully.");
      } else {
        const res = await createTeam({
          name: teamName.trim(),
          description: teamDesc.trim(),
          members: selectedMembers,
        });
        setMessage("Team created successfully.");
        if (res.team?._id) setSelectedTeamId(res.team._id);
      }
      resetTeamForm();
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save team.");
    }
  };

  const handleEditTeam = (team) => {
    setEditTeamId(team._id);
    setTeamName(team.name || "");
    setTeamDesc(team.description || "");
    setSelectedMembers((team.members || []).map((m) => String(m._id || m)));
    setShowTeamForm(true);
    setMessage(null);
    setError(null);
  };

  const handleDeleteTeam = async (id) => {
    if (!window.confirm("Delete this team and its assigned team tasks?")) return;
    try {
      await deleteTeam(id);
      setMessage("Team deleted.");
      if (selectedTeamId === id) setSelectedTeamId(null);
      loadData();
      onTasksChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete team.");
    }
  };

  const handleSaveTeamTask = async (e) => {
    e.preventDefault();
    if (!selectedTeam) return;
    setError(null);
    setMessage(null);
    if (!taskTitle.trim() || !taskDesc.trim() || !taskDueDate) {
      setError("Task title, description, and due date are required.");
      return;
    }
    try {
      if (editTaskId) {
        await updateTask(editTaskId, {
          title: taskTitle.trim(),
          description: taskDesc.trim(),
          priority: taskPriority,
          dueDate: taskDueDate,
          status: editTaskStatus,
        });
        setMessage("Team task updated.");
        setEditTaskId(null);
      } else {
        await assignTeamTask(selectedTeam._id, {
          title: taskTitle.trim(),
          description: taskDesc.trim(),
          priority: taskPriority,
          dueDate: taskDueDate,
        });
        setMessage(`Task assigned to team "${selectedTeam.name}".`);
      }
      setTaskTitle("");
      setTaskDesc("");
      setTaskPriority("Medium");
      setTaskDueDate("");
      setEditTaskStatus("Pending");
      loadData();
      onTasksChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save team task.");
    }
  };

  const handleEditTaskClick = (task) => {
    setEditTaskId(task._id);
    setTaskTitle(task.title || "");
    setTaskDesc(task.description || "");
    setTaskPriority(task.priority || "Medium");
    setTaskDueDate(
      task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : ""
    );
    setEditTaskStatus(task.status || "Pending");
  };

  const handleUpdateTaskStatus = async (taskId, nextStatus) => {
    try {
      await updateTask(taskId, { status: nextStatus });
      setMessage(`Task marked as ${nextStatus}.`);
      loadData();
      onTasksChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || "Could not update task status.");
    }
  };

  const handleDeleteTeamTask = async (taskId) => {
    if (!window.confirm("Delete this team task?")) return;
    try {
      await deleteTask(taskId);
      setMessage("Team task deleted.");
      loadData();
      onTasksChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete team task.");
    }
  };

  const selectedTasks = selectedTeam?.tasks || [];
  const selectedCompleted = selectedTasks.filter(
    (t) => t.status === "Completed"
  ).length;
  const selectedProgress =
    selectedTasks.length > 0
      ? Math.round((selectedCompleted / selectedTasks.length) * 100)
      : 0;

  return (
    <section className="space-y-6">
      {/* TOP HERO / ACTION BAR */}
      <div className="bg-gradient-to-r from-[#222222] to-[#333333] text-white rounded-3xl p-6 md:p-7 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FA8112] to-[#f5a623] flex items-center justify-center shadow-md shrink-0">
            <Users className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl md:text-2xl font-bold">
              {isAdmin ? "Team Management & Task Assignment" : "My Teams & Collaboration"}
            </h2>
            <p className="text-gray-300 text-sm mt-0.5">
              {isAdmin
                ? "Create teams, assign employees, and track team deliverables in real time."
                : "View your team members, inspect assigned tasks, and mark tasks completed."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={loadData}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-semibold flex items-center gap-2 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                if (showTeamForm && !editTeamId) {
                  resetTeamForm();
                } else {
                  setEditTeamId(null);
                  setTeamName("");
                  setTeamDesc("");
                  setSelectedMembers([]);
                  setShowTeamForm(true);
                }
              }}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FA8112] to-[#f5a623] text-white text-sm font-bold shadow-md hover:opacity-95 flex items-center gap-2 transition"
            >
              {showTeamForm && !editTeamId ? (
                <>
                  <X className="w-4 h-4" /> Close Form
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" /> Create Team
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* KPI SUMMARY CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#F5E7C6] p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
              {isAdmin ? "Total Teams" : "My Teams"}
            </p>
            <p className="text-3xl font-extrabold text-[#222222] mt-1">
              {teams.length}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#FAF3E1] text-[#FA8112] flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#F5E7C6] p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Team Tasks
            </p>
            <p className="text-3xl font-extrabold text-[#222222] mt-1">
              {allTeamTasks.length}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#FAF3E1] text-[#222222] flex items-center justify-center">
            <ClipboardList className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#F5E7C6] p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Completed
            </p>
            <p className="text-3xl font-extrabold text-emerald-600 mt-1">
              {completedTeamTasks}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#F5E7C6] p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Active / Pending
            </p>
            <p className="text-3xl font-extrabold text-[#FA8112] mt-1">
              {activeTeamTasks}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-orange-50 text-[#FA8112] flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* ALERTS */}
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm font-medium text-red-700 flex items-center justify-between"
        >
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}
      {message && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm font-medium text-emerald-800 flex items-center justify-between"
        >
          <span>{message}</span>
          <button onClick={() => setMessage(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {/* ADMIN: CREATE / EDIT TEAM PANEL */}
      {isAdmin && showTeamForm && (
        <div className="bg-white rounded-3xl border border-[#F5E7C6] p-6 md:p-7 shadow-md space-y-5">
          <div className="flex items-center justify-between border-b border-[#F5E7C6] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#FAF3E1] text-[#FA8112] flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#222222]">
                  {editTeamId ? "Update Team Details" : "Create a New Team"}
                </h3>
                <p className="text-xs text-gray-500">
                  Select employees to collaborate together on shared deliverables.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={resetTeamForm}
              className="p-2 rounded-xl bg-[#FAF3E1] text-gray-600 hover:text-[#222222]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSaveTeam} className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1.5">
                  Team Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g., Frontend Engineering"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  className="w-full rounded-xl border border-[#F5E7C6] bg-[#FAF3E1]/30 px-4 py-3 text-sm outline-none focus:border-[#FA8112] focus:bg-white transition"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1.5">
                  Description
                </label>
                <input
                  type="text"
                  placeholder="What does this team focus on?"
                  value={teamDesc}
                  onChange={(e) => setTeamDesc(e.target.value)}
                  className="w-full rounded-xl border border-[#F5E7C6] bg-[#FAF3E1]/30 px-4 py-3 text-sm outline-none focus:border-[#FA8112] focus:bg-white transition"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="team-member-select"
                className="block text-xs font-bold uppercase text-gray-600 mb-1.5"
              >
                Add Team Members ({selectedMembers.length} selected)
              </label>

              <div className="flex flex-col sm:flex-row gap-3">
                <select
                  id="team-member-select"
                  value=""
                  onChange={(e) => {
                    const id = e.target.value;
                    if (id && !selectedMembers.includes(id)) {
                      setSelectedMembers((prev) => [...prev, id]);
                    }
                  }}
                  className="flex-1 rounded-xl border border-[#F5E7C6] bg-[#FAF3E1]/30 px-4 py-3 text-sm outline-none focus:border-[#FA8112] focus:bg-white transition"
                >
                  <option value="">
                    {employees.length === 0
                      ? "-- No employees available --"
                      : "-- Select an employee to add --"}
                  </option>
                  {employees
                    .filter((emp) => !selectedMembers.includes(emp._id))
                    .map((emp) => (
                      <option key={emp._id} value={emp._id}>
                        {emp.name} ({emp.email})
                        {emp.department ? ` — ${emp.department}` : ""}
                      </option>
                    ))}
                </select>
              </div>

              {selectedMembers.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3 p-3 rounded-2xl bg-[#FAF3E1]/40 border border-[#F5E7C6]">
                  {selectedMembers.map((memberId) => {
                    const emp = employees.find((e) => e._id === memberId);
                    const label = emp ? `${emp.name} (${emp.email})` : memberId;
                    return (
                      <span
                        key={memberId}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#FA8112]/40 text-xs font-semibold text-[#222222] shadow-xs"
                      >
                        <span className="w-5 h-5 rounded-full bg-[#FA8112] text-white text-[10px] font-bold flex items-center justify-center">
                          {getInitials(emp?.name || "U")}
                        </span>
                        <span>{label}</span>
                        <button
                          type="button"
                          onClick={() => toggleMember(memberId)}
                          className="text-gray-400 hover:text-red-600 font-bold ml-1"
                          aria-label={`Remove ${label}`}
                        >
                          ×
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={resetTeamForm}
                className="px-5 py-2.5 rounded-xl bg-[#FAF3E1] text-sm font-semibold text-[#222222] hover:bg-[#F5E7C6]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FA8112] to-[#f5a623] text-white text-sm font-bold shadow-md hover:opacity-95"
              >
                {editTeamId ? "Save Changes" : "Create Team"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MASTER-DETAIL WORKSPACE */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: TEAMS LIST */}
        <div className="lg:col-span-4 bg-white rounded-3xl border border-[#F5E7C6] p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-[#F5E7C6] pb-3">
            <h3 className="font-bold text-base text-[#222222]">
              {isAdmin ? `Workspace Teams (${teams.length})` : `My Teams (${teams.length})`}
            </h3>
          </div>

          {loading ? (
            <div className="space-y-3 py-2">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-24 rounded-2xl bg-[#FAF3E1]/60 animate-pulse"
                />
              ))}
            </div>
          ) : teams.length === 0 ? (
            <div className="text-center py-10 px-4">
              <Users className="w-10 h-10 mx-auto text-gray-300 mb-2" />
              <p className="text-sm font-semibold text-gray-600">
                {isAdmin
                  ? "No teams created yet"
                  : "Not assigned to any team yet"}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {isAdmin
                  ? "Click “+ Create Team” above to build your first team."
                  : "Your administrator will add you to a team soon."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {teams.map((t) => {
                const tTasks = t.tasks || [];
                const tDone = tTasks.filter((x) => x.status === "Completed").length;
                const tPct =
                  tTasks.length > 0 ? Math.round((tDone / tTasks.length) * 100) : 0;
                const isSelected = selectedTeamId === t._id;

                return (
                  <div
                    key={t._id}
                    onClick={() => setSelectedTeamId(t._id)}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                      isSelected
                        ? "bg-[#FAF3E1]/80 border-[#FA8112] shadow-sm"
                        : "bg-white border-[#F5E7C6] hover:border-[#FA8112]/50 hover:bg-[#FAF3E1]/30"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#222222] to-[#444444] text-white font-bold flex items-center justify-center shrink-0 text-sm">
                          {getInitials(t.name)}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-[#222222] truncate">
                            {t.name}
                          </h4>
                          <p className="text-xs text-gray-500 truncate">
                            {t.description || "No description"}
                          </p>
                        </div>
                      </div>

                      {isAdmin && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEditTeam(t);
                            }}
                            title="Edit team"
                            className="p-1.5 rounded-lg text-gray-500 hover:text-[#222222] hover:bg-white"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteTeam(t._id);
                            }}
                            title="Delete team"
                            className="p-1.5 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-[11px] text-gray-500 mb-1">
                        <span>
                          {tDone}/{tTasks.length} tasks completed
                        </span>
                        <span className="font-bold text-[#FA8112]">{tPct}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#FA8112] to-[#f5a623] transition-all"
                          style={{ width: `${tPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Member Avatars */}
                    <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[#F5E7C6]/70">
                      <div className="flex -space-x-2">
                        {(t.members || []).slice(0, 4).map((m) => (
                          <div
                            key={m._id}
                            title={m.name || m.email}
                            className="w-7 h-7 rounded-full bg-[#FA8112] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white"
                          >
                            {getInitials(m.name || m.email)}
                          </div>
                        ))}
                        {(t.members || []).length > 4 && (
                          <div className="w-7 h-7 rounded-full bg-[#222222] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                            +{(t.members || []).length - 4}
                          </div>
                        )}
                      </div>
                      <span className="text-[11px] font-semibold text-gray-500">
                        {(t.members || []).length} members
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: SELECTED TEAM WORKSPACE */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-[#F5E7C6] p-6 shadow-sm space-y-6">
          {!selectedTeam ? (
            <div className="py-16 text-center">
              <ClipboardList className="w-12 h-12 mx-auto text-gray-300 mb-3" />
              <p className="text-base font-bold text-[#222222]">
                Select a Team
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Choose a team on the left to view members and manage tasks.
              </p>
            </div>
          ) : (
            <>
              {/* TEAM HEADER */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F5E7C6] pb-5">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="text-2xl font-bold text-[#222222]">
                      {selectedTeam.name}
                    </h3>
                    <span className="px-3 py-1 rounded-full bg-[#FAF3E1] text-[#FA8112] text-xs font-bold">
                      {selectedProgress}% Complete
                    </span>
                  </div>
                  {selectedTeam.description && (
                    <p className="text-sm text-gray-500 mt-1">
                      {selectedTeam.description}
                    </p>
                  )}
                </div>
              </div>

              {/* MEMBERS CHIPS */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2.5">
                  Team Members ({(selectedTeam.members || []).length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {(selectedTeam.members || []).length === 0 ? (
                    <span className="text-xs text-gray-400">
                      No members assigned yet.
                    </span>
                  ) : (
                    (selectedTeam.members || []).map((m) => (
                      <div
                        key={m._id}
                        className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FAF3E1]/70 border border-[#F5E7C6] text-xs font-semibold text-[#222222]"
                      >
                        <span className="w-5 h-5 rounded-full bg-[#FA8112] text-white text-[10px] font-bold flex items-center justify-center">
                          {getInitials(m.name || m.email)}
                        </span>
                        <span>{m.name || m.email}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* ADMIN: ASSIGN / EDIT TEAM TASK */}
              {isAdmin && (
                <form
                  onSubmit={handleSaveTeamTask}
                  className="p-5 rounded-2xl bg-[#FAF3E1]/50 border border-[#F5E7C6] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-[#222222] flex items-center gap-2">
                      <Plus className="w-4 h-4 text-[#FA8112]" />
                      {editTaskId
                        ? "Edit Team Task"
                        : `Assign New Task to ${selectedTeam.name}`}
                    </h4>
                    {editTaskId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditTaskId(null);
                          setTaskTitle("");
                          setTaskDesc("");
                          setTaskDueDate("");
                        }}
                        className="text-xs font-semibold text-gray-500 hover:text-[#222222]"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Task Title *"
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      className="rounded-xl border border-[#F5E7C6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#FA8112]"
                    />
                    <input
                      type="date"
                      value={taskDueDate}
                      onChange={(e) => setTaskDueDate(e.target.value)}
                      className="rounded-xl border border-[#F5E7C6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#FA8112]"
                    />
                  </div>
                  <textarea
                    rows="2"
                    placeholder="Task Description *"
                    value={taskDesc}
                    onChange={(e) => setTaskDesc(e.target.value)}
                    className="w-full rounded-xl border border-[#F5E7C6] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#FA8112]"
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      value={taskPriority}
                      onChange={(e) => setTaskPriority(e.target.value)}
                      className="rounded-xl border border-[#F5E7C6] bg-white px-3.5 py-2 text-sm outline-none"
                    >
                      <option value="Low">Low Priority</option>
                      <option value="Medium">Medium Priority</option>
                      <option value="High">High Priority</option>
                    </select>
                    {editTaskId && (
                      <select
                        value={editTaskStatus}
                        onChange={(e) => setEditTaskStatus(e.target.value)}
                        className="rounded-xl border border-[#F5E7C6] bg-white px-3.5 py-2 text-sm outline-none"
                      >
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                      </select>
                    )}
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-[#222222] text-white text-sm font-semibold hover:opacity-90 transition ml-auto"
                    >
                      {editTaskId ? "Update Task" : "Assign Task to Team"}
                    </button>
                  </div>
                </form>
              )}

              {/* TEAM TASKS LIST */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-[#222222]">
                    Assigned Team Tasks ({selectedTasks.length})
                  </h4>
                </div>

                {selectedTasks.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#F5E7C6] p-8 text-center text-sm text-gray-500">
                    No tasks assigned to this team yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedTasks.map((task) => (
                      <div
                        key={task._id}
                        className="p-4 rounded-2xl border border-[#F5E7C6] bg-white hover:shadow-sm transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h5 className="font-bold text-[#222222]">
                              {task.title}
                            </h5>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${priorityBadge(
                                task.priority
                              )}`}
                            >
                              {task.priority}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${statusBadge(
                                task.status
                              )}`}
                            >
                              {task.status}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 leading-relaxed">
                            {task.description}
                          </p>
                          <p className="text-xs text-gray-400 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            Due {new Date(task.dueDate).toLocaleDateString()}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {task.status !== "Completed" ? (
                            <>
                              {task.status !== "In Progress" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateTaskStatus(task._id, "In Progress")
                                  }
                                  className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 flex items-center gap-1"
                                >
                                  <Play className="w-3 h-3" /> Start
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateTaskStatus(task._id, "Completed")
                                }
                                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 flex items-center gap-1 shadow-sm"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Mark Completed
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateTaskStatus(task._id, "Pending")
                              }
                              className="px-3 py-1.5 rounded-xl bg-gray-100 text-gray-700 text-xs font-semibold hover:bg-gray-200 flex items-center gap-1"
                            >
                              <RotateCcw className="w-3 h-3" /> Reopen
                            </button>
                          )}

                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleEditTaskClick(task)}
                                className="p-2 rounded-xl bg-[#FAF3E1] text-[#222222] hover:bg-[#F5E7C6]"
                                title="Edit task"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTeamTask(task._id)}
                                className="p-2 rounded-xl bg-red-50 text-red-700 hover:bg-red-100"
                                title="Delete task"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default TeamsView;
