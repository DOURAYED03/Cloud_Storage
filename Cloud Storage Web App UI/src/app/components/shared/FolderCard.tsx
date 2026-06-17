import { Folder, MoreHorizontal, Share2, Trash2, Edit3 } from "lucide-react";
import { memo, useState } from "react";

export interface FolderItem {
  id: string;
  name: string;
  displayName?: string;
  fileCount: number;
  size: string;
  owner: string;
  updatedAt: string;
  color?: string;
  shared?: boolean;
}

interface FolderCardProps {
  folder: FolderItem;
  view?: "grid" | "list";
  onOpen?: (folder: FolderItem) => void;
  onDelete?: (folder: FolderItem) => void;
  onShare?: (folder: FolderItem) => void;
  onRename?: (folder: FolderItem) => void;
}

const FOLDER_COLORS = [
  "var(--cs-blue)",
  "var(--cs-orange)",
  "var(--cs-green)",
  "var(--cs-purple)",
  "var(--cs-cyan)",
  "var(--cs-yellow)",
];

function FolderCardComponent({ folder, view = "grid", onOpen, onDelete, onShare, onRename }: FolderCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const color = folder.color ?? FOLDER_COLORS[parseInt(folder.id) % FOLDER_COLORS.length];
  const title = folder.displayName ?? folder.name;

  if (view === "list") {
    return (
      <div
        className="flex items-center gap-3 px-4 py-3 bg-card border border-border rounded-lg hover:border-primary/30 hover:shadow-sm transition-all group cursor-pointer"
        onDoubleClick={() => onOpen?.(folder)}
      >
        <Folder size={18} style={{ color, fill: color, opacity: 0.9 }} className="shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="truncate" style={{ fontSize: "13.5px", fontWeight: 500 }}>{title}</p>
          <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>{folder.fileCount} files · {folder.size}</p>
        </div>
        <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }} className="hidden sm:block">{folder.updatedAt}</p>
        {folder.shared && (
          <span className="px-2 py-0.5 rounded-full" style={{ fontSize: "10px", fontWeight: 600, background: "rgba(22,119,255,0.1)", color: "var(--cs-blue)" }}>
            Shared
          </span>
        )}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {onShare && (
            <button onClick={(e) => { e.stopPropagation(); onShare(folder); }} className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
              <Share2 size={13} />
            </button>
          )}
          {onDelete && (
            <button onClick={(e) => { e.stopPropagation(); onDelete(folder); }} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative bg-card border border-border rounded-xl p-4 hover:border-primary/30 hover:shadow-md transition-all group cursor-pointer flex flex-col gap-3"
      onDoubleClick={() => onOpen?.(folder)}
    >
      <div className="flex items-start justify-between">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ background: `${color}18` }}
        >
          <Folder size={20} style={{ color, fill: color }} />
        </div>
        <div className="relative">
          <button
            onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
            className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground opacity-0 group-hover:opacity-100 transition-all"
          >
            <MoreHorizontal size={14} />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 top-full mt-1 w-40 bg-card border border-border rounded-lg shadow-lg z-50 py-1">
                {onRename && (
                  <button onClick={() => { onRename(folder); setMenuOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 hover:bg-accent text-left" style={{ fontSize: "13px" }}>
                    <Edit3 size={13} /> Rename
                  </button>
                )}
                {onShare && (
                  <button onClick={() => { onShare(folder); setMenuOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 hover:bg-accent text-left" style={{ fontSize: "13px" }}>
                    <Share2 size={13} /> Share
                  </button>
                )}
                {onDelete && (
                  <button onClick={() => { onDelete(folder); setMenuOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 hover:bg-destructive/10 text-destructive text-left" style={{ fontSize: "13px" }}>
                    <Trash2 size={13} /> Delete
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      <div>
        <p style={{ fontSize: "13.5px", fontWeight: 500 }}>{title}</p>
        <p style={{ fontSize: "11px", color: "var(--muted-foreground)", marginTop: "3px" }}>
          {folder.fileCount} files · {folder.size}
        </p>
      </div>
      {folder.shared && (
        <span className="self-start px-2 py-0.5 rounded-full" style={{ fontSize: "10px", fontWeight: 600, background: "rgba(22,119,255,0.1)", color: "var(--cs-blue)" }}>
          Shared
        </span>
      )}
      <div className="flex items-center justify-between pt-2 border-t border-border">
        <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>{folder.owner}</p>
        <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>{folder.updatedAt}</p>
      </div>
    </div>
  );
}

export const FolderCard = memo(FolderCardComponent);
