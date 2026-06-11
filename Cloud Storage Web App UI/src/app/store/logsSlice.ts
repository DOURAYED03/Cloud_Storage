import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { LogEntry } from '../services/api';
import { getAdminLogs } from '../services/api';
import { toast } from 'react-hot-toast';

export const fetchAdminLogs = createAsyncThunk('logs/fetchAdmin', async (_, { rejectWithValue }) => {
  try {
    const data = await getAdminLogs();
    return data;
  } catch (err) {
    toast.error((err as Error).message);
    return rejectWithValue((err as Error).message);
  }
});

type LogsState = {
  entries: LogEntry[];
  loading: boolean;
  error: string | null;
};

const initialState: LogsState = {
  entries: [],
  loading: false,
  error: null,
};

const logsSlice = createSlice({
  name: 'logs',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminLogs.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAdminLogs.fulfilled, (state, action) => {
        state.loading = false;
        state.entries = action.payload;
      })
      .addCase(fetchAdminLogs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export default logsSlice.reducer;
