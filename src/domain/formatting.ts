import type { DateStr } from './types'

/** 画面表示用の書式変換。曜日は Intl に頼らず自前で出して、環境差をなくす。 */

export const WEEKDAY_LABELS = ['日', '月', '火', '水', '木', '金', '土'] as const

function partsOf(date: DateStr): { year: number; month: number; day: number } {
  const parts = date.split('-')
  return { year: Number(parts[0]), month: Number(parts[1]), day: Number(parts[2]) }
}

/** 0 = 日曜 〜 6 = 土曜 */
export function weekdayOf(date: DateStr): number {
  const { year, month, day } = partsOf(date)
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay()
}

/** '2026-08-10' → '8月10日(月)' */
export function formatDayLabel(date: DateStr): string {
  const { month, day } = partsOf(date)
  return `${month}月${day}日(${WEEKDAY_LABELS[weekdayOf(date)]})`
}

/** '2026-08-10' → '8/10' */
export function formatDayShort(date: DateStr): string {
  const { month, day } = partsOf(date)
  return `${month}/${day}`
}

/** '2026-08' → '2026年8月' */
export function formatMonthLabel(monthKey: string): string {
  return `${Number(monthKey.slice(0, 4))}年${Number(monthKey.slice(5, 7))}月`
}

/** ISO8601 → 端末のローカル時刻 'HH:MM'。読み取れない値は空文字。 */
export function formatTime(isoTimestamp: string): string {
  if (isoTimestamp === '') return ''
  const at = new Date(isoTimestamp)
  if (Number.isNaN(at.getTime())) return ''
  return `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`
}
