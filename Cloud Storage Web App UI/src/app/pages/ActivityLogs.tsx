import { useEffect, useState } from "react";
import { Search, Filter, Download, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { AppLayout } from "../components/layout/AppLayout";
import { getAdminLogs, type LogEntry as ApiLogEntry } from "../services/api";
import { formatDateTime } from "../utils/apiData";

interface LogEntry {
  id: string;
  user: string;
  role: "admin" | "employee" | "client";
  action: "upload" | "download" | "delete" | "login" | "create" | "share" | "permission";
  file: string;
  ip: string;
  date: string;
  time: string;
  status: "success" | "failed" | "warning";
}

const ACTION_STYLES: Record<string, { bg: string; color: string; label: string }> = {
  upload: { bg: "rgba(22,119,255,0.1)", color: "var(--cs-blue)", label: "Upload" },
  download: { bg: "rgba(82,196,26,0.1)", color: "var(--cs-green)", label: "Download" },
  delete: { bg: "rgba(255,77,79,0.1)", color: "var(--cs-red)", label: "Delete" },
  login: { bg: "rgba(114,46,209,0.1)", color: "var(--cs-purple)", label: "Login" },
  create: { bg: "rgba(19,194,194,0.1)", color: "var(--cs-cyan)", label: "Create" },
  share: { bg: "rgba(250,140,22,0.1)", color: "var(--cs-orange)", label: "Share" },
  permission: { bg: "rgba(250,173,20,0.1)", color: "var(--cs-yellow)", label: "Permission" },
};

const STATUS_STYLES: Record<string, { bg: string; color: string; dot: string }> = {
  success: { bg: "rgba(82,196,26,0.1)", color: "var(--cs-green)", dot: "var(--cs-green)" },
  failed: { bg: "rgba(255,77,79,0.1)", color: "var(--cs-red)", dot: "var(--cs-red)" },
  warning: { bg: "rgba(250,173,20,0.1)", color: "var(--cs-yellow)", dot: "var(--cs-yellow)" },
};

const ROLE_AVATARS: Record<string, string> = {
  admin: "var(--cs-blue)", employee: "var(--cs-green)", client: "var(--cs-purple)",
};

const PAGE_SIZE = 8;

export function ActivityLogs() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const data = await getAdminLogs();
      setLogs(data.map((entry: ApiLogEntry, index) => {
        const dateTime = formatDateTime(entry.created_at);
        const action = ACTION_STYLES[entry.action] ? entry.action : "create";

        return {
          id: String(entry.id ?? index),
          user: entry.user_name || "System",
          role: "admin",
          action: action as LogEntry["action"],
          file: entry.target_path || (entry.file_id ? `File #${entry.file_id}` : "-"),
          ip: entry.ip_address || "-",
          date: dateTime.date,
          time: dateTime.time,
          status: entry.action === "delete" ? "warning" : "success",
        };
      }));
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const filtered = logs.filter((l) => {
    const matchSearch =
      l.user.toLowerCase().includes(search.toLowerCase()) ||
      l.file.toLowerCase().includes(search.toLowerCase()) ||
      l.ip.includes(search);
    const matchAction = actionFilter === "all" || l.action === actionFilter;
    const matchStatus = statusFilter === "all" || l.status === statusFilter;
    return matchSearch && matchAction && matchStatus;
  });

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const ACTIONS = ["all", "upload", "download", "delete", "login", "create", "share", "permission"];

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by user, file, or IP..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground outline-none focus:border-primary transition-colors"
              style={{ fontSize: "13px" }}
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Action filter */}
            <select
              value={actionFilter}
              onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
              className="px-3 py-2 rounded-xl border border-border bg-card text-foreground outline-none focus:border-primary cursor-pointer"
              style={{ fontSize: "12.5px" }}
            >
              {ACTIONS.map((a) => (
                <option key={a} value={a}>{a === "all" ? "All Actions" : ACTION_STYLES[a]?.label ?? a}</option>
              ))}
            </select>

            {/* Status filter */}
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="px-3 py-2 rounded-xl border border-border bg-card text-foreground outline-none focus:border-primary cursor-pointer"
              style={{ fontSize: "12.5px" }}
            >
              <option value="all">All Status</option>
              <option value="success">Success</option>
              <option value="failed">Failed</option>
              <option value="warning">Warning</option>
            </select>

            <button
              onClick={loadLogs}
              className="p-2 rounded-xl border border-border hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
              title="Refresh"
            >
              <RefreshCw size={15} />
            </button>
            <button
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border hover:bg-accent transition-colors"
              style={{ fontSize: "12.5px" }}
            >
              <Download size={14} /> Export
            </button>
          </div>
        </div>

        {/* Summary badges */}
        <div className="flex items-center gap-3 flex-wrap">
          <span style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>{filtered.length} events</span>
          {(["success", "failed", "warning"] as const).map((s) => {
            const count = filtered.filter((l) => l.status === s).length;
            const st = STATUS_STYLES[s];
            return (
              <span key={s} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full" style={{ fontSize: "11px", fontWeight: 600, background: st.bg, color: st.color }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: st.dot }} />
                {count} {s}
              </span>
            );
          })}
        </div>

        {/* Table */}
        <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          {/* Header */}
          <div
            className="hidden md:grid px-5 py-3 border-b border-border"
            style={{ gridTemplateColumns: "2fr 1.2fr 1.2fr 1.5fr 1.2fr 1fr", gap: "12px", background: "var(--muted)" }}
          >
            {["User", "Action", "File / Resource", "IP Address", "Date & Time", "Status"].map((h) => (
              <p key={h} style={{ fontSize: "11px", fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                {h}
              </p>
            ))}
          </div>

          <div className="divide-y divide-border">
            {loading ? (
              <div className="py-12 text-center" style={{ color: "var(--muted-foreground)", fontSize: "13px" }}>
                Loading logs...
              </div>
            ) : paginated.length === 0 ? (
              <div className="py-12 text-center" style={{ color: "var(--muted-foreground)", fontSize: "13px" }}>
                No logs matching your filters.
              </div>
            ) : (
              paginated.map((log) => {
                const as = ACTION_STYLES[log.action];
                const ss = STATUS_STYLES[log.status];
                return (
                  <div
                    key={log.id}
                    className="grid px-5 py-3.5 items-center hover:bg-muted/20 transition-colors"
                    style={{ gridTemplateColumns: "2fr 1.2fr 1.2fr 1.5fr 1.2fr 1fr", gap: "12px" }}
                  >
                    {/* User */}
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center text-white shrink-0"
                        style={{ background: ROLE_AVATARS[log.role] ?? "var(--cs-blue)", fontSize: "9px", fontWeight: 700 }}
                      >
                        {log.user.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate" style={{ fontSize: "13px", fontWeight: 500 }}>{log.user}</p>
                        <p className="capitalize" style={{ fontSize: "10px", color: "var(--muted-foreground)" }}>{log.role}</p>
                      </div>
                    </div>

                    {/* Action */}
                    <span
                      className="px-2 py-0.5 rounded-full w-fit"
                      style={{ fontSize: "11px", fontWeight: 600, background: as.bg, color: as.color }}
                    >
                      {as.label}
                    </span>

                    {/* File */}
                    <p className="truncate" style={{ fontSize: "12.5px", color: "var(--muted-foreground)" }} title={log.file}>
                      {log.file}
                    </p>

                    {/* IP */}
                    <p style={{ fontSize: "12px", fontFamily: "monospace", color: "var(--muted-foreground)" }}>{log.ip}</p>

                    {/* Date */}
                    <div>
                      <p style={{ fontSize: "12.5px" }}>{log.time}</p>
                      <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>{log.date}</p>
                    </div>

                    {/* Status */}
                    <div className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: ss.dot }} />
                      <span style={{ fontSize: "12px", fontWeight: 600, color: ss.color, textTransform: "capitalize" }}>
                        {log.status}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-5 py-3 border-t border-border" style={{ background: "var(--muted)" }}>
            <p style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>
              Page {page} of {totalPages || 1} · {filtered.length} events
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded-lg hover:bg-accent transition-colors disabled:opacity-40"
              >
                <ChevronLeft size={14} />
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                  style={{
                    fontSize: "12px",
                    background: page === p ? "var(--cs-blue)" : "transparent",
                    color: page === p ? "white" : "var(--muted-foreground)",
                  }}
                >
                  {p}
                </button>
              ))}
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-1.5 rounded-lg hover:bg-accent transition-colors disabled:opacity-40"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
