import { useState } from "react"
import { Box, Button, ButtonBase, Card, CardContent, Collapse, Divider, Stack, Typography } from "@mui/material"
import ChevronIcon from "@mui/icons-material/ChevronRightRounded"
import ExpandIcon from "@mui/icons-material/ExpandMoreRounded"
import StatusBar from "./StatusBar"
import RateChange from "./RateChange"
import { cardSx, formatNumber, formatRate, rateColor } from "./presenceDashboardHelper"

// Keterangan bawaan: jumlah generus & kegiatan kalau tersedia (jumlah absensi tidak ditampilkan).
const hasValue = (value) => value !== null && value !== undefined
const defaultMeta = (row) => {
  const parts = []
  if (hasValue(row.generus)) parts.push(`${formatNumber(row.generus)} generus`)
  if (hasValue(row.events)) parts.push(`${formatNumber(row.events)} kegiatan`)
  return parts.length ? parts.join(" · ") : null
}

function BreakdownRow({ row, label, meta, onClick, action = "chevron", isExpanded = false }) {
  const color = rateColor(row.attendanceRate)
  const content = (
    <Box sx={{ width: "100%", py: 1.25, textAlign: "left" }}>
      <Stack direction='row' alignItems='center' spacing={1} sx={{ mb: 0.75 }}>
        <Typography variant='body2' fontWeight={600} sx={{ flex: 1, minWidth: 0 }} noWrap>
          {label}
        </Typography>
        <Typography
          variant='body2'
          fontWeight='bold'
          sx={{ color: color === "inherit" ? "text.secondary" : `${color}.main`, fontVariantNumeric: "tabular-nums" }}
        >
          {formatRate(row.attendanceRate)}
        </Typography>
        {onClick && action === "chevron" && <ChevronIcon fontSize='small' sx={{ color: "text.disabled", mr: -0.5 }} />}
        {onClick && action === "expand" && (
          <ExpandIcon
            fontSize='small'
            sx={{ color: "text.disabled", mr: -0.5, transform: isExpanded ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}
          />
        )}
      </Stack>
      <StatusBar hadir={row.hadir} izin={row.izin} alpa={row.alpa} height={6} showLegend compact />
      {(meta || row.previousAttendanceRate !== undefined) && (
        <Stack direction='row' alignItems='center' spacing={1} sx={{ mt: 0.5 }}>
          <Typography variant='caption' color='text.secondary' sx={{ flex: 1, minWidth: 0 }} noWrap>
            {meta}
          </Typography>
          <RateChange rate={row.attendanceRate} previousRate={row.previousAttendanceRate} />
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

// rows: [{ hadir, izin, alpa, total, attendanceRate, ... }]
// limit: jumlah baris awal; sisanya dibuka lewat tombol "Lihat semua".
// getChildren: baris bisa dibuka untuk menampilkan rinciannya (mis. jenjang -> kelas).
function BreakdownCard({
  title,
  subtitle,
  rows,
  getLabel,
  getKey,
  getMeta,
  onRowClick,
  limit,
  getChildren,
  getChildLabel,
  getChildMeta,
  emptyText = "Belum ada data.",
}) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [openRows, setOpenRows] = useState([])
  const toggleRow = (key) =>
    setOpenRows((prev) => (prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]))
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
        {rows.length === 0 ? (
          <Typography variant='body2' color='text.secondary' sx={{ py: 2 }}>
            {emptyText}
          </Typography>
        ) : (
          visibleRows.map((row, index) => {
            const key = getKey ? getKey(row) : getLabel(row)
            const children = getChildren ? getChildren(row) : []
            const isOpen = openRows.includes(key)
            return (
              <Box key={key}>
                {index > 0 && <Divider />}
                {children.length > 0 ? (
                  <>
                    <BreakdownRow
                      row={row}
                      label={getLabel(row)}
                      meta={getMeta ? getMeta(row) : defaultMeta(row)}
                      onClick={() => toggleRow(key)}
                      action='expand'
                      isExpanded={isOpen}
                    />
                    <Collapse in={isOpen} unmountOnExit>
                      <Box sx={{ pl: 2, borderLeft: "2px solid", borderColor: "divider", mb: 1 }}>
                        {children.map((child, childIndex) => (
                          <Box key={getChildLabel(child)}>
                            {childIndex > 0 && <Divider />}
                            <BreakdownRow
                              row={child}
                              label={getChildLabel(child)}
                              meta={getChildMeta ? getChildMeta(child) : defaultMeta(child)}
                            />
                          </Box>
                        ))}
                      </Box>
                    </Collapse>
                  </>
                ) : (
                  <BreakdownRow
                    row={row}
                    label={getLabel(row)}
                    meta={getMeta ? getMeta(row) : defaultMeta(row)}
                    onClick={onRowClick ? () => onRowClick(row) : null}
                  />
                )}
              </Box>
            )
          })
        )}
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

export default BreakdownCard
