import { useEffect, useMemo, useRef } from "react"
import { Box, Card, CardContent, Stack, Typography, useTheme } from "@mui/material"
import {
  Chart,
  CategoryScale,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from "chart.js"
import { GRADE_GROUPS, GRADE_GROUP_COLORS, cardSx, formatPeriodLabel, formatRate } from "./presenceDashboardHelper"

Chart.register(CategoryScale, LineController, LineElement, LinearScale, PointElement, Tooltip)

const INTERVAL_LABEL = { day: "harian", week: "mingguan", month: "bulanan" }

// Persentase hadir per periode: satu garis per jenjang + garis gabungan semua jenjang (netral, lebih tebal).
// Satu sumbu (0–100%). Jenjang tanpa data di periode ini tidak digambar.
// periodRates: persentase sepanjang periode ({ all, cr, pr, rm, pn }) untuk legenda, sama dengan
// angka di ringkasan & kartu Kehadiran per Jenjang. Nilai per titik ada di tooltip.
function TrendChart({ trend, interval, periodRates = {} }) {
  const canvasRef = useRef(null)
  const chartRef = useRef(null)
  const theme = useTheme()

  const series = useMemo(() => {
    const groups = GRADE_GROUPS.map((group) => ({
      id: group.id,
      label: group.label,
      color: GRADE_GROUP_COLORS[group.id],
      width: 2,
      values: trend.map((row) => row.byGradeGroup?.[group.id]?.attendanceRate ?? null),
    })).filter((item) => item.values.some((value) => value !== null))
    const overall = {
      id: "all",
      label: "Semua jenjang",
      color: theme.palette.text.primary,
      width: 3,
      values: trend.map((row) => row.attendanceRate),
    }
    // Garis gabungan hanya berguna kalau ada lebih dari satu jenjang.
    return groups.length > 1 ? [overall, ...groups] : groups.length === 1 ? groups : [overall]
  }, [trend, theme])

  useEffect(() => {
    if (!canvasRef.current) return undefined
    const labels = trend.map((row) => formatPeriodLabel(row.period, interval))
    const pointRadius = trend.length > 20 ? 0 : 4

    chartRef.current?.destroy()
    chartRef.current = new Chart(canvasRef.current, {
      type: "line",
      data: {
        labels,
        // garis gabungan digambar paling atas
        datasets: series.map((item, index) => ({
          label: item.label,
          data: item.values,
          borderColor: item.color,
          backgroundColor: item.color,
          borderWidth: item.width,
          pointRadius,
          pointHoverRadius: 5,
          pointBorderColor: theme.palette.background.paper,
          pointBorderWidth: 2,
          spanGaps: true,
          tension: 0.3,
          cubicInterpolationMode: "monotone",
          order: index === 0 ? 0 : 1,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) =>
                `${context.dataset.label}: ${context.parsed.y === null ? "-" : `${context.parsed.y.toLocaleString("id-ID")}%`}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 6, color: theme.palette.text.secondary, font: { size: 10 } },
          },
          // -10% sampai 110% supaya titik & garis di 0% dan 100% tidak terpotong;
          // label di luar 0–100% tidak ditampilkan.
          y: {
            min: -10,
            max: 110,
            afterBuildTicks: (axis) => {
              axis.ticks = [0, 25, 50, 75, 100].map((value) => ({ value }))
            },
            ticks: { callback: (value) => `${value}%`, color: theme.palette.text.secondary, font: { size: 10 } },
            grid: { color: theme.palette.grey[100] },
          },
        },
      },
    })

    return () => {
      chartRef.current?.destroy()
      chartRef.current = null
    }
  }, [trend, interval, theme, series])

  return (
    <Card variant='outlined' sx={{ ...cardSx, mb: 2 }}>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
        <Typography variant='body1' fontWeight='bold'>
          Tren Kehadiran
        </Typography>
        <Typography variant='caption' color='text.secondary'>
          Persentase hadir {INTERVAL_LABEL[interval] ?? ""} per jenjang
        </Typography>
        <Box sx={{ position: "relative", height: 220, mt: 1.5 }}>
          <canvas ref={canvasRef} role='img' aria-label='Grafik tren persentase hadir per jenjang' />
        </Box>
        {/* Legenda dengan nilai periode terakhir: identitas garis tidak hanya lewat warna. */}
        <Stack direction='row' flexWrap='wrap' columnGap={2} rowGap={0.75} sx={{ mt: 1.5 }}>
          {series.map((item) => (
            <Stack key={item.id} direction='row' alignItems='center' spacing={0.75}>
              <Box sx={{ width: 14, height: item.width + 1, borderRadius: 2, bgcolor: item.color, flexShrink: 0 }} />
              <Typography variant='caption' color='text.secondary'>
                {item.label}
              </Typography>
              <Typography variant='caption' color='text.primary' fontWeight={600} sx={{ fontVariantNumeric: "tabular-nums" }}>
                {formatRate(periodRates[item.id] ?? null)}
              </Typography>
            </Stack>
          ))}
        </Stack>
        <Typography variant='caption' color='text.disabled' sx={{ display: "block", mt: 0.5 }}>
          Angka di legenda: rata-rata sepanjang periode. Sentuh grafik untuk nilai per titik.
        </Typography>
      </CardContent>
    </Card>
  )
}

export default TrendChart
