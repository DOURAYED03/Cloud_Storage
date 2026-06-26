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
import { useLocation, useNavigate } from "react-router-dom";
import { useLanguage } from "../../context/LanguageContext";
import { useApp, type Role } from "../../context/AppContext";
import { AppLogo } from "../shared/AppLogo";
import { cn } from "../ui/utils";

type NavId =
  | "admin-dashboard"
  | "admin-users"
  | "admin-folders"
  | "admin-folder-templates"
  | "admin-files"
  | "admin-permissions"
  | "admin-logs"
  | "admin-settings"
  | "employee-dashboard"
  | "client-portal"
  | "client-folder"
  | "chat";

interface NavItem {
  id: NavId;
  label: string;
  icon: React.ReactNode;
  roles: Role[];
  dividerBefore?: boolean;
}

import { MessageSquare } from "lucide-react";

const NAV_ITEMS: NavItem[] = [
  {
    id: "admin-dashboard",
    label: "nav_admin_dashboard",
    icon: <LayoutDashboard size={18} />,
    roles: ["admin"],
  },
  {
    id: "employee-dashboard",
    label: "nav_employee_dashboard",
    icon: <LayoutDashboard size={18} />,
    roles: ["employee"],
  },
  {
    id: "client-portal",
    label: "nav_client_portal",
    icon: <LayoutDashboard size={18} />,
    roles: ["client"],
  },
  {
    id: "client-folder",
    label: "nav_client_folder",
    icon: <Folder size={18} />,
    roles: ["client"],
  },
  {
    id: "chat",
    label: "nav_chat",
    icon: <MessageSquare size={18} />,
    roles: ["admin", "employee", "client"],
  },
  {
    id: "admin-users",
    label: "nav_admin_users",
    icon: <Users size={18} />,
    roles: ["admin"],
  },
  {
    id: "admin-folders",
    label: "nav_admin_folders",
    icon: <Folder size={18} />,
    roles: ["admin", "employee"],
  },
  {
    id: "admin-folder-templates",
    label: "nav_admin_folder_templates",
    icon: <Folder size={18} />,
    roles: ["admin"],
  },
  {
    id: "admin-files",
    label: "nav_admin_files",
    icon: <Files size={18} />,
    roles: ["admin", "employee"],
  },
  {
    id: "admin-permissions",
    label: "nav_admin_permissions",
    icon: <Shield size={18} />,
    roles: ["admin"],
  },
  {
    id: "admin-logs",
    label: "nav_admin_logs",
    icon: <Activity size={18} />,
    roles: ["admin"],
    dividerBefore: true,
  },
  {
    id: "admin-settings",
    label: "nav_admin_settings",
    icon: <Settings size={18} />,
    roles: ["admin", "employee", "client"],
  },
];


function navIdToPath(id: NavId): string {
  switch (id) {
    case "admin-dashboard":
      return "/admin/dashboard";
    case "admin-users":
      return "/admin/users";
    case "admin-folders":
      return "/admin/folders";
    case "admin-folder-templates":
      return "/admin/folder-templates";
    case "admin-files":
      return "/admin/files";
    case "admin-permissions":
      return "/admin/permissions";
    case "admin-logs":
      return "/admin/logs";
    case "admin-settings":
      return "/admin/settings";
    case "employee-dashboard":
      return "/employee/dashboard";
    case "client-portal":
      return "/client/portal";
    case "client-folder":
      return "/client/folder";
    case "chat":
      return "/chat";
    default:
      return "/";
  }
}

export function Sidebar() {
  const { currentUser, sidebarCollapsed, setSidebarCollapsed, logout } = useApp();
  const { language, setLanguage, t, isRtl } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname;
  const role = currentUser?.role ?? "admin";

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(role));

  const handleLogout = () => {
    void logout();
  };

  return (
    <aside
      className={cn(
        "h-screen flex flex-col border-r border-border/50 bg-sidebar/95 backdrop-blur-md text-sidebar-foreground transition-all duration-300 shrink-0 relative shadow-[2px_0_15px_-3px_rgba(0,0,0,0.05)] z-30",
        sidebarCollapsed ? "w-16" : "w-64",
      )}
    >
      {/* Logo */}
      <div
        className={cn(
          "flex items-center px-4 py-5 border-b border-sidebar-border",
          sidebarCollapsed ? "justify-center px-2" : "justify-start",
        )}
      >
        <AppLogo size={sidebarCollapsed ? "sm" : "md"} iconOnly={sidebarCollapsed} />
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 overflow-y-auto">
        {visibleItems.map((item) => {
          const itemPath = navIdToPath(item.id);
          const active = itemPath === currentPath;

          return (
            <div key={item.id}>
              {item.dividerBefore && <div className="mx-3 my-2 border-t border-sidebar-border" />}

              <button
                onClick={() => {
                  // Use React Router navigation for proper routing and back/forward support.
                  navigate(itemPath);
                }}
                title={sidebarCollapsed ? t(item.label) : undefined}

                className={cn(
                  "w-full flex items-center gap-3 px-4 py-2.5 mx-0 transition-all duration-150 text-left group relative",
                  sidebarCollapsed ? "justify-center px-2" : "px-4",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50",
                )}
                style={{ fontSize: "13.5px", fontWeight: active ? 600 : 400 }}
              >
                {active && (
                  <span
                    className="absolute left-0 top-1 bottom-1 w-0.5 rounded-r"
                    style={{ background: "var(--cs-blue)" }}
                  />
                )}

                <span
                  className={cn(
                    "shrink-0",
                    active
                      ? "text-[color:var(--cs-blue)]"
                      : "text-muted-foreground group-hover:text-foreground",
                  )}
                >
                  {item.icon}
                </span>

                {!sidebarCollapsed && <span>{t(item.label)}</span>}


                {/* Tooltip on collapsed */}
                {sidebarCollapsed && (
                  <span className="absolute left-full ml-2 px-2 py-1 rounded bg-foreground text-background text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none z-50 transition-opacity">
                    {t(item.label)}
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </nav>

      {/* User + Logout */}
      <div className="border-t border-sidebar-border p-3 space-y-1">
        {!sidebarCollapsed && currentUser && (
          <div className="flex items-center gap-3 px-2 py-2 rounded-lg mb-1">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-white shrink-0"
              style={{ background: "var(--cs-blue)", fontSize: "12px", fontWeight: 700 }}
            >
              {currentUser.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="truncate" style={{ fontSize: "12.5px", fontWeight: 600 }}>
                {currentUser.name}
              </p>
              <p className="truncate capitalize" style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>
                {t('role.' + currentUser.role)}
              </p>
            </div>
          </div>
        )}

        <button
          onClick={handleLogout}
          className={cn(
            "w-full flex items-center gap-3 py-2 rounded-lg transition-colors hover:bg-destructive/10 text-muted-foreground hover:text-destructive",
            sidebarCollapsed ? "justify-center px-2" : "px-3",
          )}
          style={{ fontSize: "13px" }}
          title={sidebarCollapsed ? t('log_out') : undefined}
        >
          <LogOut size={16} />
          {!sidebarCollapsed && <span>{t('log_out')}</span>}
        </button>
        {/* Language Selector */}
        {currentUser && (
          <div className="flex items-center gap-2 ml-4 mt-2">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as any)}
              className="bg-card border border-border rounded px-2 py-1 text-sm text-foreground focus:outline-none focus:border-primary cursor-pointer"
            >
              <option value="en">English</option>
              <option value="fr">Français</option>
              <option value="ar">العربية</option>
            </select>
          </div>
        )}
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

