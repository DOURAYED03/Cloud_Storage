import { X, Download, ZoomIn, ZoomOut, RotateCw, FileText, FileVideo, FileArchive } from "lucide-react";
import { useState, useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
import type { FileItem } from "./FileCard";
import { downloadFile } from "../../services/api";
import { getFileBlob } from "../../services/fileViewer";
import { renderAsync } from "docx-preview";
import * as XLSX from "xlsx";

interface FilePreviewModalProps {
  file?: FileItem | null;
  fileId?: number | null;
  open?: boolean;
  onClose: () => void;
}

export function FilePreviewModal({ file, fileId, open, onClose }: FilePreviewModalProps) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [mime, setMime] = useState<string>('');
  const [fetchedFilename, setFetchedFilename] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [textContent, setTextContent] = useState<string | null>(null);
  const [fileBlob, setFileBlob] = useState<Blob | null>(null);
  const [excelSheets, setExcelSheets] = useState<{ name: string; html: string }[]>([]);
  const [activeExcelSheet, setActiveExcelSheet] = useState<number>(0);
  const docxContainerRef = useRef<HTMLDivElement>(null);

  const isOpen = file ? true : (open && fileId ? true : false);
  const targetFileId = file ? Number(file.id) : (fileId ? Number(fileId) : null);

  useEffect(() => {
    if (!isOpen || !targetFileId) {
      setBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setMime('');
      setFetchedFilename('');
      setError('');
      setTextContent(null);
      setFileBlob(null);
      setExcelSheets([]);
      setActiveExcelSheet(0);
      setZoom(1);
      setRotation(0);
      return;
    }

    let active = true;
    const loadFile = async () => {
      setLoading(true);
      setError('');
      setTextContent(null);
      setFileBlob(null);
      setExcelSheets([]);
      setActiveExcelSheet(0);
      try {
        const { blob, mime: fetchedMime, filename: fetchedName } = await getFileBlob(targetFileId);
        if (active) {
          setFileBlob(blob);
          const url = URL.createObjectURL(blob);
          setBlobUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return url;
          });
          setMime(fetchedMime);
          setFetchedFilename(fetchedName);

          if (fetchedMime.startsWith('text/') || fetchedMime === 'application/json' || fetchedMime === 'application/javascript') {
            try {
              const text = await blob.text();
              setTextContent(text);
            } catch (textErr) {
              console.error('Failed to read text blob:', textErr);
            }
          }
        }
      } catch (err: any) {
        if (active) {
          setError(err.message || 'Failed to load file preview');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadFile();

    return () => {
      active = false;
    };
  }, [isOpen, targetFileId]);

  useEffect(() => {
    return () => {
      setBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    };
  }, []);

  const nameToDisplay = file?.name ?? fetchedFilename ?? 'File';
  const sizeToDisplay = file?.size ?? '';
  const ownerToDisplay = file?.owner ?? '';
  const uploadedToDisplay = file?.uploadedAt ?? '';

  const computedType = useMemo(() => {
    if (file?.type) {
      const ext = nameToDisplay.split('.').pop()?.toLowerCase();
      if (ext === 'docx') return 'docx';
      if (ext === 'xlsx' || ext === 'xls') return 'sheet';
      return file.type;
    }
    if (!mime) return 'other';
    if (mime.startsWith('image/')) return 'image';
    if (mime === 'application/pdf') return 'pdf';
    if (mime.startsWith('video/')) return 'video';
    if (mime.includes('zip') || mime.includes('tar') || mime.includes('rar') || mime.includes('7z')) return 'archive';
    if (mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') return 'docx';
    if (mime === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || mime === 'application/vnd.ms-excel') return 'sheet';
    if (mime.startsWith('text/') || mime === 'application/json' || mime === 'application/javascript') return 'doc';
    return 'other';
  }, [file, mime, nameToDisplay]);

  // Render DOCX
  useEffect(() => {
    if (computedType === 'docx' && fileBlob && docxContainerRef.current) {
      docxContainerRef.current.innerHTML = '';
      fileBlob.arrayBuffer().then(buffer => {
        renderAsync(buffer, docxContainerRef.current!, undefined, {
          inWrapper: false,
          ignoreWidth: true,
          ignoreHeight: true
        });
      }).catch(err => {
        console.error("Error rendering docx:", err);
      });
    }
  }, [computedType, fileBlob]);

  // Parse Excel Sheet
  useEffect(() => {
    if (computedType === 'sheet' && fileBlob) {
      setExcelSheets([]);
      setActiveExcelSheet(0);
      fileBlob.arrayBuffer().then(buffer => {
        const workbook = XLSX.read(buffer, { type: 'array' });
        const sheets = workbook.SheetNames.map(name => {
          const sheet = workbook.Sheets[name];
          const html = XLSX.utils.sheet_to_html(sheet, {
            header: '',
            footer: ''
          });
          return { name, html };
        });
        setExcelSheets(sheets);
      }).catch(err => {
        console.error("Error parsing excel:", err);
      });
    }
  }, [computedType, fileBlob]);

  if (!isOpen) return null;

  // Only allow download when explicitly permitted
  const canDownload = file?.canDownload === true;

  const isImage = computedType === "image";
  const isPdf = computedType === "pdf";
  const isVideo = computedType === "video";
  const isArchive = computedType === "archive";
  const isAudio = mime.startsWith('audio/');
  const isText = textContent !== null;
  const isDocx = computedType === "docx";
  const isExcel = computedType === "sheet";

  const handleDownload = async () => {
    try {
      if (blobUrl) {
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = nameToDisplay;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else if (targetFileId) {
        await downloadFile(targetFileId, nameToDisplay);
      }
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
    docx: { color: "var(--cs-cyan)", bg: "rgba(19,194,194,0.1)" },
    sheet: { color: "var(--cs-green)", bg: "rgba(82,196,26,0.1)" },
  };

  const tc = TYPE_COLORS[computedType] ?? { color: "var(--muted-foreground)", bg: "var(--muted)" };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose} />
      <div
        className="relative bg-card border border-border rounded-2xl shadow-2xl z-10 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        style={{ width: "min(900px, 95vw)", height: "min(700px, 90vh)" }}
      >
        {/* Topbar */}
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-border shrink-0">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: tc.bg, color: tc.color }}>
            <FileText size={16} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="truncate" style={{ fontSize: "14px", fontWeight: 600 }}>{nameToDisplay}</p>
            {(sizeToDisplay || ownerToDisplay || uploadedToDisplay) && (
              <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>
                {[sizeToDisplay, ownerToDisplay, uploadedToDisplay].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1">
            {isImage && blobUrl && !loading && !error && (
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
            {canDownload && (
              <button
                onClick={handleDownload}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white hover:opacity-90 transition-opacity"
                style={{ background: "var(--cs-blue)", fontSize: "12.5px" }}
              >
                <Download size={13} /> Download
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground ml-1"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Preview area */}
        <div className="flex-1 overflow-auto flex items-center justify-center relative bg-muted/20" style={{ background: "var(--muted)/50" }}>
          {loading && (
            <div className="flex flex-col items-center justify-center gap-3 p-8 text-center min-h-[300px]">
              <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-primary" style={{ borderColor: 'var(--cs-blue) transparent var(--cs-blue) transparent' }} />
              <p className="text-muted-foreground text-sm">Fetching preview...</p>
            </div>
          )}

          {!loading && error && (
            <div className="flex flex-col items-center justify-center gap-3 p-8 text-center min-h-[300px]">
              <p className="text-destructive font-semibold">Error Loading Preview</p>
              <p className="text-muted-foreground text-sm max-w-md">{error}</p>
              {canDownload && (
                <button
                  onClick={handleDownload}
                  className="mt-2 flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity"
                  style={{ background: 'var(--cs-blue)', color: 'white', fontSize: '13px' }}
                >
                  <Download size={14} /> Download File
                </button>
              )}
            </div>
          )}

          {!loading && !error && blobUrl && (
            <>
              {isImage && (
                <div className="w-full h-full overflow-auto flex items-center justify-center p-4">
                  <img
                    src={blobUrl}
                    alt={nameToDisplay}
                    className="max-w-full max-h-full object-contain transition-transform duration-200"
                    style={{ transform: `scale(${zoom}) rotate(${rotation}deg)` }}
                  />
                </div>
              )}

              {isPdf && (
                <iframe
                  src={blobUrl}
                  title={nameToDisplay}
                  className="w-full h-full border-0 bg-white"
                />
              )}

              {isDocx && (
                <div className="w-full h-full overflow-auto bg-white p-8 text-black flex justify-center animate-in fade-in duration-200">
                  <div ref={docxContainerRef} className="max-w-[800px] w-full" />
                </div>
              )}

              {isExcel && (
                <div className="w-full h-full flex flex-col bg-white text-black overflow-hidden animate-in fade-in duration-200">
                  <style>{`
                    .excel-table-container table {
                      border-collapse: collapse;
                      width: 100%;
                      font-size: 13px;
                      font-family: sans-serif;
                    }
                    .excel-table-container th, .excel-table-container td {
                      border: 1px solid #e2e8f0;
                      padding: 6px 8px;
                      min-width: 80px;
                    }
                    .excel-table-container tr:nth-child(even) {
                      background-color: #f8fafc;
                    }
                    .excel-table-container th {
                      background-color: #f1f5f9;
                      font-weight: 600;
                    }
                  `}</style>
                  {excelSheets.length > 1 && (
                    <div className="flex border-b border-border bg-muted/30 overflow-x-auto shrink-0 select-none">
                      {excelSheets.map((sh, idx) => (
                        <button
                          key={idx}
                          onClick={() => setActiveExcelSheet(idx)}
                          className={`px-4 py-2 text-xs font-semibold border-r border-border transition-colors ${
                            activeExcelSheet === idx
                              ? 'bg-white text-primary border-b-2 border-b-primary'
                              : 'text-muted-foreground hover:bg-muted/50'
                          }`}
                        >
                          {sh.name}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex-1 overflow-auto p-4">
                    {excelSheets[activeExcelSheet] ? (
                      <div
                        className="excel-table-container select-text"
                        dangerouslySetInnerHTML={{ __html: excelSheets[activeExcelSheet].html }}
                      />
                    ) : (
                      <p className="text-center text-muted-foreground text-sm py-8">Parsing spreadsheet data...</p>
                    )}
                  </div>
                </div>
              )}

              {isVideo && (
                <div className="w-full h-full flex items-center justify-center p-4">
                  <video
                    src={blobUrl}
                    controls
                    className="max-w-full max-h-full rounded-xl shadow-lg"
                    style={{ maxHeight: 'calc(100vh - 200px)' }}
                    autoPlay
                  />
                </div>
              )}

              {isAudio && (
                <div className="flex flex-col items-center justify-center p-8 gap-4 text-center">
                  <div className="w-20 h-20 rounded-2xl flex items-center justify-center" style={{ background: tc.bg, color: tc.color }}>
                    <FileText size={40} />
                  </div>
                  <audio src={blobUrl} controls className="w-80" autoPlay />
                  <div>
                    <p style={{ fontSize: "14px", fontWeight: 600 }}>{nameToDisplay}</p>
                    <p style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>Audio Player</p>
                  </div>
                </div>
              )}

              {isText && (
                <pre className="p-5 font-mono text-xs text-left w-full h-full overflow-auto whitespace-pre-wrap select-text bg-card text-foreground border-t border-border">
                  {textContent}
                </pre>
              )}

              {!isImage && !isPdf && !isVideo && !isAudio && !isText && !isDocx && !isExcel && (
                <div className="flex flex-col items-center justify-center gap-4 p-8 text-center">
                  <div className="w-24 h-24 rounded-2xl flex items-center justify-center" style={{ background: tc.bg }}>
                    <FileArchive size={40} style={{ color: tc.color }} />
                  </div>
                  <div>
                    <p style={{ fontSize: "14px", fontWeight: 600 }}>{nameToDisplay}</p>
                    <p style={{ fontSize: "12px", color: "var(--muted-foreground)", marginTop: "4px" }}>
                      Preview not available for this file type.
                    </p>
                  </div>
                  {canDownload && (
                    <button
                      onClick={handleDownload}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white hover:opacity-90 transition-opacity"
                      style={{ background: "var(--cs-blue)", fontSize: "13.5px" }}
                    >
                      <Download size={15} /> Download to View
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

