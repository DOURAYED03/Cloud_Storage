import { api } from './api';

const parseDownloadError = async (data: Blob): Promise<string> => {
  try {
    const text = await data.text();
    const json = JSON.parse(text) as { message?: string; status?: string };
    return json.message || 'Download failed';
  } catch {
    return 'Download failed';
  }
};

const getMimeTypeFromFilename = (filename: string): string => {
  const ext = filename.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'pdf': return 'application/pdf';
    case 'png': return 'image/png';
    case 'jpg':
    case 'jpeg': return 'image/jpeg';
    case 'gif': return 'image/gif';
    case 'svg': return 'image/svg+xml';
    case 'webp': return 'image/webp';
    case 'mp4': return 'video/mp4';
    case 'webm': return 'video/webm';
    case 'ogg': return 'video/ogg';
    case 'mp3': return 'audio/mpeg';
    case 'wav': return 'audio/wav';
    case 'txt': return 'text/plain';
    case 'json': return 'application/json';
    case 'html': return 'text/html';
    case 'css': return 'text/css';
    case 'js': return 'application/javascript';
    case 'csv': return 'text/csv';
    case 'docx': return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case 'xlsx': return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    case 'xls': return 'application/vnd.ms-excel';
    default: return 'application/octet-stream';
  }
};

/**
 * Fetch a file as a Blob for previewing in the browser.
 * Returns the blob, the original filename (extracted from Content‑Disposition),
 * and the MIME type.
 */
export const getFileBlob = async (fileId: number): Promise<{ blob: Blob; filename: string; mime: string }> => {
  const response = await api.get(`/files/download/${fileId}?preview=1`, {
    responseType: 'blob',
    withCredentials: true,
    transformResponse: (r) => r,
    validateStatus: () => true,
  });

  const contentType = String(response.headers['content-type'] ?? '');
  const isJsonError =
    response.status >= 400 ||
    contentType.includes('application/json') ||
    contentType.includes('text/html');

  if (isJsonError) {
    const message = await parseDownloadError(
      response.data instanceof Blob ? response.data : new Blob([response.data]),
    );
    throw new Error(message);
  }

  // Extract filename from the Content‑Disposition header if present
  const disposition = response.headers['content-disposition'] as string | undefined;
  let filename = 'file';
  if (disposition) {
    const match = disposition.match(/filename[^;=\n]*=((['\"]).*?\2|[^;\n]*)/);
    if (match && match[1]) {
      filename = decodeURIComponent(match[1].replace(/['\"]+/g, ''));
    }
  }

  let mime = String(response.headers['content-type'] ?? 'application/octet-stream');
  // Override octet-stream using file extension mapping
  if (mime === 'application/octet-stream' || mime.includes('download')) {
    mime = getMimeTypeFromFilename(filename);
  } else {
    // Also enforce correct mime type based on filename extension for common viewable types
    const fileMime = getMimeTypeFromFilename(filename);
    if (fileMime !== 'application/octet-stream') {
      mime = fileMime;
    }
  }

  const rawData = response.data instanceof Blob ? response.data : new Blob([response.data]);
  const blob = new Blob([rawData], { type: mime });
  return { blob, filename, mime };
};

