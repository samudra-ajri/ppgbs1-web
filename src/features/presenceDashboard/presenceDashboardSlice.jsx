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

  completion: null,
  isLoadingCompletion: false,
  completionError: '',
  completionRequestId: null,

  completionTrend: null,
  isLoadingCompletionTrend: false,
  completionTrendError: '',
  completionTrendRequestId: null,

  // ringkasan capaian bulan berjalan untuk Sorotan (terpisah dari tab Capaian yang bulannya bisa diganti)
  completionHighlights: null,
  completionHighlightsRequestId: null,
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

export const getDashboardCompletion = createAsyncThunk(
  'presenceDashboard/completion',
  async (params, thunkAPI) => {
    try {
      const token = thunkAPI.getState().auth.user.token
      return await presenceDashboardService.getCompletion(params, token)
    } catch (error) {
      return thunkAPI.rejectWithValue(errorMessage(error))
    }
  }
)

export const getCompletionTrend = createAsyncThunk(
  'presenceDashboard/completionTrend',
  async (params, thunkAPI) => {
    try {
      const token = thunkAPI.getState().auth.user.token
      return await presenceDashboardService.getCompletionTrend(params, token)
    } catch (error) {
      return thunkAPI.rejectWithValue(errorMessage(error))
    }
  }
)

export const getCompletionHighlights = createAsyncThunk(
  'presenceDashboard/completionHighlights',
  async (params, thunkAPI) => {
    try {
      const token = thunkAPI.getState().auth.user.token
      return await presenceDashboardService.getCompletion(params, token)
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
    // Capaian: rekap ikut diganti, daftar generus (completion.generus) ditambahkan saat halaman > 1.
    builder
      .addCase(getDashboardCompletion.pending, (state, action) => {
        state.isLoadingCompletion = true
        state.completionError = ''
        state.completionRequestId = action.meta.requestId
      })
      .addCase(getDashboardCompletion.fulfilled, (state, action) => {
        if (state.completionRequestId !== action.meta.requestId) return
        state.isLoadingCompletion = false
        const payload = action.payload
        const isNextPage = payload.generus.page > 1 && state.completion
        state.completion = isNextPage
          ? { ...payload, generus: { ...payload.generus, data: [...state.completion.generus.data, ...payload.generus.data] } }
          : payload
      })
      // Sorotan: gagal = sorotan capaian tidak ditampilkan (tanpa pesan error).
      .addCase(getCompletionTrend.pending, (state, action) => {
        state.isLoadingCompletionTrend = true
        state.completionTrendError = ''
        state.completionTrendRequestId = action.meta.requestId
      })
      .addCase(getCompletionTrend.fulfilled, (state, action) => {
        if (state.completionTrendRequestId !== action.meta.requestId) return
        state.isLoadingCompletionTrend = false
        state.completionTrend = action.payload
      })
      .addCase(getCompletionTrend.rejected, (state, action) => {
        if (state.completionTrendRequestId !== action.meta.requestId) return
        state.isLoadingCompletionTrend = false
        state.completionTrendError = action.payload || 'Gagal memuat data.'
      })
      .addCase(getCompletionHighlights.pending, (state, action) => {
        state.completionHighlightsRequestId = action.meta.requestId
      })
      .addCase(getCompletionHighlights.fulfilled, (state, action) => {
        if (state.completionHighlightsRequestId !== action.meta.requestId) return
        state.completionHighlights = action.payload
      })
      .addCase(getCompletionHighlights.rejected, (state, action) => {
        if (state.completionHighlightsRequestId !== action.meta.requestId) return
        state.completionHighlights = null
      })
      .addCase(getDashboardCompletion.rejected, (state, action) => {
        if (state.completionRequestId !== action.meta.requestId) return
        state.isLoadingCompletion = false
        state.completionError = action.payload || 'Gagal memuat data.'
      })
  },
})

export const { reset } = presenceDashboardSlice.actions
export default presenceDashboardSlice.reducer
