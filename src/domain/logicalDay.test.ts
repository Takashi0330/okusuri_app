import { describe, expect, test } from 'vitest'
import { addDays, daysBetween, monthGrid, shiftMonth, toLogicalDate, toMonthKey } from './logicalDay'

describe('shiftMonth', () => {
  test('翌月へ進む', () => {
    expect(shiftMonth('2026-08', 1)).toBe('2026-09')
  })

  test('前月へ戻る', () => {
    expect(shiftMonth('2026-08', -1)).toBe('2026-07')
  })

  test('年をまたいで進む', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
  })

  test('年をまたいで戻る', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
  })
})

describe('toLogicalDate', () => {
  test('日中の時刻はその日の日付になる', () => {
    expect(toLogicalDate(new Date(2026, 7, 10, 14, 30), 4)).toBe('2026-08-10')
  })

  test('境界時刻より前の深夜は前日として扱う', () => {
    // 寝る前の薬を日付が変わってから飲んだケース
    expect(toLogicalDate(new Date(2026, 7, 10, 0, 30), 4)).toBe('2026-08-09')
    expect(toLogicalDate(new Date(2026, 7, 10, 3, 59), 4)).toBe('2026-08-09')
  })

  test('境界時刻ちょうどはその日になる', () => {
    expect(toLogicalDate(new Date(2026, 7, 10, 4, 0), 4)).toBe('2026-08-10')
  })

  test('月をまたぐ深夜は前月末日になる', () => {
    expect(toLogicalDate(new Date(2026, 8, 1, 2, 0), 4)).toBe('2026-08-31')
  })

  test('年をまたぐ深夜は前年末日になる', () => {
    expect(toLogicalDate(new Date(2027, 0, 1, 1, 0), 4)).toBe('2026-12-31')
  })

  test('境界時刻が0なら深夜でも当日のまま', () => {
    expect(toLogicalDate(new Date(2026, 7, 10, 0, 30), 0)).toBe('2026-08-10')
  })

  test('1桁の月日はゼロ埋めされる', () => {
    expect(toLogicalDate(new Date(2026, 0, 5, 12, 0), 4)).toBe('2026-01-05')
  })
})

describe('addDays', () => {
  test('日をまたいで加算する', () => {
    expect(addDays('2026-08-10', 1)).toBe('2026-08-11')
  })

  test('月末をまたいで加算する', () => {
    expect(addDays('2026-08-31', 1)).toBe('2026-09-01')
  })

  test('負の値で減算できる', () => {
    expect(addDays('2026-09-01', -1)).toBe('2026-08-31')
  })

  test('うるう年の2月29日を正しく扱う', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2028-02-29', 1)).toBe('2028-03-01')
  })

  test('平年の2月は28日で終わる', () => {
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01')
  })

  test('0を足すと同じ日付を返す', () => {
    expect(addDays('2026-08-10', 0)).toBe('2026-08-10')
  })
})

describe('daysBetween', () => {
  test('同じ日なら0', () => {
    expect(daysBetween('2026-08-10', '2026-08-10')).toBe(0)
  })

  test('月をまたぐ差を数える', () => {
    expect(daysBetween('2026-08-31', '2026-09-02')).toBe(2)
  })

  test('逆順なら負の値になる', () => {
    expect(daysBetween('2026-09-02', '2026-08-31')).toBe(-2)
  })
})

describe('toMonthKey', () => {
  test('年月部分を取り出す', () => {
    expect(toMonthKey('2026-08-10')).toBe('2026-08')
  })
})

describe('monthGrid', () => {
  test('日曜始まりの7列グリッドを返す', () => {
    const grid = monthGrid('2026-08')
    expect(grid.length % 7).toBe(0)
    expect(grid[0]?.weekday).toBe(0)
  })

  test('月の全日を含む', () => {
    const grid = monthGrid('2026-08')
    const inMonth = grid.filter((cell) => cell.inMonth)
    expect(inMonth.length).toBe(31)
    expect(inMonth[0]?.date).toBe('2026-08-01')
    expect(inMonth.at(-1)?.date).toBe('2026-08-31')
  })

  test('先頭は前月の日で埋められる', () => {
    // 2026-08-01 は土曜日なので、日曜始まりだと前に6日分入る
    const grid = monthGrid('2026-08')
    expect(grid[0]?.date).toBe('2026-07-26')
    expect(grid[0]?.inMonth).toBe(false)
    expect(grid[6]?.date).toBe('2026-08-01')
  })

  test('月初が日曜の月でも先頭が欠けない', () => {
    // 2026-02-01 は日曜日
    const grid = monthGrid('2026-02')
    expect(grid[0]?.date).toBe('2026-02-01')
    expect(grid[0]?.inMonth).toBe(true)
  })

  test('末尾は翌月の日で埋められグリッドが揃う', () => {
    const grid = monthGrid('2026-08')
    expect(grid.at(-1)?.inMonth).toBe(false)
    expect(grid.at(-1)?.weekday).toBe(6)
  })
})
