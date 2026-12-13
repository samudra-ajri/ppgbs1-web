import { Stack, Typography } from "@mui/material"
import UpIcon from "@mui/icons-material/ArrowUpwardRounded"
import DownIcon from "@mui/icons-material/ArrowDownwardRounded"
import { formatRate, rateChange } from "./presenceDashboardHelper"

// Perbandingan ringkas dengan periode sebelumnya: "↑ dari 71%" / "↓ dari 85%" / "sama".
// Arah selalu disertai ikon & teks, tidak hanya warna. Tidak tampil kalau salah satu periode tanpa data.
function RateChange({ rate, previousRate }) {
  const change = rateChange(rate, previousRate)
  if (!change) return null
  const color = change.direction === "up" ? "success.main" : change.direction === "down" ? "error.main" : "text.secondary"
  const Icon = change.direction === "up" ? UpIcon : change.direction === "down" ? DownIcon : null
  return (
    <Stack direction='row' alignItems='center' spacing={0.25} sx={{ color, flexShrink: 0 }}>
      {Icon && <Icon sx={{ fontSize: 14 }} />}
      <Typography variant='caption' sx={{ color: "text.secondary", whiteSpace: "nowrap" }}>
        {change.direction === "flat" ? "sama dengan sebelumnya" : `dari ${formatRate(previousRate)}`}
      </Typography>
    </Stack>
  )
}

export default RateChange
