import { Box, Skeleton, Typography } from "@mui/material"
import { useEffect } from "react"
import { useDispatch, useSelector } from "react-redux"
import { useLocation, useNavigate } from "react-router-dom"
import BackHeader from "../components/BackHeader"
import PresenceList from "../components/PresenceList"
import { DetailCardSkeleton, ListSkeleton } from "../components/LoadingSkeleton"
import { getEvent, reset } from "../features/event/eventSlice"

function EventPresence() {
  const location = useLocation()
  const eventId = location.pathname.split("/")[3]

  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)
  const { event, isSuccess } = useSelector((state) => state.events)

  useEffect(() => {
    if (!user) navigate("/login")
    dispatch(getEvent(eventId))
    return () => {
      dispatch(reset())
    }
  }, [user, eventId, navigate, dispatch])

  return (
    <>
      <BackHeader title='Kehadiran' />
      <Typography variant='h6' align='center' sx={{ mb: 3 }}>
        Daftar Hadir
      </Typography>

      {isSuccess ? (
        <PresenceList event={event.data} user={user} />
      ) : (
        <>
          <DetailCardSkeleton stats={3} />
          <Box sx={{ pt: 5, pb: 2, display: "flex", gap: 2 }}>
            <Skeleton variant='rounded' height={40} sx={{ flex: 2 }} />
            <Skeleton variant='rounded' height={40} sx={{ flex: 1 }} />
          </Box>
          <Skeleton variant='text' width={80} sx={{ mb: 1 }} />
          <ListSkeleton />
        </>
      )}
    </>
  )
}

export default EventPresence
