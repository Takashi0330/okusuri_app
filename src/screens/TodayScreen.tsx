import { useMemo } from 'react'
import { doseStatesOn, summarizeDay } from '../domain/adherence'
import { formatDayLabel } from '../domain/formatting'
import { mascotSpeech } from '../domain/mascot'
import { computeProgress } from '../domain/progress'
import { DaySlots } from '../components/DaySlots'
import { ProgressHeader } from '../components/ProgressHeader'
import type { Store } from '../store/useAppData'

type Props = {
  store: Store
  onGoToMedications: () => void
}

export function TodayScreen({ store, onGoToMedications }: Props) {
  const { data, today } = store
  const summary = summarizeDay(doseStatesOn(data, today, today))
  const remaining = summary.pending

  // 服薬開始日から今日までを走査するため、記録が変わったときだけ計算し直す
  const progress = useMemo(() => computeProgress(data, today), [data, today])
  const speech = mascotSpeech({ summary, progress, date: today })

  return (
    <>
      <header className="screen-head">
        <p className="screen-eyebrow">{formatDayLabel(today)}</p>
        {summary.total === 0 ? (
          <h1 className="screen-title">今日の予定はありません</h1>
        ) : remaining === 0 ? (
          <h1 className="screen-title screen-title--done">今日はぜんぶ飲みました</h1>
        ) : (
          <h1 className="screen-title">
            のこり<span className="count">{remaining}</span>つ
          </h1>
        )}
      </header>

      {data.medications.length > 0 && <ProgressHeader progress={progress} speech={speech} />}

      {data.medications.length === 0 ? (
        <div className="empty">
          <p className="empty__title">まず薬を登録します</p>
          <p className="empty__body">
            薬の名前と、飲むタイミング（朝・昼・夕・寝る前）を決めると、
            この画面に今日の分が並びます。
          </p>
          <button type="button" className="button" onClick={onGoToMedications}>
            薬を登録する
          </button>
        </div>
      ) : summary.total === 0 ? (
        <div className="empty">
          <p className="empty__title">今日飲む薬はありません</p>
          <p className="empty__body">
            登録した薬に飲むタイミングが設定されていないか、服用期間の外です。
          </p>
          <button type="button" className="button button--quiet" onClick={onGoToMedications}>
            薬の設定を見る
          </button>
        </div>
      ) : (
        <DaySlots store={store} date={today} takeAllLabel={(slot) => `${slot}の分を飲んだ`} />
      )}
    </>
  )
}
