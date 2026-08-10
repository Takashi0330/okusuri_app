import { useCallback, useEffect, useRef, useState } from 'react'
import { createEmptyAppData, DEFAULT_SETTINGS } from '../domain/defaults'
import { toLogicalDate } from '../domain/logicalDay'
import { loadAppData, requestPersistentStorage, saveAppData } from './storage'
import type { AppData, DateStr } from '../domain/types'

export type Store = {
  data: AppData
  /** 初回読み込み中は true。この間は画面を描かない。 */
  loading: boolean
  /** 現在の論理日。深夜の境界と、アプリを開き直したタイミングで更新される。 */
  today: DateStr
  /** 更新関数を渡すと、状態を差し替えて IndexedDB にも保存する。 */
  update: (recipe: (data: AppData) => AppData) => void
}

export function useAppData(): Store {
  const [data, setData] = useState<AppData>(createEmptyAppData)
  const [loading, setLoading] = useState(true)
  const dataRef = useRef<AppData>(data)

  // 保存は直列に流す。連打しても書き込み順が入れ替わらない。
  const writeQueue = useRef<Promise<void>>(Promise.resolve())

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const loaded = await loadAppData()
      if (cancelled) return
      dataRef.current = loaded
      setData(loaded)
      setLoading(false)
      void requestPersistentStorage()
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const update = useCallback((recipe: (data: AppData) => AppData) => {
    const next = recipe(dataRef.current)
    if (next === dataRef.current) return

    dataRef.current = next
    setData(next)
    writeQueue.current = writeQueue.current
      .then(() => saveAppData(next))
      .catch((error: unknown) => {
        console.error('保存に失敗しました', error)
      })
  }, [])

  const cutoffHour = loading ? DEFAULT_SETTINGS.dayCutoffHour : data.settings.dayCutoffHour
  const [today, setToday] = useState<DateStr>(() =>
    toLogicalDate(new Date(), DEFAULT_SETTINGS.dayCutoffHour),
  )

  useEffect(() => {
    const sync = () => {
      const next = toLogicalDate(new Date(), cutoffHour)
      setToday((prev) => (prev === next ? prev : next))
    }
    sync()

    // 画面を開きっぱなしで日付をまたぐ場合と、ホーム画面から復帰した場合の両方に対応する
    const timer = window.setInterval(sync, 30_000)
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('focus', sync)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('focus', sync)
    }
  }, [cutoffHour])

  return { data, loading, today, update }
}
