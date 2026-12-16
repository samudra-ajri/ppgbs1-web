import { alpha, ButtonBase, Card, CardContent, Grid, Skeleton, Typography } from "@mui/material"
import { cardSx, formatNumber } from "./presenceDashboardHelper"

const SECTIONS = [
  // PPG hanya satu penyelenggara: kotaknya selebar kartu
  { level: "PPG", label: "Kegiatan PPG", fullWidth: true },
  { level: "PPD", label: "Kegiatan per PPD" },
  { level: "PPK", label: "Kegiatan per PPK" },
]

// Kotak penyelenggara: nama + jumlah kegiatan. Kotak yang punya kegiatan bisa diketuk untuk
// menyaring daftar kegiatan; ketuk lagi untuk menghapus. Kotak 0 kegiatan diredupkan dan tidak bisa diketuk.
// showPpd: nama desa di bawah nama kelompok (saat cakupan lebih dari satu desa).
function OrganizerTile({ row, showPpd, isSelected, onSelect }) {
  const hasEvents = row.events > 0
  const canSelect = hasEvents && Boolean(onSelect)
  return (
    <ButtonBase
      disabled={!canSelect}
      onClick={canSelect ? () => onSelect(row.name) : undefined}
      aria-pressed={canSelect ? isSelected : undefined}
      aria-label={
        canSelect
          ? `${row.name}, ${formatNumber(row.events)} kegiatan. ${isSelected ? "Ketuk untuk menghapus filter" : "Ketuk untuk menampilkan kegiatannya"}`
          : `${row.name}, belum ada kegiatan`
      }
      sx={{
        display: "block",
        width: "100%",
        height: "100%",
        textAlign: "left",
        p: 1.25,
        borderRadius: 2,
        border: 1.5,
        borderColor: isSelected ? "info.main" : "transparent",
        bgcolor: (theme) => (isSelected ? alpha(theme.palette.info.main, 0.08) : theme.palette.grey[50]),
        transition: "border-color 0.15s, background-color 0.15s",
        "&:hover": canSelect ? { borderColor: isSelected ? "info.main" : "grey.300" } : undefined,
      }}
    >
      <Typography variant='caption' fontWeight={700} color={hasEvents ? "text.primary" : "text.disabled"} noWrap sx={{ display: "block" }}>
        {row.name}
      </Typography>
      {showPpd && row.ppd && (
        <Typography
          variant='caption'
          color={hasEvents ? "text.secondary" : "text.disabled"}
          noWrap
          sx={{ display: "block", lineHeight: 1.3 }}
        >
          {row.ppd}
        </Typography>
      )}
      <Typography
        variant='h6'
        fontWeight='bold'
        color={hasEvents ? "text.primary" : "text.disabled"}
        sx={{ lineHeight: 1.3, fontVariantNumeric: "tabular-nums" }}
      >
        {formatNumber(row.events)}
        <Typography component='span' variant='caption' color={hasEvents ? "text.secondary" : "text.disabled"} sx={{ ml: 0.5 }}>
          kegiatan
        </Typography>
      </Typography>
    </ButtonBase>
  )
}

// Satu kartu per tingkat penyelenggara, hanya berisi kotak (nama kotak sudah memuat tingkatnya);
// label hanya untuk pembaca layar.
function OrganizerSection({ label, rows, fullWidth = false, showPpd, selected, onSelect, isLoading }) {
  return (
    <Card
      variant='outlined'
      component='section'
      aria-label={label}
      sx={{ ...cardSx, mb: 2, opacity: isLoading ? 0.5 : 1, transition: "opacity 0.2s" }}
    >
      <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
        <Grid container spacing={1}>
          {rows.map((row) => (
            <Grid item xs={fullWidth ? 12 : 6} sm={fullWidth ? 12 : 4} md={fullWidth ? 12 : 3} key={row.name}>
              <OrganizerTile row={row} showPpd={showPpd} isSelected={row.name === selected} onSelect={onSelect} />
            </Grid>
          ))}
        </Grid>
      </CardContent>
    </Card>
  )
}

// Jumlah kegiatan per organisasi penyelenggara untuk seluruh periode, satu kartu per tingkat
// (PPG, tiap PPD, tiap PPK; tingkat yang tidak dipilih di filter tidak tampil), urut kegiatan terbanyak.
// Desa/kelompok di cakupan yang belum mengadakan kegiatan ikut ditampilkan (0, paling akhir).
// Kegiatan dihitung dari kehadiran generus yang lolos filter.
function OrganizerCards({ data, isLoading, showPpd, selected = null, onSelect }) {
  const byOrganizer = data?.byOrganizer
  const sections = SECTIONS.map((section) => ({ ...section, rows: byOrganizer?.[section.level] ?? [] })).filter(
    (section) => section.rows.length > 0,
  )

  if (!data) {
    if (!isLoading) return null
    return SECTIONS.map((section) => <Skeleton key={section.level} variant='rounded' height={120} sx={{ mb: 2, borderRadius: 2 }} />)
  }

  return sections.map((section) => (
    <OrganizerSection
      key={section.level}
      label={section.label}
      fullWidth={section.fullWidth}
      rows={section.rows}
      showPpd={showPpd && section.level === "PPK"}
      selected={selected}
      onSelect={onSelect}
      isLoading={isLoading && data.page === 1}
    />
  ))
}

export default OrganizerCards
