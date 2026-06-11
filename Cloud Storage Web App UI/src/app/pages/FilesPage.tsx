import { useEffect, useMemo, useState } from "react";
import {
  Search, Filter, Download, Trash2, Eye, Upload, Grid3x3, List,
  FileText, FileImage, FileVideo, FileArchive, SlidersHorizontal
} from "lucide-react";
import { toast } from "sonner";
import { AppLayout } from "../components/layout/AppLayout";
import { FileCard, type FileItem } from "../components/shared/FileCard";
import { EmptyState } from "../components/shared/EmptyState";
import { UploadModal } from "../components/shared/UploadModal";
import { ConfirmDialog } from "../components/shared/ConfirmDialog";
import { FilePreviewModal } from "../components/shared/FilePreviewModal";
import { deleteAdminFile, downloadFile, getVisibleFiles, type FileItem as ApiFileItem } from "../services/api";
import { useApp } from "../context/AppContext";
import { formatBytes, mapApiFile } from "../utils/apiData";

type FileType = "all" | "pdf" | "image" | "video" | "archive" | "doc" | "sheet";
type SortBy = "name" | "size" | "date" | "owner";

const TYPE_TABS: Array<{ type: FileType; label: string; icon: React.ReactNode }> = [
  { type: "all", label: "All Files", icon: <FileText size={13} /> },
  { type: "pdf", label: "PDFs", icon: <FileText size={13} /> },
  { type: "image", label: "Images", icon: <FileImage size={13} /> },
  { type: "video", label: "Videos", icon: <FileVideo size={13} /> },
  { type: "archive", label: "Archives", icon: <FileArchive size={13} /> },
  { type: "doc", label: "Docs", icon: <FileText size={13} /> },
];

const TYPE_STAT_CONFIG = [
  { type: "pdf" as FileType, label: "PDFs", color: "var(--cs-red)" },
  { type: "image" as FileType, label: "Images", color: "var(--cs-blue)" },
  { type: "video" as FileType, label: "Videos", color: "var(--cs-purple)" },
  { type: "archive" as FileType, label: "Archives", color: "var(--cs-orange)" },
];

export function FilesPage() {
  const { currentUser } = useApp();
  const [apiFiles, setApiFiles] = useState<ApiFileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<FileType>("all");
  const [sortBy, setSortBy] = useState<SortBy>("date");
  const [view, setView] = useState<"grid" | "list">("list");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<FileItem | null>(null);
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());

  const loadFiles = async () => {
    if (!currentUser) return;

    setLoading(true);
    try {
      setApiFiles(await getVisibleFiles(currentUser.role));
    } catch (err: any) {
      toast.error(err.message || "Failed to load files");
      setApiFiles([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFiles();
  }, [currentUser]);

  const files = useMemo(() => apiFiles.map(mapApiFile), [apiFiles]);
  const typeStats = useMemo(() => TYPE_STAT_CONFIG.map((config) => {
    const matching = apiFiles.filter((file) => mapApiFile(file).type === config.type);
    return {
      ...config,
      count: matching.length,
      size: formatBytes(matching.reduce((sum, file) => sum + file.size, 0)),
    };
  }), [apiFiles]);

  const filtered = files.filter((f) => {
    const matchSearch = f.name.toLowerCase().includes(search.toLowerCase()) ||
      f.owner.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === "all" || f.type === typeFilter;
    return matchSearch && matchType;
  });

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteAdminFile(Number(deleteTarget.id));
      setApiFiles((prev) => prev.filter((f) => f.id !== Number(deleteTarget.id)));
      toast.success(`"${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(err.message || "Delete failed");
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedFiles((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const bulkDelete = () => {
    selectedFiles.forEach((id) => deleteAdminFile(Number(id)).catch(() => null));
    setApiFiles((prev) => prev.filter((f) => !selectedFiles.has(String(f.id))));
    toast.success(`${selectedFiles.size} delete request${selectedFiles.size > 1 ? "s" : ""} sent`);
    setSelectedFiles(new Set());
  };

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Type stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {typeStats.map((s) => (
            <button
              key={s.type}
              onClick={() => setTypeFilter(typeFilter === s.type ? "all" : s.type)}
              className="p-4 bg-card border border-border rounded-xl text-left hover:border-primary/40 transition-all"
              style={{ borderColor: typeFilter === s.type ? s.color : undefined, background: typeFilter === s.type ? `${s.color}08` : undefined }}
            >
              <div className="flex items-center justify-between mb-2">
                <span style={{ fontSize: "11px", fontWeight: 700, color: s.color, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  {s.label}
                </span>
                <span
                  className="px-1.5 py-0.5 rounded"
                  style={{ fontSize: "10px", fontWeight: 700, background: `${s.color}18`, color: s.color }}
                >
                  {s.count}
                </span>
              </div>
              <p style={{ fontSize: "18px", fontWeight: 700 }}>{s.count}</p>
              <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>{s.size}</p>
            </button>
          ))}
        </div>

        {/* Controls bar */}
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          {/* Type tabs */}
          <div className="flex items-center gap-1 bg-muted p-1 rounded-xl overflow-x-auto">
            {TYPE_TABS.map((t) => (
              <button
                key={t.type}
                onClick={() => setTypeFilter(t.type)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap transition-all"
                style={{
                  fontSize: "12px",
                  fontWeight: typeFilter === t.type ? 600 : 400,
                  background: typeFilter === t.type ? "var(--card)" : "transparent",
                  color: typeFilter === t.type ? "var(--foreground)" : "var(--muted-foreground)",
                  boxShadow: typeFilter === t.type ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {/* Search */}
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search files..."
                className="pl-9 pr-4 py-2 rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground outline-none focus:border-primary transition-colors"
                style={{ fontSize: "12.5px", width: "180px" }}
              />
            </div>

            {/* Sort */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              className="px-3 py-2 rounded-xl border border-border bg-card text-foreground outline-none focus:border-primary cursor-pointer"
              style={{ fontSize: "12.5px" }}
            >
              <option value="date">Sort: Date</option>
              <option value="name">Sort: Name</option>
              <option value="size">Sort: Size</option>
              <option value="owner">Sort: Owner</option>
            </select>

            {/* View toggle */}
            <div className="flex items-center rounded-xl border border-border overflow-hidden bg-card">
              <button
                onClick={() => setView("list")}
                className="p-2 transition-colors"
                style={{ background: view === "list" ? "var(--cs-blue)" : "transparent", color: view === "list" ? "white" : "var(--muted-foreground)" }}
              >
                <List size={15} />
              </button>
              <button
                onClick={() => setView("grid")}
                className="p-2 transition-colors"
                style={{ background: view === "grid" ? "var(--cs-blue)" : "transparent", color: view === "grid" ? "white" : "var(--muted-foreground)" }}
              >
                <Grid3x3 size={15} />
              </button>
            </div>

            <button
              onClick={() => setUploadOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-white hover:opacity-90 transition-opacity"
              style={{ background: "var(--cs-blue)", fontSize: "13px", fontWeight: 500 }}
            >
              <Upload size={14} /> Upload
            </button>
          </div>
        </div>

        {/* Bulk actions */}
        {selectedFiles.size > 0 && (
          <div
            className="flex items-center justify-between px-4 py-3 rounded-xl border"
            style={{ background: "rgba(22,119,255,0.05)", borderColor: "rgba(22,119,255,0.3)" }}
          >
            <p style={{ fontSize: "13px", fontWeight: 500, color: "var(--cs-blue)" }}>
              {selectedFiles.size} file{selectedFiles.size > 1 ? "s" : ""} selected
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => { 
                  toast.success(`Downloading ${selectedFiles.size} files`);
                  selectedFiles.forEach(async id => {
                     const f = files.find(x => x.id === id);
                     if (f) {
                       try {
                         await downloadFile(Number(f.id), f.name);
                       } catch(e) {
                         toast.error(`Download failed for ${f.name}`);
                       }
                     }
                  });
                  setSelectedFiles(new Set()); 
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border hover:bg-accent transition-colors"
                style={{ fontSize: "12px" }}
              >
                <Download size={13} /> Download
              </button>
              <button
                onClick={bulkDelete}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors"
                style={{ fontSize: "12px", background: "rgba(255,77,79,0.1)", color: "var(--cs-red)" }}
              >
                <Trash2 size={13} /> Delete
              </button>
              <button
                onClick={() => setSelectedFiles(new Set())}
                style={{ fontSize: "12px", color: "var(--muted-foreground)" }}
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* File count */}
        <div className="flex items-center justify-between">
          <p style={{ fontSize: "12.5px", color: "var(--muted-foreground)" }}>
            {filtered.length} file{filtered.length !== 1 ? "s" : ""}
            {typeFilter !== "all" && ` · filtered by ${typeFilter}`}
          </p>
        </div>

        {/* Files */}
        {loading ? (
          <div className="py-12 text-center" style={{ color: "var(--muted-foreground)", fontSize: "13px" }}>
            Loading files...
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No files found"
            description={search ? `No files matching "${search}"` : "Upload files to get started."}
            icon={<FileText size={28} />}
            action={
              <button
                onClick={() => setUploadOpen(true)}
                className="px-4 py-2 rounded-xl text-white text-sm"
                style={{ background: "var(--cs-blue)" }}
              >
                Upload Files
              </button>
            }
          />
        ) : view === "list" ? (
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            {/* List header */}
            <div
              className="grid px-4 py-2.5 border-b border-border"
              style={{ gridTemplateColumns: "32px 1fr 80px 100px 120px 80px", gap: "12px", background: "var(--muted)" }}
            >
              <input
                type="checkbox"
                className="rounded"
                checked={selectedFiles.size === filtered.length && filtered.length > 0}
                onChange={(e) => {
                  if (e.target.checked) setSelectedFiles(new Set(filtered.map((f) => f.id)));
                  else setSelectedFiles(new Set());
                }}
              />
              {["Name", "Type", "Size", "Owner", "Date"].map((h) => (
                <p key={h} style={{ fontSize: "11px", fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  {h}
                </p>
              ))}
            </div>
            <div className="divide-y divide-border">
              {filtered.map((file) => {
                const TYPE_COLORS: Record<string, { color: string; bg: string; label: string }> = {
                  pdf: { color: "var(--cs-red)", bg: "rgba(255,77,79,0.1)", label: "PDF" },
                  image: { color: "var(--cs-blue)", bg: "rgba(22,119,255,0.1)", label: "IMG" },
                  video: { color: "var(--cs-purple)", bg: "rgba(114,46,209,0.1)", label: "VID" },
                  archive: { color: "var(--cs-orange)", bg: "rgba(250,140,22,0.1)", label: "ZIP" },
                  doc: { color: "var(--cs-cyan)", bg: "rgba(19,194,194,0.1)", label: "DOC" },
                  sheet: { color: "var(--cs-green)", bg: "rgba(82,196,26,0.1)", label: "XLS" },
                  other: { color: "var(--muted-foreground)", bg: "var(--muted)", label: "FILE" },
                };
                const tc = TYPE_COLORS[file.type] ?? TYPE_COLORS.other;
                const isSelected = selectedFiles.has(file.id);
                return (
                  <div
                    key={file.id}
                    className="grid px-4 py-3 items-center hover:bg-muted/30 transition-colors group"
                    style={{
                      gridTemplateColumns: "32px 1fr 80px 100px 120px 80px",
                      gap: "12px",
                      background: isSelected ? "rgba(22,119,255,0.04)" : undefined,
                    }}
                  >
                    <input
                      type="checkbox"
                      className="rounded"
                      checked={isSelected}
                      onChange={() => toggleSelect(file.id)}
                    />
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                        style={{ background: tc.bg, color: tc.color }}
                      >
                        <FileText size={14} />
                      </div>
                      <p className="truncate" style={{ fontSize: "13.5px", fontWeight: 500 }}>{file.name}</p>
                    </div>
                    <span
                      className="px-2 py-0.5 rounded w-fit"
                      style={{ fontSize: "10px", fontWeight: 700, background: tc.bg, color: tc.color }}
                    >
                      {tc.label}
                    </span>
                    <p style={{ fontSize: "12.5px", color: "var(--muted-foreground)" }}>{file.size}</p>
                    <p style={{ fontSize: "12.5px", color: "var(--muted-foreground)" }}>{file.owner}</p>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => setPreviewFile(file)} className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground" title="Preview">
                        <Eye size={13} />
                      </button>
                      <button onClick={async () => {
                        try {
                          await downloadFile(Number(file.id), file.name);
                        } catch (e) {
                          toast.error('Download failed');
                        }
                      }} className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground" title="Download">
                        <Download size={13} />
                      </button>
                      <button onClick={() => setDeleteTarget(file)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive" title="Delete">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {filtered.map((file) => (
              <FileCard
                key={file.id}
                file={file}
                view="grid"
                onDownload={async (f) => {
                  try {
                    await downloadFile(Number(f.id), f.name);
                  } catch (e) {
                    toast.error('Download failed');
                  }
                }}
                onDelete={(f) => setDeleteTarget(f)}
                onPreview={(f) => setPreviewFile(f)}
              />
            ))}
          </div>
        )}
      </div>

      <UploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} onSuccess={loadFiles} />
      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete File"
        message={`Delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
      <FilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </AppLayout>
  );
}
