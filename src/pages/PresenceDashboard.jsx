import { useEffect, useMemo, useRef, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { useNavigate, useSearchParams } from "react-router-dom"
import {
  Alert,
  Box,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  Chip,
  Drawer,
  IconButton,
  Link,
  Skeleton,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material"
import { DatePicker, LocalizationProvider } from "@mui/x-date-pickers"
import moment from "moment"
import FilterIcon from "@mui/icons-material/FilterListRounded"
import CloseIcon from "@mui/icons-material/CloseRounded"
import {
  getCompletionHighlights,
  getCompletionTrend,
  getDashboardCompletion,
  getPresenceEvents,
  getPresenceGenerus,
  getPresenceOverview,
  reset,
} from "../features/presenceDashboard/presenceDashboardSlice"
import { getppd, getppk } from "../features/organizations/organizationSlice"
import gradeEnum from "../enums/gradeEnum"
import gradeShortEnum from "../enums/gradeShortEnum"
import SummaryCards from "../components/presenceDashboard/SummaryCards"
import TrendChart from "../components/presenceDashboard/TrendChart"
import BreakdownCard from "../components/presenceDashboard/BreakdownCard"
import GenerusCard from "../components/presenceDashboard/GenerusCard"
import EventsCard from "../components/presenceDashboard/EventsCard"
import OrganizerCards from "../components/presenceDashboard/OrganizerCards"
import GenderCard from "../components/presenceDashboard/GenderCard"
import HeatmapCard from "../components/presenceDashboard/HeatmapCard"
import RankingCard from "../components/presenceDashboard/RankingCard"
import CompletionTab, { formatTargetMonth } from "../components/presenceDashboard/CompletionTab"
import HighlightsCard, { buildCompletionHighlights, buildHighlights } from "../components/presenceDashboard/HighlightsCard"
import {
  GRADE_GROUPS,
  PERIOD_OPTIONS,
  CUSTOM_PERIOD_ID,
  DATE_FORMAT,
  MAX_CUSTOM_RANGE_YEARS,
  AdapterMomentId,
  PICKER_LOCALE_TEXT,
  cardSx,
  formatDateRange,
  formatNumber,
  groupGradeRows,
  sortGrades,
  summarizeGrades,
} from "../components/presenceDashboard/presenceDashboardHelper"

const GENERUS_PAGE = 20
const EVENTS_PAGE = 10
const COMPLETION_PAGE = 20
const ORGANIZATION_LIMIT = 10

// startDate/endDate hanya dipakai saat periodId = CUSTOM_PERIOD_ID.
const INITIAL_FILTERS = { periodId: "30d", startDate: null, endDate: null, grade: [], eventLevel: [], ppd: null, ppk: null }
// Tingkat penyelenggara kegiatan (filter berlaku untuk seluruh dashboard).
const EVENT_LEVEL_OPTIONS = [
  { id: "PPG", label: "PPG" },
  { id: "PPD", label: "PPD" },
  { id: "PPK", label: "PPK" },
]
const EVENT_LEVEL_IDS = EVENT_LEVEL_OPTIONS.map((option) => option.id)

// Tab halaman; disimpan di URL (?tab=) supaya tetap saat di-refresh / kembali dari detail kegiatan.
const TABS = [
  { id: "ringkasan", label: "Ringkasan" },
  { id: "wilayah", label: "Wilayah" },
  { id: "kegiatan", label: "Kegiatan" },
  { id: "generus", label: "Generus" },
  { id: "capaian", label: "Capaian" },
]

const capitalizeFirst = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : text)

function DashboardSkeleton() {
  return (
    <Box>
      <Card variant='outlined' sx={{ ...cardSx, mb: 1.5 }}>
        <CardContent>
          <Skeleton variant='text' width={120} />
          <Skeleton variant='text' width={140} height={56} />
          <Skeleton variant='text' width='60%' />
          <Skeleton variant='rounded' height={10} sx={{ mt: 2 }} />
        </CardContent>
      </Card>
      <Stack direction='row' spacing={1.5} sx={{ mb: 2 }}>
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} variant='rounded' height={64} sx={{ flex: 1 }} />
        ))}
      </Stack>
      <Skeleton variant='rounded' height={260} sx={{ mb: 2, borderRadius: 2 }} />
      <Skeleton variant='rounded' height={220} sx={{ borderRadius: 2 }} />
    </Box>
  )
}

function PresenceDashboard() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)
  const {
    overview,
    isLoadingOverview,
    overviewError,
    generus,
    isLoadingGenerus,
    generusError,
    events,
    isLoadingEvents,
    eventsError,
    completion,
    isLoadingCompletion,
    completionError,
    completionHighlights,
    completionTrend,
    isLoadingCompletionTrend,
    completionTrendError,
  } = useSelector((state) => state.presenceDashboard)

  const { ppd: ppdList, ppk: ppkList } = useSelector((state) => state.organizations)

  const position = user?.currentPosition
  const level = Number(position?.organizationLevel ?? 0)
  const isAdmin = position?.type === "ADMIN"

  // Filter yang sedang diterapkan. drill-down wilayah: PPG -> PPD -> PPK (pakai nama,
  // sesuai field di index kehadiran). Cakupan maksimal tetap dikunci server.
  const [filters, setFilters] = useState(INITIAL_FILTERS)
  const { periodId, startDate, endDate, grade, eventLevel, ppd, ppk } = filters
  const eventLevelParam = eventLevel.join(",")
  // Kelas bisa lebih dari satu, dikirim dipisah koma (grade=CR1,CR2).
  const gradeParam = grade.join(",")
  // Draft di drawer, baru diterapkan saat drawer ditutup ("Lihat"), sama seperti halaman lain.
  const [stateDrawer, setStateDrawer] = useState(false)
  const [drawerFilters, setDrawerFilters] = useState(INITIAL_FILTERS)
  const [generusSort, setGenerusSort] = useState("asc")
  const [eventsSort, setEventsSort] = useState("latest")
  // Penyelenggara terpilih di kartu "Kegiatan per Penyelenggara": hanya menyaring daftar kegiatan.
  const [eventsOrganizer, setEventsOrganizer] = useState(null)
  const eventsListRef = useRef(null)
  const [completionSort, setCompletionSort] = useState("asc")
  // Bulan target capaian; default bulan berjalan (dihitung saat halaman dibuka).
  const [currentMonth] = useState(() => ({ month: moment().month() + 1, year: moment().year() }))
  const [completionTarget, setCompletionTarget] = useState(currentMonth)

  const canPickPpd = level === 0
  const canPickPpk = level <= 1

  // Tab Wilayah hanya ada selama cakupannya belum satu kelompok (sama dengan aturan server).
  const hasWilayah = level <= 1 && !filters.ppk
  const visibleTabs = TABS.filter((tab) => tab.id !== "wilayah" || hasWilayah)
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedTab = searchParams.get("tab")
  const activeTab = visibleTabs.some((tab) => tab.id === requestedTab) ? requestedTab : "ringkasan"
  const onChangeTab = (_, value) => {
    const next = new URLSearchParams(searchParams)
    if (value === "ringkasan") next.delete("tab")
    else next.set("tab", value)
    setSearchParams(next, { replace: true })
  }
  // PPK dipilih di bawah PPD: untuk admin PPD induknya organisasi sendiri.
  const ppkParentId =
    level === 1 ? position?.organizationId : ppdList?.data?.find((item) => item.name === drawerFilters.ppd)?.id

  const params = useMemo(() => {
    const range =
      periodId === CUSTOM_PERIOD_ID
        ? { startDate, endDate }
        : (PERIOD_OPTIONS.find((option) => option.id === periodId) ?? PERIOD_OPTIONS.find((option) => option.id === INITIAL_FILTERS.periodId)).range()
    return { ...range, ppd, ppk, grade: gradeParam, eventLevel: eventLevelParam }
  }, [periodId, startDate, endDate, ppd, ppk, gradeParam, eventLevelParam])

  // Daftar desa/kelompok yang sudah dibuka ("Lihat semua") kembali ringkas saat filter berubah.
  const paramsKey = JSON.stringify(params)
  // Daftar generus kembali ke halaman pertama setiap filter/urutan berubah. Halaman disimpan
  // bersama kuncinya supaya tidak perlu efek reset (yang memicu request ganda).
  const generusKey = JSON.stringify({ params, generusSort })
  const [generusPaging, setGenerusPaging] = useState({ key: generusKey, page: 1 })
  const generusPage = generusPaging.key === generusKey ? generusPaging.page : 1
  // Penyelenggara yang tingkatnya tidak lagi dipilih di filter penyelenggara diabaikan.
  const activeOrganizer =
    eventsOrganizer && (!eventLevel.length || eventLevel.some((level) => eventsOrganizer.startsWith(`${level} `))) ? eventsOrganizer : null
  const eventsKey = JSON.stringify({ params, eventsSort, activeOrganizer })
  const [eventsPaging, setEventsPaging] = useState({ key: eventsKey, page: 1 })
  const eventsPage = eventsPaging.key === eventsKey ? eventsPaging.page : 1
  // Capaian hanya memakai filter wilayah & kelas (target bulan berjalan, bukan periode).
  const completionParams = useMemo(
    () => ({ ppd, ppk, grade: gradeParam, month: completionTarget.month, year: completionTarget.year }),
    [ppd, ppk, gradeParam, completionTarget],
  )
  const completionKey = JSON.stringify({ completionParams, completionSort })
  const [completionPaging, setCompletionPaging] = useState({ key: completionKey, page: 1 })
  const completionPage = completionPaging.key === completionKey ? completionPaging.page : 1

  useEffect(() => {
    if (!user) {
      navigate("/login")
      return
    }
    if (!isAdmin) navigate("/")
  }, [user, isAdmin, navigate])

  useEffect(() => () => dispatch(reset()), [dispatch])

  useEffect(() => {
    if (isAdmin && canPickPpd && !ppdList) dispatch(getppd())
  }, [dispatch, isAdmin, canPickPpd, ppdList])

  useEffect(() => {
    if (stateDrawer && canPickPpk && ppkParentId) dispatch(getppk(ppkParentId))
  }, [dispatch, stateDrawer, canPickPpk, ppkParentId])

  useEffect(() => {
    if (!isAdmin) return
    dispatch(getPresenceOverview(params))
  }, [dispatch, isAdmin, params])

  // Daftar generus & kegiatan baru diambil saat tabnya dibuka. Permintaan yang sama tidak diulang
  // saat pindah tab (halaman >1 akan tertambah dobel). Permintaan yang gagal diulang saat tabnya
  // dibuka lagi; error dibaca lewat ref supaya kegagalan tidak memicu ulang terus-menerus.
  const generusRequestRef = useRef("")
  const generusErrorRef = useRef("")
  generusErrorRef.current = generusError
  useEffect(() => {
    if (!isAdmin || activeTab !== "generus") return
    const requestKey = `${generusKey}|${generusPage}`
    if (generusRequestRef.current === requestKey && !generusErrorRef.current) return
    generusRequestRef.current = requestKey
    dispatch(getPresenceGenerus({ ...params, sort: generusSort, page: generusPage, size: GENERUS_PAGE }))
  }, [dispatch, isAdmin, activeTab, params, generusKey, generusSort, generusPage])

  const eventsRequestRef = useRef("")
  const eventsErrorRef = useRef("")
  eventsErrorRef.current = eventsError
  useEffect(() => {
    if (!isAdmin || activeTab !== "kegiatan") return
    const requestKey = `${eventsKey}|${eventsPage}`
    if (eventsRequestRef.current === requestKey && !eventsErrorRef.current) return
    eventsRequestRef.current = requestKey
    dispatch(getPresenceEvents({ ...params, organizer: activeOrganizer, sort: eventsSort, page: eventsPage, size: EVENTS_PAGE }))
  }, [dispatch, isAdmin, activeTab, params, eventsKey, eventsSort, eventsPage, activeOrganizer])

  const completionRequestRef = useRef("")
  const completionErrorRef = useRef("")
  completionErrorRef.current = completionError
  useEffect(() => {
    if (!isAdmin || activeTab !== "capaian") return
    const requestKey = `${completionKey}|${completionPage}`
    if (completionRequestRef.current === requestKey && !completionErrorRef.current) return
    completionRequestRef.current = requestKey
    dispatch(getDashboardCompletion({ ...completionParams, sort: completionSort, page: completionPage, size: COMPLETION_PAGE }))
  }, [dispatch, isAdmin, activeTab, completionParams, completionKey, completionSort, completionPage])

  // Tren capaian: tidak bergantung bulan terpilih, hanya wilayah & kelas.
  const trendParamsKey = JSON.stringify({ ppd, ppk, grade: gradeParam })
  const trendRequestRef = useRef("")
  const trendErrorRef = useRef("")
  trendErrorRef.current = completionTrendError
  useEffect(() => {
    if (!isAdmin || activeTab !== "capaian") return
    if (trendRequestRef.current === trendParamsKey && !trendErrorRef.current) return
    trendRequestRef.current = trendParamsKey
    dispatch(getCompletionTrend(JSON.parse(trendParamsKey)))
  }, [dispatch, isAdmin, activeTab, trendParamsKey])

  // Sorotan capaian: selalu bulan berjalan, ikut filter wilayah & kelas. Diambil saat Ringkasan dibuka.
  const highlightParamsKey = JSON.stringify({ ppd, ppk, grade: gradeParam, ...currentMonth })
  const highlightRequestRef = useRef("")
  useEffect(() => {
    if (!isAdmin || activeTab !== "ringkasan" || highlightRequestRef.current === highlightParamsKey) return
    highlightRequestRef.current = highlightParamsKey
    dispatch(getCompletionHighlights({ ...JSON.parse(highlightParamsKey), page: 1, size: 1 }))
  }, [dispatch, isAdmin, activeTab, highlightParamsKey])

  if (!user || !isAdmin) return null

  const updateFilters = (patch) => setFilters((prev) => ({ ...prev, ...patch }))

  const rootLabel = position?.organizationName ?? "Semua"
  const crumbs = [{ label: rootLabel, onClick: ppd || ppk ? () => updateFilters({ ppd: null, ppk: null }) : null }]
  if (ppd) crumbs.push({ label: ppd, onClick: ppk ? () => updateFilters({ ppk: null }) : null })
  if (ppk) crumbs.push({ label: ppk, onClick: null })

  // Ketuk desa/kelompok = drill-down. Kelompok selalu membawa desanya supaya nama kelompok
  // yang sama di desa lain tidak ikut terhitung.
  const onPpdClick = (row) => updateFilters({ ppd: row.name, ppk: null })
  const onPpkClick = (row) => updateFilters({ ppd: level === 0 ? row.ppd : ppd, ppk: row.name })
  const organizationMeta = (row) =>
    `${formatNumber(row.generus)} generus · ${formatNumber(row.events)} kegiatan`
  // Daftar kelompok lintas desa: tampilkan nama desanya juga.
  const showPpdOnPpk = Boolean(overview?.byPpd)

  const toggleDrawer = (open) => () => {
    if (open) setDrawerFilters(filters)
    else setFilters(drawerFilters)
    setStateDrawer(open)
  }

  // Chip opsional bisa di-unselect dengan diketuk lagi; ganti PPD mengosongkan PPK.
  // Kelas multiple: diurutkan sesuai urutan kelas supaya parameter request stabil.
  const handleFilterObject = (key, value) => () => {
    setDrawerFilters((prev) => {
      if (key === "grade") {
        const grades = prev.grade.includes(value) ? prev.grade.filter((item) => item !== value) : [...prev.grade, value]
        return { ...prev, grade: sortGrades(grades) }
      }
      if (key === "eventLevel") {
        const levels = prev.eventLevel.includes(value) ? prev.eventLevel.filter((item) => item !== value) : [...prev.eventLevel, value]
        return { ...prev, eventLevel: levels.sort((a, b) => EVENT_LEVEL_IDS.indexOf(a) - EVENT_LEVEL_IDS.indexOf(b)) }
      }
      const next = { ...prev, [key]: value === prev[key] ? INITIAL_FILTERS[key] : value }
      if (key === "ppd") next.ppk = null
      return next
    })
  }

  // Pilih tanggal: mulai dari rentang yang sedang tampil, lalu bisa diubah.
  const selectCustomPeriod = () => {
    setDrawerFilters((prev) =>
      prev.periodId === CUSTOM_PERIOD_ID
        ? prev
        : { ...prev, periodId: CUSTOM_PERIOD_ID, startDate: params.startDate, endDate: params.endDate },
    )
  }

  // Tanggal mulai tidak boleh melewati tanggal akhir (dan sebaliknya): yang lain ikut digeser.
  const handleCustomDate = (key) => (value) => {
    if (!value || !moment(value).isValid()) return
    const date = moment(value).format(DATE_FORMAT)
    setDrawerFilters((prev) => {
      const next = { ...prev, [key]: date }
      if (next.startDate > next.endDate) {
        if (key === "startDate") next.endDate = date
        else next.startDate = date
      }
      // Rentang maksimal 3 tahun (batas server): geser tanggal mulai kalau tanggal akhir dimajukan.
      const earliestStart = moment(next.endDate, DATE_FORMAT).subtract(MAX_CUSTOM_RANGE_YEARS, "years").add(1, "day").format(DATE_FORMAT)
      if (next.startDate < earliestStart) next.startDate = earliestStart
      return next
    })
  }

  // Chip jenjang: kalau semua kelasnya sudah terpilih, lepas semua; selain itu pilih semua.
  const handleGradeGroup = (group) => () => {
    setDrawerFilters((prev) => {
      const isFull = group.grades.every((item) => prev.grade.includes(item))
      const rest = prev.grade.filter((item) => !group.grades.includes(item))
      return { ...prev, grade: isFull ? rest : sortGrades([...rest, ...group.grades]) }
    })
  }

  const filterGroup = (title, items) => (
    <Box pb={3}>
      <Typography variant='body2' color='text.secondary' fontWeight={600} sx={{ mb: 1 }}>
        {title}
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {items.map((item) => (
          <Chip
            key={item.key}
            label={item.label}
            color='info'
            variant={item.selected ? "filled" : "outlined"}
            onClick={item.onClick}
          />
        ))}
      </Box>
    </Box>
  )

  const filterList = () => (
    <Box sx={{ width: { xs: "100vw", sm: 400 }, display: "flex", flexDirection: "column", height: "100%" }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", p: 2, borderBottom: "1px solid #eee" }}>
        <Typography variant='h6' fontWeight='bold'>
          Filters
        </Typography>
        <IconButton aria-label='close' onClick={toggleDrawer(false)}>
          <CloseIcon />
        </IconButton>
      </Box>

      <Box sx={{ flexGrow: 1, overflowY: "auto", p: 2 }}>
        {filterGroup(
          "Periode",
          PERIOD_OPTIONS.map((option) => ({
            key: option.id,
            label: option.label,
            selected: drawerFilters.periodId === option.id,
            onClick: () => setDrawerFilters((prev) => ({ ...prev, periodId: option.id })),
          })).concat({
            key: CUSTOM_PERIOD_ID,
            label: "Pilih tanggal",
            selected: drawerFilters.periodId === CUSTOM_PERIOD_ID,
            onClick: selectCustomPeriod,
          }),
        )}

        {drawerFilters.periodId === CUSTOM_PERIOD_ID && (
          <LocalizationProvider dateAdapter={AdapterMomentId} localeText={PICKER_LOCALE_TEXT}>
            <Stack direction='row' spacing={1.5} sx={{ mt: -1.5, pb: 3 }}>
              <DatePicker
                label='Dari'
                value={moment(drawerFilters.startDate, DATE_FORMAT)}
                onChange={handleCustomDate("startDate")}
                inputFormat='DD/MM/YYYY'
                minDate={moment(drawerFilters.endDate, DATE_FORMAT).subtract(MAX_CUSTOM_RANGE_YEARS, "years").add(1, "day")}
                maxDate={moment()}
                renderInput={(inputProps) => <TextField {...inputProps} size='small' fullWidth />}
              />
              <DatePicker
                label='Sampai'
                value={moment(drawerFilters.endDate, DATE_FORMAT)}
                onChange={handleCustomDate("endDate")}
                inputFormat='DD/MM/YYYY'
                maxDate={moment()}
                renderInput={(inputProps) => <TextField {...inputProps} size='small' fullWidth />}
              />
            </Stack>
          </LocalizationProvider>
        )}

        {filterGroup(
          "Penyelenggara Kegiatan",
          EVENT_LEVEL_OPTIONS.map((option) => ({
            key: option.id,
            label: option.label,
            selected: drawerFilters.eventLevel.includes(option.id),
            onClick: handleFilterObject("eventLevel", option.id),
          })),
        )}

        {filterGroup(
          "Jenjang",
          GRADE_GROUPS.map((group) => ({
            key: group.id,
            label: group.label,
            selected: group.grades.every((item) => drawerFilters.grade.includes(item)),
            onClick: handleGradeGroup(group),
          })),
        )}

        {filterGroup(
          "Kelas",
          Object.keys(gradeEnum).map((key) => ({
            key,
            label: gradeEnum[key],
            selected: drawerFilters.grade.includes(gradeShortEnum[key]),
            onClick: handleFilterObject("grade", gradeShortEnum[key]),
          })),
        )}

        {canPickPpd &&
          ppdList?.data?.length > 0 &&
          filterGroup(
            "PPD",
            ppdList.data.map((item) => ({
              key: item.id,
              label: item.name,
              selected: drawerFilters.ppd === item.name,
              onClick: handleFilterObject("ppd", item.name),
            })),
          )}

        {canPickPpk &&
          ppkParentId &&
          ppkList?.data?.length > 0 &&
          filterGroup(
            "PPK",
            ppkList.data.map((item) => ({
              key: item.id,
              label: item.name,
              selected: drawerFilters.ppk === item.name,
              onClick: handleFilterObject("ppk", item.name),
            })),
          )}
      </Box>

      <Box sx={{ p: 2, borderTop: "1px solid #eee", bgcolor: "background.paper" }}>
        <Button variant='contained' color='info' fullWidth onClick={toggleDrawer(false)}>
          Lihat
        </Button>
      </Box>
    </Box>
  )

  const gradeGroupRows = overview
    ? groupGradeRows(overview.byGrade, overview.generusByGradeGroup, overview.previousRateByGradeGroup, overview.eventsByGradeGroup)
    : []
  const highlights = overview
    ? buildHighlights({
        summary: overview.summary,
        trend: overview.trend,
        interval: overview.period.interval,
        gradeGroupRows,
        byPpd: overview.byPpd,
        byPpk: overview.byPpk,
        organizersWithoutEvents: overview.organizersWithoutEvents,
        scopeLevel: overview.scope?.level,
      })
    : null
  const isFirstLoad = isLoadingOverview && !overview
  const isEmpty = overview && overview.summary.total === 0
  const isOverviewTab = activeTab === "ringkasan" || activeTab === "wilayah"
  const isCompletionTab = activeTab === "capaian"

  return (
    <Box sx={{ pb: 10 }}>
      <Box>
        <Typography variant='h6' fontWeight='bold'>
          Dashboard
        </Typography>
        <Typography variant='body2' color='text.secondary'>
          <Box component='span' sx={{ whiteSpace: "nowrap" }}>
            {isCompletionTab ? `Target ${formatTargetMonth(completionTarget)}` : formatDateRange(params.startDate, params.endDate)}
          </Box>
          {(isCompletionTab ? completion : overview)?.generatedAt && (
            <Box component='span' sx={{ whiteSpace: "nowrap" }}>
              {` · diperbarui ${new Date((isCompletionTab ? completion : overview).generatedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`}
            </Box>
          )}
        </Typography>
      </Box>

      <Box pt={1} pb={0.5}>
        <Button variant='text' startIcon={<FilterIcon />} onClick={toggleDrawer(true)} size='small' color='info'>
          FILTERS
        </Button>
      </Box>
      {(grade.length > 0 || eventLevel.length > 0) && (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, pb: 1 }}>
          {eventLevel.map((item) => (
            <Chip
              key={`event-${item}`}
              label={`Kegiatan ${item}`}
              size='small'
              color='info'
              variant='outlined'
              onDelete={() => updateFilters({ eventLevel: eventLevel.filter((value) => value !== item) })}
            />
          ))}
          {summarizeGrades(grade).map((item) => (
            <Chip
              key={item.key}
              label={item.label}
              size='small'
              color='info'
              variant='outlined'
              onDelete={() => updateFilters({ grade: grade.filter((value) => !item.grades.includes(value)) })}
            />
          ))}
        </Box>
      )}

      <Breadcrumbs aria-label='Wilayah' sx={{ mb: 2, "& .MuiBreadcrumbs-separator": { mx: 0.5 } }}>
        {crumbs.map((crumb) =>
          crumb.onClick ? (
            <Link key={crumb.label} component='button' variant='body2' underline='hover' onClick={crumb.onClick} sx={{ textAlign: "left" }}>
              {crumb.label}
            </Link>
          ) : (
            <Typography key={crumb.label} variant='body2' color='text.primary' fontWeight={600}>
              {crumb.label}
            </Typography>
          ),
        )}
      </Breadcrumbs>

      <Tabs
        value={activeTab}
        onChange={onChangeTab}
        variant='fullWidth'
        textColor='inherit'
        TabIndicatorProps={{ sx: { bgcolor: "info.main", height: 3, borderRadius: 3 } }}
        sx={{
          mb: 2,
          minHeight: 40,
          borderBottom: 1,
          borderColor: "divider",
          "& .MuiTab-root": { minHeight: 40, minWidth: 0, px: 0.5, textTransform: "none", fontSize: 14, color: "text.secondary" },
          "& .Mui-selected": { color: "info.main", fontWeight: 600 },
        }}
      >
        {visibleTabs.map((tab) => (
          <Tab key={tab.id} value={tab.id} label={tab.label} />
        ))}
      </Tabs>

      {/* Ringkasan & Wilayah memakai data overview; Kegiatan & Generus punya request sendiri. */}
      {isOverviewTab && overviewError && (
        <Alert
          severity='warning'
          sx={{ mb: 2 }}
          action={
            <Button color='inherit' size='small' sx={{ whiteSpace: "nowrap" }} onClick={() => dispatch(getPresenceOverview(params))}>
              Coba lagi
            </Button>
          }
        >
          {capitalizeFirst(overviewError)}
        </Alert>
      )}

      {isOverviewTab && isFirstLoad && <DashboardSkeleton />}

      {isEmpty && !isCompletionTab && (
        <Card variant='outlined' sx={{ ...cardSx, mb: 2 }}>
          <CardContent>
            <Typography variant='body1' fontWeight='bold'>
              Belum ada data kehadiran
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              Tidak ada data kehadiran untuk filter dan periode ini. Coba pilih periode yang lebih panjang.
            </Typography>
          </CardContent>
        </Card>
      )}

      {!isEmpty && activeTab === "ringkasan" && overview && !overviewError && (
        <Box sx={{ opacity: isLoadingOverview ? 0.5 : 1, transition: "opacity 0.2s" }}>
          <SummaryCards summary={overview.summary} previous={overview.previous} />
          <HighlightsCard
            highlights={highlights}
            completionHighlights={buildCompletionHighlights(completionHighlights)}
            onOpenWilayah={hasWilayah ? () => onChangeTab(null, "wilayah") : null}
            onOpenKegiatan={() => onChangeTab(null, "kegiatan")}
            onOpenCapaian={() => {
              // sorotan capaian selalu bulan berjalan, jadi tab Capaian dibuka di bulan yang sama
              setCompletionTarget(currentMonth)
              onChangeTab(null, "capaian")
            }}
          />
          {/* Rentang satu hari hanya punya satu titik: grafik tren tidak bermakna. */}
          {overview.trend.length > 1 && (
            <TrendChart
              trend={overview.trend}
              interval={overview.period.interval}
              periodRates={{
                all: overview.summary.attendanceRate,
                ...Object.fromEntries(gradeGroupRows.map((row) => [row.id, row.attendanceRate])),
              }}
            />
          )}
          <BreakdownCard
            key={`grade-${paramsKey}`}
            title='Kehadiran per Jenjang'
            subtitle='Ketuk jenjang untuk melihat rincian per kelas.'
            rows={gradeGroupRows}
            getLabel={(row) => row.label}
            getKey={(row) => row.id}
            getChildren={(row) => row.children}
            getChildLabel={(row) => row.grade}
          />
          <GenderCard rows={overview.byGender} />
        </Box>
      )}

      {!isEmpty && activeTab === "wilayah" && overview && !overviewError && (
        <Box sx={{ opacity: isLoadingOverview ? 0.5 : 1, transition: "opacity 0.2s" }}>
          {overview.byPpd && (
            <RankingCard
              key={`ppd-${paramsKey}`}
              title='Kehadiran per Desa'
              rows={overview.byPpd}
              average={overview.summary.attendanceRate}
              getLabel={(row) => row.name}
              getMeta={organizationMeta}
              onRowClick={onPpdClick}
              limit={ORGANIZATION_LIMIT}
            />
          )}
          {overview.byPpk?.length > 0 && (
            <HeatmapCard
              key={`heatmap-${paramsKey}`}
              rows={overview.byPpk}
              interval={overview.period.heatmapInterval}
              showPpd={showPpdOnPpk}
              onRowClick={onPpkClick}
            />
          )}
          {overview.byPpk && (
            <BreakdownCard
              key={`ppk-${paramsKey}`}
              title='Kehadiran per Kelompok'
              subtitle='Diurutkan dari persentase terendah. Ketuk untuk melihat detail.'
              rows={overview.byPpk}
              getLabel={(row) => row.name}
              getKey={(row) => `${row.ppd}/${row.name}`}
              getMeta={(row) => (showPpdOnPpk ? `${row.ppd} · ${organizationMeta(row)}` : organizationMeta(row))}
              onRowClick={onPpkClick}
              limit={ORGANIZATION_LIMIT}
            />
          )}
        </Box>
      )}

      {!isEmpty && activeTab === "kegiatan" && (
        <OrganizerCards
          data={events}
          isLoading={isLoadingEvents}
          // nama desa di kotak PPK hanya kalau cakupannya lebih dari satu desa
          showPpd={events?.scope?.level === "PPG" && !events.scope.ppd && !events.scope.ppk}
          selected={activeOrganizer}
          onSelect={(name) => {
            const isSame = name === activeOrganizer
            setEventsOrganizer(isSame ? null : name)
            if (!isSame) eventsListRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
          }}
        />
      )}

      {!isEmpty && activeTab === "kegiatan" && (
        <Box ref={eventsListRef} sx={{ scrollMarginTop: 72 }}>
          <EventsCard
            data={events}
            isLoading={isLoadingEvents}
            error={eventsError}
            sort={eventsSort}
            onChangeSort={setEventsSort}
            onShowMore={() => setEventsPaging({ key: eventsKey, page: (events?.page ?? eventsPage) + 1 })}
            selectedLevels={eventLevel}
            onSelectLevel={(level) =>
              updateFilters({ eventLevel: eventLevel.length === 1 && eventLevel[0] === level ? [] : [level] })
            }
            organizer={activeOrganizer}
            onClearOrganizer={() => setEventsOrganizer(null)}
          />
        </Box>
      )}

      {!isEmpty && activeTab === "generus" && (
        <GenerusCard
          data={generus}
          isLoading={isLoadingGenerus}
          error={generusError}
          sort={generusSort}
          onChangeSort={setGenerusSort}
          showPpd={showPpdOnPpk}
          onShowMore={() => setGenerusPaging({ key: generusKey, page: (generus?.page ?? generusPage) + 1 })}
        />
      )}

      {isCompletionTab && (
        <CompletionTab
          data={completion}
          isLoading={isLoadingCompletion}
          error={completionError}
          onRetry={() =>
            dispatch(getDashboardCompletion({ ...completionParams, sort: completionSort, page: completionPage, size: COMPLETION_PAGE }))
          }
          sort={completionSort}
          onChangeSort={setCompletionSort}
          onShowMore={() => setCompletionPaging({ key: completionKey, page: (completion?.generus?.page ?? completionPage) + 1 })}
          onPpdClick={onPpdClick}
          onPpkClick={onPpkClick}
          showPpd={Boolean(completion?.byPpd)}
          target={completionTarget}
          currentMonth={currentMonth}
          onChangeTarget={setCompletionTarget}
          trend={completionTrend}
          isLoadingTrend={isLoadingCompletionTrend}
          trendError={completionTrendError}
          onRetryTrend={() => dispatch(getCompletionTrend(JSON.parse(trendParamsKey)))}
        />
      )}

      <Drawer anchor='left' open={stateDrawer} onClose={toggleDrawer(false)}>
        {filterList()}
      </Drawer>
    </Box>
  )
}

export default PresenceDashboard
