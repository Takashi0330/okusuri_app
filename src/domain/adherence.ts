import { addDays, daysBetween } from './logicalDay'
import { scheduledDosesOn } from './schedule'
import type { AppData, DateStr, DoseRecord, Medication, SlotId } from './types'

export type DoseStatus =
  /** 飲んだ記録がある */
  | 'taken'
  /** まだ飲んでいないが、今日または未来なのでまだ間に合う */
  | 'pending'
  /** 過去の日で記録が無い＝飲み忘れ */
  | 'missed'

export type DoseState = {
  medication: Medication
  slot: SlotId
  status: DoseStatus
  /** 服用済みの場合のみ、実際に記録した時刻（ISO8601） */
  takenAt: string | null
}

function findRecord(
  records: DoseRecord[],
  medicationId: string,
  date: DateStr,
  slot: SlotId,
): DoseRecord | undefined {
  return records.find(
    (record) =>
      record.medicationId === medicationId && record.date === date && record.slot === slot,
  )
}

/**
 * 指定日の各服用予定について、飲んだか・飲み忘れたかを判定する。
 * 飲み忘れは保存せず、予定と記録の差分としてここで毎回導出する。
 */
export function doseStatesOn(data: AppData, date: DateStr, today: DateStr): DoseState[] {
  const isPast = date < today

  return scheduledDosesOn(data.medications, date, data.settings.slotOrder).map((dose) => {
    const record = findRecord(data.records, dose.medication.id, date, dose.slot)
    if (record) {
      return { ...dose, status: 'taken' as const, takenAt: record.takenAt }
    }
    return { ...dose, status: isPast ? ('missed' as const) : ('pending' as const), takenAt: null }
  })
}

export type DayStatus = 'none' | 'complete' | 'partial' | 'missed' | 'pending'

export type DaySummary = {
  total: number
  taken: number
  missed: number
  pending: number
  status: DayStatus
}

export function summarizeDay(states: DoseState[]): DaySummary {
  const total = states.length
  const taken = states.filter((state) => state.status === 'taken').length
  const missed = states.filter((state) => state.status === 'missed').length
  const pending = states.filter((state) => state.status === 'pending').length

  let status: DayStatus
  if (total === 0) status = 'none'
  else if (taken === total) status = 'complete'
  else if (taken === 0 && missed === 0) status = 'pending'
  else if (taken === 0) status = 'missed'
  else status = 'partial'

  return { total, taken, missed, pending, status }
}

export type AdherenceRate = {
  taken: number
  total: number
  /** 対象となる予定が1件も無い場合は null */
  rate: number | null
}

/**
 * from〜to の服用率。当日はまだ飲む余地があるため集計から除外し、
 * 完了した日（today より前）だけを対象にする。
 */
export function adherenceRate(
  data: AppData,
  from: DateStr,
  to: DateStr,
  today: DateStr,
): AdherenceRate {
  const last = to < today ? to : addDays(today, -1)
  let taken = 0
  let total = 0

  for (let i = 0; i <= daysBetween(from, last); i++) {
    for (const state of doseStatesOn(data, addDays(from, i), today)) {
      total++
      if (state.status === 'taken') taken++
    }
  }

  return { taken, total, rate: total === 0 ? null : taken / total }
}
