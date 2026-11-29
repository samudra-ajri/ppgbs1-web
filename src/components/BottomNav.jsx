import { Link, useLocation } from "react-router-dom"
import { useSelector } from "react-redux"
import { Box, ButtonBase, Paper, Typography } from "@mui/material"

import LoginIcon from "@mui/icons-material/LoginRounded"
import PersonAddIcon from "@mui/icons-material/PersonAddAlt1Outlined"
import ProfileIcon from "@mui/icons-material/PersonOutlineRounded"
import PeopleListIcon from "@mui/icons-material/PersonSearchOutlined"
import EventIcon from "@mui/icons-material/CalendarTodayOutlined"
import HomeIcon from "@mui/icons-material/HomeOutlined"
import BarIcon from "@mui/icons-material/BarChartRounded"
import ArrowBackIcon from "@mui/icons-material/ArrowBackRounded"
import BookIcon from "@mui/icons-material/BookOutlined"

// "/" hanya aktif di beranda; menu lain juga aktif di sub-halamannya
const isActivePath = (pathname, to) =>
  to === "/"
    ? pathname === "/"
    : pathname === to || pathname.startsWith(`${to}/`)

function BottomNav() {
  const { user, alreadyDecidedPosition } = useSelector((state) => state.auth)
  const { pathname } = useLocation()

  const isGenerus = user?.currentPosition?.type === "GENERUS"

  const navItems = (() => {
    if (user && alreadyDecidedPosition) {
      if (isGenerus) {
        return [
          { to: "/events", label: "Kegiatan", icon: <EventIcon /> },
          { to: "/user-completion", label: "Materi", icon: <BarIcon /> },
          { to: "/references", label: "Pustaka", icon: <BookIcon /> },
          { to: "/profile", label: "Profile", icon: <ProfileIcon /> },
        ]
      }

      return [
        {
          to: "/",
          label: "Menu",
          icon: pathname === "/" ? <HomeIcon /> : <ArrowBackIcon />,
        },
        { to: "/users", label: "Users", icon: <PeopleListIcon /> },
        { to: "/events", label: "Kegiatan", icon: <EventIcon /> },
        { to: "/profile", label: "Profile", icon: <ProfileIcon /> },
      ]
    }

    if (!user) {
      return [
        { to: "/login", label: "Masuk", icon: <LoginIcon /> },
        { to: "/register", label: "Registrasi", icon: <PersonAddIcon /> },
      ]
    }

    return [] // user exists but position not decided
  })()

  if (navItems.length === 0) return null

  return (
    <Box
      component='nav'
      aria-label='Navigasi utama'
      sx={{
        position: "fixed",
        left: 0,
        right: 0,
        // jarak dari tepi bawah, termasuk area aman (home indicator iPhone)
        bottom: "calc(16px + env(safe-area-inset-bottom))",
        px: 2,
        display: "flex",
        justifyContent: "center",
        zIndex: (theme) => theme.zIndex.appBar,
        pointerEvents: "none",
      }}
    >
      <Paper
        elevation={0}
        sx={{
          pointerEvents: "auto",
          width: "100%",
          maxWidth: 520,
          height: 64,
          px: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-around",
          borderRadius: 999,
          bgcolor: "rgba(255, 255, 255, 0.92)",
          backdropFilter: "blur(12px)",
          border: "1px solid",
          borderColor: "rgba(0, 0, 0, 0.04)",
          boxShadow: "0 8px 24px rgba(15, 23, 42, 0.12)",
        }}
      >
        {navItems.map(({ to, label, icon }) => {
          const active = isActivePath(pathname, to)
          return (
            <ButtonBase
              key={to}
              component={Link}
              to={to}
              aria-current={active ? "page" : undefined}
              sx={{
                flex: 1,
                maxWidth: 96,
                height: 52,
                borderRadius: 999,
                display: "flex",
                flexDirection: "column",
                gap: 0.25,
                color: active ? "primary.main" : "text.secondary",
                transition: "color 0.2s, background-color 0.2s",
                "&:hover": { bgcolor: "action.hover" },
                "& .MuiSvgIcon-root": { fontSize: 24 },
              }}
            >
              {icon}
              <Typography
                component='span'
                sx={{
                  fontSize: 11,
                  lineHeight: 1.2,
                  fontWeight: active ? 700 : 500,
                }}
              >
                {label}
              </Typography>
            </ButtonBase>
          )
        })}
      </Paper>
    </Box>
  )
}

export default BottomNav
