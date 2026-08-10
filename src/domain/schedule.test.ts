import { describe, expect, test } from 'vitest'
import { DEFAULT_SETTINGS } from './defaults'
import { groupScheduleBySlot, scheduledDosesOn } from './schedule'
import { makeMedication } from '../testing/factories'

const order = DEFAULT_SETTINGS.slotOrder

describe('scheduledDosesOn', () => {
  test('薬に設定されたスロットの分だけ返す', () => {
    const med = makeMedication({ slots: ['morning', 'evening'] })
    const doses = scheduledDosesOn([med], '2026-08-10', order)
    expect(doses.map((d) => d.slot)).toEqual(['morning', 'evening'])
  })

  test('スロットが空の薬は何も返さない', () => {
    const med = makeMedication({ slots: [] })
    expect(scheduledDosesOn([med], '2026-08-10', order)).toEqual([])
  })

  test('服用開始日より前の日は対象外', () => {
    const med = makeMedication({ startDate: '2026-08-10' })
    expect(scheduledDosesOn([med], '2026-08-09', order)).toEqual([])
  })

  test('服用開始日ちょうどは対象に含む', () => {
    const med = makeMedication({ startDate: '2026-08-10' })
    expect(scheduledDosesOn([med], '2026-08-10', order)).toHaveLength(1)
  })

  test('服用終了日より後の日は対象外', () => {
    const med = makeMedication({ endDate: '2026-08-10' })
    expect(scheduledDosesOn([med], '2026-08-11', order)).toEqual([])
  })

  test('服用終了日ちょうどは対象に含む', () => {
    const med = makeMedication({ endDate: '2026-08-10' })
    expect(scheduledDosesOn([med], '2026-08-10', order)).toHaveLength(1)
  })

  test('終了日が未設定なら未来の日も対象に含む', () => {
    const med = makeMedication({ endDate: null })
    expect(scheduledDosesOn([med], '2099-12-31', order)).toHaveLength(1)
  })

  test('スロット表示順に並ぶ（薬の登録順より優先される）', () => {
    const evening = makeMedication({ id: 'a', slots: ['evening'] })
    const morning = makeMedication({ id: 'b', slots: ['morning'] })
    const doses = scheduledDosesOn([evening, morning], '2026-08-10', order)
    expect(doses.map((d) => d.medication.id)).toEqual(['b', 'a'])
  })

  test('同じスロット内では薬の登録順を保つ', () => {
    const first = makeMedication({ id: 'a', slots: ['morning'] })
    const second = makeMedication({ id: 'b', slots: ['morning'] })
    const doses = scheduledDosesOn([first, second], '2026-08-10', order)
    expect(doses.map((d) => d.medication.id)).toEqual(['a', 'b'])
  })

  test('slotOrder に無いスロットは表示対象から外れる', () => {
    const med = makeMedication({ slots: ['bedtime'] })
    expect(scheduledDosesOn([med], '2026-08-10', ['morning'])).toEqual([])
  })
})

describe('groupScheduleBySlot', () => {
  test('スロットごとに薬をまとめる', () => {
    const a = makeMedication({ id: 'a', slots: ['morning', 'evening'] })
    const b = makeMedication({ id: 'b', slots: ['morning'] })
    const groups = groupScheduleBySlot(scheduledDosesOn([a, b], '2026-08-10', order))

    expect(groups.map((g) => g.slot)).toEqual(['morning', 'evening'])
    expect(groups[0]?.medications.map((m) => m.id)).toEqual(['a', 'b'])
    expect(groups[1]?.medications.map((m) => m.id)).toEqual(['a'])
  })

  test('該当する薬が無いスロットは含まれない', () => {
    const med = makeMedication({ slots: ['morning'] })
    const groups = groupScheduleBySlot(scheduledDosesOn([med], '2026-08-10', order))
    expect(groups).toHaveLength(1)
  })

  test('予定が空なら空配列', () => {
    expect(groupScheduleBySlot([])).toEqual([])
  })
})
