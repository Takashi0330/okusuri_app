import { createStore, get, set } from 'idb-keyval'
import { createEmptyAppData } from '../domain/defaults'
import { parseBackup, serializeBackup } from '../domain/backup'
import type { AppData } from '../domain/types'

const store = createStore('medication-tracker', 'state')
const KEY = 'appData'

/**
 * 保存形式はバックアップと同じJSON文字列にしている。
 * 読み書きの経路が1本になるので、バックアップ側のテストがそのまま
 * 永続化の正しさの裏付けになる。
 */
export async function loadAppData(): Promise<AppData> {
  let stored: unknown
  try {
    stored = await get(KEY, store)
  } catch {
    // IndexedDB が使えない環境（プライベートブラウズ等）では空の状態から始める
    return createEmptyAppData()
  }

  if (typeof stored !== 'string') return createEmptyAppData()

  const result = parseBackup(stored)
  return result.ok ? result.data : createEmptyAppData()
}

export async function saveAppData(data: AppData): Promise<void> {
  await set(KEY, serializeBackup(data), store)
}

/**
 * ストレージの永続化を要求する。
 * 許可されると、端末の空き容量が減っても勝手に消されにくくなる。
 * 拒否されても動作に影響はないため結果は無視してよい。
 */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  try {
    return await navigator.storage.persist()
  } catch {
    return false
  }
}
