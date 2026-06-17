import { useState, useEffect } from "react";
import {
  Search,
  Upload,
  FolderPlus,
  Grid3x3,
  List,
  ChevronRight,
  Home,
  Folder,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AppLayout } from "../components/layout/AppLayout";
import { FileCard, type FileItem as UIFileItem } from "../components/shared/FileCard";
import {
  FolderCard,
  type FolderItem as UIFolderItem,
} from "../components/shared/FolderCard";
import { EmptyState } from "../components/shared/EmptyState";
import { UploadModal } from "../components/shared/UploadModal";
import { ConfirmDialog } from "../components/shared/ConfirmDialog";
import { FilePreviewModal } from "../components/shared/FilePreviewModal";
import { FileGridSkeleton } from "../components/shared/LoadingSkeleton";
import { useApp } from "../context/AppContext";
import { useLanguage } from "../context/LanguageContext";
import {
  getAdminFolders,
  getEmployeeFolders,
  getAdminFolderFiles,
  getEmployeeFolderFiles,
  createFolder as apiCreateFolder,
  deleteFolder as apiDeleteFolder,
  downloadFile,
  apiCreateEmployeeFolder,
} from "../services/api";
import { fileKind, formatBytes, mapApiFile } from "../utils/apiData";

interface BreadcrumbItem {
  id: string;
  name: string;
}

export function FolderExplorer() {
  const { currentUser } = useApp();
  const { t } = useLanguage();

  const [view, setView] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState("");
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([]);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<UIFolderItem | UIFileItem | null>(null);
  const [previewFile, setPreviewFile] = useState<UIFileItem | null>(null);

  const [newFolderMode, setNewFolderMode] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");

  const [folders, setFolders] = useState<Array<UIFolderItem & { parent_folder_id?: number | null }>>([]);
  const [currentFiles, setCurrentFiles] = useState<UIFileItem[]>([]);
  const [loading, setLoading] = useState(false);

  const loadFolders = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      let data: any[] = [];
      if (currentUser.role === "admin") data = await getAdminFolders();
      else if (currentUser.role === "employee") data = await getEmployeeFolders();

      const fileLoader = currentUser.role === "admin" ? getAdminFolderFiles : getEmployeeFolderFiles;
      const foldersWithCounts = await Promise.all(
        data.map(async (f: any) => {
          let files: any[] = [];
          try {
            files = await fileLoader(Number(f.id));
          } catch {
            files = [];
          }

          const totalBytes = files.reduce((total, file) => total + (Number(file.size) || 0), 0);
          const ownerName = f.owner_name || (f.owner_id ? `User #${f.owner_id}` : "-");
          const displayName =
            currentUser.role === "admin" && f.owner_role === "client" && f.owner_name
              ? `${f.name} - ${f.owner_name}`
              : f.name;

          return {
            id: String(f.id),
            name: f.name,
            displayName,
            parent_folder_id: f.parent_folder_id ?? null,
            fileCount: files.length,
            size: formatBytes(totalBytes),
            owner: ownerName,
            updatedAt: f.created_at || "Recent",
          };
        }),
      );

      setFolders(foldersWithCounts);
    } catch (err: any) {
      toast.error(err.message || "Failed to load folders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFolders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);

  useEffect(() => {
    if (!currentFolderId || !currentUser) {
      setCurrentFiles([]);
      return;
    }

    const loadFiles = async () => {
      setLoading(true);
      try {
        let data: any[] = [];
        if (currentUser.role === "admin") {
          data = await getAdminFolderFiles(Number(currentFolderId));
        } else if (currentUser.role === "employee") {
          data = await getEmployeeFolderFiles(Number(currentFolderId));
        }

        setCurrentFiles(data.map(mapApiFile));
      } catch (err: any) {
        toast.error(err.message || "Failed to load files");
      } finally {
        setLoading(false);
      }
    };

    loadFiles();
  }, [currentFolderId, currentUser]);

  const currentFolder = folders.find((f) => f.id === currentFolderId);

  const navigateToFolder = (folder: UIFolderItem) => {
    setBreadcrumbs((prev) => [...prev, { id: folder.id, name: folder.name }]);
    setCurrentFolderId(folder.id);
    setSearch("");
  };

  const navigateTo = (index: number) => {
    if (index === -1) {
      setBreadcrumbs([]);
      setCurrentFolderId(null);
    } else {
      const crumb = breadcrumbs[index];
      setBreadcrumbs((prev) => prev.slice(0, index + 1));
      setCurrentFolderId(crumb.id);
    }
  };

  const visibleFolders = folders.filter((f) => {
    const matchesSearch = f.name.toLowerCase().includes(search.toLowerCase());


    // Root view: only show root folders
    if (!currentFolderId) {
      return matchesSearch && (f.parent_folder_id === null || f.parent_folder_id === undefined);
    }

    // Inside folder: only show direct children
    return matchesSearch && f.parent_folder_id === Number(currentFolderId);
  });

  const filteredFiles = currentFiles.filter((f) =>
    f.name.toLowerCase().includes(search.toLowerCase())
  );
  const hasVisibleItems = visibleFolders.length > 0 || filteredFiles.length > 0;


  const createFolder = async () => {
    if (!newFolderName.trim() || !currentUser) return;

    try {
      if (currentUser.role === "admin") {
        await apiCreateFolder(newFolderName.trim(), currentFolderId ? Number(currentFolderId) : null);
      } else {
        // Employees must not create root folders
        if (!currentFolderId) {
          toast.error(t("error_employee_root_folder"));
          return;
        }

        await apiCreateEmployeeFolder(newFolderName.trim(), Number(currentFolderId));
      }

      toast.success(t("folder_created"));
      setNewFolderName("");
      setNewFolderMode(false);

      await loadFolders();
      if (currentFolderId) setCurrentFolderId(currentFolderId);
    } catch (err: any) {
      toast.error(err?.message || "Failed to create folder");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;

    if ("fileCount" in deleteTarget) {
      try {
        await apiDeleteFolder(Number(deleteTarget.id));
        toast.success(t("delete") + " " + t("success"));
        await loadFolders();
      } catch (err: any) {
        toast.error(err.message || "Failed to delete folder");
      }
    } else {
      toast.info("File deletion via API not implemented in this view yet");
    }
    setDeleteTarget(null);
  };

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-1 flex-1 flex-wrap">
            <button
              onClick={() => navigateTo(-1)}
              className="flex items-center gap-1 hover:text-primary transition-colors"
              style={{
                fontSize: "13px",
                color: breadcrumbs.length === 0 ? "var(--cs-blue)" : "var(--muted-foreground)",
              }}
            >
              <Home size={13} /> {t("root")}
            </button>
            {breadcrumbs.map((crumb, i) => (
              <span key={crumb.id} className="flex items-center gap-1">
                <ChevronRight size={12} className="text-muted-foreground" />
                <button
                  onClick={() => navigateTo(i)}
                  className="hover:text-primary transition-colors"
                  style={{
                    fontSize: "13px",
                    color: i === breadcrumbs.length - 1 ? "var(--cs-blue)" : "var(--muted-foreground)",
                    fontWeight: i === breadcrumbs.length - 1 ? 600 : 400,
                  }}
                >
                  {crumb.name}
                </button>
              </span>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("search_placeholder")}
                className="pl-8 pr-4 py-2 rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground outline-none focus:border-primary transition-colors"
                style={{ fontSize: "13px", width: "160px" }}
              />
            </div>

            {/* View toggle */}
            <div className="flex items-center rounded-xl border border-border overflow-hidden bg-card">
              <button
                onClick={() => setView("grid")}
                className="p-2 transition-colors"
                style={{
                  background: view === "grid" ? "var(--cs-blue)" : "transparent",
                  color: view === "grid" ? "white" : "var(--muted-foreground)",
                }}
              >
                <Grid3x3 size={15} />
              </button>
              <button
                onClick={() => setView("list")}
                className="p-2 transition-colors"
                style={{
                  background: view === "list" ? "var(--cs-blue)" : "transparent",
                  color: view === "list" ? "white" : "var(--muted-foreground)",
                }}
              >
                <List size={15} />
              </button>
            </div>

            {/* New folder */}
            {currentUser &&
              ((currentUser.role === "admin") || (currentUser.role === "employee" && !!currentFolderId)) && (
                <button
                  onClick={() => setNewFolderMode(true)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border hover:bg-accent transition-colors"
                  style={{ fontSize: "13px" }}
                >
                  <FolderPlus size={14} /> {t("new_folder")}
                </button>
              )}

            {/* Upload */}
            <button
              onClick={() => setUploadOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-white hover:opacity-90 transition-opacity"
              style={{ background: "var(--cs-blue)", fontSize: "13px" }}
            >
              <Upload size={14} /> {t("upload_file")}
            </button>
          </div>
        </div>

        {/* New folder input */}
        {newFolderMode && (
          <div className="flex items-center gap-3 p-4 bg-card border border-border rounded-xl">
            <Folder size={18} style={{ color: "var(--cs-orange)" }} />
            <input
              autoFocus
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") createFolder();
                if (e.key === "Escape") setNewFolderMode(false);
              }}
              placeholder={t("folder_name_placeholder")}
              className="flex-1 bg-transparent outline-none border-b border-primary text-foreground placeholder:text-muted-foreground"
              style={{ fontSize: "14px" }}
            />
            <button
              onClick={createFolder}
              className="px-3 py-1.5 rounded-lg text-white text-sm"
              style={{ background: "var(--cs-blue)" }}
            >
              {t("create")}
            </button>
            <button
              onClick={() => setNewFolderMode(false)}
              className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Content */}
        {loading ? (
          <FileGridSkeleton />
        ) : !currentFolderId ? (
          // Root view — folders
          visibleFolders.length === 0 ? (
            <EmptyState
              title={t("folders_no_folders")}
              description={t("folders_no_folders_desc")}
              icon={<Folder size={28} />}
            />
          ) : view === "grid" ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {visibleFolders.map((folder) => (
                <FolderCard
                  key={folder.id}
                  folder={folder}
                  view="grid"
                  onOpen={navigateToFolder}
                  onDelete={(f) => setDeleteTarget(f)}
                  onShare={(f) => toast.success(`Sharing link copied for "${f.name}"`)}
                  onRename={(f) => toast.info(`Rename: ${f.name}`)}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {visibleFolders.map((folder) => (
                <FolderCard
                  key={folder.id}
                  folder={folder}
                  view="list"
                  onOpen={navigateToFolder}
                  onDelete={(f) => setDeleteTarget(f)}
                  onShare={(f) => toast.success(`Sharing link copied for "${f.name}"`)}
                />
              ))}
            </div>
          )
        ) : !hasVisibleItems ? (
            <EmptyState
              title={`${currentFolder?.name} ${t("folders_is_empty")}`}
              description={t("folders_empty_desc")}
              icon={<Upload size={28} />}
              action={
                <button
                  onClick={() => setUploadOpen(true)}
                  className="px-4 py-2 rounded-xl text-white text-sm"
                  style={{ background: "var(--cs-blue)" }}
                >
                  {t("upload_file")}
                </button>
              }
            />
        ) : view === "grid" ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {visibleFolders.map((folder) => (
              <FolderCard
                key={folder.id}
                folder={folder}
                view="grid"
                onOpen={navigateToFolder}
                onDelete={(f) => setDeleteTarget(f)}
                onShare={(f) => toast.success(`Sharing link copied for "${f.name}"`)}
                onRename={(f) => toast.info(`Rename: ${f.name}`)}
              />
            ))}
            {filteredFiles.map((file) => (
              <FileCard
                key={file.id}
                file={file}
                view="grid"
                onDownload={async (f) => {
                  try {
                    await downloadFile(parseInt(f.id.replace(/\D/g, "")) || 1, f.name);
                  } catch (e) {
                    toast.error("Download failed");
                  }
                }}
                onDelete={(f) => setDeleteTarget(f)}
                onPreview={(f) => setPreviewFile(f)}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {visibleFolders.map((folder) => (
              <FolderCard
                key={folder.id}
                folder={folder}
                view="list"
                onOpen={navigateToFolder}
                onDelete={(f) => setDeleteTarget(f)}
                onShare={(f) => toast.success(`Sharing link copied for "${f.name}"`)}
              />
            ))}
            {filteredFiles.map((file) => (
              <FileCard
                key={file.id}
                file={file}
                view="list"
                onDownload={async (f) => {
                  try {
                    await downloadFile(parseInt(f.id.replace(/\D/g, "")) || 1, f.name);
                  } catch (e) {
                    toast.error("Download failed");
                  }
                }}
                onDelete={(f) => setDeleteTarget(f)}
                onPreview={(f) => setPreviewFile(f)}
              />
            ))}
          </div>
        )}
      </div>

      <UploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        folder={currentFolder?.name ?? t("root")}
        folderId={currentFolderId ? Number(currentFolderId) : undefined}
        onSuccess={async () => {
          // Refresh the currently opened folder content without forcing a full page reload.
          // This fixes the need to refresh/reopen to see the newly uploaded file.
          if (!currentUser) return;
          if (currentFolderId) {
            try {
              let data: any[] = [];
              if (currentUser.role === "admin") {
                data = await getAdminFolderFiles(Number(currentFolderId));
              } else if (currentUser.role === "employee") {
                data = await getEmployeeFolderFiles(Number(currentFolderId));
              }

              setCurrentFiles(
                data.map((f: any) => ({
                  id: f.id.toString(),
                  name: f.filename,
                  type: fileKind(`${f.type} ${f.filename}`),
                  size: formatBytes(Number(f.size) || 0),
                  owner: "-",
                  uploadedAt: f.created_at || "Recent",
                }))
              );

              toast.success("Files updated");
            } catch {
              // Fallback: at least refresh folder list counts
              await loadFolders();
              toast.info("Uploaded file saved. Please refresh to see updates if needed.");
            }
          } else {
            // Root view: reload all folders and (optionally) current files list
            await loadFolders();
          }
        }}
      />

      <FilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />

      <ConfirmDialog
        open={!!deleteTarget}
        title={t("delete_item")}
        message={t("delete_item_message").replace("{name}", (deleteTarget as any)?.name || "")}
        confirmLabel={t("delete")}
        danger
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppLayout>
  );
}
