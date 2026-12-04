const formatCount = (count) => String(count).padStart(2, "0");

function StatsCards({ tasks = [], loading = false }) {
  const totalCount = tasks.length;
  const completedCount = tasks.filter((t) => t.status === "Completed").length;
  const inProgressCount = tasks.filter((t) => t.status === "In Progress").length;
  const pendingCount = tasks.filter((t) => t.status === "Pending").length;

  const stats = [
    {
      title: "Total Tasks",
      value: formatCount(totalCount),
      description: "Fetched from Mock API",
      icon: "▦",
      color: "bg-orange-100",
      iconColor: "text-orange-600",
    },
    {
      title: "Completed",
      value: formatCount(completedCount),
      description: "Successfully finished",
      icon: "✓",
      color: "bg-green-100",
      iconColor: "text-green-600",
    },
    {
      title: "In Progress",
      value: formatCount(inProgressCount),
      description: "Currently working",
      icon: "◷",
      color: "bg-blue-100",
      iconColor: "text-blue-600",
    },
    {
      title: "Pending",
      value: formatCount(pendingCount),
      description: "Waiting to start",
      icon: "◉",
      color: "bg-yellow-100",
      iconColor: "text-yellow-600",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
      {stats.map((stat) => (
        <div
          key={stat.title}
          className="bg-white p-6 rounded-2xl border border-[#F5E7C6] shadow-sm hover:shadow-lg hover:-translate-y-1 transition duration-300"
        >
          {/* CARD TOP */}
          <div className="flex items-center justify-between">
            <p className="text-gray-500 font-medium text-sm">{stat.title}</p>

            <div
              className={`w-12 h-12 rounded-xl ${stat.color} flex items-center justify-center ${stat.iconColor} text-2xl font-bold`}
            >
              {stat.icon}
            </div>
          </div>

          {/* VALUE */}
          {loading && totalCount === 0 ? (
            <div className="mt-5 h-9 w-16 rounded-lg bg-[#FAF3E1] animate-pulse" />
          ) : (
            <h2 className="text-3xl font-bold text-[#222222] mt-5">
              {stat.value}
            </h2>
          )}

          {/* DESCRIPTION */}
          <p className="text-gray-400 text-sm mt-2">{stat.description}</p>
        </div>
      ))}
    </div>
  );
}

export default StatsCards;
