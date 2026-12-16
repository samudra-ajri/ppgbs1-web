import { Alert, alpha, Box, Button, ButtonBase, Card, CardContent, Chip, Divider, Grid, Skeleton, Stack, Typography } from "@mui/material"
import ChevronIcon from "@mui/icons-material/ChevronRightRounded"
import { Link } from "react-router-dom"
import StatusBar from "./StatusBar"
import { cardSx, formatDateTime, formatNumber, formatRate, rateColor } from "./presenceDashboardHelper"

export const EVENT_SORT_OPTIONS = [
  { id: "latest", label: "Terbaru" },
  { id: "asc", label: "Terendah" },
  { id: "desc", label: "Tertinggi" },
]

function EventRow({ row }) {
  const color = rateColor(row.attendanceRate)
  const meta = [formatDateTime(row.startDate), row.organizationName].filter(Boolean).join(" · ")
  return (
    <ButtonBase
      component={Link}
      to={`/c/event-details/${row.eventId}`}
      sx={{ width: "100%", borderRadius: 1, display: "block", textAlign: "left" }}
      aria-label={`Lihat kegiatan ${row.name ?? row.eventId}`}
    >
      <Box sx={{ py: 1.25 }}>
        <Stack direction='row' alignItems='flex-start' spacing={1} sx={{ mb: 0.75 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant='body2' fontWeight={600} noWrap>
              {row.name ?? `Kegiatan ${row.eventId}`}
            </Typography>
            <Typography variant='caption' color='text.secondary' sx={{ display: "block" }} noWrap>
              {meta || "-"}
            </Typography>
          </Box>
          <Typography
            variant='body2'
            fontWeight='bold'
            sx={{ flexShrink: 0, color: color === "inherit" ? "text.secondary" : `${color}.main`, fontVariantNumeric: "tabular-nums" }}
          >
            {formatRate(row.attendanceRate)}
          </Typography>
          <ChevronIcon fontSize='small' sx={{ color: "text.disabled", mr: -0.5, flexShrink: 0 }} />
        </Stack>
        <StatusBar hadir={row.hadir} izin={row.izin} alpa={row.alpa} height={6} />
        <Typography variant='caption' color='text.secondary' sx={{ display: "block", mt: 0.5 }}>
          {`${formatNumber(row.hadir)} hadir · ${formatNumber(row.izin)} izin · ${formatNumber(row.alpa)} alpa dari ${formatNumber(row.total)} generus`}
        </Typography>
      </Box>
    </ButtonBase>
  )
}

const LEVEL_LABELS = { PPG: "PPG", PPD: "PPD", PPK: "PPK", other: "Lainnya" }

// Rekap kegiatan per tingkat penyelenggara untuk seluruh periode (tidak ikut "lebih banyak").
// Ketuk kotak = filter penyelenggara itu; ketuk lagi kotak yang sedang terpilih = hapus filternya.
// "Lainnya" tidak bisa difilter (tidak ada tingkatnya), jadi tidak bisa diketuk.
function LevelSummary({ rows, selected = [], onSelect }) {
  return (
    <Grid container spacing={1} sx={{ mt: 1 }}>
      {rows.map((row) => {
        const label = LEVEL_LABELS[row.level] ?? row.level
        const color = rateColor(row.attendanceRate)
        const isSelected = selected.length === 1 && selected[0] === row.level
        const canSelect = Boolean(onSelect) && row.level !== "other"
        return (
          <Grid item xs={12 / Math.min(rows.length, 3)} key={row.level}>
            <ButtonBase
              disabled={!canSelect}
              onClick={canSelect ? () => onSelect(row.level) : undefined}
              aria-pressed={canSelect ? isSelected : undefined}
              aria-label={canSelect ? (isSelected ? `Hapus filter kegiatan ${label}` : `Tampilkan hanya kegiatan ${label}`) : undefined}
              sx={{
                display: "block",
                width: "100%",
                height: "100%",
                textAlign: "left",
                p: 1.25,
                borderRadius: 2,
                bgcolor: (theme) => (isSelected ? alpha(theme.palette.info.main, 0.08) : theme.palette.grey[50]),
                border: 1.5,
                borderColor: isSelected ? "info.main" : "transparent",
                transition: "border-color 0.15s, background-color 0.15s",
                "&:hover": canSelect ? { borderColor: isSelected ? "info.main" : "grey.300" } : undefined,
              }}
            >
              <Typography variant='caption' color='text.secondary' noWrap sx={{ display: "block" }}>
                <Box component='span' sx={{ fontWeight: 700, color: "text.primary" }}>
                  {label}
                </Box>
              </Typography>
              <Typography variant='h6' fontWeight='bold' sx={{ lineHeight: 1.3, fontVariantNumeric: "tabular-nums" }}>
                {formatNumber(row.events)}
                <Typography component='span' variant='caption' color='text.secondary' sx={{ ml: 0.5 }}>
                  kegiatan
                </Typography>
              </Typography>
              {row.events > 0 ? (
                <>
                  <Typography
                    variant='caption'
                    fontWeight={600}
                    sx={{ display: "block", mb: 0.5, color: color === "inherit" ? "text.secondary" : `${color}.main` }}
                  >
                    {`${formatRate(row.attendanceRate)} hadir`}
                  </Typography>
                  <StatusBar hadir={row.hadir} izin={row.izin} alpa={row.alpa} height={4} />
                </>
              ) : (
                <Typography variant='caption' color='text.secondary' sx={{ display: "block" }}>
                  Belum ada kegiatan
                </Typography>
              )}
            </ButtonBase>
          </Grid>
        )
      })}
    </Grid>
  )
}

// Kegiatan di periode & cakupan dengan rekap kehadiran generus yang lolos filter, dimuat per halaman.
function EventsCard({
  data,
  isLoading,
  error,
  sort,
  onChangeSort,
  onShowMore,
  selectedLevels = [],
  onSelectLevel,
  organizer = null,
  onClearOrganizer,
}) {
  const rows = data?.data ?? []
  const total = data?.total ?? 0
  const remaining = Math.max(total - rows.length, 0)

  return (
    <Card variant='outlined' sx={{ ...cardSx, mb: 2 }}>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 1.5 } }}>
        <Typography variant='body1' fontWeight='bold'>
          Kehadiran per Kegiatan
        </Typography>
        <Typography variant='caption' color='text.secondary'>
          {data
            ? `${formatNumber(total)} kegiatan${organizer ? ` oleh ${organizer}` : ""} di periode ini. Ketuk untuk melihat detail.`
            : "Kegiatan di periode ini"}
        </Typography>
        {organizer && (
          <Box sx={{ mt: 1 }}>
            <Chip
              size='small'
              color='info'
              label={`Penyelenggara: ${organizer}`}
              onDelete={onClearOrganizer}
              aria-label={`Filter penyelenggara ${organizer}, ketuk silang untuk menghapus`}
            />
          </Box>
        )}
        {data?.byLevel?.length > 0 && <LevelSummary rows={data.byLevel} selected={selectedLevels} onSelect={onSelectLevel} />}
        <Stack direction='row' spacing={0.75} sx={{ mt: 1.5 }} alignItems='center'>
          <Typography variant='caption' color='text.secondary'>
            Urutkan:
          </Typography>
          {EVENT_SORT_OPTIONS.map((option) => (
            <Chip
              key={option.id}
              size='small'
              color='info'
              label={option.label}
              variant={option.id === sort ? "filled" : "outlined"}
              onClick={() => onChangeSort(option.id)}
            />
          ))}
        </Stack>
        <Divider sx={{ mt: 1.5 }} />

        {error && (
          <Alert severity='warning' sx={{ mt: 1.5 }}>
            {error.charAt(0).toUpperCase() + error.slice(1)}
          </Alert>
        )}

        {!error && isLoading && !rows.length &&
          [0, 1, 2].map((index) => (
            <Box key={index} sx={{ py: 1.25 }}>
              <Skeleton variant='text' width='60%' />
              <Skeleton variant='rounded' height={6} sx={{ my: 0.5 }} />
              <Skeleton variant='text' width='70%' height={16} />
            </Box>
          ))}

        {!error && !isLoading && rows.length === 0 && (
          <Typography variant='body2' color='text.secondary' sx={{ py: 2 }}>
            {organizer ? `Belum ada kegiatan ${organizer} dengan data kehadiran.` : "Belum ada kegiatan dengan data kehadiran."}
          </Typography>
        )}

        {!error && rows.length > 0 && (
          <Box sx={{ opacity: isLoading && data?.page === 1 ? 0.5 : 1, transition: "opacity 0.2s" }}>
            {rows.map((row, index) => (
              <Box key={row.eventId}>
                {index > 0 && <Divider />}
                <EventRow row={row} />
              </Box>
            ))}
          </Box>
        )}

        {!error && data?.hasNextPage && (
          <Button fullWidth size='small' color='info' onClick={onShowMore} disabled={isLoading} sx={{ mt: 0.5 }}>
            {isLoading ? "Memuat..." : `Tampilkan lebih banyak (${formatNumber(remaining)} lagi)`}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

export default EventsCard
