import { Box, Button, Card, CardContent, Divider, Stack, Typography } from "@mui/material"
import TrendingUpIcon from "@mui/icons-material/TrendingUpRounded"
import TrophyIcon from "@mui/icons-material/EmojiEventsRounded"
import FlagIcon from "@mui/icons-material/FlagRounded"
import CelebrationIcon from "@mui/icons-material/CelebrationRounded"
import TrendingDownIcon from "@mui/icons-material/TrendingDownRounded"
import WarningIcon from "@mui/icons-material/WarningAmberRounded"
import CheckIcon from "@mui/icons-material/CheckCircleOutlineRounded"
import { GOOD_RATE, LOW_RATE, cardSx, formatRate, rateChange } from "./presenceDashboardHelper"

const TONES = {
  improved: { Icon: CelebrationIcon, color: "success.main" },
  best: { Icon: TrophyIcon, color: "warning.main" },
  streak: { Icon: TrendingUpIcon, color: "success.main" },
  target: { Icon: FlagIcon, color: "info.main" },
  down: { Icon: TrendingDownIcon, color: "error.main" },
  warn: { Icon: WarningIcon, color: "warning.main" },
  allGood: { Icon: CheckIcon, color: "success.main" },
}
const MAX_NAMES = 3
const joinNames = (names) => {
  const shown = names.slice(0, MAX_NAMES).join(", ")
  return names.length > MAX_NAMES ? `${shown}, dan ${names.length - MAX_NAMES} lainnya` : shown
}
// Kelompok/desa yang terlalu kecil tidak dijadikan "tertinggi"/"paling meningkat" (100% dari 2 generus bukan prestasi).
const MIN_GENERUS = 5
const MIN_STREAK = 2
const MAX_PRAISE = 5
const PERIOD_WORD = { day: "hari", week: "minggu", month: "bulan" }

const isSizable = (row) => row.generus === undefined || row.generus === null || row.generus >= MIN_GENERUS

const mostImproved = (rows) =>
  rows
    .filter(isSizable)
    .map((row) => ({ row, change: rateChange(row.attendanceRate, row.previousAttendanceRate) }))
    .filter((item) => item.change?.direction === "up")
    .sort((a, b) => b.change.delta - a.change.delta)[0]

const highest = (rows) =>
  rows.filter((row) => isSizable(row) && row.attendanceRate !== null).sort((a, b) => b.attendanceRate - a.attendanceRate)[0]

// Jumlah kenaikan beruntun sampai titik terakhir yang ada datanya (titik tanpa data dilewati).
const risingStreak = (values) => {
  const points = values.filter((value) => value !== null && value !== undefined)
  let streak = 0
  for (let index = points.length - 1; index > 0 && points[index] > points[index - 1]; index -= 1) streak += 1
  return streak
}

// Sorotan dua bagian:
// - praise: apresiasi (paling meningkat, tertinggi, naik beruntun) lalu target terdekat;
// - attention: untuk tindak lanjut (jenjang paling turun, kelompok di bawah ambang LOW_RATE dengan nama, desa terendah).
export const buildHighlights = ({ summary, trend, interval, gradeGroupRows, byPpd, byPpk }) => {
  const items = []
  const attention = []
  const hasPpk = byPpk && byPpk.length > 1
  // Cakupan satu kelompok: pakai jenjang sebagai pembanding.
  const units = hasPpk ? byPpk : gradeGroupRows
  const unitName = (row) => (hasPpk ? row.name : row.label)

  // 1. Paling meningkat
  const improved = mostImproved(units)
  if (improved) {
    items.push({
      tone: "improved",
      text: `${unitName(improved.row)} naik paling tinggi: dari ${formatRate(improved.row.previousAttendanceRate)} ke ${formatRate(improved.row.attendanceRate)}`,
    })
  }

  // 2. Tertinggi (kalau sama dengan yang paling meningkat, pakai desa tertinggi)
  const best = highest(units)
  if (best && unitName(best) !== (improved && unitName(improved.row))) {
    items.push({ tone: "best", text: `Kehadiran tertinggi: ${unitName(best)} (${formatRate(best.attendanceRate)})` })
  } else if (byPpd && byPpd.length > 1) {
    const bestPpd = highest(byPpd)
    if (bestPpd) items.push({ tone: "best", text: `Desa dengan kehadiran tertinggi: ${bestPpd.name} (${formatRate(bestPpd.attendanceRate)})` })
  }

  // 4. Naik beruntun (jenjang dengan kenaikan terpanjang; kalau tidak ada, keseluruhan)
  const periodWord = PERIOD_WORD[interval] ?? "periode"
  const streaks = gradeGroupRows
    .map((row) => ({ label: row.label, streak: risingStreak(trend.map((point) => point.byGradeGroup?.[row.id]?.attendanceRate)) }))
    .concat({ label: "Kehadiran keseluruhan", streak: risingStreak(trend.map((point) => point.attendanceRate)) })
    .filter((item) => item.streak >= MIN_STREAK)
    .sort((a, b) => b.streak - a.streak)
  if (streaks[0]) {
    items.push({ tone: "streak", text: `${streaks[0].label} naik ${streaks[0].streak} ${periodWord} berturut-turut` })
  }

  // 5. Target terdekat: kelipatan 10 berikutnya; di atas ambang baik cukup diapresiasi
  const rate = summary.attendanceRate
  if (rate !== null && rate !== undefined) {
    if (rate >= GOOD_RATE) {
      items.push({ tone: "target", text: `Kehadiran sudah ${formatRate(rate)}, di atas ${GOOD_RATE}%. Pertahankan!` })
    } else {
      const target = Math.floor(rate / 10) * 10 + 10
      const gap = Math.round((target - rate) * 10) / 10
      items.push({ tone: "target", text: `Tinggal ${formatRate(gap)} lagi menuju kehadiran ${target}%` })
    }
  }

  // Semua kelompok di atas ambang: ikut diapresiasi.
  if (hasPpk && byPpk.every((row) => row.attendanceRate === null || row.attendanceRate >= LOW_RATE)) {
    items.push({ tone: "allGood", text: `Semua kelompok di atas ${LOW_RATE}%` })
  }

  // ---- Perlu perhatian ----
  const isLow = (row) => row.attendanceRate !== null && row.attendanceRate < LOW_RATE
  const biggestDrop = gradeGroupRows
    .map((row) => ({ row, change: rateChange(row.attendanceRate, row.previousAttendanceRate) }))
    .filter((item) => item.change?.direction === "down")
    .sort((a, b) => a.change.delta - b.change.delta)[0]
  if (biggestDrop) {
    attention.push({
      tone: "down",
      text: `${biggestDrop.row.label} turun ke ${formatRate(biggestDrop.row.attendanceRate)} (sebelumnya ${formatRate(biggestDrop.row.previousAttendanceRate)})`,
    })
  }

  if (hasPpk) {
    // byPpk sudah urut dari persentase terendah, jadi nama yang disebut adalah yang paling rendah
    const low = byPpk.filter(isLow)
    if (low.length) {
      attention.push({
        tone: "warn",
        text: `${low.length} dari ${byPpk.length} kelompok di bawah ${LOW_RATE}%: ${joinNames(low.map((row) => row.name))}`,
        action: "wilayah",
      })
    }
  } else {
    const low = gradeGroupRows.filter(isLow)
    if (low.length) {
      attention.push({ tone: "warn", text: `Jenjang di bawah ${LOW_RATE}%: ${joinNames(low.map((row) => row.label))}` })
    }
  }

  if (byPpd && byPpd.length > 1) {
    const lowest = byPpd.find((row) => row.attendanceRate !== null)
    if (lowest) {
      attention.push({
        tone: "warn",
        text: `Desa dengan kehadiran terendah: ${lowest.name} (${formatRate(lowest.attendanceRate)})`,
        action: "wilayah",
      })
    }
  }

  return { praise: items.slice(0, MAX_PRAISE), attention }
}

function HighlightItem({ item, onOpenWilayah }) {
  const { Icon, color } = TONES[item.tone]
  return (
    <Stack direction='row' spacing={1} alignItems='flex-start'>
      <Box sx={{ color, display: "flex", pt: 0.125 }}>
        <Icon sx={{ fontSize: 18 }} />
      </Box>
      <Typography variant='body2' sx={{ flex: 1 }}>
        {item.text}
      </Typography>
      {item.action === "wilayah" && onOpenWilayah && (
        <Button size='small' color='info' onClick={onOpenWilayah} sx={{ py: 0, minWidth: 0, flexShrink: 0 }}>
          Lihat
        </Button>
      )}
    </Stack>
  )
}

function HighlightSection({ title, items, onOpenWilayah }) {
  return (
    <Box>
      <Typography variant='caption' color='text.secondary' fontWeight={600} sx={{ display: "block", mb: 0.75, textTransform: "uppercase", letterSpacing: 0.5 }}>
        {title}
      </Typography>
      <Stack spacing={1}>
        {items.map((item) => (
          <HighlightItem key={item.text} item={item} onOpenWilayah={onOpenWilayah} />
        ))}
      </Stack>
    </Box>
  )
}

function HighlightsCard({ highlights, onOpenWilayah }) {
  const { praise = [], attention = [] } = highlights ?? {}
  if (!praise.length && !attention.length) return null
  return (
    <Card variant='outlined' sx={{ ...cardSx, mb: 2 }}>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
        <Typography variant='body1' fontWeight='bold' sx={{ mb: 1.25 }}>
          Sorotan
        </Typography>
        {praise.length > 0 && <HighlightSection title='Apresiasi' items={praise} onOpenWilayah={onOpenWilayah} />}
        {praise.length > 0 && attention.length > 0 && <Divider sx={{ my: 1.5 }} />}
        {attention.length > 0 && <HighlightSection title='Perlu perhatian' items={attention} onOpenWilayah={onOpenWilayah} />}
        <Typography variant='caption' color='text.disabled' sx={{ display: "block", mt: 1.25 }}>
          Perubahan dibandingkan dengan periode sebelumnya yang sama panjangnya.
        </Typography>
      </CardContent>
    </Card>
  )
}

export default HighlightsCard
