import React from "react";
import { File, CheckCircle2, XCircle } from "lucide-react";

// Re-declare the shape of an uploaded file. This should stay in sync with the
// definition in `UploadModal.tsx`.
export interface UploadFile {
  id: string;
  name: string;
  size: number;
  progress: number;
  status: "pending" | "uploading" | "done" | "error";
}

/**
 * A reusable component that renders a list of uploaded files with their status
 * icons and a simple progress bar. It is deliberately placed in the shared
 * components folder so it can be used by multiple upload‑related modals (e.g.
 * `UploadModal`, a future `UploadModel` modal, etc.).
 *
 * Props
 * -----
 * `files` – An array of `UploadFile` objects representing each file being
 * uploaded. The component does **not** manage state; it simply renders the
 * information it receives.
 */
export const UploadFileList: React.FC<{ files: UploadFile[] }> = ({ files }) => {
  return (
    <div className="space-y-2 max-h-48 overflow-y-auto">
      {files.map((f) => (
        <div
          key={f.id}
          className="flex items-center gap-3 px-3 py-2 bg-background rounded-lg border border-border"
        >
          <File size={16} style={{ color: "var(--muted-foreground)", shrink: 0 }} className="shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate" style={{ fontSize: "12.5px", fontWeight: 500 }}>
                {f.name}
              </p>
              {f.status === "done" && <CheckCircle2 size={14} style={{ color: "var(--cs-green)", shrink: 0 }} />}
              {f.status === "error" && <XCircle size={14} style={{ color: "var(--cs-red)", shrink: 0 }} />}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: f.status === "pending" ? "0%" : `${f.progress}%`,
                    background: f.status === "done" ? "var(--cs-green)" : "var(--cs-blue)"
                  }}
                />
              </div>
              <span style={{ fontSize: "10px", color: "var(--muted-foreground)", whiteSpace: "nowrap" }}>
                {f.status === "done"
                  ? `${(f.size / 1024).toFixed(1)} KB`
                  : f.status === "pending"
                  ? "Waiting..."
                  : `${f.progress}%`}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default UploadFileList;
