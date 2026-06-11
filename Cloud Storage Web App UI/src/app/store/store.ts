import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import foldersReducer from './foldersSlice';
import filesReducer from './filesSlice';
import usersReducer from './usersSlice';
import logsReducer from './logsSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    folders: foldersReducer,
    files: filesReducer,
    users: usersReducer,
    logs: logsReducer,
  },
});

export type AppDispatch = typeof store.dispatch;
export type RootState = ReturnType<typeof store.getState>;
