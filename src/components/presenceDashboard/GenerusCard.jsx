import { Alert, Box, Button, Card, CardContent, Chip, Divider, Grid, Skeleton, Stack, Typography } from "@mui/material"
import StatusBar from "./StatusBar"
import WarningIcon from "@mui/icons-material/WarningAmberRounded"
import { LOW_RATE, cardSx, formatDateTime, formatNumber, formatRate, rateColor } from "./presenceDashboardHelper"

// Penanda "Perlu perhatian": kehadiran di bawah ambang merah, atau alpa berturut-turut di kegiatan terakhir.
const ALPA_STREAK_ALERT = 3
const attentionReasons = (row) => {
  const reasons = []
  if (row.alpaStreak >= ALPA_STREAK_ALERT) {
    reasons.push(`alpa ${row.alpaStreakIsMinimum ? "≥" : ""}${formatNumber(row.alpaStreak)}× berturut-turut`)
  }
  if (row.attendanceRate !== null && row.attendanceRate < LOW_RATE) reasons.push(`kehadiran di bawah ${LOW_RATE}%`)
  return reasons
}

export const GENERUS_SORT_OPTIONS = [
  { id: "asc", label: "Terendah" },
  { id: "desc", label: "Tertinggi" },
]

// Generus aktif = persentase hadir >= ambang (dari server, 60%), dihitung dari semua generus di filter ini.
function ActivitySummary({ activity }) {
  const { threshold, total, active, inactive } = activity
  const percent = (value) => (total ? formatRate(Math.round((value / total) * 1000) / 10) : "-")
  const tiles = [
    { key: "active", label: "Aktif", rule: `kehadiran ≥ ${threshold}%`, value: active, color: "success.main" },
    { key: "inactive", label: "Tidak aktif", rule: `kehadiran < ${threshold}%`, value: inactive, color: "error.main" },
  ]
  return (
    <Box sx={{ mt: 1.5 }}>
      <Grid container spacing={1.5}>
        {tiles.map((tile) => (
          <Grid item xs={6} key={tile.key}>
            <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: "grey.50", height: "100%" }}>
              <Stack direction='row' alignItems='center' spacing={0.75}>
                <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: tile.color, flexShrink: 0 }} />
                <Typography variant='caption' color='text.secondary' fontWeight={600}>
                  {tile.label}
                </Typography>
              </Stack>
              <Typography variant='h5' fontWeight='bold' sx={{ lineHeight: 1.3, fontVariantNumeric: "tabular-nums" }}>
                {percent(tile.value)}
              </Typography>
              <Typography variant='caption' color='text.secondary' sx={{ display: "block" }}>
                {`${formatNumber(tile.value)} generus · ${tile.rule}`}
              </Typography>
            </Box>
          </Grid>
        ))}
      </Grid>
      {total > 0 && (
        <Box
          role='img'
          aria-label={`Aktif ${percent(active)}, tidak aktif ${percent(inactive)}`}
          sx={{ display: "flex", height: 8, borderRadius: 8, overflow: "hidden", mt: 1.25, gap: active && inactive ? "2px" : 0 }}
        >
          {active > 0 && <Box sx={{ width: `${(active / total) * 100}%`, bgcolor: "success.main" }} />}
          {inactive > 0 && <Box sx={{ width: `${(inactive / total) * 100}%`, bgcolor: "error.main" }} />}
        </Box>
      )}
    </Box>
  )
}

function GenerusRow({ row, showPpd }) {
  const color = rateColor(row.attendanceRate)
  const reasons = attentionReasons(row)
  const place = [showPpd ? row.ppd : null, row.ppk, row.grade].filter(Boolean).join(" · ")
  return (
    <Box sx={{ py: 1.25 }}>
      <Stack direction='row' alignItems='flex-start' spacing={1} sx={{ mb: 0.75 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant='body2' fontWeight={600} noWrap>
            {row.userName ?? `User ${row.userId}`}
          </Typography>
          <Typography variant='caption' color='text.secondary' sx={{ display: "block" }} noWrap>
            {place || "-"}
          </Typography>
        </Box>
        <Typography
          variant='body2'
          fontWeight='bold'
          sx={{ flexShrink: 0, color: color === "inherit" ? "text.secondary" : `${color}.main`, fontVariantNumeric: "tabular-nums" }}
        >
          {formatRate(row.attendanceRate)}
        </Typography>
      </Stack>
      {reasons.length > 0 && (
        <Stack direction='row' alignItems='center' spacing={0.75} sx={{ mb: 0.75, flexWrap: "wrap" }}>
          <Chip
            icon={<WarningIcon />}
            label='Perlu perhatian'
            size='small'
            color='error'
            variant='outlined'
            sx={{ height: 22, fontWeight: 600, "& .MuiChip-icon": { fontSize: 16 } }}
          />
          <Typography variant='caption' color='text.secondary'>
            {reasons.join(" · ")}
          </Typography>
        </Stack>
      )}
      <StatusBar hadir={row.hadir} izin={row.izin} alpa={row.alpa} height={6} />
      <Typography variant='caption' color='text.secondary' sx={{ display: "block", mt: 0.5 }}>
        {`${formatNumber(row.hadir)} hadir · ${formatNumber(row.izin)} izin · ${formatNumber(row.alpa)} alpa dari ${formatNumber(row.total)} kegiatan`}
        {" · terakhir hadir "}
        {row.lastHadirAt ? formatDateTime(row.lastHadirAt) : "belum pernah di periode ini"}
      </Typography>
    </Box>
  )
}

// Semua generus di cakupan & filter, diurutkan dari persentase hadir, dimuat per halaman.
function GenerusCard({ data, isLoading, error, sort, onChangeSort, onShowMore, showPpd }) {
  const rows = data?.data ?? []
  const total = data?.total ?? 0
  const remaining = Math.max(total - rows.length, 0)

  return (
    <Card variant='outlined' sx={{ ...cardSx, mb: 2 }}>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 1.5 } }}>
        <Typography variant='body1' fontWeight='bold'>
          Kehadiran per Generus
        </Typography>
        <Typography variant='caption' color='text.secondary'>
          {data ? `${formatNumber(data.activity?.total ?? total)} generus di periode ini` : "Semua generus di periode ini"}
        </Typography>
        {data?.activity && <ActivitySummary activity={data.activity} />}
        <Stack direction='row' spacing={0.75} sx={{ mt: 1 }} alignItems='center'>
          <Typography variant='caption' color='text.secondary'>
            Urutkan kehadiran:
          </Typography>
          {GENERUS_SORT_OPTIONS.map((option) => (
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
              <Skeleton variant='text' width='50%' />
              <Skeleton variant='rounded' height={6} sx={{ my: 0.5 }} />
              <Skeleton variant='text' width='70%' height={16} />
            </Box>
          ))}

        {!error && !isLoading && rows.length === 0 && (
          <Typography variant='body2' color='text.secondary' sx={{ py: 2 }}>
            Belum ada data kehadiran generus.
          </Typography>
        )}

        {!error && rows.length > 0 && (
          <Box sx={{ opacity: isLoading && data?.page === 1 ? 0.5 : 1, transition: "opacity 0.2s" }}>
            {rows.map((row, index) => (
              <Box key={row.userId}>
                {index > 0 && <Divider />}
                <GenerusRow row={row} showPpd={showPpd} />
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

export default GenerusCard
