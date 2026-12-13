import API from '../../api'

const API_URL = '/events'

// List evenets
const listEventsGenerus = async (token) => {
  const config = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  }
  const response = await API.get(API_URL, config)
  return response.data
}

// List evenets admin
const listEvents = async (params, token) => {
  const { page, isGroupHead, groupId, search } = params
  let queryParams = `?page=${page}`
  if (isGroupHead) queryParams += `&isGroupHead=${isGroupHead}`
  if (groupId) queryParams += `&groupId=${groupId}`
  if (search) queryParams += `&search=${search}`
  
  const config = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  }
  // const response = await API.get(API_URL + `?page=${page}&isGroupHead=${isGroupHead}&groupId=${groupId}`, config)
  const response = await API.get(API_URL + `${queryParams}`, config)
  return response.data
}

// List events happening today (overlapping the current local day)
const listTodayEvents = async (params, token) => {
  const { isGroupHead, groupId, search } = params
  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)
  const endOfDay = new Date()
  endOfDay.setHours(23, 59, 59, 999)

  let queryParams = `?page=1&pageSize=100&sort=startDateAsc`
  queryParams += `&startBefore=${endOfDay.getTime()}&endAfter=${startOfDay.getTime()}`
  if (isGroupHead) queryParams += `&isGroupHead=${isGroupHead}`
  if (groupId) queryParams += `&groupId=${groupId}`
  if (search) queryParams += `&search=${encodeURIComponent(search)}`

  const config = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  }
  const response = await API.get(API_URL + queryParams, config)
  return response.data
}

// Delete event
const deleteEvent = async (id, token) => {
  const config = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  }
  const response = await API.delete(API_URL + `/${id}`, config)
  return response.data
}

const listEventsService = {
  listEvents,
  listEventsGenerus,
  listTodayEvents,
  deleteEvent
}

export default listEventsService