import { Alert, Box, Button, ButtonBase, Card, CardContent, Chip, Divider, Skeleton, Stack, Typography } from "@mui/material"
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

// Kegiatan di periode & cakupan dengan rekap kehadiran generus yang lolos filter, dimuat per halaman.
function EventsCard({ data, isLoading, error, sort, onChangeSort, onShowMore }) {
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
          {data ? `${formatNumber(total)} kegiatan di periode ini. Ketuk untuk melihat detail.` : "Kegiatan di periode ini"}
        </Typography>
        <Stack direction='row' spacing={0.75} sx={{ mt: 1 }} alignItems='center'>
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
            Belum ada kegiatan dengan data kehadiran.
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
