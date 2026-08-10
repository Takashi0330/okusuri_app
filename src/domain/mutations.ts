import type { AppData, DateStr, Medication, Settings, SlotId } from './types'

/** AppData を更新する純粋関数群。すべて新しいオブジェクトを返し、引数は変更しない。 */

function matches(
  record: { medicationId: string; date: DateStr; slot: SlotId },
  medicationId: string,
  date: DateStr,
  slot: SlotId,
): boolean {
  return record.medicationId === medicationId && record.date === date && record.slot === slot
}

/** 服用を記録する。すでに記録済みなら最初の記録時刻を保つ。 */
export function setDoseTaken(
  data: AppData,
  medicationId: string,
  date: DateStr,
  slot: SlotId,
  takenAt: string,
): AppData {
  const alreadyTaken = data.records.some((record) => matches(record, medicationId, date, slot))
  if (alreadyTaken) return data

  return { ...data, records: [...data.records, { medicationId, date, slot, takenAt }] }
}

/** 服用の記録を取り消す。 */
export function clearDose(
  data: AppData,
  medicationId: string,
  date: DateStr,
  slot: SlotId,
): AppData {
  return {
    ...data,
    records: data.records.filter((record) => !matches(record, medicationId, date, slot)),
  }
}

/** 薬を追加または更新する。既存の薬は並び順を保ったまま置き換える。 */
export function upsertMedication(data: AppData, medication: Medication): AppData {
  const index = data.medications.findIndex((m) => m.id === medication.id)
  if (index === -1) {
    return { ...data, medications: [...data.medications, medication] }
  }

  const medications = [...data.medications]
  medications[index] = medication
  return { ...data, medications }
}

/**
 * 薬を削除する。服用記録も一緒に消える。
 * 履歴を残したまま服用をやめたい場合は削除ではなく endDate を設定すること。
 */
export function deleteMedication(data: AppData, medicationId: string): AppData {
  return {
    ...data,
    medications: data.medications.filter((m) => m.id !== medicationId),
    records: data.records.filter((r) => r.medicationId !== medicationId),
  }
}

export function updateSettings(data: AppData, patch: Partial<Settings>): AppData {
  return { ...data, settings: { ...data.settings, ...patch } }
}
