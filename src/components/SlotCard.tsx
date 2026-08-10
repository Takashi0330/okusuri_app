import { formatTime } from '../domain/formatting'
import { Pocket } from './Pocket'
import type { DoseState } from '../domain/adherence'

type Props = {
  slotName: string
  states: DoseState[]
  onToggle: (state: DoseState) => void
  /** このスロットの未記録をまとめて記録する。 */
  onTakeAll: () => void
  takeAllLabel: string
  /** 登場アニメーションをずらすための並び順。 */
  index: number
}

export function SlotCard({ slotName, states, onToggle, onTakeAll, takeAllLabel, index }: Props) {
  const taken = states.filter((state) => state.status === 'taken').length
  const allTaken = taken === states.length

  return (
    <section
      className={`slot-card${allTaken ? ' slot-card--done' : ''}`}
      style={{ animationDelay: `${index * 45}ms` }}
      aria-label={slotName}
    >
      <header className="slot-card__head">
        <h2 className="slot-card__name">{slotName}</h2>
        <span className="slot-card__tally">
          {allTaken ? '飲みました' : `${taken}/${states.length}`}
        </span>
      </header>

      {states.map((state) => (
        <button
          key={`${state.medication.id}:${state.slot}`}
          type="button"
          className={`dose-row dose-row--${state.status}`}
          onClick={() => onToggle(state)}
          aria-pressed={state.status === 'taken'}
        >
          <Pocket tone={state.status} pressable />
          <span className="dose-row__body">
            <span className="dose-row__name">{state.medication.name}</span>
            <span className="dose-row__meta">
              {state.medication.dose}
              {state.takenAt !== null && ` · ${formatTime(state.takenAt)} に記録`}
            </span>
          </span>
        </button>
      ))}

      {!allTaken && (
        <button type="button" className="slot-action" onClick={onTakeAll}>
          {takeAllLabel}
        </button>
      )}
    </section>
  )
}
