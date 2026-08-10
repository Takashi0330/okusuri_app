import { describe, expect, test } from 'vitest'
import {
  clearDose,
  deleteMedication,
  setDoseTaken,
  updateSettings,
  upsertMedication,
} from './mutations'
import { makeAppData, makeMedication, makeRecord } from '../testing/factories'

describe('setDoseTaken', () => {
  test('服用記録を追加する', () => {
    const data = makeAppData({ medications: [makeMedication({ id: 'a' })] })
    const next = setDoseTaken(data, 'a', '2026-08-10', 'morning', '2026-08-10T08:00:00.000Z')

    expect(next.records).toEqual([
      {
        medicationId: 'a',
        date: '2026-08-10',
        slot: 'morning',
        takenAt: '2026-08-10T08:00:00.000Z',
      },
    ])
  })

  test('同じ服用を二度記録しても重複しない', () => {
    const data = makeAppData()
    const once = setDoseTaken(data, 'a', '2026-08-10', 'morning', '2026-08-10T08:00:00.000Z')
    const twice = setDoseTaken(once, 'a', '2026-08-10', 'morning', '2026-08-10T09:00:00.000Z')

    expect(twice.records).toHaveLength(1)
    expect(twice.records[0]?.takenAt).toBe('2026-08-10T08:00:00.000Z')
  })

  test('元のデータを書き換えない', () => {
    const data = makeAppData()
    setDoseTaken(data, 'a', '2026-08-10', 'morning', '2026-08-10T08:00:00.000Z')
    expect(data.records).toHaveLength(0)
  })
})

describe('clearDose', () => {
  test('該当する記録だけを消す', () => {
    const data = makeAppData({
      records: [
        makeRecord('a', '2026-08-10', 'morning'),
        makeRecord('a', '2026-08-10', 'evening'),
        makeRecord('b', '2026-08-10', 'morning'),
      ],
    })

    const next = clearDose(data, 'a', '2026-08-10', 'morning')

    expect(next.records.map((r) => `${r.medicationId}:${r.slot}`)).toEqual(['a:evening', 'b:morning'])
  })

  test('記録が無くてもエラーにならない', () => {
    const data = makeAppData()
    expect(clearDose(data, 'a', '2026-08-10', 'morning').records).toEqual([])
  })
})

describe('upsertMedication', () => {
  test('新しい薬を末尾に追加する', () => {
    const data = makeAppData({ medications: [makeMedication({ id: 'a' })] })
    const next = upsertMedication(data, makeMedication({ id: 'b', name: '追加薬' }))

    expect(next.medications.map((m) => m.id)).toEqual(['a', 'b'])
  })

  test('同じidなら並び順を保ったまま置き換える', () => {
    const data = makeAppData({
      medications: [makeMedication({ id: 'a' }), makeMedication({ id: 'b' })],
    })
    const next = upsertMedication(data, makeMedication({ id: 'a', name: '変更後' }))

    expect(next.medications.map((m) => m.id)).toEqual(['a', 'b'])
    expect(next.medications[0]?.name).toBe('変更後')
  })
})

describe('deleteMedication', () => {
  test('薬とその服用記録をまとめて消す', () => {
    const data = makeAppData({
      medications: [makeMedication({ id: 'a' }), makeMedication({ id: 'b' })],
      records: [makeRecord('a', '2026-08-10', 'morning'), makeRecord('b', '2026-08-10', 'morning')],
    })

    const next = deleteMedication(data, 'a')

    expect(next.medications.map((m) => m.id)).toEqual(['b'])
    expect(next.records.map((r) => r.medicationId)).toEqual(['b'])
  })
})

describe('updateSettings', () => {
  test('指定した項目だけを更新する', () => {
    const data = makeAppData()
    const next = updateSettings(data, { dayCutoffHour: 2 })

    expect(next.settings.dayCutoffHour).toBe(2)
    expect(next.settings.slotLabels).toEqual(data.settings.slotLabels)
  })
})
