import { useState } from "react";

const STATUS_FILTERS = ["All", "Completed", "In Progress", "Pending"];

const NEXT_STATUS = {
  Pending: "In Progress",
  "In Progress": "Completed",
  Completed: "Pending",
};

function TaskOverview({
  tasks = [],
  loading = false,
  error = null,
  onRetry,
  onToggleStatus,
  updatingTaskId = null,
  searchQuery = "",
}) {
  const [statusFilter, setStatusFilter] = useState("All");
  const [showAll, setShowAll] = useState(false);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredTasks = tasks.filter((task) => {
    const matchesStatus =
      statusFilter === "All" || task.status === statusFilter;
    const matchesSearch =
      !normalizedQuery ||
      task.name.toLowerCase().includes(normalizedQuery) ||
      task.employee.toLowerCase().includes(normalizedQuery) ||
      task.priority.toLowerCase().includes(normalizedQuery);
    return matchesStatus && matchesSearch;
  });

  const visibleTasks = showAll ? filteredTasks : filteredTasks.slice(0, 5);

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

  return (
    <div className="bg-white rounded-2xl border border-[#F5E7C6] shadow-sm overflow-hidden">
      {/* HEADER */}
      <div className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#222222]">Task Overview</h2>

          <p className="text-sm text-gray-500 mt-1">
            Live tasks fetched via Axios. Click any status badge to update it dynamically.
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

      {/* LOADING STATE */}
      {loading && tasks.length === 0 && (
        <div className="p-8 text-center border-t border-gray-100">
          <div className="inline-block w-8 h-8 border-4 border-[#F5E7C6] border-t-[#FA8112] rounded-full animate-spin" />
          <p className="mt-3 text-sm font-medium text-gray-600">
            Loading tasks from Mock API...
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
          <table className="w-full text-left min-w-[750px]">
            <thead className="bg-[#FAF3E1] text-gray-600 text-sm">
              <tr>
                <th className="px-6 py-4 font-semibold">Task Name</th>
                <th className="px-6 py-4 font-semibold">Assigned To</th>
                <th className="px-6 py-4 font-semibold">Priority</th>
                <th className="px-6 py-4 font-semibold">Due Date</th>
                <th className="px-6 py-4 font-semibold">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {visibleTasks.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-gray-500 text-sm">
                    No tasks match the current filter.
                  </td>
                </tr>
              ) : (
                visibleTasks.map((task) => {
                  const isUpdating = updatingTaskId === task.id;
                  const nextStatus = NEXT_STATUS[task.status] || "Pending";

                  return (
                    <tr
                      key={task.id}
                      className="hover:bg-[#FAF3E1]/50 transition"
                    >
                      <td className="px-6 py-5 font-semibold text-[#222222]">
                        {task.name}
                      </td>

                      <td className="px-6 py-5 text-gray-600 text-sm">
                        {task.employee}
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
                        {task.dueDate}
                      </td>

                      <td className="px-6 py-5">
                        <button
                          type="button"
                          disabled={isUpdating || !onToggleStatus}
                          onClick={() => onToggleStatus?.(task, nextStatus)}
                          title={`Click to change status to ${nextStatus}`}
                          className={`px-3 py-1 rounded-full text-xs font-semibold transition disabled:opacity-60 ${getStatusStyle(
                            task.status
                          )}`}
                        >
                          {isUpdating ? "Updating..." : task.status}
                        </button>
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
