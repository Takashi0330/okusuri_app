import type { DateStr } from './types'

const DAY_MS = 86_400_000

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function fromParts(year: number, month: number, day: number): DateStr {
  return `${year}-${pad2(month)}-${pad2(day)}`
}

/**
 * 日付演算は UTC 上で行う。ローカル時刻で日を加減算すると、
 * 夏時間のある地域で 23 時間・25 時間の日が生まれて1日ずれる。
 */
function toUtcMs(date: DateStr): number {
  const parts = date.split('-')
  return Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
}

function fromUtcMs(ms: number): DateStr {
  const dt = new Date(ms)
  return fromParts(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate())
}

/**
 * 実時刻を論理日に変換する。
 * cutoffHour より前の深夜は前日として扱う（寝る前の薬を日付が変わってから飲むため）。
 */
export function toLogicalDate(now: Date, cutoffHour: number): DateStr {
  const calendarDate = fromParts(now.getFullYear(), now.getMonth() + 1, now.getDate())
  return now.getHours() < cutoffHour ? addDays(calendarDate, -1) : calendarDate
}

export function addDays(date: DateStr, days: number): DateStr {
  return fromUtcMs(toUtcMs(date) + days * DAY_MS)
}

/** from から to までの日数。to が過去なら負になる。 */
export function daysBetween(from: DateStr, to: DateStr): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / DAY_MS)
}

/** 'YYYY-MM-DD' → 'YYYY-MM' */
export function toMonthKey(date: DateStr): string {
  return date.slice(0, 7)
}

/** 'YYYY-MM' を月単位で前後に動かす。 */
export function shiftMonth(monthKey: string, months: number): string {
  const year = Number(monthKey.slice(0, 4))
  const month = Number(monthKey.slice(5, 7))
  const shifted = new Date(Date.UTC(year, month - 1 + months, 1))
  return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}`
}

export type MonthCell = {
  date: DateStr
  /** 0 = 日曜 〜 6 = 土曜 */
  weekday: number
  /** false なら前月・翌月からの埋め合わせ */
  inMonth: boolean
}

/** 'YYYY-MM' から日曜始まり7列のカレンダーグリッドを作る。 */
export function monthGrid(monthKey: string): MonthCell[] {
  const year = Number(monthKey.slice(0, 4))
  const month = Number(monthKey.slice(5, 7))
  const firstDay = fromParts(year, month, 1)
  const leadingBlanks = new Date(toUtcMs(firstDay)).getUTCDay()
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()

  const gridStart = addDays(firstDay, -leadingBlanks)
  const cellCount = Math.ceil((leadingBlanks + daysInMonth) / 7) * 7

  const cells: MonthCell[] = []
  for (let i = 0; i < cellCount; i++) {
    const date = addDays(gridStart, i)
    cells.push({ date, weekday: i % 7, inMonth: toMonthKey(date) === monthKey })
  }
  return cells
}
