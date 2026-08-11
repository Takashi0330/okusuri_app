import { useMemo, useState } from 'react'
import { adherenceRate, doseStatesOn, summarizeDay } from '../domain/adherence'
import { formatDayLabel, formatMonthLabel, WEEKDAY_LABELS } from '../domain/formatting'
import { addDays, monthGrid, shiftMonth, toMonthKey } from '../domain/logicalDay'
import { computeProgress } from '../domain/progress'
import { DaySlots } from '../components/DaySlots'
import { GrowthPanel } from '../components/GrowthPanel'
import type { DayStatus } from '../domain/adherence'
import type { PocketTone } from '../components/Pocket'
import type { Store } from '../store/useAppData'

const RATE_WINDOW_DAYS = 30

function toneFor(status: DayStatus, isFuture: boolean): PocketTone {
  if (isFuture) return 'none'
  switch (status) {
    case 'complete':
      return 'taken'
    case 'partial':
    case 'pending':
      return 'pending'
    case 'missed':
      return 'missed'
    case 'none':
      return 'none'
  }
}

export function HistoryScreen({ store }: { store: Store }) {
  const { data, today } = store
  const [month, setMonth] = useState(() => toMonthKey(today))
  const [selected, setSelected] = useState(today)

  const rate = adherenceRate(data, addDays(today, -RATE_WINDOW_DAYS), today, today)
  const currentMonth = toMonthKey(today)
  const progress = useMemo(() => computeProgress(data, today), [data, today])

  return (
    <>
      <header className="screen-head">
        <p className="screen-eyebrow">HISTORY</p>
        <h1 className="screen-title">記録</h1>
      </header>

      {data.medications.length > 0 && <GrowthPanel progress={progress} />}

      <div className="rate">
        <span className="rate__value">{rate.rate === null ? '—' : `${Math.round(rate.rate * 100)}%`}</span>
        <span className="rate__label">
          直近{RATE_WINDOW_DAYS}日の服用率
          {rate.total > 0 && `（${rate.taken}/${rate.total}回）`}
        </span>
      </div>

      <div className="month-bar">
        <button
          type="button"
          className="month-bar__step"
          onClick={() => setMonth(shiftMonth(month, -1))}
          aria-label="前の月"
        >
          ‹
        </button>
        <span className="month-bar__label">{formatMonthLabel(month)}</span>
        <button
          type="button"
          className="month-bar__step"
          onClick={() => setMonth(shiftMonth(month, 1))}
          disabled={month >= currentMonth}
          aria-label="次の月"
        >
          ›
        </button>
      </div>

      <div className="calendar">
        <div className="calendar__weekdays" aria-hidden="true">
          {WEEKDAY_LABELS.map((label) => (
            <span key={label} className="calendar__weekday">
              {label}
            </span>
          ))}
        </div>

        <div className="calendar__grid">
          {monthGrid(month).map((cell) => {
            const summary = summarizeDay(doseStatesOn(data, cell.date, today))
            const tone = toneFor(summary.status, cell.date > today)
            const classes = ['pocket', `pocket--${tone}`, 'pocket--day', 'pocket--pressable']
            if (cell.date === today) classes.push('pocket--today')
            if (cell.date === selected) classes.push('pocket--selected')

            return (
              <button
                key={cell.date}
                type="button"
                className={`calendar__cell${cell.inMonth ? '' : ' calendar__cell--outside'}`}
                onClick={() => setSelected(cell.date)}
                aria-label={`${formatDayLabel(cell.date)} ${summary.taken}/${summary.total}`}
                aria-pressed={cell.date === selected}
              >
                <span className={classes.join(' ')}>{Number(cell.date.slice(8))}</span>
              </button>
            )
          })}
        </div>

        <div className="legend">
          <span className="legend__item">
            <span className="legend__swatch legend__swatch--complete" />
            ぜんぶ飲んだ
          </span>
          <span className="legend__item">
            <span className="legend__swatch legend__swatch--partial" />
            のこりあり
          </span>
          <span className="legend__item">
            <span className="legend__swatch legend__swatch--missed" />
            飲み忘れ
          </span>
        </div>
      </div>

      <div className="day-detail">
        <h2 className="section-title">{formatDayLabel(selected)}</h2>
        <DaySlots
          store={store}
          date={selected}
          takeAllLabel={(slot) => (selected === today ? `${slot}の分を飲んだ` : `${slot}の分を記録`)}
        />
        {doseStatesOn(data, selected, today).length === 0 && (
          <div className="empty">
            <p className="empty__title">この日の予定はありません</p>
            <p className="empty__body">
              服用期間の外か、まだ薬が登録されていなかった日です。
            </p>
          </div>
        )}
      </div>
    </>
  )
}
