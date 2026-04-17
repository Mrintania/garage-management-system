const THAI_MONTHS = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
]

const THAI_MONTHS_SHORT = [
  "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
  "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.",
]

export function toThaiDate(date: Date | string | null | undefined): string {
  if (!date) return "-"
  const d = new Date(date)
  if (isNaN(d.getTime())) return "-"
  const day = d.getDate().toString().padStart(2, "0")
  const month = THAI_MONTHS[d.getMonth()]
  const year = d.getFullYear() + 543
  return `${day} ${month} ${year}`
}

export function toThaiDateShort(date: Date | string | null | undefined): string {
  if (!date) return "-"
  const d = new Date(date)
  if (isNaN(d.getTime())) return "-"
  const day = d.getDate().toString().padStart(2, "0")
  const month = THAI_MONTHS_SHORT[d.getMonth()]
  const year = d.getFullYear() + 543
  return `${day} ${month} ${year}`
}

export function toThaiDateTime(date: Date | string | null | undefined): string {
  if (!date) return "-"
  const d = new Date(date)
  if (isNaN(d.getTime())) return "-"
  const dateStr = toThaiDateShort(d)
  const time = d.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })
  return `${dateStr} ${time}`
}

export function fromThaiYear(year: number): number {
  return year - 543
}

export function thaiYearToCE(thaiYear: number): number {
  return thaiYear - 543
}

export function ceYearToThai(ceYear: number): number {
  return ceYear + 543
}

export function parseThaiDate(
  day: number,
  month: number, // 1-based
  thaiYear: number
): Date {
  return new Date(thaiYear - 543, month - 1, day)
}
