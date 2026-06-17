import type { FileItem as ApiFileItem, Folder } from "../services/api";
import type { FileItem as UIFileItem } from "../components/shared/FileCard";
import type { FolderItem as UIFolderItem } from "../components/shared/FolderCard";

export const formatBytes = (bytes = 0): string => {
  if (!bytes) return "0 B";

  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, index);

  return `${value >= 10 || index === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[index]}`;
};

export const formatDate = (value?: string | null): string => {
  if (!value) return "Recent";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: date.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
  });
};

export const formatDateTime = (value?: string | null): { date: string; time: string } => {
  if (!value) return { date: "Recent", time: "-" };

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { date: value, time: "-" };

  return {
    date: date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }),
    time: date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }),
  };
};

export const fileKind = (typeOrName: string): UIFileItem["type"] => {
  const value = typeOrName.toLowerCase();

  if (value.includes("pdf") || value.endsWith(".pdf")) return "pdf";
  if (value.includes("image") || /\.(png|jpe?g|gif|webp|svg)$/i.test(value)) return "image";
  if (value.includes("video") || /\.(mp4|mov|avi|webm)$/i.test(value)) return "video";
  if (value.includes("zip") || value.includes("archive") || /\.(zip|rar|7z|tar|gz)$/i.test(value)) return "archive";
  if (value.includes("word") || /\.(docx?|odt)$/i.test(value)) return "doc";
  if (value.includes("sheet") || /\.(xlsx?|csv)$/i.test(value)) return "sheet";

  return "other";
};

export const mapApiFile = (file: ApiFileItem): UIFileItem => ({
  id: String(file.id),
  name: file.filename,
  type: fileKind(`${file.type} ${file.filename}`),
  size: formatBytes(file.size),
  owner: file.owner_name || "-",
  uploadedAt: formatDate(file.created_at),
  canDownload: file.can_download !== undefined ? !!file.can_download : undefined,
});

export const mapApiFolder = (folder: Folder, files: ApiFileItem[] = []): UIFolderItem => ({
  id: String(folder.id),
  name: folder.name,
  fileCount: files.length,
  size: files.length ? formatBytes(sumFileBytes(files)) : "0 B",
  owner: folder.owner_name || (folder.owner_id ? `User #${folder.owner_id}` : "-"),
  updatedAt: formatDate(folder.created_at),
  shared: Boolean(folder.can_view),
});

export const sumFileBytes = (files: ApiFileItem[]): number =>
  files.reduce((total, file) => total + (Number(file.size) || 0), 0);
