import { useState } from "react";
import { generateTaskSummary } from "../../services/aiService";

const STATUS_FILTERS = ["All", "Completed", "In Progress", "Pending"];

const NEXT_STATUS = {
  Pending: "In Progress",
  "In Progress": "Completed",
  Completed: "Pending",
};

const formatDisplayDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const toDateInputValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().split("T")[0];
};

function TaskOverview({
  tasks = [],
  loading = false,
  error = null,
  onRetry,
  onUpdateTask,
  onDeleteTask,
  busyTaskId = null,
  searchQuery = "",
  isAdmin = false,
}) {
  const [statusFilter, setStatusFilter] = useState("All");
  const [showAll, setShowAll] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [editError, setEditError] = useState(null);
  const [aiSummarizingId, setAiSummarizingId] = useState(null);
  const [aiSummaryResult, setAiSummaryResult] = useState(null);
  const [aiSummaryError, setAiSummaryError] = useState(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredTasks = tasks.filter((task) => {
    const title = (task.title || "").toLowerCase();
    const assignee = (task.assignedTo || "").toLowerCase();
    const priority = (task.priority || "").toLowerCase();
    const matchesStatus =
      statusFilter === "All" || task.status === statusFilter;
    const matchesSearch =
      !normalizedQuery ||
      title.includes(normalizedQuery) ||
      assignee.includes(normalizedQuery) ||
      priority.includes(normalizedQuery);
    return matchesStatus && matchesSearch;
  });

  const visibleTasks = showAll ? filteredTasks : filteredTasks.slice(0, 6);

  const getPriorityStyle = (priority) => {
    switch (priority) {
      case "High":
        return "bg-red-100 text-red-600";
      case "Medium":
        return "bg-yellow-100 text-yellow-700";
      case "Low":
        return "bg-green-100 text-green-600";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case "Completed":
        return "bg-green-100 text-green-700 hover:bg-green-200";
      case "In Progress":
        return "bg-blue-100 text-blue-700 hover:bg-blue-200";
      case "Pending":
        return "bg-orange-100 text-orange-700 hover:bg-orange-200";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  const startEditing = (task) => {
    setEditError(null);
    setEditingTask({
      _id: task._id,
      title: task.title || "",
      description: task.description || "",
      assignedTo: task.assignedTo || "",
      priority: task.priority || "Medium",
      dueDate: toDateInputValue(task.dueDate),
      status: task.status || "Pending",
    });
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!editingTask) return;

    if (
      !editingTask.title.trim() ||
      !editingTask.description.trim() ||
      !editingTask.assignedTo.trim() ||
      !editingTask.dueDate
    ) {
      setEditError("Title, description, assignee, and due date are required.");
      return;
    }

    const payload = isAdmin
      ? {
          title: editingTask.title,
          description: editingTask.description,
          assignedTo: editingTask.assignedTo,
          priority: editingTask.priority,
          dueDate: editingTask.dueDate,
          status: editingTask.status,
        }
      : {
          status: editingTask.status,
        };

    const ok = await onUpdateTask?.(editingTask._id, payload);

    if (ok) {
      setEditingTask(null);
      setEditError(null);
    }
  };

  const handleSummarizeTask = async (task) => {
    const text = [task.title, task.description].filter(Boolean).join(": ");
    if (!text.trim()) return;

    setAiSummarizingId(task._id);
    setAiSummaryError(null);
    setAiSummaryResult(null);

    try {
      const result = await generateTaskSummary(text);
      setAiSummaryResult({
        taskId: task._id,
        title: task.title,
        text: result.response || "",
      });
    } catch (err) {
      setAiSummaryError(
        err.response?.data?.message ||
          "Failed to generate AI summary. Check backend and Gemini API key."
      );
    } finally {
      setAiSummarizingId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#F5E7C6] shadow-sm overflow-hidden">
      {/* HEADER */}
      <div className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#222222]">Task Overview</h2>

          <p className="text-sm text-gray-500 mt-1">
            Real-time tasks stored in MongoDB Atlas. Click a status badge to
            cycle status, or edit/delete any task.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setStatusFilter(filter)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                statusFilter === filter
                  ? "bg-[#FA8112] text-white shadow-sm"
                  : "bg-[#FAF3E1] text-[#222222] hover:bg-[#F5E7C6]"
              }`}
            >
              {filter}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="ml-2 text-[#FA8112] font-semibold text-sm hover:underline"
          >
            {showAll ? "Show Recent ↑" : "View All Tasks →"}
          </button>
        </div>
      </div>

      {/* AI SUMMARY PANEL */}
      {aiSummaryError && (
        <div
          role="alert"
          className="mx-6 mb-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 flex items-center justify-between gap-3"
        >
          <p className="text-xs font-medium text-red-700">{aiSummaryError}</p>
          <button
            type="button"
            onClick={() => setAiSummaryError(null)}
            className="text-xs font-semibold text-red-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {aiSummaryResult && (
        <div className="mx-6 mb-6 rounded-2xl border border-[#F5E7C6] bg-[#FAF3E1]/70 p-5 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#FA8112]">
              ✦ AI Summary — {aiSummaryResult.title}
            </h3>
            <button
              type="button"
              onClick={() => setAiSummaryResult(null)}
              className="text-xs font-semibold text-gray-500 hover:text-[#222222]"
            >
              Close ✕
            </button>
          </div>
          <p className="text-sm text-[#222222] whitespace-pre-wrap">
            {aiSummaryResult.text}
          </p>
        </div>
      )}

      {/* INLINE EDIT PANEL */}
      {editingTask && (
        <form
          onSubmit={saveEdit}
          className="mx-6 mb-6 rounded-2xl border border-[#F5E7C6] bg-[#FAF3E1]/60 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#222222]">
                {isAdmin ? "Edit Task" : "Update Task Status"}
              </h3>
              {!isAdmin && (
                <p className="text-xs text-gray-500">
                  You can update the task status (Pending, In Progress, or Completed).
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setEditingTask(null)}
              className="text-xs font-semibold text-gray-500 hover:text-[#222222]"
            >
              Cancel ✕
            </button>
          </div>

          {editError && (
            <p className="text-xs font-medium text-red-700" role="alert">
              {editError}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              type="text"
              value={editingTask.title}
              disabled={!isAdmin}
              onChange={(e) =>
                setEditingTask((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="Task Title"
              className={`rounded-xl border border-[#F5E7C6] px-3.5 py-2.5 text-sm outline-none focus:border-[#FA8112] ${
                !isAdmin ? "bg-gray-100 text-gray-500 cursor-not-allowed" : "bg-white"
              }`}
            />

            <input
              type="text"
              value={editingTask.assignedTo}
              disabled={!isAdmin}
              onChange={(e) =>
                setEditingTask((prev) => ({
                  ...prev,
                  assignedTo: e.target.value,
                }))
              }
              placeholder="Assigned Employee/User"
              className={`rounded-xl border border-[#F5E7C6] px-3.5 py-2.5 text-sm outline-none focus:border-[#FA8112] ${
                !isAdmin ? "bg-gray-100 text-gray-500 cursor-not-allowed" : "bg-white"
              }`}
            />

            <input
              type="date"
              value={editingTask.dueDate}
              disabled={!isAdmin}
              onChange={(e) =>
                setEditingTask((prev) => ({ ...prev, dueDate: e.target.value }))
              }
              className={`rounded-xl border border-[#F5E7C6] px-3.5 py-2.5 text-sm outline-none focus:border-[#FA8112] ${
                !isAdmin ? "bg-gray-100 text-gray-500 cursor-not-allowed" : "bg-white"
              }`}
            />

            <input
              type="text"
              value={editingTask.description}
              disabled={!isAdmin}
              onChange={(e) =>
                setEditingTask((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              placeholder="Description"
              className={`sm:col-span-2 lg:col-span-1 rounded-xl border border-[#F5E7C6] px-3.5 py-2.5 text-sm outline-none focus:border-[#FA8112] ${
                !isAdmin ? "bg-gray-100 text-gray-500 cursor-not-allowed" : "bg-white"
              }`}
            />

            <select
              value={editingTask.priority}
              disabled={!isAdmin}
              onChange={(e) =>
                setEditingTask((prev) => ({
                  ...prev,
                  priority: e.target.value,
                }))
              }
              className={`rounded-xl border border-[#F5E7C6] px-3.5 py-2.5 text-sm outline-none focus:border-[#FA8112] ${
                !isAdmin ? "bg-gray-100 text-gray-500 cursor-not-allowed" : "bg-white"
              }`}
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>

            <select
              value={editingTask.status}
              onChange={(e) =>
                setEditingTask((prev) => ({ ...prev, status: e.target.value }))
              }
              className="rounded-xl border-2 border-[#FA8112] bg-white px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-[#FA8112]"
            >
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busyTaskId === editingTask._id}
              className="px-5 py-2 rounded-xl bg-[#FA8112] text-white text-xs font-bold hover:opacity-90 transition disabled:opacity-60"
            >
              {busyTaskId === editingTask._id ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      )}

      {/* LOADING STATE */}
      {loading && tasks.length === 0 && (
        <div className="p-8 text-center border-t border-gray-100">
          <div className="inline-block w-8 h-8 border-4 border-[#F5E7C6] border-t-[#FA8112] rounded-full animate-spin" />
          <p className="mt-3 text-sm font-medium text-gray-600">
            Loading tasks from MongoDB Atlas...
          </p>
        </div>
      )}

      {/* ERROR STATE */}
      {!loading && error && tasks.length === 0 && (
        <div className="p-8 text-center border-t border-gray-100 bg-red-50/50">
          <p className="text-sm font-semibold text-red-700" role="alert">
            {error}
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 px-5 py-2.5 rounded-xl bg-[#FA8112] text-white text-sm font-semibold hover:opacity-90 transition"
            >
              Retry Request
            </button>
          )}
        </div>
      )}

      {/* TABLE */}
      {(!loading || tasks.length > 0) && !(error && tasks.length === 0) && (
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[780px]">
            <thead className="bg-[#FAF3E1] text-gray-600 text-sm">
              <tr>
                <th className="px-6 py-4 font-semibold">Task Title</th>
                <th className="px-6 py-4 font-semibold">Assigned To</th>
                <th className="px-6 py-4 font-semibold">Priority</th>
                <th className="px-6 py-4 font-semibold">Due Date</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {visibleTasks.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-10 text-center text-gray-500 text-sm"
                  >
                    No tasks found. Click &ldquo;+ Create Task&rdquo; to save
                    your first task to MongoDB.
                  </td>
                </tr>
              ) : (
                visibleTasks.map((task) => {
                  const isBusy = busyTaskId === task._id;
                  const nextStatus = NEXT_STATUS[task.status] || "Pending";

                  return (
                    <tr
                      key={task._id}
                      className="hover:bg-[#FAF3E1]/50 transition"
                    >
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-[#222222]">
                            {task.title}
                          </p>
                          {(task.createdByRole === "admin" ||
                            task.createdByRole === "super_admin") && (
                            <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-bold">
                              Admin Task
                            </span>
                          )}
                        </div>
                        {task.description && (
                          <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">
                            {task.description}
                          </p>
                        )}
                      </td>

                      <td className="px-6 py-5 text-gray-600 text-sm">
                        {task.assignedTo}
                      </td>

                      <td className="px-6 py-5">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${getPriorityStyle(
                            task.priority
                          )}`}
                        >
                          {task.priority}
                        </span>
                      </td>

                      <td className="px-6 py-5 text-gray-600 text-sm">
                        {formatDisplayDate(task.dueDate)}
                      </td>

                      <td className="px-6 py-5">
                        <button
                          type="button"
                          disabled={isBusy || !onUpdateTask}
                          onClick={() =>
                            onUpdateTask?.(task._id, { status: nextStatus })
                          }
                          title={`Click to change status to ${nextStatus}`}
                          className={`px-3 py-1 rounded-full text-xs font-semibold transition disabled:opacity-60 ${getStatusStyle(
                            task.status
                          )}`}
                        >
                          {isBusy ? "Updating..." : task.status}
                        </button>
                      </td>

                      <td className="px-6 py-5 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          disabled={isBusy || aiSummarizingId === task._id}
                          onClick={() => handleSummarizeTask(task)}
                          className="px-3 py-1.5 rounded-lg bg-[#FAF3E1] hover:bg-[#F5E7C6] text-xs font-semibold text-[#FA8112] transition disabled:opacity-60"
                        >
                          {aiSummarizingId === task._id
                            ? "Summarizing..."
                            : "✦ AI Summary"}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => startEditing(task)}
                          className="px-3 py-1.5 rounded-lg bg-[#FAF3E1] hover:bg-[#F5E7C6] text-xs font-semibold text-[#222222] transition disabled:opacity-60"
                        >
                          Edit
                        </button>
                        {(isAdmin ||
                          (task.createdByRole !== "admin" &&
                            task.createdByRole !== "super_admin")) && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onDeleteTask?.(task._id)}
                            className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700 transition disabled:opacity-60"
                          >
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* FOOTER */}
      <div className="p-5 border-t border-gray-100 flex justify-between items-center">
        <p className="text-sm text-gray-500">
          Showing {visibleTasks.length} of {filteredTasks.length} tasks
        </p>

        <button
          type="button"
          onClick={() => setShowAll((prev) => !prev)}
          className="text-sm font-semibold text-[#FA8112] hover:underline"
        >
          {showAll ? "Collapse ↑" : "See all →"}
        </button>
      </div>
    </div>
  );
}

export default TaskOverview;
