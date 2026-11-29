import { monthName } from "../constants/monthNames"

export const targetLabel = (month) => `Target ${monthName(month)}`.trim()

// pesan progres target bulanan setelah capaian tersimpan
export const targetProgressMessage = ({ month, total, done }) => {
  const label = targetLabel(month)
  const remaining = total - done
  if (total > 0 && remaining <= 0) {
    return { completed: true, text: `Alhamdulillah! ${label} tuntas 100% 🎉` }
  }
  // dibulatkan ke bawah supaya tidak pernah tampil 100% padahal belum tuntas
  const percentage = total ? Math.floor((done / total) * 100) : 0
  return {
    completed: false,
    text: `${label} ${percentage}%, tinggal ${remaining} materi lagi`,
  }
}

export const toastOptions = (progress) =>
  progress.completed ? { icon: "🏆", autoClose: 6000 } : undefined
