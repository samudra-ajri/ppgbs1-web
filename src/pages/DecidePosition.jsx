import { Typography } from "@mui/material"
import { useEffect } from "react"
import { useDispatch, useSelector } from "react-redux"
import { useNavigate } from "react-router-dom"
import DecidePositionCard from "../components/DecidePositionCard"
import { decidePosition, reset } from "../features/auth/authSlice"

// Halaman pertama setelah login, menurut jenis posisi.
const homePathFor = (positionType) => {
  if (positionType === "ADMIN") return "/dashboard"
  if (positionType === "GENERUS") return "/events"
  return "/"
}

function DecidePosition() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user, alreadyDecidedPosition } = useSelector((state) => state.auth)

  // Akun dengan satu posisi langsung diarahkan tanpa menunggu currentPosition terisi.
  const targetPosition = user?.positions?.length === 1 ? user.positions[0] : user?.currentPosition
  const navigationPath = homePathFor(targetPosition?.type)

  useEffect(() => {
    if (!user || !user?.name) navigate("/login")

    if (user?.positions?.length === 1) {
      dispatch(decidePosition(user.positions[0].positionId))
      navigate(navigationPath)
    }
    if (alreadyDecidedPosition) navigate(navigationPath)
    dispatch(reset())
  }, [user, alreadyDecidedPosition, navigate, dispatch, navigationPath])

  // If user has only 1 position or has already decided, show a loading state instead of flickering the positions
  if (user?.positions?.length === 1 || alreadyDecidedPosition) {
    return null
  }

  return (
    <>
      <Typography variant='h5' align='center' sx={{ pb: 4 }}>
        Pilih Akun
      </Typography>
      {user?.positions?.map((position) => (
        <DecidePositionCard position={position} key={position.positionId} />
      ))}
    </>
  )
}

export default DecidePosition
