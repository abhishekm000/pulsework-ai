function Sidebar({ activePage, onNavigate, onLogout }) {
  const menuItems = [
    { name: "Dashboard", icon: "▦" },
    { name: "My Tasks", icon: "✓" },
    { name: "AI Assistant", icon: "✦" },
    { name: "Team", icon: "♧" },
    { name: "Employees", icon: "▣" },
    { name: "Analytics", icon: "▥" },
    { name: "Settings", icon: "⚙" },
  ];

  return (
    <aside className="w-64 min-h-screen bg-[#222222] text-white flex flex-col p-6">
      {/* LOGO */}
      <div className="flex items-center gap-3 mb-12">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FA8112] to-[#f5a623] flex items-center justify-center text-xl font-bold">
          P
        </div>

        <h1 className="text-xl font-bold">
          Pulsework <span className="text-[#FA8112]">AI</span>
        </h1>
      </div>

      {/* MENU */}
      <p className="text-gray-500 text-xs uppercase tracking-widest mb-4">
        Workspace
      </p>

      <nav className="flex-1 space-y-2">
        {menuItems.map((item) => (
          <button
            key={item.name}
            onClick={() => onNavigate(item.name)}
            className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl text-left transition ${
              activePage === item.name
                ? "bg-[#FA8112] text-white shadow-lg"
                : "text-gray-300 hover:bg-[#333333]"
            }`}
          >
            <span className="text-xl">{item.icon}</span>
            <span className="font-medium">{item.name}</span>
          </button>
        ))}
      </nav>

      {/* LOGOUT */}
      <button
        onClick={onLogout}
        className="mt-8 flex items-center gap-3 px-4 py-3 rounded-xl text-gray-300 hover:bg-red-500/20 hover:text-red-400 transition"
      >
        <span>↪</span>
        <span>Logout</span>
      </button>
    </aside>
  );
}

export default Sidebar;
