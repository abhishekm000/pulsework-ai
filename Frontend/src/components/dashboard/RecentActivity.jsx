import { useState } from "react";

const getActivityStyle = (status) => {
  switch (status) {
    case "Completed":
      return {
        action: "completed the task",
        icon: "✓",
        color: "bg-green-100 text-green-600",
      };
    case "In Progress":
      return {
        action: "is currently working on",
        icon: "↻",
        color: "bg-blue-100 text-blue-600",
      };
    default:
      return {
        action: "created task",
        icon: "+",
        color: "bg-orange-100 text-orange-600",
      };
  }
};

const formatRelativeDate = (isoDate) => {
  if (!isoDate) return "Recently";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "Recently";
  return date.toLocaleString([], {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function RecentActivity({
  tasks = [],
  loading = false,
  error = null,
  onRetry,
  searchQuery = "",
}) {
  const [showAll, setShowAll] = useState(false);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const activities = tasks.map((task) => {
    const style = getActivityStyle(task.status);
    return {
      id: task._id,
      user: task.assignedTo || "Team Member",
      action: style.action,
      task: task.title,
      time: formatRelativeDate(task.updatedAt || task.createdAt),
      icon: style.icon,
      color: style.color,
    };
  });

  const filteredActivities = activities.filter((activity) => {
    if (!normalizedQuery) return true;
    return (
      activity.user.toLowerCase().includes(normalizedQuery) ||
      activity.task.toLowerCase().includes(normalizedQuery) ||
      activity.action.toLowerCase().includes(normalizedQuery)
    );
  });

  const visibleActivities = showAll
    ? filteredActivities
    : filteredActivities.slice(0, 4);

  return (
    <div className="bg-white rounded-2xl border border-[#F5E7C6] shadow-sm p-6">
      {/* HEADER */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-[#222222]">Recent Activity</h2>

          <p className="text-sm text-gray-500 mt-1">
            Latest updates from your MongoDB workspace.
          </p>
        </div>

        <span className="text-[#FA8112] text-sm font-semibold">Activity</span>
      </div>

      {/* LOADING STATE */}
      {loading && activities.length === 0 && (
        <div className="space-y-4">
          {[1, 2, 3].map((item) => (
            <div key={item} className="flex gap-4 items-center animate-pulse">
              <div className="w-11 h-11 rounded-full bg-[#FAF3E1]" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 rounded bg-[#FAF3E1]" />
                <div className="h-3 w-1/4 rounded bg-[#FAF3E1]" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ERROR STATE */}
      {!loading && error && activities.length === 0 && (
        <div className="p-5 rounded-xl bg-red-50/70 border border-red-200 text-center">
          <p className="text-sm font-semibold text-red-700" role="alert">
            {error}
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 px-4 py-2 rounded-lg bg-[#FA8112] text-white text-xs font-semibold hover:opacity-90 transition"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* ACTIVITY LIST */}
      {(!loading || activities.length > 0) &&
        !(error && activities.length === 0) && (
          <div className="space-y-6">
            {visibleActivities.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-4">
                No recent activity yet.
              </p>
            ) : (
              visibleActivities.map((activity) => (
                <div key={activity.id} className="flex gap-4">
                  {/* ICON */}
                  <div
                    className={`w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-xl font-bold ${activity.color}`}
                  >
                    {activity.icon}
                  </div>

                  {/* DETAILS */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-[#222222] leading-6">
                      <span className="font-bold">{activity.user}</span>{" "}
                      <span className="text-gray-500">{activity.action}</span>{" "}
                      <span className="font-semibold">{activity.task}</span>
                    </p>

                    <p className="text-xs text-gray-400 mt-1">
                      {activity.time}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

      {/* FOOTER */}
      <button
        type="button"
        onClick={() => setShowAll((prev) => !prev)}
        className="w-full mt-7 pt-5 border-t border-gray-100 text-[#FA8112] font-semibold text-sm hover:underline"
      >
        {showAll ? "Show Less Activity ↑" : "View All Activity →"}
      </button>
    </div>
  );
}

export default RecentActivity;
