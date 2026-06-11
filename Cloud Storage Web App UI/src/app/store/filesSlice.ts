import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { FileItem } from '../services/api';
import { adminUpload, employeeUpload, getAdminFolderFiles, getEmployeeFolderFiles } from '../services/api';
import { toast } from 'react-hot-toast';

export const uploadAdminFile = createAsyncThunk(
  'files/uploadAdmin',
  async ({ folderId, file }: { folderId: number; file: File }, { rejectWithValue }) => {
    try {
      const uploaded = await adminUpload(folderId, file);
      // Refresh folder files after upload
      const refreshed = await getAdminFolderFiles(folderId);
      return { folderId, files: refreshed };
    } catch (err) {
      toast.error((err as Error).message);
      return rejectWithValue((err as Error).message);
    }
  }
);

export const uploadEmployeeFile = createAsyncThunk(
  'files/uploadEmployee',
  async ({ folderId, file }: { folderId: number; file: File }, { rejectWithValue }) => {
    try {
      const uploaded = await employeeUpload(folderId, file);
      const refreshed = await getEmployeeFolderFiles(folderId);
      return { folderId, files: refreshed };
    } catch (err) {
      toast.error((err as Error).message);
      return rejectWithValue((err as Error).message);
    }
  }
);

type FilesState = {
  loading: boolean;
  error: string | null;
};

const initialState: FilesState = {
  loading: false,
  error: null,
};

const filesSlice = createSlice({
  name: 'files',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(uploadAdminFile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(uploadAdminFile.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(uploadAdminFile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(uploadEmployeeFile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(uploadEmployeeFile.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(uploadEmployeeFile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export default filesSlice.reducer;
