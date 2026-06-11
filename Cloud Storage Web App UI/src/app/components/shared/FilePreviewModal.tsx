import { X, Download, ZoomIn, ZoomOut, RotateCw, FileText, FileVideo, FileArchive } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { FileItem } from "./FileCard";
import { downloadFile } from "../../services/api";

interface FilePreviewModalProps {
  file: FileItem | null;
  onClose: () => void;
}

export function FilePreviewModal({ file, onClose }: FilePreviewModalProps) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  if (!file) return null;

  const isImage = file.type === "image";
  const isPdf = file.type === "pdf";
  const isVideo = file.type === "video";
  const isArchive = file.type === "archive";

  const handleDownload = async () => {
    try {
      await downloadFile(Number(file.id), file.name);
    } catch (err: any) {
      toast.error(err.message || "Download failed");
    }
  };

  const TYPE_COLORS: Record<string, { color: string; bg: string }> = {
    pdf: { color: "var(--cs-red)", bg: "rgba(255,77,79,0.1)" },
    image: { color: "var(--cs-blue)", bg: "rgba(22,119,255,0.1)" },
    video: { color: "var(--cs-purple)", bg: "rgba(114,46,209,0.1)" },
    archive: { color: "var(--cs-orange)", bg: "rgba(250,140,22,0.1)" },
    doc: { color: "var(--cs-cyan)", bg: "rgba(19,194,194,0.1)" },
    sheet: { color: "var(--cs-green)", bg: "rgba(82,196,26,0.1)" },
  };

  const tc = TYPE_COLORS[file.type] ?? { color: "var(--muted-foreground)", bg: "var(--muted)" };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose} />
      <div
        className="relative bg-card border border-border rounded-2xl shadow-2xl z-10 flex flex-col overflow-hidden"
        style={{ width: "min(900px, 95vw)", height: "min(700px, 90vh)" }}
      >
        {/* Topbar */}
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-border shrink-0">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: tc.bg, color: tc.color }}>
            <FileText size={16} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="truncate" style={{ fontSize: "14px", fontWeight: 600 }}>{file.name}</p>
            <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>
              {file.size} · {file.owner} · {file.uploadedAt}
            </p>
          </div>
          <div className="flex items-center gap-1">
            {isImage && (
              <>
                <button
                  onClick={() => setZoom((z) => Math.max(0.3, z - 0.2))}
                  className="p-2 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
                  title="Zoom out"
                >
                  <ZoomOut size={15} />
                </button>
                <span style={{ fontSize: "12px", color: "var(--muted-foreground)", minWidth: "40px", textAlign: "center" }}>
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  onClick={() => setZoom((z) => Math.min(3, z + 0.2))}
                  className="p-2 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
                  title="Zoom in"
                >
                  <ZoomIn size={15} />
                </button>
                <button
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="p-2 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
                  title="Rotate"
                >
                  <RotateCw size={15} />
                </button>
                <div className="w-px h-5 bg-border mx-1" />
              </>
            )}
            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white hover:opacity-90 transition-opacity"
              style={{ background: "var(--cs-blue)", fontSize: "12.5px" }}
            >
              <Download size={13} /> Download
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground ml-1"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Preview area */}
        <div className="flex-1 overflow-auto flex items-center justify-center" style={{ background: "var(--muted)/50" }}>
          {isImage && (
            <div className="flex flex-col items-center justify-center gap-4 p-8 text-center">
              <div className="w-24 h-24 rounded-2xl flex items-center justify-center" style={{ background: tc.bg }}>
                <FileText size={40} style={{ color: tc.color }} />
              </div>
              <div>
                <p style={{ fontSize: "14px", fontWeight: 600 }}>{file.name}</p>
                <p style={{ fontSize: "12px", color: "var(--muted-foreground)", marginTop: "4px" }}>
                  Inline image preview is not exposed by the API. Download the file to view it.
                </p>
              </div>
              <button
                onClick={handleDownload}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white hover:opacity-90 transition-opacity"
                style={{ background: "var(--cs-blue)", fontSize: "13.5px" }}
              >
                <Download size={15} /> Download Image
              </button>
            </div>
          )}

          {isPdf && (
            <div className="flex flex-col items-center justify-center gap-4 p-8 text-center">
              {/* Simulated PDF pages */}
              <div className="relative">
                <div
                  className="w-64 h-80 rounded-xl border border-border shadow-lg flex flex-col p-6"
                  style={{ background: "white", color: "#1f2937" }}
                >
                  <div className="h-2 rounded-full bg-slate-200 mb-3 w-3/4" />
                  <div className="h-1.5 rounded-full bg-slate-100 mb-2 w-full" />
                  <div className="h-1.5 rounded-full bg-slate-100 mb-2 w-5/6" />
                  <div className="h-1.5 rounded-full bg-slate-100 mb-4 w-4/5" />
                  <div className="h-20 rounded-lg bg-slate-100 mb-4" />
                  <div className="h-1.5 rounded-full bg-slate-100 mb-2 w-full" />
                  <div className="h-1.5 rounded-full bg-slate-100 mb-2 w-3/4" />
                  <div className="h-1.5 rounded-full bg-slate-100 mb-2 w-5/6" />
                  <div className="h-1.5 rounded-full bg-slate-100 mb-2 w-full" />
                  <div className="h-1.5 rounded-full bg-slate-100 w-2/3" />
                  <div className="flex-1" />
                  <div className="flex justify-between items-center mt-2">
                    <span style={{ fontSize: "9px", color: "#94a3b8" }}>CloudStore · CONFIDENTIAL</span>
                    <span style={{ fontSize: "9px", color: "#94a3b8" }}>1/12</span>
                  </div>
                </div>
                <div
                  className="absolute -bottom-2 -right-2 w-64 h-80 rounded-xl border border-border -z-10"
                  style={{ background: "#f8fafc" }}
                />
              </div>
              <div>
                <p style={{ fontSize: "14px", fontWeight: 600 }}>{file.name}</p>
                <p style={{ fontSize: "12px", color: "var(--muted-foreground)", marginTop: "4px" }}>
                  PDF · {file.size} · In-browser preview available after download
                </p>
              </div>
              <button
                onClick={handleDownload}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white hover:opacity-90 transition-opacity"
                style={{ background: "var(--cs-blue)", fontSize: "13.5px" }}
              >
                <Download size={15} /> Download to View
              </button>
            </div>
          )}

          {isVideo && (
            <div className="flex flex-col items-center justify-center gap-4 p-8 text-center">
              <div
                className="w-80 h-48 rounded-2xl flex items-center justify-center relative overflow-hidden"
                style={{ background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)" }}
              >
                <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.3)" }} />
                <button
                  onClick={() => toast.info("Video playback requires download")}
                  className="relative w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center hover:bg-white/30 transition-colors border border-white/30"
                >
                  <div className="w-0 h-0 ml-1" style={{ borderTop: "10px solid transparent", borderBottom: "10px solid transparent", borderLeft: "16px solid white" }} />
                </button>
                <div className="absolute bottom-3 left-3 right-3">
                  <div className="h-1 rounded-full bg-white/20">
                    <div className="h-full w-0 rounded-full" style={{ background: "var(--cs-blue)" }} />
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.7)" }}>0:00</span>
                    <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.7)" }}>12:34</span>
                  </div>
                </div>
              </div>
              <div>
                <p style={{ fontSize: "14px", fontWeight: 600 }}>{file.name}</p>
                <p style={{ fontSize: "12px", color: "var(--muted-foreground)", marginTop: "4px" }}>
                  Video · {file.size} · Download to play in your media player
                </p>
              </div>
            </div>
          )}

          {isArchive && (
            <div className="flex flex-col items-center justify-center gap-4 p-8 text-center">
              <div
                className="w-24 h-24 rounded-2xl flex items-center justify-center"
                style={{ background: "rgba(250,140,22,0.1)" }}
              >
                <FileArchive size={40} style={{ color: "var(--cs-orange)" }} />
              </div>
              <div>
                <p style={{ fontSize: "14px", fontWeight: 600 }}>{file.name}</p>
                <p style={{ fontSize: "12px", color: "var(--muted-foreground)", marginTop: "4px" }}>
                  Archive · {file.size} · Contains compressed files
                </p>
              </div>
              <button
                onClick={handleDownload}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white hover:opacity-90 transition-opacity"
                style={{ background: "var(--cs-orange)", fontSize: "13.5px" }}
              >
                <Download size={15} /> Download Archive
              </button>
            </div>
          )}

          {!isImage && !isPdf && !isVideo && !isArchive && (
            <div className="flex flex-col items-center justify-center gap-4 p-8 text-center">
              <div
                className="w-24 h-24 rounded-2xl flex items-center justify-center"
                style={{ background: tc.bg }}
              >
                <FileText size={40} style={{ color: tc.color }} />
              </div>
              <div>
                <p style={{ fontSize: "14px", fontWeight: 600 }}>{file.name}</p>
                <p style={{ fontSize: "12px", color: "var(--muted-foreground)", marginTop: "4px" }}>
                  {file.type.toUpperCase()} · {file.size}
                </p>
              </div>
              <button
                onClick={handleDownload}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white hover:opacity-90 transition-opacity"
                style={{ background: "var(--cs-blue)", fontSize: "13.5px" }}
              >
                <Download size={15} /> Download File
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
