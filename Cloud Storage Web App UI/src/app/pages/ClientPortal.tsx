import { Download, FileText, Clock, Search, Eye, Cloud, Folder } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AppLayout } from "../components/layout/AppLayout";
import { FolderCard, type FolderItem } from "../components/shared/FolderCard";
import { useApp } from "../context/AppContext";
import { useLanguage } from "../context/LanguageContext";
import { FilePreviewModal } from "../components/shared/FilePreviewModal";
import { type FileItem } from "../components/shared/FileCard";
import {
  downloadFile,
  getClientFolders,
  getVisibleFiles,
  getAdminFolders,
  getEmployeeFolders,
  type FileItem as ApiFileItem,
  type Folder as ApiFolder,
} from "../services/api";
import { formatBytes, mapApiFile, mapApiFolder, sumFileBytes } from "../utils/apiData";

export function ClientPortal() {
  const { currentUser } = useApp();
  const { t } = useLanguage();
  const [folders, setFolders] = useState<ApiFolder[]>([]);
  const [apiFiles, setApiFiles] = useState<ApiFileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [activeSection, setActiveSection] = useState<"all" | "recent">("all");

  useEffect(() => {
    const loadData = async () => {
      if (!currentUser) return;

      setLoading(true);
      try {
        // Fetch folders based on user role to avoid 403 errors
        if (currentUser?.role === "client") {
          const clientData = await getClientFolders();
          setFolders(clientData);
        } else if (currentUser?.role === "admin") {
          const adminData = await getAdminFolders();
          setFolders(adminData);
        } else {
          const employeeData = await getEmployeeFolders();
          setFolders(employeeData);
        }

        // Load visible files for current user role
        const fileData = await getVisibleFiles(currentUser.role);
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

  // Show all folders matching search (no parent_folder_id restriction)
  const visibleFolders: FolderItem[] = useMemo(() => {
    return folders
      .filter((f) => f.name.toLowerCase().includes(search.toLowerCase()))
      .map(mapApiFolder);
  }, [folders, search]);
  const sharedFiles = useMemo(() => apiFiles.map((file) => ({ ...mapApiFile(file), shared: true })), [apiFiles]);
  const quickStats = [
    { label: t("client_shared_folders"), value: String(visibleFolders.length), color: "var(--cs-blue)" },
    { label: t("client_shared_files"), value: String(sharedFiles.length), color: "var(--cs-green)" },
    { label: t("client_total_size"), value: formatBytes(sumFileBytes(apiFiles)), color: "var(--cs-purple)" },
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
                {t("client_shared_with")}
              </p>
              <p style={{ fontSize: "18px", fontWeight: 700, color: "white" }}>
                {currentUser?.name ?? "Client Portal"}
              </p>
            </div>
          </div>
          <p style={{ fontSize: "13px", color: "rgba(255,255,255,0.6)", lineHeight: 1.6 }}>
            {t("client_welcome_desc")}
          </p>
          <div className="flex items-center gap-2 mt-4">
            <span
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full"
              style={{ fontSize: "11px", fontWeight: 600, background: "rgba(82,196,26,0.2)", color: "#73d13d" }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              {t("client_secure_conn")}
            </span>
            <span
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full"
              style={{ fontSize: "11px", fontWeight: 600, background: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.7)" }}
            >
              {t("client_readonly")}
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
        {visibleFolders.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Folder size={16} style={{ color: "var(--cs-blue)" }} />
              <p style={{ fontSize: "14px", fontWeight: 600 }}>{t("client_shared_folders")}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleFolders.map((folder) => (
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
                  {t("client_all_files")} ({sharedFiles.length})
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
                  {t("recent")}
                </button>
              </div>
            </div>
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("search_placeholder")}
                className="pl-8 pr-3 py-1.5 rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
                style={{ fontSize: "12.5px", width: "140px" }}
              />
            </div>
          </div>

          <div className="space-y-2">
            {loading ? (
              <div className="py-10 text-center" style={{ fontSize: "13px", color: "var(--muted-foreground)" }}>
                {t("client_loading")}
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
                    onClick={() => setPreviewFile(file)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border hover:bg-accent transition-colors"
                    style={{ fontSize: "12px" }}
                  >
                    <Eye size={13} /> {t("preview")}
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
                    <Download size={13} /> {t("download")}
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
                {visibleFolders.length > 0
                  ? t("client_no_files_yet")
                  : t("client_no_files_shared")}
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-border" style={{ background: "var(--muted)" }}>
            <p style={{ fontSize: "14px", fontWeight: 600 }}>
              <Clock size={14} className="inline mr-2" style={{ verticalAlign: "-2px", color: "var(--muted-foreground)" }} />
              {t("client_recent_activity")}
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
                    <span style={{ color: "var(--muted-foreground)" }}>{t("client_available")} </span>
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
            <p style={{ fontSize: "13.5px", fontWeight: 600 }}>{t("client_need_more")}</p>
            <p style={{ fontSize: "12px", color: "var(--muted-foreground)", marginTop: "2px" }}>
              {t("client_need_more_desc")}
            </p>
          </div>
          <button
            onClick={() => toast.info("Opening contact form...")}
            className="px-4 py-2 rounded-xl border border-border bg-card hover:bg-accent transition-colors"
            style={{ fontSize: "13px", fontWeight: 500 }}
          >
            {t("admin_contact_support")}
          </button>
        </div>
      </div>
      <FilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </AppLayout>
  );
}
