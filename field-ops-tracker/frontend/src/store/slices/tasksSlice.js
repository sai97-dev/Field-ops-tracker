import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

export const fetchTasks = createAsyncThunk('tasks/fetchAll', async (params, { rejectWithValue }) => {
  try {
    const response = await api.get('/tasks', { params });
    return response.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error);
  }
});

export const createTask = createAsyncThunk('tasks/create', async (data, { rejectWithValue }) => {
  try {
    const response = await api.post('/tasks', data);
    return response.data.task;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error);
  }
});

export const updateTaskStatus = createAsyncThunk('tasks/updateStatus', async ({ taskId, ...data }, { rejectWithValue }) => {
  try {
    const response = await api.patch(`/tasks/${taskId}/status`, data);
    return response.data.task;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error);
  }
});

const tasksSlice = createSlice({
  name: 'tasks',
  initialState: { items: [], total: 0, loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchTasks.pending, (state) => { state.loading = true; })
      .addCase(fetchTasks.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.tasks;
        state.total = action.payload.total;
      })
      .addCase(fetchTasks.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createTask.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(updateTaskStatus.fulfilled, (state, action) => {
        const idx = state.items.findIndex(t => t.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      });
  },
});

export default tasksSlice.reducer;
