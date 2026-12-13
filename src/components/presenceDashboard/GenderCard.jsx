import { Box, Card, CardContent, Grid, Typography } from "@mui/material"
import StatusBar from "./StatusBar"
import RateChange from "./RateChange"
import { cardSx, formatNumber, formatRate, rateColor } from "./presenceDashboardHelper"

const GENDERS = [
  { id: "L", label: "Laki-laki" },
  { id: "P", label: "Perempuan" },
]

const genderMeta = (row) =>
  [
    row.generus !== undefined && row.generus !== null ? `${formatNumber(row.generus)} generus` : null,
    row.events !== undefined && row.events !== null ? `${formatNumber(row.events)} kegiatan` : null,
  ]
    .filter(Boolean)
    .join(" · ") || "Belum ada data"

// Hanya dua kelompok: dua kotak angka berdampingan lebih mudah dibandingkan daripada daftar.
function GenderCard({ rows }) {
  const byGender = Object.fromEntries(rows.map((row) => [row.gender, row]))
  return (
    <Card variant='outlined' sx={{ ...cardSx, mb: 2 }}>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
        <Typography variant='body1' fontWeight='bold' sx={{ mb: 1.5 }}>
          Kehadiran per Jenis Kelamin
        </Typography>
        <Grid container spacing={1.5}>
          {GENDERS.map((gender) => {
            const row = byGender[gender.id]
            const color = rateColor(row?.attendanceRate)
            return (
              <Grid item xs={6} key={gender.id}>
                <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: "grey.50", height: "100%" }}>
                  <Typography variant='caption' color='text.secondary'>
                    {gender.label}
                  </Typography>
                  <Typography
                    variant='h5'
                    fontWeight='bold'
                    sx={{ color: color === "inherit" ? "text.secondary" : `${color}.main`, lineHeight: 1.3, fontVariantNumeric: "tabular-nums" }}
                  >
                    {formatRate(row?.attendanceRate)}
                  </Typography>
                  <Typography variant='caption' color='text.secondary' sx={{ display: "block", mb: 1 }}>
                    {row ? genderMeta(row) : "Belum ada data"}
                  </Typography>
                  {row && <StatusBar hadir={row.hadir} izin={row.izin} alpa={row.alpa} height={6} showLegend compact />}
                  {row && (
                    <Box sx={{ mt: 0.75 }}>
                      <RateChange rate={row.attendanceRate} previousRate={row.previousAttendanceRate} />
                    </Box>
                  )}
                </Box>
              </Grid>
            )
          })}
        </Grid>
      </CardContent>
    </Card>
  )
}

export default GenderCard
