/** テスト専用のデータ生成ヘルパー。アプリ本体からは import しない。 */
import { DEFAULT_SETTINGS } from '../domain/defaults'
import type { AppData, DoseRecord, Medication, SlotId } from '../domain/types'

export function makeMedication(overrides: Partial<Medication> = {}): Medication {
  return {
    id: 'med-1',
    name: 'テスト薬',
    dose: '1錠',
    slots: ['morning'],
    startDate: '2026-01-01',
    endDate: null,
    note: '',
    gtin: null,
    ...overrides,
  }
}

export function makeRecord(
  medicationId: string,
  date: string,
  slot: SlotId,
  takenAt = `${date}T08:00:00.000Z`,
): DoseRecord {
  return { medicationId, date, slot, takenAt }
}

export function makeAppData(overrides: Partial<AppData> = {}): AppData {
  return {
    version: 1,
    medications: [],
    records: [],
    settings: DEFAULT_SETTINGS,
    ...overrides,
  }
}
