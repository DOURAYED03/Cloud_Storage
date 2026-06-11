import {
  LayoutDashboard,
  Users,
  Folder,
  FileText,
  Shield,
  Activity,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Files,
} from "lucide-react";
import { useApp, type Page, type Role } from "../../context/AppContext";
import { AppLogo } from "../shared/AppLogo";
import { cn } from "../ui/utils";

interface NavItem {
  id: Page;
  label: string;
  icon: React.ReactNode;
  roles: Role[];
  dividerBefore?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "admin-dashboard",
    label: "Dashboard",
    icon: <LayoutDashboard size={18} />,
    roles: ["admin"],
  },
  {
    id: "employee-dashboard",
    label: "Dashboard",
    icon: <LayoutDashboard size={18} />,
    roles: ["employee"],
  },
  {
    id: "client-portal",
    label: "My Files",
    icon: <FileText size={18} />,
    roles: ["client"],
  },
  {
    id: "admin-users",
    label: "Users",
    icon: <Users size={18} />,
    roles: ["admin"],
  },
  {
    id: "admin-folders",
    label: "Folders",
    icon: <Folder size={18} />,
    roles: ["admin", "employee"],
  },
  {
    id: "admin-files",
    label: "All Files",
    icon: <Files size={18} />,
    roles: ["admin", "employee"],
  },
  {
    id: "admin-permissions",
    label: "Permissions",
    icon: <Shield size={18} />,
    roles: ["admin"],
  },
  {
    id: "admin-logs",
    label: "Activity Logs",
    icon: <Activity size={18} />,
    roles: ["admin"],
    dividerBefore: true,
  },
  {
    id: "admin-settings",
    label: "Settings",
    icon: <Settings size={18} />,
    roles: ["admin", "employee", "client"],
  },
];

export function Sidebar() {
  const { currentPage, setCurrentPage, currentUser, sidebarCollapsed, setSidebarCollapsed } = useApp();
  const role = currentUser?.role ?? "admin";

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(role));

  const handleLogout = () => {
    setCurrentPage("login");
  };

  return (
    <aside
      className={cn(
        "h-screen flex flex-col border-r border-border bg-sidebar text-sidebar-foreground transition-all duration-300 shrink-0 relative",
        sidebarCollapsed ? "w-16" : "w-60"
      )}
    >
      {/* Logo */}
      <div className={cn("flex items-center px-4 py-5 border-b border-sidebar-border", sidebarCollapsed ? "justify-center px-2" : "justify-start")}>
        <AppLogo size={sidebarCollapsed ? "sm" : "md"} iconOnly={sidebarCollapsed} />
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 overflow-y-auto">
        {visibleItems.map((item) => (
          <div key={item.id}>
            {item.dividerBefore && (
              <div className="mx-3 my-2 border-t border-sidebar-border" />
            )}
            <button
              onClick={() => setCurrentPage(item.id)}
              title={sidebarCollapsed ? item.label : undefined}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-2.5 mx-0 transition-all duration-150 text-left group relative",
                sidebarCollapsed ? "justify-center px-2" : "px-4",
                currentPage === item.id
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground hover:bg-sidebar-accent/50"
              )}
              style={{ fontSize: "13.5px", fontWeight: currentPage === item.id ? 600 : 400 }}
            >
              {currentPage === item.id && (
                <span
                  className="absolute left-0 top-1 bottom-1 w-0.5 rounded-r"
                  style={{ background: "var(--cs-blue)" }}
                />
              )}
              <span className={cn("shrink-0", currentPage === item.id ? "text-[color:var(--cs-blue)]" : "text-muted-foreground group-hover:text-foreground")}>
                {item.icon}
              </span>
              {!sidebarCollapsed && <span>{item.label}</span>}

              {/* Tooltip on collapsed */}
              {sidebarCollapsed && (
                <span className="absolute left-full ml-2 px-2 py-1 rounded bg-foreground text-background text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none z-50 transition-opacity">
                  {item.label}
                </span>
              )}
            </button>
          </div>
        ))}
      </nav>

      {/* User + Logout */}
      <div className="border-t border-sidebar-border p-3 space-y-1">
        {!sidebarCollapsed && currentUser && (
          <div className="flex items-center gap-3 px-2 py-2 rounded-lg mb-1">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-white shrink-0"
              style={{ background: "var(--cs-blue)", fontSize: "12px", fontWeight: 700 }}
            >
              {currentUser.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="truncate" style={{ fontSize: "12.5px", fontWeight: 600 }}>{currentUser.name}</p>
              <p className="truncate capitalize" style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>{currentUser.role}</p>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className={cn(
            "w-full flex items-center gap-3 py-2 rounded-lg transition-colors hover:bg-destructive/10 text-muted-foreground hover:text-destructive",
            sidebarCollapsed ? "justify-center px-2" : "px-3"
          )}
          style={{ fontSize: "13px" }}
          title={sidebarCollapsed ? "Logout" : undefined}
        >
          <LogOut size={16} />
          {!sidebarCollapsed && <span>Logout</span>}
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full border border-border bg-card flex items-center justify-center shadow-sm hover:shadow-md transition-shadow z-10"
        style={{ color: "var(--muted-foreground)" }}
      >
        {sidebarCollapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </aside>
  );
}
