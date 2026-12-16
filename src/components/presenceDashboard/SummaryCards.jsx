import { Box, Card, CardContent, Grid, Stack, Typography } from "@mui/material"
import UpIcon from "@mui/icons-material/ArrowUpwardRounded"
import DownIcon from "@mui/icons-material/ArrowDownwardRounded"
import StatusBar from "./StatusBar"
import { cardSx, formatNumber, formatRate, rateChange, rateColor } from "./presenceDashboardHelper"

// Perbandingan dengan periode sebelumnya (panjang sama, tepat sebelum periode ini).
// Ditulis dengan persentase periode sebelumnya, bukan selisih "poin", supaya tidak ambigu.
// periodLabel: sebutan pembanding (mis. "bulan sebelumnya").
export function Delta({ rate, previousRate, periodLabel = "periode sebelumnya" }) {
  // Aturan naik/turun/sama sama dengan baris lain (selisih < 1 dianggap sama).
  const change = rateChange(rate, previousRate)
  if (!change) {
    return (
      <Typography variant='caption' color='text.secondary'>
        {`Belum ada data ${periodLabel}`}
      </Typography>
    )
  }
  const isUp = change.direction === "up"
  const isFlat = change.direction === "flat"
  const color = isFlat ? "text.secondary" : isUp ? "success.main" : "error.main"
  return (
    <Stack direction='row' alignItems='center' spacing={0.5} sx={{ color }}>
      {!isFlat && (isUp ? <UpIcon sx={{ fontSize: 16 }} /> : <DownIcon sx={{ fontSize: 16 }} />)}
      <Typography variant='caption' sx={{ color, fontWeight: 600 }}>
        {isFlat ? "Sama" : isUp ? "Naik" : "Turun"}
      </Typography>
      <Typography variant='caption' color='text.secondary'>
        {isFlat ? `dengan ${periodLabel} (${formatRate(previousRate)})` : `dari ${formatRate(previousRate)} ${periodLabel}`}
      </Typography>
    </Stack>
  )
}

function SmallStat({ label, value }) {
  return (
    <Card variant='outlined' sx={{ ...cardSx, height: "100%" }}>
      <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 } }}>
        <Typography variant='h6' fontWeight='bold' sx={{ lineHeight: 1.2 }}>
          {formatNumber(value)}
        </Typography>
        <Typography variant='caption' color='text.secondary'>
          {label}
        </Typography>
      </CardContent>
    </Card>
  )
}

function SummaryCards({ summary, previous }) {
  const color = rateColor(summary.attendanceRate)
  return (
    <Box sx={{ mb: 2 }}>
      <Card variant='outlined' sx={{ ...cardSx, mb: 1.5 }}>
        <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
          <Typography variant='body2' color='text.secondary'>
            Persentase Hadir
          </Typography>
          <Typography
            variant='h3'
            fontWeight='bold'
            sx={{ color: color === "inherit" ? "text.primary" : `${color}.main`, lineHeight: 1.2, my: 0.5 }}
          >
            {formatRate(summary.attendanceRate)}
          </Typography>
          <Delta rate={summary.attendanceRate} previousRate={previous?.attendanceRate} />
          <Box sx={{ mt: 2 }}>
            <StatusBar hadir={summary.hadir} izin={summary.izin} alpa={summary.alpa} showLegend />
          </Box>
        </CardContent>
      </Card>
      <Grid container spacing={1.5}>
        <Grid item xs={6}>
          <SmallStat label='Kegiatan' value={summary.events} />
        </Grid>
        <Grid item xs={6}>
          <SmallStat label='Generus' value={summary.generus} />
        </Grid>
      </Grid>
    </Box>
  )
}

export default SummaryCards
