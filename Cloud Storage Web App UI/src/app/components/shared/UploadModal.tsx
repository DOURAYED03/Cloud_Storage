import { useState, useRef } from "react";
import { X, Upload, File, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "../../context/AppContext";
import { useLanguage } from "../../context/LanguageContext";
import { adminUpload, employeeUpload, clientUpload } from "../../services/api";

interface UploadModalProps {
  open: boolean;
  onClose: () => void;
  folder?: string;
  folderId?: number;
  onSuccess?: () => void;
}

interface UploadFile {
  id: string;
  name: string;
  size: number;
  progress: number;
  status: "pending" | "uploading" | "done" | "error";
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function UploadModal({ open, onClose, folder, folderId, onSuccess }: UploadModalProps) {
  const { t } = useLanguage();
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [actualFiles, setActualFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { currentUser } = useApp();

  if (!open) return null;

  const handleFiles = (fileList: FileList) => {
    const newFiles: UploadFile[] = Array.from(fileList).map((f) => ({
      id: Math.random().toString(36).slice(2),
      name: f.name,
      size: f.size,
      progress: 0,
      status: "pending",
    }));
    setFiles((prev) => [...prev, ...newFiles]);
    setActualFiles((prev) => [...prev, ...Array.from(fileList)]);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const submitUploads = async () => {
    if (actualFiles.length === 0 || !currentUser) return;
    setIsUploading(true);
    
    let allSuccess = true;
    for (let i = 0; i < actualFiles.length; i++) {
      const file = actualFiles[i];
      const uiFile = files[i];
      
      setFiles(prev => prev.map(f => f.id === uiFile.id ? { ...f, status: "uploading" } : f));
      
      try {
        const targetFolderId = folderId || 1; // Default to 1 if not provided
          if (currentUser.role === 'admin') {
            await adminUpload(targetFolderId, file);
          } else if (currentUser.role === 'employee') {
            await employeeUpload(targetFolderId, file);
          } else if (currentUser.role === 'client') {
            await clientUpload(targetFolderId, file);
          }
        setFiles(prev => prev.map(f => f.id === uiFile.id ? { ...f, status: "done", progress: 100 } : f));
      } catch (err: any) {
        allSuccess = false;
        setFiles(prev => prev.map(f => f.id === uiFile.id ? { ...f, status: "error" } : f));
        toast.error(err.message || t("toast_upload_failed").replace("{name}", file.name));
      }
    }
    
    setIsUploading(false);
    if (allSuccess && actualFiles.length > 0) {
      toast.success(t("toast_upload_success"));
      if (onSuccess) onSuccess();
      handleClose();
    }
  };

  const handleClose = () => {
    setFiles([]);
    setActualFiles([]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleClose} />
      <div className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md p-6 z-10">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 style={{ fontSize: "16px", fontWeight: 700 }}>{t("upload_files")}</h3>
            {folder && <p style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>{t("to_folder").replace("{name}", folder)}</p>}
          </div>
          <button onClick={handleClose} className="p-2 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground">
            <X size={16} />
          </button>
        </div>

        {/* Drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className="border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all mb-4"
          style={{
            borderColor: dragging ? "var(--cs-blue)" : "var(--border)",
            background: dragging ? "var(--cs-blue-light)" : "var(--muted)",
          }}
        >
          <Upload size={28} className="mx-auto mb-3" style={{ color: "var(--cs-blue)" }} />
          <p style={{ fontSize: "14px", fontWeight: 500 }}>{t("drop_files_upload")}</p>
          <p style={{ fontSize: "12px", color: "var(--muted-foreground)", marginTop: "4px" }}>
            {t("upload_limit")}
          </p>
          <input ref={inputRef} type="file" multiple className="hidden" onChange={(e) => e.target.files && handleFiles(e.target.files)} />
        </div>

        {/* File list */}
        {files.length > 0 && (
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {files.map((f) => (
              <div key={f.id} className="flex items-center gap-3 px-3 py-2 bg-background rounded-lg border border-border">
                <File size={16} style={{ color: "var(--muted-foreground)", shrink: 0 }} className="shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate" style={{ fontSize: "12.5px", fontWeight: 500 }}>{f.name}</p>
                    {f.status === "done" && <CheckCircle2 size={14} style={{ color: "var(--cs-green)", shrink: 0 }} />}
                    {f.status === "error" && <XCircle size={14} style={{ color: "var(--cs-red)", shrink: 0 }} />}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: f.status === "pending" ? "0%" : `${f.progress}%`,
                          background: f.status === "done" ? "var(--cs-green)" : "var(--cs-blue)",
                        }}
                      />
                    </div>
                    <span style={{ fontSize: "10px", color: "var(--muted-foreground)", whiteSpace: "nowrap" }}>
                      {f.status === "done" ? formatBytes(f.size) : f.status === "pending" ? t("waiting") : `${f.progress}%`}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-3 mt-5">
          <button
            onClick={handleClose}
            disabled={isUploading}
            className="flex-1 py-2.5 rounded-lg border border-border hover:bg-accent transition-colors disabled:opacity-50"
            style={{ fontSize: "13.5px", fontWeight: 500 }}
          >
            {t("cancel")}
          </button>
          <button
            onClick={submitUploads}
            disabled={isUploading || actualFiles.length === 0}
            className="flex-1 py-2.5 rounded-lg text-white transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
            style={{ background: "var(--cs-blue)", fontSize: "13.5px", fontWeight: 500 }}
          >
            {isUploading ? (
              <>
                <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                {t("uploading")}
              </>
            ) : (
              t("upload_file")
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
