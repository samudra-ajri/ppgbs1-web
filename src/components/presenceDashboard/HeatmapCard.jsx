import { useState } from "react"
import { Box, Button, ButtonBase, Card, CardContent, Stack, Typography } from "@mui/material"
import { cardSx, formatNumber, formatPeriodLabel, formatRate } from "./presenceDashboardHelper"

// Skala berurutan satu hue (biru, terang -> gelap = kehadiran rendah -> tinggi), 5 tingkat.
// Sel tanpa kegiatan berwarna abu-abu supaya tidak tertukar dengan 0%.
const BINS = [
  { min: 80, color: "#0e3d7e", label: "≥80%" },
  { min: 60, color: "#1b64be", label: "60–79" },
  { min: 40, color: "#338ced", label: "40–59" },
  { min: 20, color: "#84b9f3", label: "20–39" },
  { min: 0, color: "#cce3fd", label: "<20%" },
]
const EMPTY_COLOR = "#eeeeee"
const CELL = 26
const GAP = 2
const NAME_WIDTH = 112
const ROW_LIMIT = 15

const cellColor = (rate) => (rate === null || rate === undefined ? EMPTY_COLOR : BINS.find((bin) => rate >= bin.min).color)
const PERIOD_WORD = { week: "minggu", month: "bulan" }

// rows: kelompok (sudah urut dari persentase terendah), masing-masing { name, ppd, attendanceRate, heatmap: [{ period, attendanceRate, total }] }
function HeatmapCard({ rows, interval, showPpd, onRowClick }) {
  const [selected, setSelected] = useState(null)
  const [isExpanded, setIsExpanded] = useState(false)
  const periods = rows[0]?.heatmap?.map((cell) => cell.period) ?? []
  if (!periods.length) return null

  const isLimited = rows.length > ROW_LIMIT
  const visibleRows = isLimited && !isExpanded ? rows.slice(0, ROW_LIMIT) : rows
  const periodWord = PERIOD_WORD[interval] ?? "periode"
  const labelOf = (period) => formatPeriodLabel(period, interval)
  const nameOf = (row) => (showPpd ? `${row.name} (${row.ppd})` : row.name)
  const describe = (row, cell) =>
    `${nameOf(row)} · ${periodWord} ${labelOf(cell.period)}: ${
      cell.total ? `${formatRate(cell.attendanceRate)} hadir` : "tidak ada kegiatan"
    }`

  return (
    <Card variant='outlined' sx={{ ...cardSx, mb: 2 }}>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
        <Typography variant='body1' fontWeight='bold'>
          Kehadiran Kelompok per {periodWord.charAt(0).toUpperCase() + periodWord.slice(1)}
        </Typography>
        <Typography variant='caption' color='text.secondary'>
          Makin gelap makin tinggi kehadirannya. Ketuk kotak untuk melihat nilainya, ketuk nama untuk detail kelompok.
        </Typography>

        <Box sx={{ overflowX: "auto", mt: 1.5, pb: 0.5 }}>
          <Box
            role='grid'
            aria-label={`Persentase hadir kelompok per ${periodWord}`}
            sx={{ display: "grid", gridTemplateColumns: `${NAME_WIDTH}px repeat(${periods.length}, ${CELL}px)`, gap: `${GAP}px`, width: "max-content" }}
          >
            {/* header periode */}
            <Box sx={{ position: "sticky", left: 0, bgcolor: "background.paper", zIndex: 1 }} />
            {periods.map((period) => (
              <Typography
                key={period}
                variant='caption'
                color='text.secondary'
                sx={{ fontSize: 9, lineHeight: 1.1, textAlign: "center", alignSelf: "end", pb: 0.25 }}
              >
                {labelOf(period)}
              </Typography>
            ))}

            {visibleRows.map((row) => (
              <Box key={`${row.ppd}/${row.name}`} role='row' sx={{ display: "contents" }}>
                <ButtonBase
                  onClick={() => onRowClick(row)}
                  sx={{ position: "sticky", left: 0, zIndex: 1, bgcolor: "background.paper", justifyContent: "flex-start", pr: 1, borderRadius: 1 }}
                  aria-label={`Lihat detail ${nameOf(row)}`}
                >
                  <Typography variant='caption' noWrap sx={{ width: "100%", textAlign: "left", fontWeight: 500 }}>
                    {row.name}
                  </Typography>
                </ButtonBase>
                {row.heatmap.map((cell) => {
                  const key = `${row.ppd}/${row.name}/${cell.period}`
                  const isSelected = selected?.key === key
                  return (
                    <ButtonBase
                      key={cell.period}
                      role='gridcell'
                      title={describe(row, cell)}
                      aria-label={describe(row, cell)}
                      onClick={() => setSelected(isSelected ? null : { key, text: describe(row, cell) })}
                      sx={{
                        width: CELL,
                        height: CELL,
                        borderRadius: "4px",
                        bgcolor: cell.total ? cellColor(cell.attendanceRate) : EMPTY_COLOR,
                        outline: isSelected ? "2px solid" : "none",
                        outlineColor: "text.primary",
                        outlineOffset: 1,
                      }}
                    />
                  )
                })}
              </Box>
            ))}
          </Box>
        </Box>

        <Typography variant='body2' sx={{ mt: 1, minHeight: 20 }} color={selected ? "text.primary" : "text.disabled"}>
          {selected ? selected.text : "Ketuk kotak untuk melihat persentase hadirnya."}
        </Typography>

        {isLimited && (
          <Button fullWidth size='small' color='info' sx={{ mt: 0.5 }} onClick={() => setIsExpanded((value) => !value)}>
            {isExpanded ? "Tampilkan lebih sedikit" : `Lihat semua (${formatNumber(rows.length)} kelompok)`}
          </Button>
        )}

        {/* legenda skala */}
        <Stack direction='row' flexWrap='wrap' columnGap={1.5} rowGap={0.5} sx={{ mt: 1 }}>
          {[...BINS].reverse().map((bin) => (
            <Stack key={bin.label} direction='row' alignItems='center' spacing={0.5}>
              <Box sx={{ width: 12, height: 12, borderRadius: "3px", bgcolor: bin.color }} />
              <Typography variant='caption' color='text.secondary'>
                {bin.label}
              </Typography>
            </Stack>
          ))}
          <Stack direction='row' alignItems='center' spacing={0.5}>
            <Box sx={{ width: 12, height: 12, borderRadius: "3px", bgcolor: EMPTY_COLOR }} />
            <Typography variant='caption' color='text.secondary'>
              Tanpa kegiatan
            </Typography>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  )
}

export default HeatmapCard
