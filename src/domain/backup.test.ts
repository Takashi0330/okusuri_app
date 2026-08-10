import { describe, expect, test } from 'vitest'
import { parseBackup, serializeBackup } from './backup'
import { DEFAULT_SETTINGS } from './defaults'
import { makeAppData, makeMedication, makeRecord } from '../testing/factories'

function parseOrThrow(text: string) {
  const result = parseBackup(text)
  if (!result.ok) throw new Error(`想定外のパース失敗: ${result.error}`)
  return result.data
}

describe('往復', () => {
  test('書き出して読み込むと元のデータに戻る', () => {
    const data = makeAppData({
      medications: [
        makeMedication({ id: 'a', slots: ['morning', 'bedtime'], endDate: '2026-09-01' }),
        makeMedication({ id: 'b', name: '別の薬', dose: '2錠', note: 'メモ', gtin: '04987...' }),
      ],
      records: [makeRecord('a', '2026-08-10', 'morning')],
    })

    expect(parseOrThrow(serializeBackup(data))).toEqual(data)
  })

  test('空のデータでも往復できる', () => {
    const data = makeAppData()
    expect(parseOrThrow(serializeBackup(data))).toEqual(data)
  })
})

describe('parseBackup の検証', () => {
  test('JSONとして壊れていれば失敗する', () => {
    const result = parseBackup('{ こわれてる')
    expect(result.ok).toBe(false)
  })

  test('オブジェクトでなければ失敗する', () => {
    expect(parseBackup('[]').ok).toBe(false)
    expect(parseBackup('null').ok).toBe(false)
  })

  test('未知のバージョンは失敗する', () => {
    const result = parseBackup(JSON.stringify({ version: 2, medications: [], records: [] }))
    expect(result.ok).toBe(false)
  })

  test('medications が配列でなければ失敗する', () => {
    const result = parseBackup(JSON.stringify({ version: 1, medications: {}, records: [] }))
    expect(result.ok).toBe(false)
  })

  test('id や name が欠けた薬があれば失敗する', () => {
    const result = parseBackup(
      JSON.stringify({ version: 1, medications: [{ name: '名前だけ' }], records: [] }),
    )
    expect(result.ok).toBe(false)
  })

  test('存在しないスロット名があれば失敗する', () => {
    const broken = { ...makeMedication(), slots: ['midnight'] }
    const result = parseBackup(
      JSON.stringify({ version: 1, medications: [broken], records: [] }),
    )
    expect(result.ok).toBe(false)
  })

  test('日付の形式が不正なら失敗する', () => {
    const broken = { ...makeMedication(), startDate: '2026/08/10' }
    const result = parseBackup(
      JSON.stringify({ version: 1, medications: [broken], records: [] }),
    )
    expect(result.ok).toBe(false)
  })

  test('服用記録の日付が不正なら失敗する', () => {
    const result = parseBackup(
      JSON.stringify({
        version: 1,
        medications: [],
        records: [{ medicationId: 'a', date: 'きのう', slot: 'morning', takenAt: '' }],
      }),
    )
    expect(result.ok).toBe(false)
  })
})

describe('parseBackup の補完', () => {
  test('settings が無ければ既定値で補う', () => {
    const data = parseOrThrow(JSON.stringify({ version: 1, medications: [], records: [] }))
    expect(data.settings).toEqual(DEFAULT_SETTINGS)
  })

  test('settings の一部だけあれば残りを既定値で補う', () => {
    const data = parseOrThrow(
      JSON.stringify({ version: 1, medications: [], records: [], settings: { dayCutoffHour: 2 } }),
    )
    expect(data.settings.dayCutoffHour).toBe(2)
    expect(data.settings.slotLabels).toEqual(DEFAULT_SETTINGS.slotLabels)
  })

  test('薬の任意項目が欠けていても既定値で補う', () => {
    const data = parseOrThrow(
      JSON.stringify({
        version: 1,
        medications: [{ id: 'a', name: '薬', startDate: '2026-08-01' }],
        records: [],
      }),
    )
    expect(data.medications[0]).toEqual({
      id: 'a',
      name: '薬',
      dose: '',
      slots: [],
      startDate: '2026-08-01',
      endDate: null,
      note: '',
      gtin: null,
    })
  })

  test('知らない項目は取り除かれる', () => {
    const data = parseOrThrow(
      JSON.stringify({
        version: 1,
        medications: [{ ...makeMedication({ id: 'a' }), 余計な項目: true }],
        records: [],
        余計な項目: true,
      }),
    )
    expect(data.medications[0]).not.toHaveProperty('余計な項目')
    expect(data).not.toHaveProperty('余計な項目')
  })
})

describe('serializeBackup', () => {
  test('人が読める整形済みJSONを返す', () => {
    expect(serializeBackup(makeAppData())).toContain('\n')
  })
})
