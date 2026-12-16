import API from '../../api'
import serialize from '../../helpers/serializeFilter'

const API_URL = '/dashboards/presences'

const withAuth = (token) => ({
  headers: {
    Authorization: `Bearer ${token}`,
  },
})

// hanya kirim filter yang terisi
const toQuery = (params) => {
  const cleaned = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '')
  )
  const query = serialize(cleaned)
  return query ? `?${query}` : ''
}

const getOverview = async (params, token) => {
  const response = await API.get(API_URL + toQuery(params), withAuth(token))
  return response.data.data
}

const getGenerus = async (params, token) => {
  const response = await API.get(`${API_URL}/generus` + toQuery(params), withAuth(token))
  return response.data.data
}

const getEvents = async (params, token) => {
  const response = await API.get(`${API_URL}/events` + toQuery(params), withAuth(token))
  return response.data.data
}

// Capaian target materi bulan berjalan (endpoint terpisah dari kehadiran).
const getCompletion = async (params, token) => {
  const response = await API.get('/dashboards/completions' + toQuery(params), withAuth(token))
  return response.data.data
}

// Tren capaian per bulan (12 bulan bertarget terakhir).
const getCompletionTrend = async (params, token) => {
  const response = await API.get('/dashboards/completions/trend' + toQuery(params), withAuth(token))
  return response.data.data
}

const presenceDashboardService = {
  getCompletion,
  getCompletionTrend,
  getEvents,
  getOverview,
  getGenerus,
}

export default presenceDashboardService
