import { useEffect, useMemo, useRef } from "react"
import { Alert, Box, Button, Card, CardContent, Skeleton, Stack, Typography, useTheme } from "@mui/material"
import { Chart, CategoryScale, LineController, LineElement, LinearScale, PointElement, Tooltip } from "chart.js"
import { GRADE_GROUPS, GRADE_GROUP_COLORS, cardSx, formatRate } from "./presenceDashboardHelper"

Chart.register(CategoryScale, LineController, LineElement, LinearScale, PointElement, Tooltip)

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]
const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]
const shortLabel = (point) => `${SHORT_MONTHS[point.month - 1]} ${String(point.year).slice(2)}`

// Capaian per bulan: satu garis per jenjang + garis gabungan (netral, lebih tebal), satu sumbu 0–100%.
// Tiap titik = rata-rata capaian generus terhadap target bulan itu (sama dengan ringkasan tab Capaian).
// Bulan yang sedang dipilih ditandai titik lebih besar; ketuk titik untuk membuka bulan itu.
function CompletionTrendChart({ data, isLoading, error, onRetry, target, onSelectMonth }) {
  const canvasRef = useRef(null)
  const chartRef = useRef(null)
  const theme = useTheme()
  const trend = useMemo(() => data?.trend ?? [], [data])
  const selectedIndex = trend.findIndex((point) => point.month === target.month && point.year === target.year)
  const selectedPoint = trend[selectedIndex] ?? null

  const series = useMemo(() => {
    const groups = GRADE_GROUPS.map((group) => ({
      id: group.id,
      label: group.label,
      color: GRADE_GROUP_COLORS[group.id],
      width: 2,
      values: trend.map((point) => point.byGradeGroup?.[group.id]?.completionRate ?? null),
    })).filter((item) => item.values.some((value) => value !== null))
    const overall = {
      id: "all",
      label: "Semua jenjang",
      color: theme.palette.text.primary,
      width: 3,
      values: trend.map((point) => point.completionRate),
    }
    return groups.length > 1 ? [overall, ...groups] : groups.length === 1 ? groups : [overall]
  }, [trend, theme])

  // onSelectMonth lewat ref supaya grafik tidak digambar ulang tiap render induk.
  const selectRef = useRef(onSelectMonth)
  selectRef.current = onSelectMonth

  useEffect(() => {
    if (!canvasRef.current || !trend.length) return undefined
    const radius = (size) => trend.map((_, index) => (index === selectedIndex ? size + 3 : size))

    chartRef.current?.destroy()
    chartRef.current = new Chart(canvasRef.current, {
      type: "line",
      data: {
        labels: trend.map(shortLabel),
        datasets: series.map((item, index) => ({
          label: item.label,
          data: item.values,
          borderColor: item.color,
          backgroundColor: item.color,
          borderWidth: item.width,
          pointRadius: radius(3),
          pointHoverRadius: radius(5),
          pointHitRadius: 12,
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
        onClick: (_, elements) => {
          const point = trend[elements[0]?.index]
          if (point) selectRef.current?.({ month: point.month, year: point.year })
        },
        onHover: (event, elements) => {
          event.native.target.style.cursor = elements.length ? "pointer" : "default"
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => {
                const point = trend[items[0]?.dataIndex]
                return point ? `Target ${MONTHS[point.month - 1]} ${point.year}` : ""
              },
              label: (context) =>
                `${context.dataset.label}: ${context.parsed.y === null ? "-" : `${context.parsed.y.toLocaleString("id-ID")}%`}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 7, color: theme.palette.text.secondary, font: { size: 10 } },
          },
          // sama dengan Tren Kehadiran: ruang di bawah 0% & di atas 100% supaya titik tidak terpotong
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
  }, [trend, series, selectedIndex, theme])

  const legendValue = (id) =>
    selectedPoint ? (id === "all" ? selectedPoint.completionRate : selectedPoint.byGradeGroup?.[id]?.completionRate ?? null) : null

  return (
    <Card variant='outlined' sx={{ ...cardSx, mb: 2 }}>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
        <Typography variant='body1' fontWeight='bold'>
          Tren Capaian per Bulan
        </Typography>
        <Typography variant='caption' color='text.secondary'>
          Capaian terhadap target tiap bulan, per jenjang
        </Typography>
        {error ? (
          <Alert
            severity='warning'
            sx={{ mt: 1.5 }}
            action={
              <Button color='inherit' size='small' sx={{ whiteSpace: "nowrap" }} onClick={onRetry}>
                Coba lagi
              </Button>
            }
          >
            {error.charAt(0).toUpperCase() + error.slice(1)}
          </Alert>
        ) : !data ? (
          <Skeleton variant='rounded' height={220} sx={{ mt: 1.5, borderRadius: 2 }} />
        ) : !trend.length ? (
          <Typography variant='body2' color='text.secondary' sx={{ mt: 1.5 }}>
            Belum ada bulan dengan target materi.
          </Typography>
        ) : (
          <Box sx={{ opacity: isLoading ? 0.5 : 1, transition: "opacity 0.2s" }}>
            <Box sx={{ position: "relative", height: 220, mt: 1.5 }}>
              <canvas ref={canvasRef} role='img' aria-label='Grafik tren capaian target materi per bulan per jenjang' />
            </Box>
            {/* Legenda dengan nilai bulan terpilih: identitas garis tidak hanya lewat warna. */}
            <Stack direction='row' flexWrap='wrap' columnGap={2} rowGap={0.75} sx={{ mt: 1.5 }}>
              {series.map((item) => (
                <Stack key={item.id} direction='row' alignItems='center' spacing={0.75}>
                  <Box sx={{ width: 14, height: item.width + 1, borderRadius: 2, bgcolor: item.color, flexShrink: 0 }} />
                  <Typography variant='caption' color='text.secondary'>
                    {item.label}
                  </Typography>
                  {selectedPoint && (
                    <Typography variant='caption' color='text.primary' fontWeight={600} sx={{ fontVariantNumeric: "tabular-nums" }}>
                      {formatRate(legendValue(item.id))}
                    </Typography>
                  )}
                </Stack>
              ))}
            </Stack>
            <Typography variant='caption' color='text.disabled' sx={{ display: "block", mt: 0.5 }}>
              {selectedPoint ? `Angka di legenda: ${MONTHS[target.month - 1]} ${target.year} (titik besar). ` : ""}
              Ketuk titik untuk membuka bulan itu. Capaian bisa turun bila isi target bulan itu berbeda.
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  )
}

export default CompletionTrendChart
