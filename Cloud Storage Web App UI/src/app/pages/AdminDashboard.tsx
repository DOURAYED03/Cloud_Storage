import { Users, FileText, HardDrive, Upload, TrendingUp, Activity, Shield, Eye } from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadialBarChart, RadialBar
} from "recharts";
import { StatsCard } from "../components/shared/StatsCard";
import { AppLayout } from "../components/layout/AppLayout";
import { useApp } from "../context/AppContext";
import { FilePreviewModal } from "../components/shared/FilePreviewModal";
import { useEffect, useMemo, useState } from "react";
import type { FileItem } from "../components/shared/FileCard";
import { getAdminOverview, getVisibleFiles, type AdminOverview, type FileItem as ApiFileItem } from "../services/api";
import { formatBytes, mapApiFile, sumFileBytes } from "../utils/apiData";

const STATUS_STYLES: Record<string, { bg: string; color: string; label: string }> = {
  success: { bg: "rgba(82,196,26,0.1)", color: "var(--cs-green)", label: "Success" },
  warning: { bg: "rgba(250,173,20,0.1)", color: "var(--cs-yellow)", label: "Warning" },
  error: { bg: "rgba(255,77,79,0.1)", color: "var(--cs-red)", label: "Failed" },
};

const TYPE_COLORS: Record<string, string> = {
  pdf: "var(--cs-red)", image: "var(--cs-blue)", doc: "var(--cs-cyan)", archive: "var(--cs-orange)",
  video: "var(--cs-purple)", sheet: "var(--cs-green)",
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div className="bg-card border border-border rounded-xl px-3 py-2 shadow-lg">
        <p style={{ fontSize: "11px", fontWeight: 600, marginBottom: "4px", color: "var(--muted-foreground)" }}>{label}</p>
        {payload.map((p: any) => (
          <div key={p.name} className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
            <span style={{ fontSize: "12px" }}>{p.name}: <strong>{p.value}</strong></span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export function AdminDashboard() {
  const { currentUser } = useApp();
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [apiFiles, setApiFiles] = useState<ApiFileItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      try {
        const [overviewData, fileData] = await Promise.all([
          getAdminOverview(),
          getVisibleFiles("admin"),
        ]);
        setOverview(overviewData);
        setApiFiles(fileData);
      } catch {
        setOverview(null);
        setApiFiles([]);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const totalUsers = overview ? overview.users.admin + overview.users.employee + overview.users.client : 0;
  const totalBytes = sumFileBytes(apiFiles);
  const recentUploads = useMemo(() => apiFiles.slice(0, 5).map(mapApiFile), [apiFiles]);
  const recentActivities = overview?.recentLogs ?? [];
  const storagePercent = totalBytes ? Math.min(100, Math.round((totalBytes / (600 * 1024 ** 3)) * 100)) : 0;
  const roleDistData = [
    { name: "Admin", value: overview?.users.admin ?? 0, color: "#1677ff" },
    { name: "Employee", value: overview?.users.employee ?? 0, color: "#52c41a" },
    { name: "Client", value: overview?.users.client ?? 0, color: "#722ed1" },
  ];
  const uploadData = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day, index) => ({
    day,
    uploads: recentActivities.filter((log) => new Date(log.created_at).getDay() === index && log.action === "upload").length,
    downloads: recentActivities.filter((log) => new Date(log.created_at).getDay() === index && log.action === "download").length,
  }));
  const storageData = [
    { month: "Current", used: Math.round(totalBytes / 1024 ** 3), free: Math.max(0, 600 - Math.round(totalBytes / 1024 ** 3)) },
  ];
  const storageBreakdown = ["pdf", "image", "video", "archive"].map((type) => {
    const bytes = sumFileBytes(apiFiles.filter((file) => mapApiFile(file).type === type));
    return {
      name: type === "pdf" ? "Documents" : type.charAt(0).toUpperCase() + type.slice(1),
      value: totalBytes ? Math.round((bytes / totalBytes) * 100) : 0,
      fill: TYPE_COLORS[type] ?? "var(--muted-foreground)",
    };
  });

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Welcome + Security score */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div
            className="lg:col-span-2 rounded-2xl p-6 flex items-center justify-between relative overflow-hidden"
            style={{ background: "linear-gradient(135deg, var(--cs-blue) 0%, #0050b3 100%)" }}
          >
            <div className="absolute inset-0 opacity-5">
              <svg width="100%" height="100%">
                <defs><pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="white" /></pattern></defs>
                <rect width="100%" height="100%" fill="url(#dots)" />
              </svg>
            </div>
            <div className="relative">
              <p style={{ fontSize: "11px", color: "rgba(255,255,255,0.6)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "6px" }}>
                Welcome back
              </p>
              <p style={{ fontSize: "22px", fontWeight: 800, color: "white" }}>{currentUser?.name ?? "Administrator"}</p>
              <p style={{ fontSize: "13px", color: "rgba(255,255,255,0.7)", marginTop: "4px" }}>
                {loading ? "Loading live workspace data..." : "System data is loaded from the API"}
              </p>
              <div className="flex items-center gap-3 mt-4">
                <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.15)", fontSize: "12px", color: "white" }}>
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
                  {totalUsers} Active Users
                </span>
                <span className="px-3 py-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.15)", fontSize: "12px", color: "white" }}>
                  {overview?.counts.files ?? apiFiles.length} Files
                </span>
              </div>
            </div>
            <div className="relative hidden sm:block">
              <div className="w-20 h-20 rounded-full border-4 border-white/20 flex items-center justify-center" style={{ background: "rgba(255,255,255,0.1)" }}>
                <Shield size={36} style={{ color: "white" }} />
              </div>
              <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-green-400 flex items-center justify-center border-2 border-white">
                <svg width="12" height="10" viewBox="0 0 12 10"><path d="M1 5L4.5 8.5L11 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>
            </div>
          </div>

          {/* Security score */}
          <div className="bg-card border border-border rounded-2xl p-5 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <p style={{ fontSize: "13.5px", fontWeight: 600 }}>Security Score</p>
              <Shield size={15} style={{ color: "var(--cs-green)" }} />
            </div>
            <div className="flex-1 flex items-center justify-center">
              <div className="relative w-28 h-28">
                <ResponsiveContainer width="100%" height="100%">
                  <RadialBarChart cx="50%" cy="50%" innerRadius="65%" outerRadius="90%" data={[{ value: 87 }]} startAngle={90} endAngle={-270}>
                    <RadialBar dataKey="value" fill="#52c41a" background={{ fill: "var(--muted)" }} cornerRadius={6} />
                  </RadialBarChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <p style={{ fontSize: "24px", fontWeight: 800, color: "var(--cs-green)" }}>87</p>
                  <p style={{ fontSize: "10px", color: "var(--muted-foreground)" }}>/ 100</p>
                </div>
              </div>
            </div>
            <div className="space-y-2 mt-3">
              {[
                { label: "2FA Enabled", ok: true },
                { label: "Audit Logging", ok: true },
                { label: "IP Restriction", ok: false },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between">
                  <p style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>{item.label}</p>
                  <span style={{ fontSize: "11px", fontWeight: 600, color: item.ok ? "var(--cs-green)" : "var(--cs-yellow)" }}>
                    {item.ok ? "✓ Active" : "○ Off"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          <StatsCard title="Total Users" value={String(totalUsers)} subtitle={`${overview?.users.admin ?? 0} Admins · ${overview?.users.employee ?? 0} Employees · ${overview?.users.client ?? 0} Clients`} icon={<Users size={18} />} iconBg="var(--cs-blue)" />
          <StatsCard title="Total Files" value={String(overview?.counts.files ?? apiFiles.length)} subtitle={`${overview?.counts.folders ?? 0} folders`} icon={<FileText size={18} />} iconBg="var(--cs-green)" />
          <StatsCard title="Storage Used" value={formatBytes(totalBytes)} subtitle="Calculated from stored files" icon={<HardDrive size={18} />} iconBg="var(--cs-orange)" trend={{ value: `${storagePercent}%`, up: false }} />
          <StatsCard title="Activity Logs" value={String(overview?.counts.logs ?? 0)} subtitle="Events recorded by API" icon={<Upload size={18} />} iconBg="var(--cs-purple)" />
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Storage over time */}
          <div className="lg:col-span-2 bg-card border border-border rounded-xl p-5">
            <div className="flex items-center justify-between mb-5">
              <div>
                <p style={{ fontSize: "14px", fontWeight: 600 }}>Storage Trend</p>
                <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>6-month usage history</p>
              </div>
              <span className="px-2.5 py-1 rounded-full" style={{ fontSize: "11px", fontWeight: 600, background: "rgba(22,119,255,0.1)", color: "var(--cs-blue)" }}>
                Live total
              </span>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={storageData}>
                <defs>
                  <linearGradient id="usedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1677FF" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#1677FF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} unit="G" />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="used" name="Used (GB)" stroke="#1677FF" strokeWidth={2.5} fill="url(#usedGrad)" />
              </AreaChart>
            </ResponsiveContainer>
            <div className="mt-4 pt-4 border-t border-border">
              <div className="flex items-center justify-between mb-2">
                <span style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>{formatBytes(totalBytes)} used of 600 GB</span>
                <span style={{ fontSize: "12px", fontWeight: 700, color: storagePercent > 80 ? "var(--cs-red)" : "var(--cs-blue)" }}>{storagePercent}%</span>
              </div>
              <div className="h-2.5 rounded-full overflow-hidden" style={{ background: "var(--muted)" }}>
                <div
                  className="h-full rounded-full"
                  style={{ width: `${storagePercent}%`, background: "linear-gradient(90deg, var(--cs-blue) 0%, #722ed1 100%)", transition: "width 0.6s ease" }}
                />
              </div>
              <div className="flex justify-between mt-1.5">
                <span style={{ fontSize: "10px", color: "var(--muted-foreground)" }}>0 GB</span>
                <span style={{ fontSize: "10px", color: "var(--muted-foreground)" }}>600 GB</span>
              </div>
            </div>
          </div>

          {/* Role distribution */}
          <div className="bg-card border border-border rounded-xl p-5">
            <p style={{ fontSize: "14px", fontWeight: 600, marginBottom: "4px" }}>User Roles</p>
            <p style={{ fontSize: "11px", color: "var(--muted-foreground)", marginBottom: "16px" }}>{totalUsers} total members</p>
            <ResponsiveContainer width="100%" height={150}>
              <PieChart>
                <Pie data={roleDistData} cx="50%" cy="50%" innerRadius={42} outerRadius={68} paddingAngle={4} dataKey="value">
                  {roleDistData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "10px", fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2.5 mt-3 pt-3 border-t border-border">
              {roleDistData.map((d) => (
                <div key={d.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />
                    <span style={{ fontSize: "12.5px" }}>{d.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-1.5 rounded-full" style={{ background: "var(--muted)" }}>
                      <div className="h-full rounded-full" style={{ width: `${totalUsers ? (d.value / totalUsers) * 100 : 0}%`, background: d.color }} />
                    </div>
                    <span style={{ fontSize: "12.5px", fontWeight: 600, minWidth: "16px", textAlign: "right" }}>{d.value}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Activity + Storage breakdown row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Weekly activity */}
          <div className="lg:col-span-2 bg-card border border-border rounded-xl p-5">
            <div className="flex items-center justify-between mb-5">
              <div>
                <p style={{ fontSize: "14px", fontWeight: 600 }}>Weekly Activity</p>
                <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>Uploads vs downloads this week</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: "var(--cs-blue)" }} />
                  <span style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>Uploads</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: "var(--cs-green)" }} />
                  <span style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>Downloads</span>
                </div>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={uploadData} barSize={10} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.5, radius: 4 }} />
                <Bar dataKey="uploads" name="Uploads" fill="var(--cs-blue)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="downloads" name="Downloads" fill="var(--cs-green)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Storage by type */}
          <div className="bg-card border border-border rounded-xl p-5">
            <p style={{ fontSize: "14px", fontWeight: 600, marginBottom: "4px" }}>By File Type</p>
            <p style={{ fontSize: "11px", color: "var(--muted-foreground)", marginBottom: "16px" }}>{formatBytes(totalBytes)} total</p>
            <div className="space-y-3">
              {storageBreakdown.map((item) => (
                <div key={item.name}>
                  <div className="flex items-center justify-between mb-1">
                    <span style={{ fontSize: "12.5px" }}>{item.name}</span>
                    <span style={{ fontSize: "12px", fontWeight: 600 }}>{item.value}%</span>
                  </div>
                  <div className="h-2 rounded-full" style={{ background: "var(--muted)" }}>
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${item.value}%`, background: item.fill }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-border grid grid-cols-2 gap-2">
              {storageBreakdown.map((item) => (
                <div key={item.name} className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: item.fill }} />
                  <span style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>{item.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Recent Uploads */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <p style={{ fontSize: "14px", fontWeight: 600 }}>Recent Uploads</p>
              <button style={{ fontSize: "12px", color: "var(--cs-blue)" }} className="hover:underline">View all</button>
            </div>
            <div className="divide-y divide-border">
              {recentUploads.map((f) => (
                <div key={f.id} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/30 transition-colors group">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${TYPE_COLORS[f.type] ?? "var(--cs-blue)"}18`, color: TYPE_COLORS[f.type] ?? "var(--cs-blue)" }}>
                    <FileText size={14} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="truncate" style={{ fontSize: "13px", fontWeight: 500 }}>{f.name}</p>
                    <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>{f.owner} · {f.size}</p>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => setPreviewFile(f)} className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground" title="Preview">
                      <Eye size={12} />
                    </button>
                  </div>
                  <p style={{ fontSize: "11px", color: "var(--muted-foreground)", whiteSpace: "nowrap" }}>{f.uploadedAt}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Activities */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <p style={{ fontSize: "14px", fontWeight: 600 }}>Recent Activity</p>
              <button style={{ fontSize: "12px", color: "var(--cs-blue)" }} className="hover:underline">View logs</button>
            </div>
            <div className="divide-y divide-border">
              {recentActivities.map((a, i) => {
                const status = a.action === "delete" ? "warning" : "success";
                const s = STATUS_STYLES[status];
                const avatarBg = "var(--cs-blue)";
                const initials = (a.user_name || "System").split(" ").map((n) => n[0]).join("").slice(0, 2);
                return (
                  <div key={i} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/30 transition-colors">
                    <div className="w-7 h-7 rounded-full flex items-center justify-center text-white shrink-0" style={{ background: avatarBg, fontSize: "9px", fontWeight: 700 }}>
                      {initials}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p style={{ fontSize: "12.5px" }}>
                        <span style={{ fontWeight: 600 }}>{a.user_name || "System"}</span>
                        {" "}<span style={{ color: "var(--muted-foreground)" }}>{a.action}</span>
                        {" "}<span className="truncate font-medium">{a.target_path || (a.file_id ? `File #${a.file_id}` : "resource")}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2 py-0.5 rounded-full" style={{ fontSize: "10px", fontWeight: 600, background: s.bg, color: s.color }}>
                        {s.label}
                      </span>
                      <span style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>{new Date(a.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <FilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </AppLayout>
  );
}
