import {
  LayoutDashboard,
  PlusSquare,
  CheckSquare,
  Sparkles,
  Users,
  FileText,
  ClipboardList,
  Bell,
  Settings,
  LogOut,
} from "lucide-react";

function Sidebar({ activePage, onNavigate, onLogout, isAdmin = false, unreadCount = 0 }) {
  const employeeMenu = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Create Task", icon: PlusSquare },
    { name: "Tasks", icon: CheckSquare },
    { name: "Teams", icon: Users },
    { name: "AI Assistant", icon: Sparkles },
    { name: "Notifications", icon: Bell, badge: unreadCount },
    { name: "Settings", icon: Settings },
  ];

  const adminMenu = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Create Task", icon: PlusSquare },
    { name: "Tasks", icon: CheckSquare },
    { name: "Teams", icon: Users },
    { name: "Employees", icon: Users },
    { name: "AI Assistant", icon: Sparkles },
    { name: "Audit Logs", icon: FileText },
    { name: "Task Logs", icon: ClipboardList },
    { name: "Settings", icon: Settings },
  ];

  const menuItems = isAdmin ? adminMenu : employeeMenu;

  return (
    <aside className="w-64 sticky top-0 h-screen bg-[#222222] text-white flex flex-col p-6 shrink-0">
      {/* LOGO */}
      <div className="flex items-center gap-3 mb-8 shrink-0">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FA8112] to-[#f5a623] flex items-center justify-center text-xl font-bold">
          P
        </div>

        <div>
          <h1 className="text-xl font-bold leading-tight">
            Pulsework <span className="text-[#FA8112]">AI</span>
          </h1>
          <p className="text-[11px] text-gray-400 uppercase tracking-wider">
            {isAdmin ? "Admin Panel" : "Employee Panel"}
          </p>
        </div>
      </div>

      {/* MENU */}
      <p className="text-gray-500 text-xs uppercase tracking-widest mb-3 shrink-0">
        {isAdmin ? "Administration" : "Workspace"}
      </p>

      <nav className="flex-1 overflow-y-auto space-y-1.5 pr-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.name;
          return (
            <button
              key={item.name}
              type="button"
              onClick={() => onNavigate(item.name)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-left transition ${
                isActive
                  ? "bg-[#FA8112] text-white shadow-lg"
                  : "text-gray-300 hover:bg-[#333333]"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="w-5 h-5 shrink-0" />
                <span className="font-medium text-sm">{item.name}</span>
              </span>
              {item.badge > 0 && (
                <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-red-500 text-white">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* PERMANENT LOGOUT AT BOTTOM */}
      <div className="pt-4 mt-4 border-t border-white/10 shrink-0">
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:text-red-300 font-semibold transition"
        >
          <LogOut className="w-5 h-5 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
