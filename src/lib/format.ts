// Форматы по правилам Tcell DS: телефон «+992 93 123 45 67», дата «20.01.2024», дробная часть через запятую.

/** Приводит ввод к 992XXXXXXXXX. Принимает 992…, +992… и 9 цифр местного номера; пробелы, скобки и дефисы игнорирует. */
export function normalizeMsisdn(input: string): string | null {
  const digits = input.replace(/[\s()+-]/g, '')
  if (!/^\d+$/.test(digits)) return null
  if (digits.length === 9) return `992${digits}`
  if (digits.length === 12 && digits.startsWith('992')) return digits
  return null
}

/** 992931234567 → «+992 93 123 45 67». Строку другой формы возвращает как есть. */
export function formatPhone(msisdn: string): string {
  const d = msisdn.replace(/\D/g, '')
  const local = d.length === 12 && d.startsWith('992') ? d.slice(3) : d.length === 9 ? d : null
  if (!local) return msisdn
  return `+992 ${local.slice(0, 2)} ${local.slice(2, 5)} ${local.slice(5, 7)} ${local.slice(7)}`
}

const pad = (n: number) => String(n).padStart(2, '0')

/** YYYY-MM-DD или RFC 3339 → «20.01.2024». Нераспознанную строку возвращает как есть. */
export function formatDate(value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T ])/.exec(value)
  return m ? `${m[3]}.${m[2]}.${m[1]}` : value
}

/** RFC 3339 → «20.01.2024, 14:05» в часовом поясе браузера. */
export function formatDateTime(value: string): string {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function formatNumber(n: number, digits = 0): string {
  return n.toLocaleString('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

/** 3725 → «1 ч 2 мин»; 45 → «45 с». */
export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} с`
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return h > 0 ? `${h} ч ${m} мин` : `${m} мин`
}

/** Координаты для показа: дробная часть через запятую, поэтому между числами точка с запятой. */
export const coordsText = (lat: number, lng: number) => `${formatNumber(lat, 6)}; ${formatNumber(lng, 6)}`
