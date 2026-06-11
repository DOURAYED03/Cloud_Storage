import { Bell, Sun, Moon, Search, ChevronDown, Upload, Download, Shield, AlertTriangle, CheckCircle, X } from "lucide-react";
import { useApp, type Role } from "../../context/AppContext";
import { useEffect, useState } from "react";
import { getAdminLogs } from "../../services/api";
import { formatDate } from "../../utils/apiData";

const PAGE_TITLES: Record<string, { title: string; subtitle?: string }> = {
  "admin-dashboard": { title: "Dashboard", subtitle: "Overview & Analytics" },
  "admin-users": { title: "User Management", subtitle: "Manage team members and roles" },
  "admin-folders": { title: "Folder Explorer", subtitle: "Browse and organize folders" },
  "admin-files": { title: "All Files", subtitle: "Manage all uploaded files" },
  "admin-permissions": { title: "Permissions", subtitle: "Role-based access control" },
  "admin-logs": { title: "Activity Logs", subtitle: "Security audit trail" },
  "admin-settings": { title: "Settings", subtitle: "System configuration" },
  "employee-dashboard": { title: "My Dashboard", subtitle: "Your workspace" },
  "client-portal": { title: "Client Portal", subtitle: "Shared documents" },
};

const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrator",
  employee: "Employee",
  client: "Client",
};

const ROLE_COLORS: Record<Role, string> = {
  admin: "var(--cs-blue)",
  employee: "var(--cs-green)",
  client: "var(--cs-purple)",
};

interface Notification {
  id: string;
  type: "upload" | "download" | "security" | "warning";
  title: string;
  body: string;
  time: string;
  read: boolean;
}

const NOTIF_ICONS: Record<string, React.ReactNode> = {
  upload: <Upload size={13} />,
  download: <Download size={13} />,
  security: <Shield size={13} />,
  warning: <AlertTriangle size={13} />,
};

const NOTIF_COLORS: Record<string, { bg: string; color: string }> = {
  upload: { bg: "rgba(22,119,255,0.12)", color: "var(--cs-blue)" },
  download: { bg: "rgba(82,196,26,0.12)", color: "var(--cs-green)" },
  security: { bg: "rgba(255,77,79,0.12)", color: "var(--cs-red)" },
  warning: { bg: "rgba(250,173,20,0.12)", color: "var(--cs-yellow)" },
};

export function Header() {
  const { currentPage, theme, toggleTheme, currentUser, setCurrentPage, logout } = useApp();
  const [showRolePicker, setShowRolePicker] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifs, setNotifs] = useState<Notification[]>([]);

  useEffect(() => {
    const loadNotifications = async () => {
      if (currentUser?.role !== "admin") {
        setNotifs([]);
        return;
      }

      try {
        const logs = await getAdminLogs();
        setNotifs(logs.slice(0, 5).map((log, index) => {
          const type = log.action === "download" ? "download" : log.action === "delete" ? "warning" : log.action === "login" ? "security" : "upload";
          const title = log.action ? `${log.action.charAt(0).toUpperCase()}${log.action.slice(1)} activity` : "Activity";
          return {
            id: String(log.id ?? index),
            type,
            title,
            body: `${log.user_name || "System"} ${log.action || "updated"} ${log.target_path || (log.file_id ? `file #${log.file_id}` : "a resource")}`,
            time: formatDate(log.created_at),
            read: index > 1,
          };
        }));
      } catch {
        setNotifs([]);
      }
    };

    loadNotifications();
  }, [currentUser]);

  const unreadCount = notifs.filter((n) => !n.read).length;
  const pageInfo = PAGE_TITLES[currentPage];



  const markAllRead = () => {
    setNotifs((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const dismissNotif = (id: string) => {
    setNotifs((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <header className="h-14 border-b border-border bg-card flex items-center px-5 gap-4 shrink-0 relative z-20">
      {/* Page title */}
      <div className="flex-1 min-w-0">
        <p style={{ fontSize: "14px", fontWeight: 600, color: "var(--foreground)", lineHeight: 1.2 }}>
          {pageInfo?.title ?? "CloudStore"}
        </p>
        {pageInfo?.subtitle && (
          <p style={{ fontSize: "11px", color: "var(--muted-foreground)", marginTop: "1px" }}>
            {pageInfo.subtitle}
          </p>
        )}
      </div>

      {/* Search */}
      <div className="relative hidden md:flex items-center">
        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          placeholder="Quick search..."
          className="pl-9 pr-4 py-1.5 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground outline-none focus:border-primary transition-colors"
          style={{ fontSize: "12.5px", width: "200px" }}
        />
        <kbd
          className="absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded border border-border"
          style={{ fontSize: "10px", color: "var(--muted-foreground)", background: "var(--muted)" }}
        >
          ⌘K
        </kbd>
      </div>

      {/* Theme toggle */}
      <button
        onClick={toggleTheme}
        className="p-2 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
        title={theme === "light" ? "Dark mode" : "Light mode"}
      >
        {theme === "light" ? <Moon size={15} /> : <Sun size={15} />}
      </button>

      {/* Notifications */}
      <div className="relative">
        <button
          onClick={() => { setShowNotifs(!showNotifs); setShowRolePicker(false); }}
          className="relative p-2 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
        >
          <Bell size={15} />
          {unreadCount > 0 && (
            <span
              className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full text-white flex items-center justify-center"
              style={{ fontSize: "9px", fontWeight: 700, background: "var(--cs-red)" }}
            >
              {unreadCount}
            </span>
          )}
        </button>

        {showNotifs && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setShowNotifs(false)} />
            <div className="absolute right-0 top-full mt-2 w-80 bg-card border border-border rounded-2xl shadow-2xl z-50 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <p style={{ fontSize: "13.5px", fontWeight: 700 }}>Notifications</p>
                  {unreadCount > 0 && (
                    <span
                      className="px-1.5 py-0.5 rounded-full text-white"
                      style={{ fontSize: "10px", fontWeight: 700, background: "var(--cs-blue)" }}
                    >
                      {unreadCount}
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button onClick={markAllRead} style={{ fontSize: "11.5px", color: "var(--cs-blue)" }} className="hover:underline">
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifs.length === 0 ? (
                  <div className="py-8 text-center">
                    <CheckCircle size={24} className="mx-auto mb-2 text-muted-foreground" />
                    <p style={{ fontSize: "13px", color: "var(--muted-foreground)" }}>All caught up!</p>
                  </div>
                ) : (
                  notifs.map((n) => {
                    const nc = NOTIF_COLORS[n.type];
                    return (
                      <div
                        key={n.id}
                        className="flex items-start gap-3 px-4 py-3 hover:bg-muted/40 transition-colors relative border-b border-border last:border-0"
                        style={{ background: n.read ? undefined : "rgba(22,119,255,0.03)" }}
                      >
                        <div
                          className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                          style={{ background: nc.bg, color: nc.color }}
                        >
                          {NOTIF_ICONS[n.type]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p style={{ fontSize: "12.5px", fontWeight: 600 }}>{n.title}</p>
                            {!n.read && (
                              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: "var(--cs-blue)" }} />
                            )}
                          </div>
                          <p style={{ fontSize: "11.5px", color: "var(--muted-foreground)", marginTop: "2px", lineHeight: 1.4 }}>{n.body}</p>
                          <p style={{ fontSize: "10.5px", color: "var(--muted-foreground)", marginTop: "3px" }}>{n.time}</p>
                        </div>
                        <button
                          onClick={() => dismissNotif(n.id)}
                          className="p-1 rounded hover:bg-accent text-muted-foreground shrink-0"
                        >
                          <X size={11} />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
              <div className="px-4 py-2.5 border-t border-border">
                <button
                  onClick={() => { setCurrentPage("admin-logs"); setShowNotifs(false); }}
                  className="w-full text-center hover:underline"
                  style={{ fontSize: "12px", color: "var(--cs-blue)" }}
                >
                  View all in Activity Logs →
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* User menu */}
      <div className="relative">
        <button
          onClick={() => { setShowRolePicker(!showRolePicker); setShowNotifs(false); }}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border hover:bg-accent transition-colors"
          style={{ fontSize: "12px" }}
        >
          <span className="w-2 h-2 rounded-full" style={{ background: ROLE_COLORS[currentUser?.role ?? "admin"] }} />
          <span style={{ fontWeight: 500 }}>{ROLE_LABELS[currentUser?.role ?? "admin"]}</span>
          <ChevronDown size={11} className="text-muted-foreground" />
        </button>

        {showRolePicker && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setShowRolePicker(false)} />
            <div className="absolute right-0 top-full mt-1 w-48 bg-card border border-border rounded-xl shadow-xl z-50 py-1.5 overflow-hidden">
              <p style={{ fontSize: "10px", fontWeight: 700, color: "var(--muted-foreground)", padding: "4px 12px 6px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Account
              </p>
              <button
                onClick={() => { setShowRolePicker(false); logout(); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-accent transition-colors text-left"
              >
                <span className="w-7 h-7 rounded-full flex items-center justify-center text-white shrink-0" style={{ background: "var(--cs-red)", fontSize: "10px", fontWeight: 700 }}>
                  <X size={14} />
                </span>
                <div>
                  <p style={{ fontSize: "12.5px", fontWeight: 600, textTransform: "capitalize" }}>Log Out</p>
                  <p style={{ fontSize: "10px", color: "var(--muted-foreground)" }}>End session</p>
                </div>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Avatar */}
      {currentUser && (
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-white shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
          style={{ background: ROLE_COLORS[currentUser.role], fontSize: "11px", fontWeight: 700 }}
          title={currentUser.name}
        >
          {currentUser.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
        </div>
      )}
    </header>
  );
}
