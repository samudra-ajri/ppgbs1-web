const monthNames = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
]

// month berbasis 1 (1 = Januari), sama seperti filter bulan di halaman capaian
export const monthName = (month) => monthNames[Number(month) - 1] ?? ""

export default monthNames
