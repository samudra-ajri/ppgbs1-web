import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import presenceDashboardService from './presenceDashboardService'

const initialState = {
  overview: null,
  isLoadingOverview: false,
  overviewError: '',
  overviewRequestId: null,

  generus: null,
  isLoadingGenerus: false,
  generusError: '',
  generusRequestId: null,

  events: null,
  isLoadingEvents: false,
  eventsError: '',
  eventsRequestId: null,
}

const errorMessage = (error) =>
  (error.response && error.response.data && error.response.data.message) ||
  error.message ||
  error.toString()

export const getPresenceOverview = createAsyncThunk(
  'presenceDashboard/overview',
  async (params, thunkAPI) => {
    try {
      const token = thunkAPI.getState().auth.user.token
      return await presenceDashboardService.getOverview(params, token)
    } catch (error) {
      return thunkAPI.rejectWithValue(errorMessage(error))
    }
  }
)

export const getPresenceGenerus = createAsyncThunk(
  'presenceDashboard/generus',
  async (params, thunkAPI) => {
    try {
      const token = thunkAPI.getState().auth.user.token
      return await presenceDashboardService.getGenerus(params, token)
    } catch (error) {
      return thunkAPI.rejectWithValue(errorMessage(error))
    }
  }
)

export const getPresenceEvents = createAsyncThunk(
  'presenceDashboard/events',
  async (params, thunkAPI) => {
    try {
      const token = thunkAPI.getState().auth.user.token
      return await presenceDashboardService.getEvents(params, token)
    } catch (error) {
      return thunkAPI.rejectWithValue(errorMessage(error))
    }
  }
)

// Daftar berhalaman (generus, kegiatan): halaman berikutnya ditambahkan ke daftar,
// halaman 1 (filter/urutan baru) menggantinya.
const addPagedListCases = (builder, thunk, key, loadingKey, errorKey, requestIdKey) => {
  builder
    .addCase(thunk.pending, (state, action) => {
      state[loadingKey] = true
      state[errorKey] = ''
      state[requestIdKey] = action.meta.requestId
    })
    .addCase(thunk.fulfilled, (state, action) => {
      if (state[requestIdKey] !== action.meta.requestId) return
      state[loadingKey] = false
      const isNextPage = action.payload.page > 1 && state[key]
      state[key] = isNextPage ? { ...action.payload, data: [...state[key].data, ...action.payload.data] } : action.payload
    })
    .addCase(thunk.rejected, (state, action) => {
      if (state[requestIdKey] !== action.meta.requestId) return
      state[loadingKey] = false
      state[errorKey] = action.payload || 'Gagal memuat data.'
    })
}

// Filter bisa diganti cepat (periode, drill-down wilayah), jadi hanya respons
// dari request terakhir yang dipakai; respons lama yang datang belakangan diabaikan.
export const presenceDashboardSlice = createSlice({
  name: 'presenceDashboard',
  initialState,
  reducers: {
    reset: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(getPresenceOverview.pending, (state, action) => {
        state.isLoadingOverview = true
        state.overviewError = ''
        state.overviewRequestId = action.meta.requestId
      })
      .addCase(getPresenceOverview.fulfilled, (state, action) => {
        if (state.overviewRequestId !== action.meta.requestId) return
        state.isLoadingOverview = false
        state.overview = action.payload
      })
      .addCase(getPresenceOverview.rejected, (state, action) => {
        if (state.overviewRequestId !== action.meta.requestId) return
        state.isLoadingOverview = false
        state.overviewError = action.payload || 'Gagal memuat data.'
      })
    addPagedListCases(builder, getPresenceGenerus, 'generus', 'isLoadingGenerus', 'generusError', 'generusRequestId')
    addPagedListCases(builder, getPresenceEvents, 'events', 'isLoadingEvents', 'eventsError', 'eventsRequestId')
  },
})

export const { reset } = presenceDashboardSlice.actions
export default presenceDashboardSlice.reducer
