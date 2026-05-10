import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

export const fetchVisits = createAsyncThunk('visits/fetchAll', async (params, { rejectWithValue }) => {
  try {
    const response = await api.get('/visits', { params });
    return response.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error);
  }
});

export const checkIn = createAsyncThunk('visits/checkIn', async (data, { rejectWithValue }) => {
  try {
    const response = await api.post('/visits/check-in', data);
    return response.data.visit;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || err.response?.data?.message);
  }
});

export const checkOut = createAsyncThunk('visits/checkOut', async ({ visitId, ...data }, { rejectWithValue }) => {
  try {
    const response = await api.put(`/visits/${visitId}/check-out`, data);
    return response.data.visit;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error);
  }
});

const visitsSlice = createSlice({
  name: 'visits',
  initialState: {
    items: [],
    total: 0,
    page: 1,
    loading: false,
    error: null,
    activeVisit: null,
  },
  reducers: {
    setActiveVisit: (state, action) => { state.activeVisit = action.payload; },
    clearError: (state) => { state.error = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchVisits.pending, (state) => { state.loading = true; })
      .addCase(fetchVisits.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.visits;
        state.total = action.payload.total;
        state.page = action.payload.page;
      })
      .addCase(fetchVisits.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(checkIn.fulfilled, (state, action) => {
        state.activeVisit = action.payload;
        state.items.unshift(action.payload);
      })
      .addCase(checkOut.fulfilled, (state, action) => {
        state.activeVisit = null;
        const idx = state.items.findIndex(v => v.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      });
  },
});

export const { setActiveVisit, clearError } = visitsSlice.actions;
export default visitsSlice.reducer;
