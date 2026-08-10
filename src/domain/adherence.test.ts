import { describe, expect, test } from 'vitest'
import { adherenceRate, doseStatesOn, summarizeDay } from './adherence'
import { makeAppData, makeMedication, makeRecord } from '../testing/factories'

describe('doseStatesOn', () => {
  test('記録があれば服用済みになり、服用時刻が読める', () => {
    const med = makeMedication({ id: 'a', slots: ['morning'] })
    const data = makeAppData({
      medications: [med],
      records: [makeRecord('a', '2026-08-10', 'morning', '2026-08-10T08:15:00.000Z')],
    })

    const states = doseStatesOn(data, '2026-08-10', '2026-08-10')

    expect(states[0]?.status).toBe('taken')
    expect(states[0]?.takenAt).toBe('2026-08-10T08:15:00.000Z')
  })

  test('記録が無い過去の日は飲み忘れになる', () => {
    const data = makeAppData({ medications: [makeMedication({ slots: ['morning'] })] })
    const states = doseStatesOn(data, '2026-08-09', '2026-08-10')
    expect(states[0]?.status).toBe('missed')
    expect(states[0]?.takenAt).toBeNull()
  })

  test('記録が無い当日はまだ未服用であって飲み忘れではない', () => {
    const data = makeAppData({ medications: [makeMedication({ slots: ['morning'] })] })
    expect(doseStatesOn(data, '2026-08-10', '2026-08-10')[0]?.status).toBe('pending')
  })

  test('未来の日は飲み忘れにならない', () => {
    const data = makeAppData({ medications: [makeMedication({ slots: ['morning'] })] })
    expect(doseStatesOn(data, '2026-08-11', '2026-08-10')[0]?.status).toBe('pending')
  })

  test('別のスロットの記録は流用されない', () => {
    const med = makeMedication({ id: 'a', slots: ['morning', 'evening'] })
    const data = makeAppData({
      medications: [med],
      records: [makeRecord('a', '2026-08-09', 'morning')],
    })

    const states = doseStatesOn(data, '2026-08-09', '2026-08-10')

    expect(states.map((s) => s.status)).toEqual(['taken', 'missed'])
  })

  test('別の日・別の薬の記録は影響しない', () => {
    const med = makeMedication({ id: 'a', slots: ['morning'] })
    const data = makeAppData({
      medications: [med],
      records: [makeRecord('a', '2026-08-08', 'morning'), makeRecord('b', '2026-08-09', 'morning')],
    })

    expect(doseStatesOn(data, '2026-08-09', '2026-08-10')[0]?.status).toBe('missed')
  })

  test('予定が無い日は空になる', () => {
    const data = makeAppData({ medications: [makeMedication({ startDate: '2026-09-01' })] })
    expect(doseStatesOn(data, '2026-08-10', '2026-08-10')).toEqual([])
  })
})

describe('summarizeDay', () => {
  const med = makeMedication({ id: 'a', slots: ['morning', 'evening'] })

  test('すべて飲んでいれば完了', () => {
    const data = makeAppData({
      medications: [med],
      records: [
        makeRecord('a', '2026-08-09', 'morning'),
        makeRecord('a', '2026-08-09', 'evening'),
      ],
    })
    const summary = summarizeDay(doseStatesOn(data, '2026-08-09', '2026-08-10'))
    expect(summary.status).toBe('complete')
    expect(summary).toMatchObject({ total: 2, taken: 2, missed: 0, pending: 0 })
  })

  test('一部だけ飲んでいれば一部服用', () => {
    const data = makeAppData({
      medications: [med],
      records: [makeRecord('a', '2026-08-09', 'morning')],
    })
    const summary = summarizeDay(doseStatesOn(data, '2026-08-09', '2026-08-10'))
    expect(summary.status).toBe('partial')
    expect(summary).toMatchObject({ total: 2, taken: 1, missed: 1 })
  })

  test('過去の日で1つも飲んでいなければ飲み忘れ', () => {
    const data = makeAppData({ medications: [med] })
    expect(summarizeDay(doseStatesOn(data, '2026-08-09', '2026-08-10')).status).toBe('missed')
  })

  test('当日で1つも飲んでいなければ未服用', () => {
    const data = makeAppData({ medications: [med] })
    expect(summarizeDay(doseStatesOn(data, '2026-08-10', '2026-08-10')).status).toBe('pending')
  })

  test('当日で一部飲んでいれば一部服用', () => {
    const data = makeAppData({
      medications: [med],
      records: [makeRecord('a', '2026-08-10', 'morning')],
    })
    expect(summarizeDay(doseStatesOn(data, '2026-08-10', '2026-08-10')).status).toBe('partial')
  })

  test('予定が無い日は none', () => {
    expect(summarizeDay([]).status).toBe('none')
  })
})

describe('adherenceRate', () => {
  const med = makeMedication({ id: 'a', slots: ['morning'], startDate: '2026-08-01' })

  test('期間内の服用率を返す', () => {
    const data = makeAppData({
      medications: [med],
      records: [makeRecord('a', '2026-08-01', 'morning'), makeRecord('a', '2026-08-03', 'morning')],
    })
    // 08-01〜08-04 の4日が対象（当日 08-05 は未完了なので除く）
    const result = adherenceRate(data, '2026-08-01', '2026-08-05', '2026-08-05')
    expect(result).toEqual({ taken: 2, total: 4, rate: 0.5 })
  })

  test('当日は集計に含めない', () => {
    const data = makeAppData({ medications: [med] })
    const result = adherenceRate(data, '2026-08-05', '2026-08-05', '2026-08-05')
    expect(result.total).toBe(0)
  })

  test('対象となる予定が無ければ rate は null', () => {
    const data = makeAppData({ medications: [med] })
    const result = adherenceRate(data, '2026-07-01', '2026-07-31', '2026-08-05')
    expect(result).toEqual({ taken: 0, total: 0, rate: null })
  })

  test('すべて飲んでいれば1になる', () => {
    const data = makeAppData({
      medications: [med],
      records: [makeRecord('a', '2026-08-01', 'morning'), makeRecord('a', '2026-08-02', 'morning')],
    })
    expect(adherenceRate(data, '2026-08-01', '2026-08-02', '2026-08-03').rate).toBe(1)
  })
})
