import { DEFAULT_SETTINGS } from './defaults'
import { ALL_SLOTS } from './types'
import type { AppData, DoseRecord, Medication, Settings, SlotId } from './types'

/**
 * バックアップの読み書き。
 * 読み込みは既存データを全置換するため、壊れた入力を通すとデータを失う。
 * ここでは形を検証したうえで、知らない項目を落として正規化する。
 */

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

class BackupError extends Error {}

function fail(message: string): never {
  throw new BackupError(message)
}

function isRecordObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function requireString(value: unknown, label: string): string {
  if (typeof value !== 'string' || value === '') fail(`${label} が正しくありません`)
  return value
}

function optionalString(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback
}

function requireDate(value: unknown, label: string): string {
  const text = requireString(value, label)
  if (!DATE_PATTERN.test(text)) fail(`${label} は YYYY-MM-DD 形式である必要があります`)
  return text
}

function requireSlot(value: unknown, label: string): SlotId {
  const text = requireString(value, label)
  if (!ALL_SLOTS.includes(text as SlotId)) fail(`${label} に不明なタイミング「${text}」があります`)
  return text as SlotId
}

function normalizeMedication(raw: unknown, index: number): Medication {
  if (!isRecordObject(raw)) fail(`${index + 1}件目の薬の形式が不正です`)
  const label = `${index + 1}件目の薬`

  const slotsRaw = raw['slots']
  const slots = Array.isArray(slotsRaw)
    ? slotsRaw.map((slot) => requireSlot(slot, `${label}のタイミング`))
    : []

  const endDateRaw = raw['endDate']
  const gtinRaw = raw['gtin']

  return {
    id: requireString(raw['id'], `${label}のid`),
    name: requireString(raw['name'], `${label}の名前`),
    dose: optionalString(raw['dose'], ''),
    slots,
    startDate: requireDate(raw['startDate'], `${label}の開始日`),
    endDate: typeof endDateRaw === 'string' ? requireDate(endDateRaw, `${label}の終了日`) : null,
    note: optionalString(raw['note'], ''),
    gtin: typeof gtinRaw === 'string' ? gtinRaw : null,
  }
}

function normalizeRecord(raw: unknown, index: number): DoseRecord {
  if (!isRecordObject(raw)) fail(`${index + 1}件目の服用記録の形式が不正です`)
  const label = `${index + 1}件目の服用記録`

  return {
    medicationId: requireString(raw['medicationId'], `${label}の薬id`),
    date: requireDate(raw['date'], `${label}の日付`),
    slot: requireSlot(raw['slot'], `${label}のタイミング`),
    takenAt: optionalString(raw['takenAt'], ''),
  }
}

function normalizeSettings(raw: unknown): Settings {
  if (!isRecordObject(raw)) return { ...DEFAULT_SETTINGS, slotLabels: { ...DEFAULT_SETTINGS.slotLabels } }

  const cutoffRaw = raw['dayCutoffHour']
  const cutoff =
    typeof cutoffRaw === 'number' && Number.isInteger(cutoffRaw) && cutoffRaw >= 0 && cutoffRaw <= 11
      ? cutoffRaw
      : DEFAULT_SETTINGS.dayCutoffHour

  const labelsRaw = raw['slotLabels']
  const slotLabels = { ...DEFAULT_SETTINGS.slotLabels }
  if (isRecordObject(labelsRaw)) {
    for (const slot of ALL_SLOTS) {
      const label = labelsRaw[slot]
      if (typeof label === 'string' && label !== '') slotLabels[slot] = label
    }
  }

  const orderRaw = raw['slotOrder']
  const slotOrder =
    Array.isArray(orderRaw) && orderRaw.length > 0
      ? orderRaw.map((slot) => requireSlot(slot, '表示順のタイミング'))
      : [...DEFAULT_SETTINGS.slotOrder]

  return { dayCutoffHour: cutoff, slotLabels, slotOrder }
}

export function serializeBackup(data: AppData): string {
  return JSON.stringify(data, null, 2)
}

export type ParseResult = { ok: true; data: AppData } | { ok: false; error: string }

export function parseBackup(text: string): ParseResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'JSONとして読み取れませんでした' }
  }

  try {
    if (!isRecordObject(raw)) fail('バックアップの形式ではありません')
    if (raw['version'] !== 1) fail('対応していないバックアップのバージョンです')

    const medicationsRaw = raw['medications']
    const recordsRaw = raw['records']
    if (!Array.isArray(medicationsRaw)) fail('薬の一覧がありません')
    if (!Array.isArray(recordsRaw)) fail('服用記録の一覧がありません')

    return {
      ok: true,
      data: {
        version: 1,
        medications: medicationsRaw.map(normalizeMedication),
        records: recordsRaw.map(normalizeRecord),
        settings: normalizeSettings(raw['settings']),
      },
    }
  } catch (error) {
    if (error instanceof BackupError) return { ok: false, error: error.message }
    throw error
  }
}
