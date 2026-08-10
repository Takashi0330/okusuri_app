import type { AppData, Settings } from './types'

export const DEFAULT_SETTINGS: Settings = {
  dayCutoffHour: 4,
  slotLabels: {
    morning: '朝',
    noon: '昼',
    evening: '夕',
    bedtime: '寝る前',
  },
  slotOrder: ['morning', 'noon', 'evening', 'bedtime'],
}

export function createEmptyAppData(): AppData {
  return {
    version: 1,
    medications: [],
    records: [],
    settings: { ...DEFAULT_SETTINGS, slotLabels: { ...DEFAULT_SETTINGS.slotLabels } },
  }
}
