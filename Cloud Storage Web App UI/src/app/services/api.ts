import axios, { AxiosResponse } from 'axios';

// Types
export interface ApiResponse<T = any> {
  status: 'success' | 'error';
  data?: T;
  message?: string;
}

export interface AuthUser {
  user_id: number;
  user_name: string;
  user_role: 'admin' | 'employee' | 'client';
}

export interface Folder {
  id: number;
  name: string;
  parent_folder_id: number | null;
  owner_id?: number | null;
  owner_name?: string | null;
  created_at?: string | null;
  can_view?: number;
  can_upload?: number;
  can_download?: number;
}

export interface FileItem {
  id: number;
  filename: string;
  size: number;
  type: string;
  created_at: string;
  owner_name?: string | null;
  can_download?: number;
}

// Axios instance configuration
const api = axios.create({
  baseURL: 'http://localhost:8081/api',
  withCredentials: true,
});

// Helper for extracting data or throwing errors
const handleResponse = <T>(response: AxiosResponse<ApiResponse<T>>): T => {
  if (response.data.status === 'error') {
    throw new Error(response.data.message || 'An error occurred');
  }
  return response.data.data as T;
}

const unwrapApiResponse = <T>(response: AxiosResponse<ApiResponse<T> | T>): T => {
  const payload = response.data as ApiResponse<T> | T;

  if (payload && typeof payload === 'object' && 'status' in payload) {
    if ((payload as ApiResponse<T>).status === 'error') {
      throw new Error((payload as ApiResponse<T>).message || 'An error occurred');
    }

    return (payload as ApiResponse<T>).data as T;
  }

  return payload as T;
};

// Auth
export const login = async (email: string, password: string): Promise<AuthUser> => {
  const response = await api.post<ApiResponse<AuthUser>>('/login', { email, password });
  return handleResponse(response);
};

export const logout = async (): Promise<void> => {
  const response = await api.post<ApiResponse<void>>('/logout');
  handleResponse(response);
};

export const getMe = async (): Promise<AuthUser> => {
  const response = await api.get<ApiResponse<AuthUser>>('/me');
  return handleResponse(response);
};

// Admin folders
export const getAdminFolders = async (): Promise<Folder[]> => {
  const response = await api.get<ApiResponse<Folder[]>>('/admin/folders');
  return handleResponse(response);
};

export const createFolder = async (name: string, parentId: number | null): Promise<Folder> => {
  const response = await api.post<ApiResponse<Folder>>('/admin/folders', { name, parent_folder_id: parentId });
  return handleResponse(response);
};

export const deleteFolder = async (id: number): Promise<void> => {
  const response = await api.delete<ApiResponse<void>>(`/admin/folders/${id}`);
  handleResponse(response);
};

export const getAdminFolderFiles = async (folderId: number): Promise<FileItem[]> => {
  const response = await api.get<ApiResponse<FileItem[]>>(`/admin/folders/${folderId}/files`);
  return handleResponse(response);
};

// Employee folders
export const getEmployeeFolders = async (): Promise<Folder[]> => {
  const response = await api.get<ApiResponse<Folder[]>>('/employee/folders');
  return handleResponse(response);
};

export const getEmployeeFolderFiles = async (folderId: number): Promise<FileItem[]> => {
  const response = await api.get<ApiResponse<FileItem[]>>(`/employee/folders/${folderId}/files`);
  return handleResponse(response);
};

export const apiCreateEmployeeFolder = async (name: string, parentFolderId: number): Promise<Folder> => {
  const response = await api.post<ApiResponse<Folder>>('/employee/folders', {
    name,
    parent_folder_id: parentFolderId,
  });

  return handleResponse(response);
};


// Client folders (permission-based, same as employee)
export const getClientFolders = getEmployeeFolders;
export const getClientFolderFiles = getEmployeeFolderFiles;

// Files
export const adminUpload = async (folderId: number, file: File): Promise<FileItem> => {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await api.post<ApiResponse<FileItem>>(`/admin/files/upload/${folderId}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return handleResponse(response);
};

export const employeeUpload = async (folderId: number, file: File): Promise<FileItem> => {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await api.post<ApiResponse<FileItem>>(`/employee/files/upload/${folderId}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return handleResponse(response);
};

// Admin overview, logs, and users API helpers
export interface AdminOverview {
  users: {
    admin: number;
    employee: number;
    client: number;
  };
  counts: {
    folders: number;
    files: number;
    logs: number;
  };
  recentLogs: Array<{
    id: number;
    action: string;
    target_path?: string | null;
    file_id?: number | null;
    created_at: string;
    user_name?: string | null;
  }>;
}

export interface LogEntry {
  id?: number;
  user_name: string;
  action: string;
  target_path?: string | null;
  created_at: string;
  ip_address?: string | null;
  file_id?: number | null;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role?: string;
  role_name?: string;
  status?: string;
  created_at: string | null;
  updated_at?: string | null;
}

export const getAdminOverview = async (): Promise<AdminOverview> => {
  const response = await api.get<AdminOverview>('/admin/overview');
  return unwrapApiResponse(response);
};

export const getAdminLogs = async (): Promise<LogEntry[]> => {
  const response = await api.get<any>('/admin/logs');
  const payload = unwrapApiResponse<any>(response as AxiosResponse<any>);

  if (Array.isArray(payload)) return payload;
  if (payload?.data && Array.isArray(payload.data)) return payload.data;
  if (payload?.logs && Array.isArray(payload.logs)) return payload.logs;
  return [];
};

export const getAdminUsers = async (): Promise<AdminUser[]> => {
  const response = await api.get<ApiResponse<AdminUser[]> | { users: AdminUser[] }>('/admin/users');
  const payload = unwrapApiResponse<ApiResponse<AdminUser[]> | { users: AdminUser[] } | AdminUser[]>(response as AxiosResponse<any>);

  if (Array.isArray(payload)) return payload;
  if ('data' in payload && Array.isArray(payload.data)) return payload.data;
  return payload.users ?? [];
};

export interface CreateAdminUserPayload {
  name: string;
  email: string;
  password: string;
  role: 'employee' | 'client';
}

export const createAdminUser = async (payload: CreateAdminUserPayload): Promise<AdminUser> => {
  const segment = payload.role === 'client' ? 'clients' : 'employees';
  const formData = new URLSearchParams();
  formData.append('name', payload.name);
  formData.append('email', payload.email);
  formData.append('password', payload.password);

  const response = await api.post<{ success?: boolean; message?: string; user?: AdminUser; errors?: Record<string, string> }>(
    `/admin/${segment}/store`,
    formData,
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    },
  );

  const body = response.data;

  if (body.errors) {
    const firstError = Object.values(body.errors)[0];
    throw new Error(firstError || body.message || 'Validation failed');
  }

  if (!body.success || !body.user) {
    throw new Error(body.message || 'Failed to create user');
  }

  return body.user;
};

export interface FolderPermission {
  user_id: number;
  can_view: boolean;
  can_upload: boolean;
  can_download: boolean;
}

export interface UserFolderPermission {
  folder_id: number;
  folder_name: string;
  can_view: boolean;
  can_upload: boolean;
  can_download: boolean;
}

export interface PermissionPayload {
  can_view: boolean;
  can_upload: boolean;
  can_download: boolean;
}

export const getFolderPermissions = async (folderId: number): Promise<FolderPermission[]> => {
  const response = await api.get<{ permissions: FolderPermission[] }>(`/admin/permissions/folder/${folderId}`);
  const payload = unwrapApiResponse(response);
  return payload.permissions ?? [];
};

export const getUserPermissions = async (userId: number): Promise<UserFolderPermission[]> => {
  const response = await api.get<{ permissions: UserFolderPermission[] }>(`/admin/permissions/user/${userId}`);
  const payload = unwrapApiResponse(response);
  return payload.permissions ?? [];
};

export const saveFolderPermissions = async (
  folderId: number,
  permissions: Array<PermissionPayload & { user_id: number }>,
): Promise<void> => {
  const response = await api.post<{ success?: boolean; message?: string }>(
    `/admin/permissions/folder/${folderId}/save`,
    { permissions },
  );

  const body = response.data;
  if (!body.success) {
    throw new Error(body.message || 'Failed to save permissions');
  }
};

export const saveUserPermissions = async (
  userId: number,
  permissions: Array<PermissionPayload & { folder_id: number }>,
): Promise<void> => {
  const response = await api.post<{ success?: boolean; message?: string }>(
    `/admin/permissions/user/${userId}/save`,
    { permissions },
  );

  const body = response.data;
  if (!body.success) {
    throw new Error(body.message || 'Failed to save permissions');
  }
};

export const deleteAdminUser = async (id: number, role: 'employee' | 'client' | 'admin'): Promise<void> => {
  const segment = role === 'client' ? 'clients' : 'employees';
  const response = await api.post<{ success?: boolean; message?: string }>(`/admin/${segment}/delete/${id}`);
  const payload = unwrapApiResponse(response);

  if (payload && typeof payload === 'object' && 'message' in payload && !('success' in payload)) {
    throw new Error(payload.message || 'Delete failed');
  }
};

export const getAdminFoldersWithMeta = async (): Promise<Folder[]> => {
  const response = await api.get<{ folders: Folder[] }>('/admin/folders');
  const payload = unwrapApiResponse<{ folders: Folder[] } | Folder[]>(response as AxiosResponse<any>);
  return Array.isArray(payload) ? payload : payload.folders ?? [];
};

export const deleteAdminFile = async (fileId: number): Promise<void> => {
  const response = await api.post<ApiResponse<void>>(`/admin/files/delete/${fileId}`);
  handleResponse(response);
};

export const getVisibleFiles = async (role: AuthUser['user_role'] | 'admin' | 'employee' | 'client'): Promise<FileItem[]> => {
  const isPermissionBased = role === 'employee' || role === 'client';
  const folderLoader = isPermissionBased ? getEmployeeFolders : getAdminFolders;
  const fileLoader = isPermissionBased ? getEmployeeFolderFiles : getAdminFolderFiles;
  const folders = await folderLoader();
  const fileGroups = await Promise.all(
    folders.map(async (folder) => {
      try {
        const files = await fileLoader(folder.id);
        return files.map((file) => ({
          ...file,
          owner_name: folder.owner_name ?? null,
        }));
      } catch {
        return [];
      }
    }),
  );

  return fileGroups.flat().sort((a, b) => {
    const left = new Date(a.created_at || 0).getTime();
    const right = new Date(b.created_at || 0).getTime();
    return right - left;
  });
};

const parseDownloadError = async (data: Blob): Promise<string> => {
  try {
    const text = await data.text();
    const json = JSON.parse(text) as { message?: string; status?: string };
    return json.message || 'Download failed';
  } catch {
    return 'Download failed';
  }
};

export const downloadFile = async (fileId: number, filename: string): Promise<void> => {
  const response = await api.get(`/files/download/${fileId}`, {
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

  const blob = response.data instanceof Blob ? response.data : new Blob([response.data]);
  const url = window.URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();

  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};

