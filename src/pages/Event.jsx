import {
  Box,
  Button,
  Chip,
  Fab,
  Grid,
  TextField,
  Typography,
} from "@mui/material"
import AddRoundedIcon from "@mui/icons-material/AddRounded"
import { useEffect, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { useNavigate, useSearchParams } from "react-router-dom"
import EventCard from "../components/EventCard"
import {
  listEvents,
  listTodayEvents,
  reset,
} from "../features/listEvents/listEventsSlice"
import InfiniteScroll from "react-infinite-scroll-component"
import { ListSkeleton } from "../components/LoadingSkeleton"

function Event() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)
  const { events, hasNextPage, isSuccess, todayEvents, isTodaySuccess } =
    useSelector((state) => state.listEvents)
  // keep the tab in the URL so "back" from an event detail returns to it
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get("tab") === "all" ? "all" : "today"
  const onChangeTab = (value) => {
    setSearchParams(value === "all" ? { tab: "all" } : {}, { replace: true })
  }
  const [page, setPage] = useState(1)
  const [searchBar, setSearchBar] = useState("")
  const [filters, setFilters] = useState({
    page: 1,
    search: "",
  })

  const onChange = (e) => {
    setSearchBar(e.target.value)
  }

  const onSubmit = (e) => {
    e.preventDefault()
    setFilters((prevState) => ({
      ...prevState,
      search: searchBar,
    }))
    setPage(1)
    dispatch(reset())
  }

  useEffect(() => {
    if (!user) navigate("/login")
    user.currentPosition.type === "ADMIN" || user.currentPosition.type === "PENGAJAR"
      ? dispatch(listEvents({ ...filters, page: 1, isGroupHead: "false" }))
      : dispatch(listEvents({ ...filters, page: 1, groupId: "null" }))
    return () => {
      dispatch(reset())
    }
  }, [user, navigate, dispatch, filters])

  useEffect(() => {
    if (!user) return
    user.currentPosition.type === "ADMIN" || user.currentPosition.type === "PENGAJAR"
      ? dispatch(listTodayEvents({ search: filters.search, isGroupHead: "false" }))
      : dispatch(listTodayEvents({ search: filters.search, groupId: "null" }))
  }, [user, dispatch, filters.search])

  const fetchMoreEvents = () => {
    if (hasNextPage) {
      setPage((prevPage) => prevPage + 1)
      user.currentPosition.type === "ADMIN" || user.currentPosition.type === "PENGAJAR"
        ? dispatch(
            listEvents({ ...filters, page: page + 1, isGroupHead: "false" }),
          )
        : dispatch(listEvents({ ...filters, page: page + 1, groupId: "null" }))
    }
  }

  const onClick = () => {
    navigate("/c/create-event")
  }

  return (
    <>
      <Typography variant='h6' align='center' sx={{ mb: 3 }}>
        Jadwal Kegiatan
      </Typography>

      <form onSubmit={onSubmit}>
        <Grid container paddingBottom={2} spacing={2}>
          <Grid item xs={9}>
            <TextField
              name='search'
              placeholder={`Cari kegiatan, PPD atau PPK...`}
              size='small'
              value={searchBar}
              onChange={onChange}
              fullWidth
            />
          </Grid>
          <Grid item xs={3}>
            <Button
              size='small'
              type='submit'
              variant='contained'
              color='info'
              fullWidth
              style={{ paddingTop: "9px", paddingBottom: "8px" }}
            >
              Cari
            </Button>
          </Grid>
        </Grid>
      </form>

      <Box sx={{ display: "flex", gap: 1, pb: 2 }}>
        <Chip
          label='Hari Ini'
          color='info'
          variant={activeTab === "today" ? "solid" : "outlined"}
          onClick={() => onChangeTab("today")}
        />
        <Chip
          label='Semua'
          color='info'
          variant={activeTab === "all" ? "solid" : "outlined"}
          onClick={() => onChangeTab("all")}
        />
      </Box>

      {activeTab === "today" && (
        <>
          {!isTodaySuccess && <ListSkeleton />}

          {isTodaySuccess &&
            todayEvents.map((event) => (
              <EventCard key={`today-${event.id}`} event={event} user={user} />
            ))}

          {isTodaySuccess && todayEvents.length === 0 && (
            <Typography
              textAlign='center'
              pt={3}
              color='text.secondary'
              variant='body2'
            >
              Tidak ada kegiatan hari ini.
            </Typography>
          )}
        </>
      )}

      {activeTab === "all" && (
      <>

      {!isSuccess && (
        <ListSkeleton />
      )}

      <InfiniteScroll
        dataLength={events?.length || 0}
        next={fetchMoreEvents}
        hasMore={hasNextPage}
        loader={
          <ListSkeleton count={2} />
        }
      >
        {isSuccess &&
          events.map((event) => (
            <EventCard key={event.id} event={event} user={user} />
          ))}
      </InfiniteScroll>

      {isSuccess && events.length === 0 && (
        <Typography
          textAlign='center'
          pt={3}
          color='text.secondary'
          variant='body2'
        >
          Belum ada kegiatan.
        </Typography>
      )}
      </>
      )}

      {(user.currentPosition.type === "ADMIN" || user.currentPosition.type === "PENGAJAR") && (
        <Fab
          size='large'
          color='info'
          aria-label='create event'
          onClick={onClick}
          sx={{ position: "fixed", bottom: 96, right: 16 }}
        >
          <AddRoundedIcon fontSize='large' />
        </Fab>
      )}
    </>
  )
}

export default Event
