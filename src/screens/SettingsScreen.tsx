import { useRef, useState } from 'react'
import { parseBackup, serializeBackup } from '../domain/backup'
import { updateSettings } from '../domain/mutations'
import { ALL_SLOTS } from '../domain/types'
import type { SlotId } from '../domain/types'
import type { Store } from '../store/useAppData'

type Notice = { kind: 'ok' | 'error'; message: string } | null

export function SettingsScreen({ store }: { store: Store }) {
  const { data, today, update } = store
  const [notice, setNotice] = useState<Notice>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const exportBackup = () => {
    const blob = new Blob([serializeBackup(data)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `medication-tracker-${today}.json`
    link.click()
    URL.revokeObjectURL(url)
    setNotice({ kind: 'ok', message: 'バックアップを書き出しました。' })
  }

  const importBackup = async (file: File) => {
    const result = parseBackup(await file.text())
    if (!result.ok) {
      setNotice({ kind: 'error', message: `読み込めませんでした：${result.error}` })
      return
    }

    const ok = window.confirm(
      `いまの記録をすべて捨てて、このファイルの内容に置き換えます。\n\n` +
        `薬 ${result.data.medications.length}件 / 服用記録 ${result.data.records.length}件\n\n` +
        `元に戻せません。続けますか？`,
    )
    if (!ok) return

    update(() => result.data)
    setNotice({ kind: 'ok', message: 'バックアップから復元しました。' })
  }

  const moveSlot = (slot: SlotId, delta: number) => {
    update((current) => {
      const order = [...current.settings.slotOrder]
      const from = order.indexOf(slot)
      const to = from + delta
      if (from === -1 || to < 0 || to >= order.length) return current
      const [moved] = order.splice(from, 1)
      if (!moved) return current
      order.splice(to, 0, moved)
      return updateSettings(current, { slotOrder: order })
    })
  }

  const renameSlot = (slot: SlotId, label: string) => {
    update((current) =>
      updateSettings(current, {
        slotLabels: { ...current.settings.slotLabels, [slot]: label },
      }),
    )
  }

  return (
    <>
      <header className="screen-head">
        <p className="screen-eyebrow">SETTINGS</p>
        <h1 className="screen-title">設定</h1>
      </header>

      <h2 className="section-title">バックアップ</h2>
      <div className="card">
        <p className="prose">
          記録はこのiPhoneの中だけにあります。Safariのデータを消したり機種変更したりすると失われるので、
          ときどき書き出して「ファイル」アプリやiCloud Driveに置いておいてください。
        </p>
        <div className="setting-row">
          <span>
            <span className="setting-row__label">いまの記録</span>
            <span className="setting-row__hint">
              薬 {data.medications.length}件 · 服用記録 {data.records.length}件
            </span>
          </span>
        </div>
        <div className="form-actions">
          <button type="button" className="button button--quiet" onClick={exportBackup}>
            書き出す
          </button>
          <button
            type="button"
            className="button button--quiet"
            onClick={() => fileInput.current?.click()}
          >
            読み込む
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) void importBackup(file)
          }}
        />
        {notice && <p className={`notice notice--${notice.kind}`}>{notice.message}</p>}
      </div>

      <h2 className="section-title">1日の区切り</h2>
      <div className="card">
        <p className="prose">
          寝る前の薬を日付が変わってから飲むことがあるので、深夜のうちは前日として記録します。
          何時までを前日とみなすかを決められます。
        </p>
        <div className="setting-row">
          <span>
            <span className="setting-row__label">深夜の記録を前日にする</span>
            <span className="setting-row__hint">
              いま：{data.settings.dayCutoffHour}時までは前日あつかい
            </span>
          </span>
          <span className="setting-row__control">
            <select
              className="select"
              value={data.settings.dayCutoffHour}
              onChange={(event) =>
                update((current) =>
                  updateSettings(current, { dayCutoffHour: Number(event.target.value) }),
                )
              }
            >
              {Array.from({ length: 12 }, (_, hour) => (
                <option key={hour} value={hour}>
                  {hour === 0 ? '区切らない' : `${hour}時まで`}
                </option>
              ))}
            </select>
          </span>
        </div>
      </div>

      <h2 className="section-title">タイミングの名前と順番</h2>
      <div className="card">
        {data.settings.slotOrder.map((slot, index) => (
          <div key={slot} className="setting-row">
            <input
              className="input"
              value={data.settings.slotLabels[slot]}
              onChange={(event) => renameSlot(slot, event.target.value)}
              aria-label={`${slot} の表示名`}
            />
            <span className="setting-row__control">
              <button
                type="button"
                className="order-step"
                onClick={() => moveSlot(slot, -1)}
                disabled={index === 0}
                aria-label="上へ"
              >
                ↑
              </button>
              <button
                type="button"
                className="order-step"
                onClick={() => moveSlot(slot, 1)}
                disabled={index === data.settings.slotOrder.length - 1}
                aria-label="下へ"
              >
                ↓
              </button>
            </span>
          </div>
        ))}
        {data.settings.slotOrder.length < ALL_SLOTS.length && (
          <p className="prose">表示されていないタイミングがあります。バックアップを確認してください。</p>
        )}
      </div>

      <h2 className="section-title">通知について</h2>
      <div className="card">
        <p className="prose">
          このアプリは自分から通知を出しません。iPhoneの「時計」アプリのアラームか「リマインダー」を
          服薬時間に合わせて設定し、鳴ったらこのアプリを開いて記録するのが確実です。
          未服用があるときは、ホーム画面のアイコンに残り数が出ます。
        </p>
      </div>
    </>
  )
}
