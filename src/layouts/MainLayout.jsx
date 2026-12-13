import { Routes, Route, useNavigate } from "react-router-dom"
import "react-toastify/dist/ReactToastify.css"
import BottomNav from "../components/BottomNav"
import Header from "../components/Header"
import CompletionDashboard from "../pages/CompletionDashboard"
import Dashboard from "../pages/Dashboard"
import Generus from "../pages/Generus"
import Login from "../pages/Login"
import Register from "../pages/Register"
import Event from "../pages/Event"
import FortgotPassword from "../pages/FortgotPassword"
import Menu from "../pages/Menu"
import ResetPasswordList from "../pages/ResetPasswordList"
import DecidePosition from "../pages/DecidePosition"
import UserCompletion from "../pages/UserCompletion"
import GroupCompletion from "../pages/GroupCompletion"
import Profile from "../pages/Profile"
import Footer from "../components/Footer"
import { useSelector, useDispatch } from "react-redux"
import { Suspense, lazy, useEffect } from "react"
import { logout } from "../features/auth/authSlice"
import References from "../pages/References"
import Kibana from "../components/Kibana"
import { Container } from "@mui/material"
import MaterialTarget from "../pages/MaterialTarget"
import { ListSkeleton } from "../components/LoadingSkeleton"

// Dashboard kehadiran (beserta chart.js) dimuat terpisah hanya saat dibuka,
// supaya tidak ikut diunduh oleh pengguna yang tidak memakainya (~80 KB gzip).
const PresenceDashboard = lazy(() => import("../pages/PresenceDashboard"))

function MainLayout() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.auth)

  useEffect(() => {
    const now = Math.floor(Date.now() / 1000)
    const isChangeTempPassword =
      user?.needUpdatePassword && user?.resetPasswordToken

    if (user?.exp && now >= user.exp) {
      dispatch(logout())
      navigate("/login")
    }
    if (isChangeTempPassword) navigate("/c/update-password")
  }, [user, navigate, dispatch])

  return (
    <>
      <Header />
      <Container maxWidth='sm' sx={{ pt: 11 }}>
        <Routes>
          <Route path='/dashboard' element={<Dashboard />} />
          <Route path='/users' element={<Generus />} />
          <Route path='/completion' element={<CompletionDashboard />} />
          <Route path='/profile' element={<Profile />} />
          <Route path='/user-completion' element={<UserCompletion />} />
          <Route path='/group-completion' element={<GroupCompletion />} />
          <Route path='/material-target' element={<MaterialTarget />} />
          <Route path='/login' element={<Login />} />
          <Route path='/forgot-password' element={<FortgotPassword />} />
          <Route path='/register' element={<Register />} />
          <Route path='/events' element={<Event />} />
          <Route path='/dashboard' element={<Dashboard />} />
          <Route path='/reset-passwords' element={<ResetPasswordList />} />
          <Route path='/decide-position' element={<DecidePosition />} />
          <Route path='/references' element={<References />} />
          <Route
            path='/presence-dashboard'
            element={
              <Suspense fallback={<ListSkeleton count={4} />}>
                <PresenceDashboard />
              </Suspense>
            }
          />
          <Route path='/' element={<Menu />} />
        </Routes>
      </Container>

      <Routes>
        <Route path='/activities-logs' element={<Kibana />} />
      </Routes>

      <Footer />
      <BottomNav />
    </>
  )
}

export default MainLayout
