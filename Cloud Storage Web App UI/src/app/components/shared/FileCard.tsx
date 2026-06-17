import { FileText, FileImage, FileArchive, Download, MoreHorizontal, Eye, Trash2 } from "lucide-react";
import { memo, useState } from "react";
export interface FileItem {
  id: string;
  name: string;
  type: "pdf" | "image" | "video" | "archive" | "doc" | "sheet" | "other" ;
  size: string;
  owner: string;
  uploadedAt: string;
  shared?: boolean;
  canDownload?: boolean;
}

const TYPE_CONFIG = {
  pdf: { icon: <FileText size={20} />, color: "var(--cs-red)", bg: "rgba(255,77,79,0.1)", label: "PDF" },
  image: { icon: <FileImage size={20} />, color: "var(--cs-blue)", bg: "rgba(22,119,255,0.1)", label: "Image" },
  archive: { icon: <FileArchive size={20} />, color: "var(--cs-orange)", bg: "rgba(250,140,22,0.1)", label: "Archive" },
  doc: { icon: <FileText size={20} />, color: "var(--cs-cyan)", bg: "rgba(19,194,194,0.1)", label: "Doc" },
  sheet: { icon: <FileText size={20} />, color: "var(--cs-green)", bg: "rgba(82,196,26,0.1)", label: "Sheet" },
  other: { icon: <FileText size={20} />, color: "var(--muted-foreground)", bg: "var(--muted)", label: "File" },
};

interface FileCardProps {
  file: FileItem;
  view?: "grid" | "list";
  canDownload?: boolean;
  onDownload?: (file: FileItem) => void;
  onDelete?: (file: FileItem) => void;
  onPreview?: (file: FileItem) => void;
}

function FileCardComponent({ file, view = "grid", canDownload = true, onDownload, onDelete, onPreview }: FileCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const cfg = TYPE_CONFIG[file?.type as keyof typeof TYPE_CONFIG] ?? TYPE_CONFIG.other;
  // Only show download if the file explicitly allows it
  const showDownload = canDownload && (file?.canDownload === true) && onDownload;

  if (view === "list") { 
    return (
     
      <div className="flex items-center gap-3 px-4 py-3 bg-card border border-border rounded-lg hover:border-primary/30 hover:shadow-sm transition-all group">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: cfg.bg, color: cfg.color }}>
          {cfg.icon}
        </div>
        <div className="flex-1 min-w-0">
          <p className="truncate" style={{ fontSize: "13.5px", fontWeight: 500 }}>{file.name}</p>
          <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>{file.size} · {file.owner}</p>
        </div>
        <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }} className="hidden sm:block">{file.uploadedAt}</p>
        <span
          className="px-2 py-0.5 rounded-full"
          style={{ fontSize: "10px", fontWeight: 600, background: cfg.bg, color: cfg.color }}
        >
          {cfg.label}
        </span>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {onPreview && (
            <button onClick={() => onPreview(file)} className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
              <Eye size={14} />
            </button>
          )}
          {showDownload && (
            <button onClick={() => onDownload(file)} className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
              <Download size={14} />
            </button>
          )}
          {onDelete && (
            <button onClick={() => onDelete(file)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative bg-card border border-border rounded-xl p-4 hover:border-primary/30 hover:shadow-md transition-all group flex flex-col gap-3">
      <div className="flex items-start justify-between">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: cfg.bg, color: cfg.color }}>
          {cfg.icon}
        </div>
        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground opacity-0 group-hover:opacity-100 transition-all"
          >
            <MoreHorizontal size={14} />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 top-full mt-1 w-40 bg-card border border-border rounded-lg shadow-lg z-50 py-1">
                {onPreview && (
                  <button onClick={() => { onPreview(file); setMenuOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 hover:bg-accent text-left" style={{ fontSize: "13px" }}>
                    <Eye size={13} /> Preview
                  </button>
                )}
                {showDownload && (
                  <button onClick={() => { onDownload(file); setMenuOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 hover:bg-accent text-left" style={{ fontSize: "13px" }}>
                    <Download size={13} /> Download
                  </button>
                )}
                {onDelete && (
                  <button onClick={() => { onDelete(file); setMenuOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 hover:bg-destructive/10 text-destructive text-left" style={{ fontSize: "13px" }}>
                    <Trash2 size={13} /> Delete
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      <div className="flex-1">
        <p className="leading-tight" style={{ fontSize: "13.5px", fontWeight: 500, wordBreak: "break-word" }}>{file.name}</p>
        <p style={{ fontSize: "11px", color: "var(--muted-foreground)", marginTop: "4px" }}>{file.size}</p>
      </div>
      <div className="flex items-center justify-between pt-2 border-t border-border">
        <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>{file.owner}</p>
        <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>{file.uploadedAt}</p>
      </div>
    </div>
  );
}

export const FileCard = memo(FileCardComponent);
