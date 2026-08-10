import { doseStatesOn } from '../domain/adherence'
import { clearDose, setDoseTaken } from '../domain/mutations'
import { SlotCard } from './SlotCard'
import type { DoseState } from '../domain/adherence'
import type { Store } from '../store/useAppData'
import type { DateStr, SlotId } from '../domain/types'

type Props = {
  store: Store
  date: DateStr
  /** まとめて記録するボタンの文言。今日と過去で言い方を変える。 */
  takeAllLabel: (slotName: string) => string
}

/** 指定日の服用予定をスロットごとのカードで並べる。「今日」と「履歴の日別」で共用する。 */
export function DaySlots({ store, date, takeAllLabel }: Props) {
  const { data, today, update } = store
  const states = doseStatesOn(data, date, today)

  const slots = data.settings.slotOrder.filter((slot) =>
    states.some((state) => state.slot === slot),
  )

  const toggle = (state: DoseState) => {
    update((current) =>
      state.status === 'taken'
        ? clearDose(current, state.medication.id, date, state.slot)
        : setDoseTaken(current, state.medication.id, date, state.slot, new Date().toISOString()),
    )
  }

  const takeAll = (slot: SlotId, slotStates: DoseState[]) => {
    const takenAt = new Date().toISOString()
    update((current) =>
      slotStates
        .filter((state) => state.status !== 'taken')
        .reduce(
          (draft, state) => setDoseTaken(draft, state.medication.id, date, slot, takenAt),
          current,
        ),
    )
  }

  return (
    <>
      {slots.map((slot, index) => {
        const slotStates = states.filter((state) => state.slot === slot)
        const slotName = data.settings.slotLabels[slot]
        return (
          <SlotCard
            key={slot}
            slotName={slotName}
            states={slotStates}
            onToggle={toggle}
            onTakeAll={() => takeAll(slot, slotStates)}
            takeAllLabel={takeAllLabel(slotName)}
            index={index}
          />
        )
      })}
    </>
  )
}
