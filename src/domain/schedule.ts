import type { DateStr, Medication, SlotId } from './types'

/** 「この日のこのスロットに、この薬を飲むべき」という予定1件。 */
export type ScheduledDose = {
  medication: Medication
  slot: SlotId
}

function isActiveOn(medication: Medication, date: DateStr): boolean {
  // DateStr は 'YYYY-MM-DD' 固定長なので辞書順比較がそのまま日付順比較になる
  if (date < medication.startDate) return false
  if (medication.endDate !== null && date > medication.endDate) return false
  return true
}

/**
 * 指定日に飲むべき服用予定を、スロット表示順 → 薬の登録順で列挙する。
 * 服用開始前・服用終了後の薬は除外されるため、
 * 薬を登録した瞬間に過去が丸ごと飲み忘れ扱いになることはない。
 */
export function scheduledDosesOn(
  medications: Medication[],
  date: DateStr,
  slotOrder: SlotId[],
): ScheduledDose[] {
  const doses: ScheduledDose[] = []
  for (const slot of slotOrder) {
    for (const medication of medications) {
      if (!medication.slots.includes(slot)) continue
      if (!isActiveOn(medication, date)) continue
      doses.push({ medication, slot })
    }
  }
  return doses
}

export type SlotGroup = {
  slot: SlotId
  medications: Medication[]
}

/** 予定リストをスロット単位にまとめる。薬が1つも無いスロットは現れない。 */
export function groupScheduleBySlot(doses: ScheduledDose[]): SlotGroup[] {
  const groups: SlotGroup[] = []
  for (const dose of doses) {
    const existing = groups.find((group) => group.slot === dose.slot)
    if (existing) {
      existing.medications.push(dose.medication)
    } else {
      groups.push({ slot: dose.slot, medications: [dose.medication] })
    }
  }
  return groups
}
