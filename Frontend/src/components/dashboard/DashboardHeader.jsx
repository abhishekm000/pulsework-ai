function DashboardHeader({
  activePage,
  onCreateTask,
  onBackHome,
  searchQuery = "",
  onSearchChange,
  user = null,
}) {
  const displayName = user?.name || user?.fullName || "User";
  const initials = displayName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const roleLabel =
    user?.role === "super_admin"
      ? "Super Admin"
      : user?.role === "admin"
      ? "Administrator"
      : "Workspace Member";
  return (
    <header className="w-full bg-white border-b border-[#F5E7C6] px-6 md:px-10 py-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* LEFT SIDE */}
        <div className="flex items-center gap-4">
          {onBackHome && (
            <button
              type="button"
              onClick={onBackHome}
              className="px-4 py-2.5 rounded-xl bg-[#FAF3E1] hover:bg-[#F5E7C6] text-sm font-semibold text-[#222222] transition shrink-0"
              aria-label="Back to Home"
            >
              ← Back
            </button>
          )}

          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-[#222222]">
              {activePage}
            </h1>

            <p className="text-gray-500 mt-1 text-sm">
              Welcome to your Pulsework AI workspace.
            </p>
          </div>
        </div>

        {/* RIGHT SIDE */}
        <div className="flex items-center gap-4">
          {/* SEARCH */}
          <div className="hidden sm:flex items-center bg-[#FAF3E1] rounded-xl px-4 py-3 gap-2">
            <span className="text-gray-500">⌕</span>

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="Search tasks or team..."
              className="bg-transparent outline-none text-sm w-44"
              aria-label="Search tasks or team"
            />

            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange?.("")}
                className="text-xs font-bold text-gray-500 hover:text-[#222222]"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          {/* NOTIFICATION */}
          <button
            type="button"
            className="relative w-11 h-11 rounded-xl bg-[#FAF3E1] hover:bg-[#F5E7C6] transition flex items-center justify-center text-xl"
            aria-label="Notifications"
          >
            ♧
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#FA8112]"></span>
          </button>

          {/* PROFILE */}
          <div className="flex items-center gap-3 border-l border-gray-200 pl-4">
            {user?.profileImage ? (
              <img
                src={user.profileImage}
                alt={displayName}
                className="w-11 h-11 rounded-full object-cover border border-[#F5E7C6]"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#FA8112] to-[#f5a623] flex items-center justify-center text-white font-bold">
                {initials}
              </div>
            )}

            <div className="hidden sm:block">
              <p className="font-bold text-sm text-[#222222]">{displayName}</p>

              <p className="text-xs text-gray-500">{roleLabel}</p>
            </div>
          </div>

          {/* CREATE TASK */}
          <button
            onClick={onCreateTask}
            className="bg-gradient-to-r from-[#FA8112] to-[#f5a623] text-white font-semibold px-5 py-3 rounded-xl hover:opacity-90 transition shadow-md"
          >
            + <span className="hidden sm:inline">Create Task</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export default DashboardHeader;
