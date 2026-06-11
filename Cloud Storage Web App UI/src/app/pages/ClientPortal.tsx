import { Download, FileText, Clock, Search, Eye, Cloud, Folder } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AppLayout } from "../components/layout/AppLayout";
import { FolderCard, type FolderItem } from "../components/shared/FolderCard";
import { useApp } from "../context/AppContext";
import {
  downloadFile,
  getClientFolders,
  getVisibleFiles,
  type FileItem as ApiFileItem,
  type Folder as ApiFolder,
} from "../services/api";
import { formatBytes, mapApiFile, mapApiFolder, sumFileBytes } from "../utils/apiData";

export function ClientPortal() {
  const { currentUser } = useApp();
  const [folders, setFolders] = useState<ApiFolder[]>([]);
  const [apiFiles, setApiFiles] = useState<ApiFileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [activeSection, setActiveSection] = useState<"all" | "recent">("all");

  useEffect(() => {
    const loadData = async () => {
      if (!currentUser) return;

      setLoading(true);
      try {
        const [folderData, fileData] = await Promise.all([
          getClientFolders(),
          getVisibleFiles(currentUser.role),
        ]);
        setFolders(folderData);
        setApiFiles(fileData);
      } catch (err: any) {
        toast.error(err.message || "Failed to load shared content");
        setFolders([]);
        setApiFiles([]);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [currentUser]);

  const sharedFolders: FolderItem[] = useMemo(() => folders.map(mapApiFolder), [folders]);
  const sharedFiles = useMemo(() => apiFiles.map((file) => ({ ...mapApiFile(file), shared: true })), [apiFiles]);
  const quickStats = [
    { label: "Shared Folders", value: String(sharedFolders.length), color: "var(--cs-blue)" },
    { label: "Shared Files", value: String(sharedFiles.length), color: "var(--cs-green)" },
    { label: "Total Size", value: formatBytes(sumFileBytes(apiFiles)), color: "var(--cs-purple)" },
  ];

  const filtered = sharedFiles.filter((f) =>
    f.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Welcome banner */}
        <div
          className="rounded-2xl p-6"
          style={{ background: "linear-gradient(135deg, #0a1628 0%, #1a2d4a 100%)" }}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "var(--cs-blue)" }}>
              <Cloud size={20} color="white" />
            </div>
            <div>
              <p style={{ fontSize: "11px", color: "rgba(255,255,255,0.5)", textTransform: "uppercase", letterSpacing: "0.1em" }}>
                Shared with you
              </p>
              <p style={{ fontSize: "18px", fontWeight: 700, color: "white" }}>
                {currentUser?.name ?? "Client Portal"}
              </p>
            </div>
          </div>
          <p style={{ fontSize: "13px", color: "rgba(255,255,255,0.6)", lineHeight: 1.6 }}>
            You have secure access to documents shared by your account manager. All downloads are logged for security compliance.
          </p>
          <div className="flex items-center gap-2 mt-4">
            <span
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full"
              style={{ fontSize: "11px", fontWeight: 600, background: "rgba(82,196,26,0.2)", color: "#73d13d" }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              Secure connection
            </span>
            <span
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full"
              style={{ fontSize: "11px", fontWeight: 600, background: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.7)" }}
            >
              Read-only access
            </span>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          {quickStats.map((s) => (
            <div key={s.label} className="bg-card border border-border rounded-xl p-4 text-center">
              <p style={{ fontSize: "22px", fontWeight: 700, color: s.color }}>{s.value}</p>
              <p style={{ fontSize: "11.5px", color: "var(--muted-foreground)", marginTop: "4px" }}>{s.label}</p>
            </div>
          ))}
        </div>

        {/* Shared Folders */}
        {sharedFolders.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Folder size={16} style={{ color: "var(--cs-blue)" }} />
              <p style={{ fontSize: "14px", fontWeight: 600 }}>Shared Folders</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {sharedFolders.map((folder) => (
                <FolderCard key={folder.id} folder={folder} />
              ))}
            </div>
          </div>
        )}

        {/* Shared Documents */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 bg-muted rounded-lg p-0.5">
                <button
                  onClick={() => setActiveSection("all")}
                  className="px-3 py-1.5 rounded-md transition-all"
                  style={{
                    fontSize: "12.5px",
                    fontWeight: activeSection === "all" ? 600 : 400,
                    background: activeSection === "all" ? "var(--card)" : "transparent",
                    color: activeSection === "all" ? "var(--foreground)" : "var(--muted-foreground)",
                    boxShadow: activeSection === "all" ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                  }}
                >
                  All Files ({sharedFiles.length})
                </button>
                <button
                  onClick={() => setActiveSection("recent")}
                  className="px-3 py-1.5 rounded-md transition-all"
                  style={{
                    fontSize: "12.5px",
                    fontWeight: activeSection === "recent" ? 600 : 400,
                    background: activeSection === "recent" ? "var(--card)" : "transparent",
                    color: activeSection === "recent" ? "var(--foreground)" : "var(--muted-foreground)",
                    boxShadow: activeSection === "recent" ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                  }}
                >
                  <Clock size={11} className="inline mr-1" style={{ verticalAlign: "-1px" }} />
                  Recent
                </button>
              </div>
            </div>
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
                style={{ fontSize: "12.5px", width: "140px" }}
              />
            </div>
          </div>

          <div className="space-y-2">
            {loading ? (
              <div className="py-10 text-center" style={{ fontSize: "13px", color: "var(--muted-foreground)" }}>
                Loading shared files...
              </div>
            ) : filtered.map((file) => (
              <div
                key={file.id}
                className="flex items-center gap-3 px-4 py-3.5 bg-card border border-border rounded-xl hover:border-primary/30 hover:shadow-sm transition-all group"
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: "rgba(255,77,79,0.1)", color: "var(--cs-red)" }}
                >
                  <FileText size={18} />
                </div>
                <div className="flex-1 min-w-0">
                  <p style={{ fontSize: "13.5px", fontWeight: 500 }}>{file.name}</p>
                  <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>
                    {file.size} · Shared by {file.owner} · {file.uploadedAt}
                  </p>
                </div>
                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => toast.info(`Previewing "${file.name}"`)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border hover:bg-accent transition-colors"
                    style={{ fontSize: "12px" }}
                  >
                    <Eye size={13} /> Preview
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        await downloadFile(Number(file.id), file.name);
                      } catch (err: any) {
                        toast.error(err.message || "Download failed");
                      }
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white hover:opacity-90 transition-opacity"
                    style={{ background: "var(--cs-blue)", fontSize: "12px" }}
                  >
                    <Download size={13} /> Download
                  </button>
                </div>
                {/* Always-visible download on mobile */}
                <button
                  onClick={async () => {
                    try {
                      await downloadFile(Number(file.id), file.name);
                    } catch (err: any) {
                      toast.error(err.message || "Download failed");
                    }
                  }}
                  className="sm:hidden p-2 rounded-lg text-white"
                  style={{ background: "var(--cs-blue)" }}
                >
                  <Download size={14} />
                </button>
              </div>
            ))}

            {!loading && filtered.length === 0 && (
              <div className="py-10 text-center" style={{ fontSize: "13px", color: "var(--muted-foreground)" }}>
                {sharedFolders.length > 0
                  ? "No files in your shared folders yet."
                  : "No folders or files have been shared with you yet."}
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-border" style={{ background: "var(--muted)" }}>
            <p style={{ fontSize: "14px", fontWeight: 600 }}>
              <Clock size={14} className="inline mr-2" style={{ verticalAlign: "-2px", color: "var(--muted-foreground)" }} />
              Your Recent Activity
            </p>
          </div>
          <div className="divide-y divide-border">
            {sharedFiles.slice(0, 3).map((file, i) => (
              <div key={i} className="flex items-center gap-3 px-5 py-3">
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                  style={{ background: "rgba(22,119,255,0.1)" }}
                >
                  <Eye size={11} style={{ color: "var(--cs-blue)" }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p style={{ fontSize: "12.5px" }}>
                    <span style={{ color: "var(--muted-foreground)" }}>Available </span>
                    <span style={{ fontWeight: 500 }}>{file.name}</span>
                  </p>
                </div>
                <p style={{ fontSize: "11px", color: "var(--muted-foreground)", whiteSpace: "nowrap" }}>{file.uploadedAt}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Contact */}
        <div
          className="flex items-center justify-between p-5 rounded-xl border"
          style={{ background: "var(--muted)", borderColor: "var(--border)" }}
        >
          <div>
            <p style={{ fontSize: "13.5px", fontWeight: 600 }}>Need more files?</p>
            <p style={{ fontSize: "12px", color: "var(--muted-foreground)", marginTop: "2px" }}>
              Contact your account manager to request additional documents.
            </p>
          </div>
          <button
            onClick={() => toast.info("Opening contact form...")}
            className="px-4 py-2 rounded-xl border border-border bg-card hover:bg-accent transition-colors"
            style={{ fontSize: "13px", fontWeight: 500 }}
          >
            Contact Support
          </button>
        </div>
      </div>
    </AppLayout>
  );
}
