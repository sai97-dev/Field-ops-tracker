import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

export const fetchOverview = createAsyncThunk('dashboard/fetchOverview', async (_, { rejectWithValue }) => {
  try {
    const response = await api.get('/dashboard/overview');
    return response.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error);
  }
});

export const fetchTrend = createAsyncThunk('dashboard/fetchTrend', async (days = 30, { rejectWithValue }) => {
  try {
    const response = await api.get('/dashboard/trend', { params: { days } });
    return response.data.trend;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error);
  }
});

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState: {
    overview: null,
    trend: [],
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchOverview.pending, (state) => { state.loading = true; })
      .addCase(fetchOverview.fulfilled, (state, action) => {
        state.loading = false;
        state.overview = action.payload;
      })
      .addCase(fetchOverview.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchTrend.fulfilled, (state, action) => {
        state.trend = action.payload;
      });
  },
});

export default dashboardSlice.reducer;
