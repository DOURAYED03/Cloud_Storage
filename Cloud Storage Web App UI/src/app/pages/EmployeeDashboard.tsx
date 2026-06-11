import { useEffect, useMemo, useState } from "react";
import { Upload, Download, Clock, Folder, Star, FileText, Search } from "lucide-react";
import { toast } from "sonner";
import { AppLayout } from "../components/layout/AppLayout";
import { FileCard, type FileItem } from "../components/shared/FileCard";
import { FolderCard, type FolderItem } from "../components/shared/FolderCard";
import { UploadModal } from "../components/shared/UploadModal";
import { useApp } from "../context/AppContext";
import {
  downloadFile,
  getEmployeeFolders,
  getVisibleFiles,
  type FileItem as ApiFileItem,
  type Folder as ApiFolder
} from "../services/api";
import { formatBytes, mapApiFile, mapApiFolder, sumFileBytes } from "../utils/apiData";

export function EmployeeDashboard() {
  const { currentUser } = useApp();
  const [folders, setFolders] = useState<Folder[]>([]);
  const [apiFiles, setApiFiles] = useState<ApiFileItem[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"recent" | "starred">("recent");

  const loadData = async () => {
    try {
      const [folderData, fileData] = await Promise.all([
        getEmployeeFolders(),
        getVisibleFiles("employee"),
      ]);
      setFolders(folderData);
      setApiFiles(fileData);
    } catch (err: any) {
      toast.error(err.message || "Failed to load employee data");
      setFolders([]);
      setApiFiles([]);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const assignedFolders: FolderItem[] = useMemo(() => folders.map(mapApiFolder), [folders]);
  const recentFiles: FileItem[] = useMemo(() => apiFiles.slice(0, 10).map(mapApiFile), [apiFiles]);
  const quickStats = [
    { label: "Assigned Folders", value: String(folders.length), color: "var(--cs-blue)" },
    { label: "Visible Files", value: String(apiFiles.length), color: "var(--cs-green)" },
    { label: "Download Access", value: String(apiFiles.filter((file) => file.can_download).length), color: "var(--cs-purple)" },
    { label: "Storage Visible", value: formatBytes(sumFileBytes(apiFiles)), color: "var(--cs-orange)" },
  ];

  const filtered = recentFiles.filter((f) =>
    f.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Welcome banner */}
        <div
          className="rounded-2xl p-6 flex items-center justify-between"
          style={{ background: "linear-gradient(135deg, var(--cs-blue) 0%, #0050b3 100%)" }}
        >
          <div>
            <p style={{ fontSize: "20px", fontWeight: 700, color: "white" }}>
              Good morning, {currentUser?.name.split(" ")[0] ?? "there"}! 👋
            </p>
            <p style={{ fontSize: "13px", color: "rgba(255,255,255,0.75)", marginTop: "4px" }}>
              You have {folders.length} assigned folder{folders.length !== 1 ? "s" : ""} and {apiFiles.length} visible file{apiFiles.length !== 1 ? "s" : ""}.
            </p>
          </div>
          <button
            onClick={() => setUploadOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-white/90 transition-colors"
            style={{ fontSize: "13.5px", fontWeight: 600, color: "var(--cs-blue)" }}
          >
            <Upload size={16} /> Upload Files
          </button>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {quickStats.map((s) => (
            <div key={s.label} className="bg-card border border-border rounded-xl p-4 text-center">
              <p style={{ fontSize: "22px", fontWeight: 700, color: s.color }}>{s.value}</p>
              <p style={{ fontSize: "11.5px", color: "var(--muted-foreground)", marginTop: "4px" }}>{s.label}</p>
            </div>
          ))}
        </div>

        {/* Assigned Folders */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 style={{ fontSize: "15px", fontWeight: 600 }}>
              <Folder size={16} className="inline mr-2" style={{ color: "var(--cs-blue)", verticalAlign: "-2px" }} />
              Assigned Folders
            </h3>
            <span
              className="px-2 py-0.5 rounded-full"
              style={{ fontSize: "11px", fontWeight: 600, background: "rgba(22,119,255,0.1)", color: "var(--cs-blue)" }}
            >
              {assignedFolders.length} folders
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {assignedFolders.map((folder) => (
              <FolderCard
                key={folder.id}
                folder={folder}
                view="grid"
                onOpen={() => toast.info(`Opening ${folder.name}`)}
              />
            ))}
          </div>
        </div>

        {/* Recent Files */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <h3 style={{ fontSize: "15px", fontWeight: 600 }}>Files</h3>
              <div className="flex items-center gap-1 bg-muted rounded-lg p-0.5">
                <button
                  onClick={() => setActiveTab("recent")}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-md transition-all"
                  style={{
                    fontSize: "12px",
                    fontWeight: activeTab === "recent" ? 600 : 400,
                    background: activeTab === "recent" ? "var(--card)" : "transparent",
                    color: activeTab === "recent" ? "var(--foreground)" : "var(--muted-foreground)",
                    boxShadow: activeTab === "recent" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                  }}
                >
                  <Clock size={12} /> Recent
                </button>
                <button
                  onClick={() => setActiveTab("starred")}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-md transition-all"
                  style={{
                    fontSize: "12px",
                    fontWeight: activeTab === "starred" ? 600 : 400,
                    background: activeTab === "starred" ? "var(--card)" : "transparent",
                    color: activeTab === "starred" ? "var(--foreground)" : "var(--muted-foreground)",
                    boxShadow: activeTab === "starred" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                  }}
                >
                  <Star size={12} /> Starred
                </button>
              </div>
            </div>

            {/* Search */}
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search files..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground outline-none focus:border-primary transition-colors"
                style={{ fontSize: "12.5px", width: "160px" }}
              />
            </div>
          </div>

          <div className="space-y-2">
            {filtered.map((file) => (
              <FileCard
                key={file.id}
                file={file}
                view="list"
                canDownload={true}
                onDownload={async (f) => {
                  try {
                    await downloadFile(Number(f.id), f.name);
                  } catch (err: any) {
                    toast.error(err.message || "Download failed");
                  }
                }}
                onPreview={(f) => toast.info(`Previewing "${f.name}"`)}
              />
            ))}
            {filtered.length === 0 && (
              <div className="py-8 text-center" style={{ fontSize: "13px", color: "var(--muted-foreground)" }}>
                No files found.
              </div>
            )}
          </div>
        </div>

        {/* Upload drop zone */}
        <div
          onClick={() => setUploadOpen(true)}
          className="border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all hover:border-primary"
          style={{ borderColor: "var(--border)" }}
        >
          <Upload size={24} className="mx-auto mb-2" style={{ color: "var(--muted-foreground)" }} />
          <p style={{ fontSize: "14px", fontWeight: 500 }}>Drop files to upload or click to browse</p>
          <p style={{ fontSize: "12px", color: "var(--muted-foreground)", marginTop: "4px" }}>
            All file types supported · Max 500MB per file
          </p>
        </div>
      </div>

      <UploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} folder={assignedFolders[0]?.name} folderId={assignedFolders[0] ? Number(assignedFolders[0].id) : undefined} onSuccess={loadData} />
    </AppLayout>
  );
}
