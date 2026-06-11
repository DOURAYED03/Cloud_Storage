import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { AdminUser } from '../services/api';
import { getAdminUsers } from '../services/api';
import { toast } from 'react-hot-toast';

export const fetchAdminUsers = createAsyncThunk('users/fetchAdmin', async (_, { rejectWithValue }) => {
  try {
    const data = await getAdminUsers();
    return data;
  } catch (err) {
    toast.error((err as Error).message);
    return rejectWithValue((err as Error).message);
  }
});

type UsersState = {
  adminUsers: AdminUser[];
  loading: boolean;
  error: string | null;
};

const initialState: UsersState = {
  adminUsers: [],
  loading: false,
  error: null,
};

const usersSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAdminUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.adminUsers = action.payload;
      })
      .addCase(fetchAdminUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export default usersSlice.reducer;
