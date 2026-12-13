import { useState } from "react"
import { Box, Button, ButtonBase, Card, CardContent, Stack, Typography } from "@mui/material"
import ChevronIcon from "@mui/icons-material/ChevronRightRounded"
import RateChange from "./RateChange"
import { cardSx, formatNumber, formatRate } from "./presenceDashboardHelper"

const NAME_WIDTH = 108
const VALUE_WIDTH = 46
const BAR_HEIGHT = 12

// Grafik peringkat (batang horizontal, satu warna) dengan garis rata-rata seluruh cakupan.
// Batang di bawah rata-rata dibedakan juga lewat teks, bukan hanya posisi terhadap garis.
// rows sudah urut dari persentase terendah.
function RankingCard({ title, rows, average, getLabel, getKey, getMeta, onRowClick, limit = 10 }) {
  const [isExpanded, setIsExpanded] = useState(false)
  const isLimited = rows.length > limit
  const visibleRows = isLimited && !isExpanded ? rows.slice(0, limit) : rows
  const belowCount = average === null || average === undefined ? 0 : rows.filter((row) => row.attendanceRate !== null && row.attendanceRate < average).length

  return (
    <Card variant='outlined' sx={{ ...cardSx, mb: 2 }}>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 1.5 } }}>
        <Typography variant='body1' fontWeight='bold'>
          {title}
        </Typography>
        <Typography variant='caption' color='text.secondary'>
          {average === null || average === undefined
            ? "Diurutkan dari persentase terendah. Ketuk untuk melihat detail."
            : `Garis putus-putus = rata-rata ${formatRate(average)}. ${formatNumber(belowCount)} dari ${formatNumber(rows.length)} di bawah rata-rata. Ketuk untuk detail.`}
        </Typography>

        <Box sx={{ mt: 1.5 }}>
          {visibleRows.map((row) => {
            const rate = row.attendanceRate
            const isBelow = average !== null && average !== undefined && rate !== null && rate < average
            return (
              <ButtonBase
                key={getKey ? getKey(row) : getLabel(row)}
                onClick={() => onRowClick(row)}
                aria-label={`Lihat detail ${getLabel(row)}: ${formatRate(rate)}${isBelow ? ", di bawah rata-rata" : ""}`}
                sx={{ width: "100%", display: "block", textAlign: "left", borderRadius: 1, py: 0.75 }}
              >
                <Stack direction='row' alignItems='center' spacing={1}>
                  <Typography variant='caption' fontWeight={600} noWrap sx={{ width: NAME_WIDTH, flexShrink: 0 }}>
                    {getLabel(row)}
                  </Typography>
                  {/* track 0–100%; garis rata-rata digambar di setiap baris sehingga tampak menyambung */}
                  <Box sx={{ position: "relative", flex: 1, height: BAR_HEIGHT + 8, display: "flex", alignItems: "center" }}>
                    <Box sx={{ position: "absolute", inset: `4px 0`, bgcolor: "grey.100", borderRadius: "0 4px 4px 0" }} />
                    <Box
                      sx={{
                        position: "relative",
                        width: `${Math.max(rate ?? 0, 0)}%`,
                        minWidth: rate ? 2 : 0,
                        height: BAR_HEIGHT,
                        bgcolor: isBelow ? "info.light" : "info.main",
                        borderRadius: "0 4px 4px 0",
                      }}
                    />
                    {average !== null && average !== undefined && (
                      <Box
                        sx={{
                          position: "absolute",
                          top: -6,
                          bottom: -6,
                          left: `${average}%`,
                          borderLeft: "2px dashed",
                          borderColor: "text.primary",
                          opacity: 0.6,
                        }}
                      />
                    )}
                  </Box>
                  <Typography
                    variant='caption'
                    fontWeight='bold'
                    sx={{ width: VALUE_WIDTH, flexShrink: 0, textAlign: "right", fontVariantNumeric: "tabular-nums" }}
                  >
                    {formatRate(rate)}
                  </Typography>
                  <ChevronIcon fontSize='small' sx={{ color: "text.disabled", mr: -0.5, flexShrink: 0 }} />
                </Stack>
                <Stack direction='row' alignItems='center' spacing={1} sx={{ pl: `${NAME_WIDTH + 8}px`, mt: 0.25 }}>
                  <Typography variant='caption' color='text.secondary' noWrap sx={{ flex: 1, minWidth: 0, fontSize: 11 }}>
                    {[isBelow ? "di bawah rata-rata" : null, getMeta ? getMeta(row) : null].filter(Boolean).join(" · ")}
                  </Typography>
                  <RateChange rate={rate} previousRate={row.previousAttendanceRate} />
                </Stack>
              </ButtonBase>
            )
          })}
        </Box>

        {isLimited && (
          <Button fullWidth size='small' color='info' sx={{ mt: 0.5 }} onClick={() => setIsExpanded((value) => !value)}>
            {isExpanded ? "Tampilkan lebih sedikit" : `Lihat semua (${formatNumber(rows.length)})`}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

export default RankingCard
