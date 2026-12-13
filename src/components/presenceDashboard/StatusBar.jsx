import { Box, Stack, Typography } from "@mui/material"
import { STATUS_COLORS, formatRate } from "./presenceDashboardHelper"

const SEGMENTS = [
  { key: "hadir", label: "Hadir" },
  { key: "izin", label: "Izin" },
  { key: "alpa", label: "Alpa" },
]

// Bar komposisi Hadir / Izin / Alpa
// compact: legenda lebih rapat untuk baris di dalam daftar.
function StatusBar({ hadir = 0, izin = 0, alpa = 0, showLegend = false, compact = false, height = 10 }) {
  const values = { hadir, izin, alpa }
  const total = hadir + izin + alpa

  return (
    <Box>
      <Box
        role='img'
        aria-label={`Hadir ${hadir}, izin ${izin}, alpa ${alpa}`}
        sx={{ display: "flex", height, borderRadius: height, overflow: "hidden", bgcolor: "grey.200", gap: total ? "2px" : 0 }}
      >
        {total > 0 &&
          SEGMENTS.filter((segment) => values[segment.key] > 0).map((segment) => (
            <Box
              key={segment.key}
              sx={{ width: `${(values[segment.key] / total) * 100}%`, bgcolor: `${STATUS_COLORS[segment.key]}.main` }}
            />
          ))}
      </Box>
      {showLegend && (
        <Stack direction='row' columnGap={compact ? 1.25 : 2} rowGap={0.25} sx={{ mt: compact ? 0.5 : 1 }} flexWrap='wrap' useFlexGap>
          {SEGMENTS.map((segment) => (
            <Stack key={segment.key} direction='row' alignItems='center' spacing={0.75}>
              <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: `${STATUS_COLORS[segment.key]}.main` }} />
              <Typography variant='caption' color='text.secondary'>
                {segment.label}{" "}
                <Box component='span' sx={{ color: "text.primary", fontWeight: 600 }}>
                  {total ? formatRate(Math.round((values[segment.key] / total) * 1000) / 10) : "-"}
                </Box>
              </Typography>
            </Stack>
          ))}
        </Stack>
      )}
    </Box>
  )
}

export default StatusBar
