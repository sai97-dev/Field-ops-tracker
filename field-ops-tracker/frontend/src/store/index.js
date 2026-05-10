import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import visitsReducer from './slices/visitsSlice';
import tasksReducer from './slices/tasksSlice';
import dashboardReducer from './slices/dashboardSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    visits: visitsReducer,
    tasks: tasksReducer,
    dashboard: dashboardReducer,
  },
});

export default store;
