import { Box, Button, Card, CardContent, Divider, Stack, Typography } from "@mui/material"
import TrendingUpIcon from "@mui/icons-material/TrendingUpRounded"
import TrophyIcon from "@mui/icons-material/EmojiEventsRounded"
import FlagIcon from "@mui/icons-material/FlagRounded"
import CelebrationIcon from "@mui/icons-material/CelebrationRounded"
import TrendingDownIcon from "@mui/icons-material/TrendingDownRounded"
import WarningIcon from "@mui/icons-material/WarningAmberRounded"
import CheckIcon from "@mui/icons-material/CheckCircleOutlineRounded"
import SchoolIcon from "@mui/icons-material/SchoolRounded"
import MenuBookIcon from "@mui/icons-material/MenuBookRounded"
import EventBusyIcon from "@mui/icons-material/EventBusyRounded"
import EventAvailableIcon from "@mui/icons-material/EventAvailableRounded"
import { GOOD_RATE, LOW_RATE, cardSx, formatNumber, formatRate, rateChange } from "./presenceDashboardHelper"

const TONES = {
  improved: { Icon: CelebrationIcon, color: "success.main" },
  best: { Icon: TrophyIcon, color: "warning.main" },
  streak: { Icon: TrendingUpIcon, color: "success.main" },
  target: { Icon: FlagIcon, color: "info.main" },
  down: { Icon: TrendingDownIcon, color: "error.main" },
  warn: { Icon: WarningIcon, color: "warning.main" },
  allGood: { Icon: CheckIcon, color: "success.main" },
  completionBest: { Icon: SchoolIcon, color: "success.main" },
  completionWarn: { Icon: MenuBookIcon, color: "warning.main" },
  noEvents: { Icon: EventBusyIcon, color: "warning.main" },
  allEvents: { Icon: EventAvailableIcon, color: "success.main" },
}
const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]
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
// organizersWithoutEvents (opsional, dari ringkasan): desa/kelompok di cakupan yang belum mengadakan kegiatan.
export const buildHighlights = ({ summary, trend, interval, gradeGroupRows, byPpd, byPpk, organizersWithoutEvents, scopeLevel }) => {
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

  // Desa/kelompok yang belum mengadakan kegiatan. Admin kelompok tidak diberi sorotan tentang desanya.
  const noEventLevels = [
    { level: "PPD", unit: "desa", show: scopeLevel !== "PPK" },
    { level: "PPK", unit: "kelompok", show: true },
  ]
  noEventLevels.forEach(({ level, unit, show }) => {
    const info = organizersWithoutEvents?.[level]
    if (!show || !info || !info.total) return
    const names = info.rows.map((row) => row.name)
    if (names.length === 0) {
      if (info.total > 1) items.push({ tone: "allEvents", text: `Semua ${unit} mengadakan kegiatan di periode ini` })
      return
    }
    attention.push({
      tone: "noEvents",
      text:
        info.total === 1
          ? `${names[0]} belum mengadakan kegiatan di periode ini`
          : `${names.length} dari ${info.total} ${unit} belum mengadakan kegiatan di periode ini: ${joinNames(names)}`,
      action: "kegiatan",
    })
  })

  return { praise: items.slice(0, MAX_PRAISE), attention }
}

// Sorotan capaian target materi bulan berjalan (data dari endpoint capaian).
// Ambang sama dengan kehadiran (LOW_RATE); kelompok/kategori kecil tidak dijadikan tertinggi/terendah.
export const buildCompletionHighlights = (completion) => {
  const praise = []
  const attention = []
  if (!completion || !completion.summary.withTarget) return { praise, attention }
  const { summary, target } = completion
  const month = `${MONTHS[target.month - 1]} ${target.year}`
  const rated = (rows) => (rows ?? []).filter((row) => row.completionRate !== null && row.generus >= MIN_GENERUS)

  // Pembanding: kelompok kalau lebih dari satu, kalau tidak jenjang.
  const ppkRows = rated(completion.byPpk)
  const units = ppkRows.length > 1 ? ppkRows : rated(completion.byGradeGroup)
  const unitName = (row) => (ppkRows.length > 1 ? row.name : GRADE_GROUP_LABELS[row.id] ?? row.id)
  // naik paling tinggi dibanding bulan sebelumnya (aturan naik sama dengan kehadiran: selisih ≥ 1)
  const improved = units
    .map((row) => ({ row, change: rateChange(row.completionRate, row.previousCompletionRate) }))
    .filter((item) => item.change?.direction === "up")
    .sort((a, b) => b.change.delta - a.change.delta)[0]
  if (improved) {
    praise.push({
      tone: "improved",
      text: `Capaian ${unitName(improved.row)} naik paling tinggi dari bulan sebelumnya: ${formatRate(improved.row.previousCompletionRate)} ke ${formatRate(improved.row.completionRate)}`,
      action: "capaian",
    })
  }
  const best = [...units].sort((a, b) => b.completionRate - a.completionRate)[0]
  if (best && units.length > 1) {
    praise.push({ tone: "completionBest", text: `Capaian target tertinggi: ${unitName(best)} (${formatRate(best.completionRate)})`, action: "capaian" })
  }
  if (summary.complete > 0) {
    praise.push({ tone: "completionBest", text: `${formatNumber(summary.complete)} generus menuntaskan semua target ${month}`, action: "capaian" })
  } else if (summary.aboveThreshold > 0) {
    praise.push({
      tone: "completionBest",
      text: `${formatNumber(summary.aboveThreshold)} generus sudah mencapai ≥${LOW_RATE}% target ${month}`,
      action: "capaian",
    })
  }

  if (summary.notStarted > 0) {
    attention.push({
      tone: "completionWarn",
      text: `${formatNumber(summary.notStarted)} dari ${formatNumber(summary.withTarget)} generus belum mencapai satu pun target ${month}`,
      action: "capaian",
    })
  }
  const lowestCategory = rated(completion.byCategory).sort((a, b) => a.completionRate - b.completionRate)[0]
  if (lowestCategory && lowestCategory.completionRate < LOW_RATE) {
    attention.push({
      tone: "completionWarn",
      text: `Kategori materi dengan capaian terendah: ${lowestCategory.category} (${formatRate(lowestCategory.completionRate)})`,
      action: "capaian",
    })
  }
  const lowest = [...units].sort((a, b) => a.completionRate - b.completionRate)[0]
  if (lowest && units.length > 1 && lowest.completionRate < LOW_RATE) {
    attention.push({ tone: "completionWarn", text: `Capaian target terendah: ${unitName(lowest)} (${formatRate(lowest.completionRate)})`, action: "capaian" })
  }
  return { praise, attention }
}
const GRADE_GROUP_LABELS = { cr: "Cabe Rawit", pr: "Pra Remaja", rm: "Remaja", pn: "Pra Nikah", other: "Lainnya" }

function HighlightItem({ item, actions }) {
  const { Icon, color } = TONES[item.tone]
  const onAction = item.action ? actions[item.action] : null
  return (
    <Stack direction='row' spacing={1} alignItems='flex-start'>
      <Box sx={{ color, display: "flex", pt: 0.125 }}>
        <Icon sx={{ fontSize: 18 }} />
      </Box>
      <Typography variant='body2' sx={{ flex: 1 }}>
        {item.text}
      </Typography>
      {onAction && (
        <Button size='small' color='info' onClick={onAction} sx={{ py: 0, minWidth: 0, flexShrink: 0 }}>
          Lihat
        </Button>
      )}
    </Stack>
  )
}

function HighlightSection({ title, items, actions }) {
  return (
    <Box>
      <Typography variant='caption' color='text.secondary' fontWeight={600} sx={{ display: "block", mb: 0.75, textTransform: "uppercase", letterSpacing: 0.5 }}>
        {title}
      </Typography>
      <Stack spacing={1}>
        {items.map((item) => (
          <HighlightItem key={item.text} item={item} actions={actions} />
        ))}
      </Stack>
    </Box>
  )
}

// completionHighlights (opsional) ditambahkan di akhir tiap bagian, setelah sorotan kehadiran.
function HighlightsCard({ highlights, completionHighlights, onOpenWilayah, onOpenCapaian, onOpenKegiatan }) {
  const praise = [...(highlights?.praise ?? []), ...(completionHighlights?.praise ?? [])]
  const attention = [...(highlights?.attention ?? []), ...(completionHighlights?.attention ?? [])]
  const actions = { wilayah: onOpenWilayah, capaian: onOpenCapaian, kegiatan: onOpenKegiatan }
  if (!praise.length && !attention.length) return null
  return (
    <Card variant='outlined' sx={{ ...cardSx, mb: 2 }}>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
        <Typography variant='body1' fontWeight='bold' sx={{ mb: 1.25 }}>
          Sorotan
        </Typography>
        {praise.length > 0 && <HighlightSection title='Apresiasi' items={praise} actions={actions} />}
        {praise.length > 0 && attention.length > 0 && <Divider sx={{ my: 1.5 }} />}
        {attention.length > 0 && <HighlightSection title='Perlu perhatian' items={attention} actions={actions} />}
        <Typography variant='caption' color='text.disabled' sx={{ display: "block", mt: 1.25 }}>
          {completionHighlights?.praise.length || completionHighlights?.attention.length
            ? "Perubahan dibandingkan dengan periode sebelumnya yang sama panjangnya. Capaian memakai target bulan berjalan."
            : "Perubahan dibandingkan dengan periode sebelumnya yang sama panjangnya."}
        </Typography>
      </CardContent>
    </Card>
  )
}

export default HighlightsCard
