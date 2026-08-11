import { describe, expect, test } from 'vitest'
import { CHARM_CAP, CHARM_EVERY_DAYS, computeProgress, RANKS, rankFor } from './progress'
import { makeAppData, makeMedication, makeRecord } from '../testing/factories'
import type { AppData } from './types'

/** 毎朝1錠だけ飲む薬を1件だけ持つデータを作る。 */
function dailyMorning(startDate: string, takenDates: string[]): AppData {
  return makeAppData({
    medications: [makeMedication({ id: 'a', slots: ['morning'], startDate })],
    records: takenDates.map((date) => makeRecord('a', date, 'morning')),
  })
}

/** from から days 日分の連続した日付を作る。 */
function dateRange(from: string, days: number): string[] {
  const [year, month, day] = from.split('-').map(Number)
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(Date.UTC(year as number, (month as number) - 1, (day as number) + i))
    return d.toISOString().slice(0, 10)
  })
}

describe('rankFor', () => {
  test('累計0日は最初のランク', () => {
    expect(rankFor(0).name).toBe('はじめまして')
  })

  test('必要日数ちょうどで次のランクになる', () => {
    const second = RANKS[1]
    expect(rankFor(second!.requiredDays).level).toBe(2)
    expect(rankFor(second!.requiredDays - 1).level).toBe(1)
  })

  test('最高ランクを超えても最高ランクのまま', () => {
    const top = RANKS.at(-1)!
    expect(rankFor(top.requiredDays + 9999).level).toBe(top.level)
  })
})

describe('computeProgress — 累計と連続', () => {
  test('薬が無ければすべて0', () => {
    const progress = computeProgress(makeAppData(), '2026-08-10')
    expect(progress).toMatchObject({ completedDays: 0, streak: 0, bestStreak: 0, charms: 0 })
    expect(progress.rank.level).toBe(1)
  })

  test('飲んだ日数が累計に積まれる', () => {
    const data = dailyMorning('2026-08-01', ['2026-08-01', '2026-08-02', '2026-08-03'])
    expect(computeProgress(data, '2026-08-03').completedDays).toBe(3)
  })

  test('連続して飲めば連続日数が伸びる', () => {
    const data = dailyMorning('2026-08-01', ['2026-08-01', '2026-08-02', '2026-08-03'])
    expect(computeProgress(data, '2026-08-03').streak).toBe(3)
  })

  test('当日をまだ飲んでいなくても連続は途切れない', () => {
    const data = dailyMorning('2026-08-01', ['2026-08-01', '2026-08-02'])
    expect(computeProgress(data, '2026-08-03').streak).toBe(2)
  })

  test('一部だけ飲んだ日は達成にならない', () => {
    const data = makeAppData({
      medications: [makeMedication({ id: 'a', slots: ['morning', 'evening'], startDate: '2026-08-01' })],
      records: [makeRecord('a', '2026-08-01', 'morning')],
    })
    expect(computeProgress(data, '2026-08-02').completedDays).toBe(0)
  })

  test('服用期間の外の日は連続を切らない', () => {
    // 08-05 で服用終了し、08-10 に別の薬を飲み始める。間の予定が無い日は無視される
    const data = makeAppData({
      medications: [
        makeMedication({ id: 'a', slots: ['morning'], startDate: '2026-08-04', endDate: '2026-08-05' }),
        makeMedication({ id: 'b', slots: ['morning'], startDate: '2026-08-10' }),
      ],
      records: [
        makeRecord('a', '2026-08-04', 'morning'),
        makeRecord('a', '2026-08-05', 'morning'),
        makeRecord('b', '2026-08-10', 'morning'),
      ],
    })
    expect(computeProgress(data, '2026-08-10').streak).toBe(3)
  })

  test('最高連続記録が残る', () => {
    // 4日連続 → 1日飛ばす → 1日。お守りが無いので連続は切れる
    const data = dailyMorning('2026-08-01', [
      '2026-08-01',
      '2026-08-02',
      '2026-08-03',
      '2026-08-04',
      '2026-08-06',
    ])
    const progress = computeProgress(data, '2026-08-06')
    expect(progress.bestStreak).toBe(4)
    expect(progress.streak).toBe(1)
  })
})

describe('computeProgress — お守り', () => {
  test(`達成${CHARM_EVERY_DAYS}日ごとに1個たまる`, () => {
    const dates = dateRange('2026-08-01', CHARM_EVERY_DAYS)
    const data = dailyMorning('2026-08-01', dates)
    expect(computeProgress(data, dates.at(-1)!).charms).toBe(1)
  })

  test(`達成${CHARM_EVERY_DAYS - 1}日ではまだたまらない`, () => {
    const dates = dateRange('2026-08-01', CHARM_EVERY_DAYS - 1)
    const data = dailyMorning('2026-08-01', dates)
    expect(computeProgress(data, dates.at(-1)!).charms).toBe(0)
  })

  test(`上限は${CHARM_CAP}個`, () => {
    const dates = dateRange('2026-01-01', CHARM_EVERY_DAYS * (CHARM_CAP + 3))
    const data = dailyMorning('2026-01-01', dates)
    expect(computeProgress(data, dates.at(-1)!).charms).toBe(CHARM_CAP)
  })

  test('お守りが身代わりになって連続が途切れない', () => {
    const all = dateRange('2026-08-01', CHARM_EVERY_DAYS + 2)
    const skipped = all[CHARM_EVERY_DAYS] // お守りを1個ためた直後の日を飲み忘れる
    const data = dailyMorning('2026-08-01', all.filter((date) => date !== skipped))

    const progress = computeProgress(data, all.at(-1)!)

    expect(progress.charms).toBe(0) // 使われた
    expect(progress.streak).toBe(CHARM_EVERY_DAYS + 1) // 飲み忘れた日以外は繋がっている
  })

  test('お守りが無い状態で飲み忘れると連続は0に戻る', () => {
    const data = dailyMorning('2026-08-01', ['2026-08-01', '2026-08-02', '2026-08-04'])
    expect(computeProgress(data, '2026-08-04').streak).toBe(1)
  })

  test('連続が途切れてもランクは下がらない', () => {
    const data = dailyMorning('2026-08-01', ['2026-08-01', '2026-08-02', '2026-08-03', '2026-08-05'])
    const progress = computeProgress(data, '2026-08-05')

    expect(progress.streak).toBe(1) // 途切れた
    expect(progress.completedDays).toBe(4) // 積み上げは残る
    expect(progress.rank.level).toBe(rankFor(4).level)
  })

  test('身代わりになった日は達成日数に数えない', () => {
    const all = dateRange('2026-08-01', CHARM_EVERY_DAYS + 2)
    const skipped = all[CHARM_EVERY_DAYS]
    const taken = all.filter((date) => date !== skipped)
    const data = dailyMorning('2026-08-01', taken)

    expect(computeProgress(data, all.at(-1)!).completedDays).toBe(taken.length)
  })
})

describe('computeProgress — 次のランクまで', () => {
  test('次のランクと残り日数が分かる', () => {
    const data = dailyMorning('2026-08-01', ['2026-08-01', '2026-08-02'])
    const progress = computeProgress(data, '2026-08-02')

    expect(progress.nextRank?.level).toBe(2)
    expect(progress.daysToNextRank).toBe(RANKS[1]!.requiredDays - 2)
  })

  test('最高ランクに到達したら次は無い', () => {
    const top = RANKS.at(-1)!
    const dates = dateRange('2025-01-01', top.requiredDays)
    const data = dailyMorning('2025-01-01', dates)
    const progress = computeProgress(data, dates.at(-1)!)

    expect(progress.rank.level).toBe(top.level)
    expect(progress.nextRank).toBeNull()
    expect(progress.daysToNextRank).toBe(0)
  })
})
