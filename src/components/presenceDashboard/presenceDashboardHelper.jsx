import moment from "moment"
import { AdapterMoment } from "@mui/x-date-pickers/AdapterMoment"
import monthNames from "../../constants/monthNames"
import gradeShortEnum from "../../enums/gradeShortEnum"

export const STATUS_COLORS = {
  hadir: "success",
  izin: "warning",
  alpa: "error",
}

// Ambang warna persentase kehadiran
// Ambang "kehadiran rendah" (merah) — dipakai juga oleh kartu Sorotan.
export const LOW_RATE = 60
export const GOOD_RATE = 80

export const rateColor = (rate) => {
  if (rate === null || rate === undefined) return "inherit"
  if (rate >= GOOD_RATE) return "success"
  if (rate >= LOW_RATE) return "warning"
  return "error"
}

// Arah perubahan persentase dibanding periode sebelumnya. Selisih di bawah 1 dianggap sama,
// supaya fluktuasi kecil tidak tampil sebagai naik/turun. null kalau salah satu tanpa data.
const MIN_CHANGE = 1
export const rateChange = (rate, previousRate) => {
  if (rate === null || rate === undefined || previousRate === null || previousRate === undefined) return null
  const delta = Math.round((rate - previousRate) * 10) / 10
  if (Math.abs(delta) < MIN_CHANGE) return { direction: "flat", delta }
  return { direction: delta > 0 ? "up" : "down", delta }
}

export const formatNumber = (value) =>
  value === null || value === undefined ? "-" : Number(value).toLocaleString("id-ID")

export const formatRate = (rate) =>
  rate === null || rate === undefined ? "-" : `${rate.toLocaleString("id-ID")}%`

const shortMonth = (index) => monthNames[index].slice(0, 3)

const formatDay = (date) => `${date.date()} ${shortMonth(date.month())}`

// "2026-11-03" -> "3 Nov"; bulanan -> "Nov 26"
export const formatPeriodLabel = (period, interval) => {
  const date = moment(period, "YYYY-MM-DD")
  if (interval === "month") return `${shortMonth(date.month())} ${date.format("YY")}`
  return formatDay(date)
}

export const formatDateRange = (startDate, endDate) => {
  const start = moment(startDate, "YYYY-MM-DD")
  const end = moment(endDate, "YYYY-MM-DD")
  if (start.isSame(end, "day")) return `${formatDay(end)} ${end.year()}`
  const sameYear = start.year() === end.year()
  return `${formatDay(start)}${sameYear ? "" : ` ${start.year()}`} – ${formatDay(end)} ${end.year()}`
}

export const formatDateTime = (iso) => {
  if (!iso) return "-"
  const date = moment(iso)
  return `${formatDay(date)} ${date.year()}`
}

export const GRADE_OPTIONS = Object.values(gradeShortEnum)

// Jenjang kelas: memilih satu jenjang = memilih semua kelas di dalamnya.
export const GRADE_GROUPS = [
  { id: "cr", label: "Cabe Rawit", grades: ["Paud/TK", "CR1", "CR2", "CR3", "CR4", "CR5", "CR6"] },
  { id: "pr", label: "Pra Remaja", grades: ["PR1", "PR2", "PR3"] },
  { id: "rm", label: "Remaja", grades: ["RM1", "RM2", "RM3"] },
  { id: "pn", label: "Pra Nikah", grades: ["PN1", "PN2", "PN3", "PN4"] },
]

// Warna garis tren per jenjang: urutan kategori tetap (biru, oranye, aqua, kuning), lolos
// validator dataviz (CVD & normal vision). Kontras < 3:1 untuk sebagian warna, jadi grafik
// wajib memberi label teks (legenda berisi nama + nilai). Warna mengikuti jenjang, bukan urutan.
export const GRADE_GROUP_COLORS = {
  cr: "#257de0",
  pr: "#f47230",
  rm: "#00b894",
  pn: "#f2a600",
}

export const sortGrades = (grades) => [...grades].sort((a, b) => GRADE_OPTIONS.indexOf(a) - GRADE_OPTIONS.indexOf(b))

// Rekap kehadiran per jenjang dari baris per kelas ({ grade, hadir, izin, alpa, total }).
// Rumus persentase sama dengan server: hadir / total, dibulatkan 1 desimal.
// Kelas di luar daftar jenjang dikumpulkan di "Lainnya"; jenjang tanpa data tidak ditampilkan.
// generusByGroup: generus unik per jenjang dari server ({ cr, pr, rm, pn, other }); tidak dijumlah
// dari per kelas karena generus yang naik kelas di periode itu akan terhitung dua kali.
export const groupGradeRows = (gradeRows, generusByGroup = {}, previousRateByGroup = {}, eventsByGroup = {}) => {
  const groups = [...GRADE_GROUPS, { id: "other", label: "Lainnya", grades: null }]
  return groups
    .map((group) => {
      const children = sortGradeRows(
        gradeRows.filter((row) =>
          group.grades ? group.grades.includes(row.grade) : !GRADE_GROUPS.some((item) => item.grades.includes(row.grade)),
        ),
      )
      const sum = (key) => children.reduce((total, row) => total + (row[key] ?? 0), 0)
      const total = sum("total")
      return {
        id: group.id,
        label: group.label,
        generus: generusByGroup[group.id] ?? null,
        // kegiatan unik dari server; tidak dijumlahkan dari kelas karena satu kegiatan bisa diikuti banyak kelas
        events: eventsByGroup[group.id] ?? null,
        previousAttendanceRate: previousRateByGroup[group.id] ?? null,
        hadir: sum("hadir"),
        izin: sum("izin"),
        alpa: sum("alpa"),
        total,
        attendanceRate: total ? Math.round((sum("hadir") / total) * 1000) / 10 : null,
        children,
      }
    })
    .filter((group) => group.total > 0)
}

export const sortGradeRows = (rows) =>
  [...rows].sort((a, b) => GRADE_OPTIONS.indexOf(a.grade) - GRADE_OPTIONS.indexOf(b.grade))

// Ringkas daftar kelas untuk ditampilkan: jenjang yang terpilih penuh jadi satu label.
export const summarizeGrades = (grades) =>
  GRADE_GROUPS.flatMap((group) => {
    const picked = group.grades.filter((item) => grades.includes(item))
    if (picked.length === 0) return []
    if (picked.length === group.grades.length) return [{ key: group.id, label: group.label, grades: group.grades }]
    return picked.map((item) => ({ key: item, label: item, grades: [item] }))
  })

const today = () => moment().format("YYYY-MM-DD")
const daysAgo = (days) => moment().subtract(days - 1, "days").format("YYYY-MM-DD")

export const PERIOD_OPTIONS = [
  { id: "today", label: "Hari ini", range: () => ({ startDate: today(), endDate: today() }) },
  { id: "7d", label: "7 hari", range: () => ({ startDate: daysAgo(7), endDate: today() }) },
  { id: "30d", label: "30 hari", range: () => ({ startDate: daysAgo(30), endDate: today() }) },
  { id: "90d", label: "3 bulan", range: () => ({ startDate: daysAgo(90), endDate: today() }) },
  { id: "ytd", label: "Tahun ini", range: () => ({ startDate: moment().startOf("year").format("YYYY-MM-DD"), endDate: today() }) },
  { id: "12m", label: "12 bulan", range: () => ({ startDate: moment().subtract(11, "months").startOf("month").format("YYYY-MM-DD"), endDate: today() }) },
]

// Periode bebas dari drawer filter. Batas 3 tahun mengikuti batas server.
export const CUSTOM_PERIOD_ID = "custom"
export const DATE_FORMAT = "YYYY-MM-DD"
export const MAX_CUSTOM_RANGE_YEARS = 3

// Locale Indonesia untuk date picker, didefinisikan di sini (bukan import "moment/locale/id"):
// di bundle Vite file locale itu menempel ke instance moment CommonJS yang berbeda dari yang
// dipakai aplikasi & adapter, sehingga tidak pernah terbaca. Minggu dimulai Senin.
export const PICKER_LOCALE = "id"
const ID_LOCALE = {
  months: "Januari_Februari_Maret_April_Mei_Juni_Juli_Agustus_September_Oktober_November_Desember".split("_"),
  monthsShort: "Jan_Feb_Mar_Apr_Mei_Jun_Jul_Agu_Sep_Okt_Nov_Des".split("_"),
  weekdays: "Minggu_Senin_Selasa_Rabu_Kamis_Jumat_Sabtu".split("_"),
  weekdaysShort: "Min_Sen_Sel_Rab_Kam_Jum_Sab".split("_"),
  weekdaysMin: "Mg_Sn_Sl_Rb_Km_Jm_Sb".split("_"),
  longDateFormat: {
    LT: "HH.mm",
    LTS: "HH.mm.ss",
    L: "DD/MM/YYYY",
    LL: "D MMMM YYYY",
    LLL: "D MMMM YYYY [pukul] HH.mm",
    LLLL: "dddd, D MMMM YYYY [pukul] HH.mm",
  },
  week: { dow: 1, doy: 4 },
}
// defineLocale/updateLocale otomatis menjadikan locale itu global; kembalikan ke locale
// sebelumnya supaya format tanggal di halaman lain tidak ikut berubah.
const previousLocale = moment.locale()
if (moment.locales().includes(PICKER_LOCALE)) moment.updateLocale(PICKER_LOCALE, ID_LOCALE)
else moment.defineLocale(PICKER_LOCALE, ID_LOCALE)
moment.locale(previousLocale)

// @date-io/moment mengambil nama hari dari locale global moment dan menyusun minggu dengan
// locale tanggal yang dioper, sehingga header tetap "S M T W ..." dan mulai Minggu.
// Paksa keduanya memakai locale adapter: header jadi "S S R K J S M" (Senin ... Minggu).
export class AdapterMomentId extends AdapterMoment {
  constructor(options = {}) {
    super({ ...options, locale: options.locale ?? PICKER_LOCALE, instance: options.instance ?? moment })
    const getWeekArray = this.getWeekArray
    this.getWeekdays = () => this.moment.localeData(this.locale).weekdaysShort(true)
    this.getWeekArray = (date) => getWeekArray(date.clone().locale(this.locale))
  }
}

// @mui/x-date-pickers v5 belum punya terjemahan bahasa Indonesia bawaan.
export const PICKER_LOCALE_TEXT = {
  previousMonth: "Bulan sebelumnya",
  nextMonth: "Bulan berikutnya",
  openPreviousView: "buka tampilan sebelumnya",
  openNextView: "buka tampilan berikutnya",
  calendarViewSwitchingButtonAriaLabel: (view) =>
    view === "year" ? "tampilan tahun terbuka, beralih ke kalender" : "tampilan kalender terbuka, beralih ke tahun",
  inputModeToggleButtonAriaLabel: (isKeyboardInputOpen) =>
    isKeyboardInputOpen ? "input teks terbuka, beralih ke kalender" : "kalender terbuka, beralih ke input teks",
  start: "Mulai",
  end: "Selesai",
  cancelButtonLabel: "Batal",
  clearButtonLabel: "Hapus",
  okButtonLabel: "OK",
  todayButtonLabel: "Hari ini",
  datePickerDefaultToolbarTitle: "Pilih tanggal",
  dateRangePickerDefaultToolbarTitle: "Pilih rentang tanggal",
  openDatePickerDialogue: (rawValue, utils) =>
    rawValue && utils.isValid(utils.date(rawValue))
      ? `Pilih tanggal, tanggal terpilih ${utils.format(utils.date(rawValue), "fullDate")}`
      : "Pilih tanggal",
  dateTableLabel: "pilih tanggal",
}

export const cardSx = {
  borderRadius: 2,
  boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
}
