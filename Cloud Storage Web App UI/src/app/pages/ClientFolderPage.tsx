import { useState, useEffect } from "react";
import { AppLayout } from "../components/layout/AppLayout";
import { FileCard, type FileItem as UIFileItem } from "../components/shared/FileCard";
import { FolderCard, type FolderItem as UIFolderItem } from "../components/shared/FolderCard";
import { EmptyState } from "../components/shared/EmptyState";
import { UploadModal } from "../components/shared/UploadModal";
import { FilePreviewModal } from "../components/shared/FilePreviewModal";
import { FileGridSkeleton } from "../components/shared/LoadingSkeleton";
import { useApp } from "../context/AppContext";
import { useLanguage } from "../context/LanguageContext";
import {
  getClientFolders,
  getClientFolderFiles,
  downloadFile,
} from "../services/api";
import { fileKind, formatBytes, mapApiFile } from "../utils/apiData";
import { toast } from "sonner";
import { ChevronRight, Home, Upload, Folder } from "lucide-react";

interface BreadcrumbItem {
  id: string;
  name: string;
}

export const ClientFolderPage = () => {
  const { currentUser } = useApp();
  const { t } = useLanguage();
  
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([]);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState<UIFileItem | null>(null);

  const [folders, setFolders] = useState<Array<UIFolderItem & { parent_folder_id?: number | null }>>([]);
  const [currentFiles, setCurrentFiles] = useState<UIFileItem[]>([]);
  const [loading, setLoading] = useState(false);

  const loadFolders = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const data = await getClientFolders();
      
      const foldersWithCounts = await Promise.all(
        data.map(async (f: any) => {
          let files: any[] = [];
          try {
            files = await getClientFolderFiles(Number(f.id));
          } catch {
            files = [];
          }

          const totalBytes = files.reduce((total, file) => total + (Number(file.size) || 0), 0);

          return {
            id: String(f.id),
            name: f.name,
            parent_folder_id: f.parent_folder_id ?? null,
            fileCount: files.length,
            size: formatBytes(totalBytes),
            owner: f.owner_name || (f.owner_id ? `User #${f.owner_id}` : "-"),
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
  }, [currentUser]);

  useEffect(() => {
    if (!currentFolderId || !currentUser) {
      setCurrentFiles([]);
      return;
    }

    const loadFiles = async () => {
      setLoading(true);
      try {
        const data = await getClientFolderFiles(Number(currentFolderId));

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
    // Root view: only show root folders (or folders that the client was explicitly given access to, assuming they might act as root for them if parent isn't accessible)
    // Actually, employeeIndex returns all folders they have access to. 
    // We should show them if they don't have a parent, or if their parent isn't in the accessible list
    if (!currentFolderId) {
      const parentIsAccessible = folders.some(parent => parent.id === String(f.parent_folder_id));
      return !f.parent_folder_id || !parentIsAccessible;
    }
    // Inside folder: only show direct children
    return f.parent_folder_id === Number(currentFolderId);
  });

  const hasVisibleItems = visibleFolders.length > 0 || currentFiles.length > 0;

  return (
    <AppLayout>
      <div className="p-6 md:p-8 max-w-7xl mx-auto min-h-screen">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {t("nav_client_folder")}
            </h1>
            <p className="text-gray-500 dark:text-gray-400">
              {t("client_folders_desc")}
            </p>
          </div>
          
          {currentFolderId && (
            <button
              onClick={() => setUploadOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white hover:opacity-90 transition-opacity"
              style={{ background: "var(--cs-blue)", fontSize: "14px", fontWeight: 500 }}
            >
              <Upload size={16} /> {t("upload_file")}
            </button>
          )}
        </div>

        {/* Breadcrumbs */}
        <div className="flex items-center gap-1 flex-1 flex-wrap mb-6 p-3 bg-white/40 dark:bg-gray-800/40 rounded-xl backdrop-blur-md border border-white/50 dark:border-gray-700/50 shadow-sm">
          <button
            onClick={() => navigateTo(-1)}
            className="flex items-center gap-1 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
            style={{
              fontSize: "14px",
              color: breadcrumbs.length === 0 ? "var(--cs-blue)" : "var(--muted-foreground)",
            }}
          >
            <Home size={14} /> {t("root")}
          </button>
          {breadcrumbs.map((crumb, i) => (
            <span key={crumb.id} className="flex items-center gap-1">
              <ChevronRight size={14} className="text-muted-foreground" />
              <button
                onClick={() => navigateTo(i)}
                className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                style={{
                  fontSize: "14px",
                  color: i === breadcrumbs.length - 1 ? "var(--cs-blue)" : "var(--muted-foreground)",
                  fontWeight: i === breadcrumbs.length - 1 ? 600 : 400,
                }}
              >
                {crumb.name}
              </button>
            </span>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <FileGridSkeleton />
        ) : !currentFolderId ? (
          // Root view — folders
          visibleFolders.length === 0 ? (
            <EmptyState
              title={t("client_no_folders")}
              description={t("client_no_folders_desc")}
              icon={<Folder size={28} />}
            />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {visibleFolders.map((folder) => (
                <FolderCard
                  key={folder.id}
                  folder={folder}
                  view="grid"
                  onOpen={navigateToFolder}
                />
              ))}
            </div>
          )
        ) : !hasVisibleItems ? (
            <EmptyState
              title={`${currentFolder?.name} ${t("folders_is_empty")}`}
              description={t("client_folder_empty_desc")}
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
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {visibleFolders.map((folder) => (
              <FolderCard
                key={folder.id}
                folder={folder}
                view="grid"
                onOpen={navigateToFolder}
              />
            ))}
            {currentFiles.map((file) => (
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
          if (!currentUser) return;
          if (currentFolderId) {
            try {
              const data = await getClientFolderFiles(Number(currentFolderId));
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
              await loadFolders();
            }
          }
        }}
      />

      <FilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </AppLayout>
  );
};
