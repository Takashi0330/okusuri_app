import { describe, expect, test } from 'vitest'
import { formatDayLabel, formatDayShort, formatMonthLabel, formatTime, weekdayOf } from './formatting'

describe('weekdayOf', () => {
  test('日曜を0として曜日を返す', () => {
    expect(weekdayOf('2026-08-09')).toBe(0) // 日
    expect(weekdayOf('2026-08-10')).toBe(1) // 月
    expect(weekdayOf('2026-08-15')).toBe(6) // 土
  })
})

describe('formatDayLabel', () => {
  test('月日と曜日を返す', () => {
    expect(formatDayLabel('2026-08-10')).toBe('8月10日(月)')
  })

  test('月日のゼロ埋めは外す', () => {
    expect(formatDayLabel('2026-01-05')).toBe('1月5日(月)')
  })
})

describe('formatDayShort', () => {
  test('スラッシュ区切りの短い表記を返す', () => {
    expect(formatDayShort('2026-08-10')).toBe('8/10')
  })
})

describe('formatMonthLabel', () => {
  test('年月を返す', () => {
    expect(formatMonthLabel('2026-08')).toBe('2026年8月')
  })
})

describe('formatTime', () => {
  test('端末のローカル時刻を時:分で返す', () => {
    const iso = new Date(2026, 7, 10, 8, 15).toISOString()
    expect(formatTime(iso)).toBe('08:15')
  })

  test('午後もゼロ埋め24時間表記になる', () => {
    const iso = new Date(2026, 7, 10, 19, 5).toISOString()
    expect(formatTime(iso)).toBe('19:05')
  })

  test('空文字なら空文字を返す', () => {
    expect(formatTime('')).toBe('')
  })

  test('解釈できない値なら空文字を返す', () => {
    expect(formatTime('きのう')).toBe('')
  })
})
