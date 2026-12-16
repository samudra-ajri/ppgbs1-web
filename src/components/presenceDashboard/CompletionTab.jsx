import { useState } from "react"
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Card,
  CardContent,
  Chip,
  Collapse,
  Divider,
  Grid,
  MenuItem,
  TextField,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material"
import ChevronIcon from "@mui/icons-material/ChevronRightRounded"
import ExpandIcon from "@mui/icons-material/ExpandMoreRounded"
import CompletionTrendChart from "./CompletionTrendChart"
import RateChange from "./RateChange"
import { Delta } from "./SummaryCards"
import { GRADE_GROUPS, LOW_RATE, cardSx, formatNumber, formatRate, rateColor, sortGradeRows } from "./presenceDashboardHelper"

const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]
export const COMPLETION_SORT_OPTIONS = [
  { id: "asc", label: "Terendah" },
  { id: "desc", label: "Tertinggi" },
]
const ORGANIZATION_LIMIT = 10

const rateSx = (rate) => {
  const color = rateColor(rate)
  return {
    color: color === "inherit" ? "text.secondary" : `${color}.main`,
    fontVariantNumeric: "tabular-nums",
  }
}

// Satu bar capaian (bukan hadir/izin/alpa): sisa target berwarna abu-abu.
function ProgressBar({ rate, height = 6 }) {
  const color = rateColor(rate)
  return (
    <Box
      sx={{
        height,
        borderRadius: height,
        bgcolor: "grey.200",
        overflow: "hidden",
      }}
    >
      <Box
        sx={{
          width: `${Math.min(Math.max(rate ?? 0, 0), 100)}%`,
          height: "100%",
          bgcolor: color === "inherit" ? "grey.400" : `${color}.main`,
          borderRadius: height,
        }}
      />
    </Box>
  )
}

function CompletionRow({ label, rate, previousRate, meta, onClick, action = "chevron", isExpanded = false }) {
  const content = (
    <Box sx={{ width: "100%", py: 1.25, textAlign: "left" }}>
      <Stack direction='row' alignItems='center' spacing={1} sx={{ mb: 0.75 }}>
        <Typography variant='body2' fontWeight={600} sx={{ flex: 1, minWidth: 0 }} noWrap>
          {label}
        </Typography>
        <Typography variant='body2' fontWeight='bold' sx={rateSx(rate)}>
          {formatRate(rate)}
        </Typography>
        {onClick && action === "chevron" && <ChevronIcon fontSize='small' sx={{ color: "text.disabled", mr: -0.5 }} />}
        {onClick && action === "expand" && (
          <ExpandIcon
            fontSize='small'
            sx={{
              color: "text.disabled",
              mr: -0.5,
              transform: isExpanded ? "rotate(180deg)" : "none",
              transition: "transform 0.2s",
            }}
          />
        )}
      </Stack>
      <ProgressBar rate={rate} />
      {(meta || previousRate !== undefined) && (
        <Stack direction='row' alignItems='center' spacing={1} sx={{ mt: 0.5 }}>
          <Typography variant='caption' color='text.secondary' sx={{ flex: 1, minWidth: 0 }} noWrap>
            {meta}
          </Typography>
          <RateChange rate={rate} previousRate={previousRate} />
        </Stack>
      )}
    </Box>
  )
  if (!onClick) return content
  return (
    <ButtonBase
      onClick={onClick}
      sx={{ width: "100%", borderRadius: 1, display: "block" }}
      aria-label={action === "expand" ? `${isExpanded ? "Tutup" : "Buka"} rincian ${label}` : `Lihat detail ${label}`}
      aria-expanded={action === "expand" ? isExpanded : undefined}
    >
      {content}
    </ButtonBase>
  )
}

const generusMeta = (row) => {
  const parts = [`${formatNumber(row.generus)} generus`]
  if (row.withTarget > 0) parts.push(`${formatNumber(row.aboveThreshold)} mencapai ≥${LOW_RATE}%`)
  return parts.join(" · ")
}

// rows: [{ completionRate, generus, ... }]; getChildren = baris bisa dibuka (jenjang -> kelas).
function CompletionListCard({
  title,
  subtitle,
  rows,
  getKey,
  getLabel,
  getMeta = generusMeta,
  onRowClick,
  limit,
  getChildren,
  getChildLabel,
  getChildMeta,
}) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [openRows, setOpenRows] = useState([])
  const toggleRow = (key) => setOpenRows((prev) => (prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]))
  const isLimited = Boolean(limit) && rows.length > limit
  const visibleRows = isLimited && !isExpanded ? rows.slice(0, limit) : rows

  return (
    <Card variant='outlined' sx={{ ...cardSx, mb: 2 }}>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 1 } }}>
        <Typography variant='body1' fontWeight='bold'>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant='caption' color='text.secondary'>
            {subtitle}
          </Typography>
        )}
        <Divider sx={{ mt: 1 }} />
        {rows.length === 0 && (
          <Typography variant='body2' color='text.secondary' sx={{ py: 2 }}>
            Belum ada data.
          </Typography>
        )}
        {visibleRows.map((row, index) => {
          const key = getKey(row)
          const children = getChildren ? getChildren(row) : []
          const isOpen = openRows.includes(key)
          return (
            <Box key={key}>
              {index > 0 && <Divider />}
              <CompletionRow
                label={getLabel(row)}
                rate={row.completionRate}
                previousRate={row.previousCompletionRate}
                meta={getMeta(row)}
                onClick={children.length > 0 ? () => toggleRow(key) : onRowClick ? () => onRowClick(row) : null}
                action={children.length > 0 ? "expand" : "chevron"}
                isExpanded={isOpen}
              />
              {children.length > 0 && (
                <Collapse in={isOpen} unmountOnExit>
                  <Box
                    sx={{
                      pl: 2,
                      borderLeft: "2px solid",
                      borderColor: "divider",
                      mb: 1,
                    }}
                  >
                    {children.map((child, childIndex) => (
                      <Box key={getChildLabel(child)}>
                        {childIndex > 0 && <Divider />}
                        <CompletionRow
                          label={getChildLabel(child)}
                          rate={child.completionRate}
                          previousRate={child.previousCompletionRate}
                          meta={getChildMeta(child)}
                        />
                      </Box>
                    ))}
                  </Box>
                </Collapse>
              )}
            </Box>
          )
        })}
        {isLimited && (
          <>
            <Divider />
            <Button fullWidth size='small' color='info' sx={{ mt: 0.5 }} onClick={() => setIsExpanded((value) => !value)}>
              {isExpanded ? "Tampilkan lebih sedikit" : `Lihat semua (${formatNumber(rows.length)})`}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  )
}

export const formatTargetMonth = (target) => `${MONTHS[target.month - 1]} ${target.year}`
const targetKey = (target) => `${target.year}-${target.month}`

// Pilihan bulan: bulan yang punya target (dari server) + bulan berjalan, terbaru dulu.
function TargetMonthSelect({ value, options, currentMonth, onChange, disabled }) {
  const merged = [...options]
  ;[currentMonth, value].forEach((item) => {
    if (item && !merged.some((option) => targetKey(option) === targetKey(item))) merged.push(item)
  })
  merged.sort((a, b) => b.year - a.year || b.month - a.month)
  return (
    <TextField
      select
      size='small'
      label='Bulan target'
      value={targetKey(value)}
      disabled={disabled}
      onChange={(event) => onChange(merged.find((option) => targetKey(option) === event.target.value))}
      sx={{ mb: 2, minWidth: 200 }}
    >
      {merged.map((option) => (
        <MenuItem key={targetKey(option)} value={targetKey(option)}>
          {formatTargetMonth(option)}
          {currentMonth && targetKey(option) === targetKey(currentMonth) ? " (bulan ini)" : ""}
        </MenuItem>
      ))}
    </TextField>
  )
}

function SummaryCard({ data }) {
  const { summary, target, targetMaterials, threshold } = data
  const percentOf = (value) => (summary.withTarget ? formatRate(Math.round((value / summary.withTarget) * 1000) / 10) : "-")
  const tiles = [
    {
      key: "above",
      label: `Mencapai ≥${threshold}%`,
      value: summary.aboveThreshold,
    },
    { key: "complete", label: "Tuntas 100%", value: summary.complete },
  ]
  return (
    <Card variant='outlined' sx={{ ...cardSx, mb: 2 }}>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
        <Typography variant='body2' color='text.secondary'>
          {`Capaian target ${formatTargetMonth(target)}`}
        </Typography>
        <Typography variant='h4' fontWeight='bold' sx={{ ...rateSx(summary.completionRate), lineHeight: 1.3 }}>
          {formatRate(summary.completionRate)}
        </Typography>
        <Typography variant='caption' color='text.secondary' sx={{ display: "block", mb: 1 }}>
          {`Rata-rata capaian ${formatNumber(summary.withTarget)} generus · ${formatNumber(targetMaterials)} materi ditargetkan`}
        </Typography>
        <Delta
          rate={summary.completionRate}
          previousRate={data.previous?.completionRate}
          periodLabel={data.previous ? `bulan sebelumnya (${formatTargetMonth(data.previous)})` : "bulan sebelumnya"}
        />
        <Box sx={{ mt: 1 }}>
          <ProgressBar rate={summary.completionRate} height={10} />
        </Box>
        <Grid container spacing={1.5} sx={{ mt: 0.5 }}>
          {tiles.map((tile) => (
            <Grid item xs={6} key={tile.key}>
              <Box
                sx={{
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: "grey.50",
                  height: "100%",
                }}
              >
                <Typography variant='caption' color='text.secondary' fontWeight={600}>
                  {tile.label}
                </Typography>
                <Typography variant='h6' fontWeight='bold' sx={{ lineHeight: 1.3, fontVariantNumeric: "tabular-nums" }}>
                  {percentOf(tile.value)}
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  {`${formatNumber(tile.value)} dari ${formatNumber(summary.withTarget)} generus`}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>
        {summary.generus > summary.withTarget && (
          <Typography variant='caption' color='text.secondary' sx={{ display: "block", mt: 1 }}>
            {`${formatNumber(summary.generus - summary.withTarget)} generus belum punya target untuk kelasnya di bulan ini.`}
          </Typography>
        )}
      </CardContent>
    </Card>
  )
}

function GenerusListCard({ generus, isLoading, sort, onChangeSort, onShowMore, showPpd }) {
  const rows = generus?.data ?? []
  const remaining = Math.max((generus?.total ?? 0) - rows.length, 0)
  return (
    <Card variant='outlined' sx={{ ...cardSx, mb: 2 }}>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 1.5 } }}>
        <Typography variant='body1' fontWeight='bold'>
          Capaian per Generus
        </Typography>
        <Typography variant='caption' color='text.secondary'>
          {`${formatNumber(generus?.total ?? 0)} generus. Materi tercapai dari target kelasnya di bulan terpilih.`}
        </Typography>
        <Stack direction='row' spacing={0.75} sx={{ mt: 1 }} alignItems='center'>
          <Typography variant='caption' color='text.secondary'>
            Urutkan:
          </Typography>
          {COMPLETION_SORT_OPTIONS.map((option) => (
            <Chip
              key={option.id}
              size='small'
              color='info'
              label={option.label}
              variant={option.id === sort ? "filled" : "outlined"}
              onClick={() => onChangeSort(option.id)}
            />
          ))}
        </Stack>
        <Divider sx={{ mt: 1.5 }} />
        <Box
          sx={{
            opacity: isLoading && generus?.page === 1 ? 0.5 : 1,
            transition: "opacity 0.2s",
          }}
        >
          {rows.map((row, index) => (
            <Box key={row.userId}>
              {index > 0 && <Divider />}
              <CompletionRow
                label={row.userName ?? `Generus ${row.userId}`}
                rate={row.completionRate}
                previousRate={row.previousCompletionRate}
                meta={[
                  row.grade,
                  showPpd ? row.ppd : null,
                  row.ppk,
                  row.targeted ? `${formatNumber(row.completed)} dari ${formatNumber(row.targeted)} materi` : "belum ada target",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              />
            </Box>
          ))}
        </Box>
        {generus?.hasNextPage && (
          <Button fullWidth size='small' color='info' onClick={onShowMore} disabled={isLoading} sx={{ mt: 0.5 }}>
            {isLoading ? "Memuat..." : `Tampilkan lebih banyak (${formatNumber(remaining)} lagi)`}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

// Tab Capaian: target materi bulan berjalan. Filter wilayah & kelas berlaku;
// periode & penyelenggara kegiatan tidak (capaian tidak terikat kegiatan).
function CompletionTab({
  data,
  isLoading,
  error,
  onRetry,
  sort,
  onChangeSort,
  onShowMore,
  onPpdClick,
  onPpkClick,
  showPpd,
  target,
  currentMonth,
  onChangeTarget,
  trend,
  isLoadingTrend,
  trendError,
  onRetryTrend,
}) {
  // Daftar bulan disimpan dari respons terakhir supaya pilihan tetap ada saat memuat / gagal.
  const [knownMonths, setKnownMonths] = useState([])
  if (data?.targetMonths && data.targetMonths !== knownMonths) setKnownMonths(data.targetMonths)
  const monthSelect = (
    <TargetMonthSelect
      value={target}
      options={knownMonths}
      currentMonth={currentMonth}
      onChange={onChangeTarget}
      disabled={isLoading && !data}
    />
  )

  if (error) {
    return (
      <Box>
        {monthSelect}
        <Alert
          severity='warning'
          sx={{ mb: 2 }}
          action={
            <Button color='inherit' size='small' sx={{ whiteSpace: "nowrap" }} onClick={onRetry}>
              Coba lagi
            </Button>
          }
        >
          {error.charAt(0).toUpperCase() + error.slice(1)}
        </Alert>
      </Box>
    )
  }
  if (!data) {
    return (
      <Box>
        {monthSelect}
        <Skeleton variant='rounded' height={200} sx={{ mb: 2, borderRadius: 2 }} />
        <Skeleton variant='rounded' height={260} sx={{ borderRadius: 2 }} />
      </Box>
    )
  }

  const gradeGroupRows = [...GRADE_GROUPS, { id: "other", label: "Lainnya", grades: null }]
    .map((group) => {
      const row = data.byGradeGroup.find((item) => item.id === group.id)
      if (!row) return null
      const children = sortGradeRows(
        data.byGrade.filter((item) =>
          group.grades ? group.grades.includes(item.grade) : !GRADE_GROUPS.some((other) => other.grades.includes(item.grade)),
        ),
      )
      return { ...row, label: group.label, children }
    })
    .filter(Boolean)

  return (
    <Box
      sx={{
        opacity: isLoading && data.generus.page === 1 ? 0.5 : 1,
        transition: "opacity 0.2s",
      }}
    >
      {monthSelect}
      <SummaryCard data={data} />
      <Typography variant='caption' color='text.secondary' sx={{ display: "block", mt: -1, mb: 2, px: 0.5 }}>
        Filter periode dan penyelenggara kegiatan tidak berlaku di tab ini. Persentase adalah rata-rata capaian tiap generus, sehingga
        jenjang dengan target panjang tidak mendominasi.
      </Typography>
      <CompletionTrendChart
        data={trend}
        isLoading={isLoadingTrend}
        error={trendError}
        onRetry={onRetryTrend}
        target={target}
        onSelectMonth={onChangeTarget}
      />
      <CompletionListCard
        title='Capaian per Jenjang'
        subtitle='Ketuk jenjang untuk melihat rincian per kelas.'
        rows={gradeGroupRows}
        getKey={(row) => row.id}
        getLabel={(row) => row.label}
        getChildren={(row) => row.children}
        getChildLabel={(row) => row.grade}
        getChildMeta={(row) => `${formatNumber(row.generus)} generus · ${formatNumber(row.targetPerGenerus)} materi target per generus`}
      />
      <CompletionListCard
        title='Capaian per Kategori Materi'
        subtitle='Rata-rata capaian generus yang punya target di kategori itu.'
        rows={data.byCategory}
        getKey={(row) => `${row.subject}/${row.category}`}
        getLabel={(row) => row.category}
        getMeta={(row) =>
          `${row.subject} · ${formatNumber(row.generus)} generus · ±${formatNumber(row.targetPerGenerus)} materi per generus`
        }
      />
      {data.byPpd && (
        <CompletionListCard
          title='Capaian per Desa'
          subtitle='Diurutkan dari capaian terendah. Ketuk untuk melihat detail.'
          rows={data.byPpd}
          getKey={(row) => row.name}
          getLabel={(row) => row.name}
          onRowClick={onPpdClick}
          limit={ORGANIZATION_LIMIT}
        />
      )}
      {data.byPpk && (
        <CompletionListCard
          title='Capaian per Kelompok'
          subtitle='Diurutkan dari capaian terendah. Ketuk untuk melihat detail.'
          rows={data.byPpk}
          getKey={(row) => `${row.ppd}/${row.name}`}
          getLabel={(row) => row.name}
          getMeta={(row) => (showPpd ? `${row.ppd} · ${generusMeta(row)}` : generusMeta(row))}
          onRowClick={onPpkClick}
          limit={ORGANIZATION_LIMIT}
        />
      )}
      <GenerusListCard
        generus={data.generus}
        isLoading={isLoading}
        sort={sort}
        onChangeSort={onChangeSort}
        onShowMore={onShowMore}
        showPpd={showPpd}
      />
    </Box>
  )
}

export default CompletionTab
