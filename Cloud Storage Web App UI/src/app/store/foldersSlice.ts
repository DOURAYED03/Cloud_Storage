import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { Folder, FileItem } from '../services/api';
import { getAdminFolders, getEmployeeFolders, getAdminFolderFiles, getEmployeeFolderFiles } from '../services/api';
import { toast } from 'react-hot-toast';

export const fetchAdminFolders = createAsyncThunk('folders/fetchAdmin', async (_, { rejectWithValue }) => {
  try {
    const data = await getAdminFolders();
    return data;
  } catch (err) {
    toast.error((err as Error).message);
    return rejectWithValue((err as Error).message);
  }
});

export const fetchEmployeeFolders = createAsyncThunk('folders/fetchEmployee', async (_, { rejectWithValue }) => {
  try {
    const data = await getEmployeeFolders();
    return data;
  } catch (err) {
    toast.error((err as Error).message);
    return rejectWithValue((err as Error).message);
  }
});

export const fetchAdminFolderFiles = createAsyncThunk('folders/fetchAdminFiles', async (folderId: number, { rejectWithValue }) => {
  try {
    const data = await getAdminFolderFiles(folderId);
    return { folderId, files: data };
  } catch (err) {
    toast.error((err as Error).message);
    return rejectWithValue((err as Error).message);
  }
});

export const fetchEmployeeFolderFiles = createAsyncThunk('folders/fetchEmployeeFiles', async (folderId: number, { rejectWithValue }) => {
  try {
    const data = await getEmployeeFolderFiles(folderId);
    return { folderId, files: data };
  } catch (err) {
    toast.error((err as Error).message);
    return rejectWithValue((err as Error).message);
  }
});

type FoldersState = {
  adminFolders: Folder[];
  employeeFolders: Folder[];
  filesByFolder: Record<number, FileItem[]>; // key is folderId
  loading: boolean;
  error: string | null;
};

const initialState: FoldersState = {
  adminFolders: [],
  employeeFolders: [],
  filesByFolder: {},
  loading: false,
  error: null,
};

const foldersSlice = createSlice({
  name: 'folders',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminFolders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAdminFolders.fulfilled, (state, action) => {
        state.loading = false;
        state.adminFolders = action.payload;
      })
      .addCase(fetchAdminFolders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchEmployeeFolders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchEmployeeFolders.fulfilled, (state, action) => {
        state.loading = false;
        state.employeeFolders = action.payload;
      })
      .addCase(fetchEmployeeFolders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchAdminFolderFiles.fulfilled, (state, action) => {
        state.filesByFolder[action.payload.folderId] = action.payload.files;
      })
      .addCase(fetchEmployeeFolderFiles.fulfilled, (state, action) => {
        state.filesByFolder[action.payload.folderId] = action.payload.files;
      });
  },
});

export default foldersSlice.reducer;
