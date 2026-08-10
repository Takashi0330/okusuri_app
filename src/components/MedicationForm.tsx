import { useState } from 'react'
import { ALL_SLOTS } from '../domain/types'
import { newId } from '../lib/id'
import type { DateStr, Medication, Settings, SlotId } from '../domain/types'

type Props = {
  /** null なら新規登録。 */
  initial: Medication | null
  settings: Settings
  today: DateStr
  onSave: (medication: Medication) => void
  onDelete: (() => void) | null
  onCancel: () => void
}

export function MedicationForm({ initial, settings, today, onSave, onDelete, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [dose, setDose] = useState(initial?.dose ?? '')
  const [slots, setSlots] = useState<SlotId[]>(initial?.slots ?? ['morning'])
  const [startDate, setStartDate] = useState(initial?.startDate ?? today)
  const [endDate, setEndDate] = useState(initial?.endDate ?? '')
  const [note, setNote] = useState(initial?.note ?? '')

  const trimmedName = name.trim()
  const canSave = trimmedName !== '' && startDate !== ''

  const toggleSlot = (slot: SlotId) => {
    setSlots((current) =>
      current.includes(slot) ? current.filter((s) => s !== slot) : [...current, slot],
    )
  }

  const submit = () => {
    if (!canSave) return
    onSave({
      id: initial?.id ?? newId(),
      name: trimmedName,
      dose: dose.trim(),
      slots: ALL_SLOTS.filter((slot) => slots.includes(slot)),
      startDate,
      endDate: endDate === '' ? null : endDate,
      note: note.trim(),
      gtin: initial?.gtin ?? null,
    })
  }

  return (
    <>
      <header className="screen-head">
        <p className="screen-eyebrow">{initial ? 'EDIT' : 'NEW'}</p>
        <h1 className="screen-title">{initial ? '薬を編集' : '薬を登録'}</h1>
      </header>

      <div className="card">
        <label className="field">
          <span className="field__label">薬の名前</span>
          <input
            className="input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="ロキソニン錠60mg"
            autoComplete="off"
            enterKeyHint="done"
          />
        </label>

        <label className="field">
          <span className="field__label">1回に飲む量</span>
          <input
            className="input"
            value={dose}
            onChange={(event) => setDose(event.target.value)}
            placeholder="1錠"
            autoComplete="off"
          />
        </label>

        <div className="field">
          <span className="field__label">飲むタイミング</span>
          <div className="slot-picker">
            {ALL_SLOTS.map((slot) => (
              <button
                key={slot}
                type="button"
                className="slot-toggle"
                aria-pressed={slots.includes(slot)}
                onClick={() => toggleSlot(slot)}
              >
                {settings.slotLabels[slot]}
              </button>
            ))}
          </div>
          {slots.length === 0 && (
            <span className="field__hint">
              1つも選ばないと、今日の画面には出てきません。
            </span>
          )}
        </div>

        <label className="field">
          <span className="field__label">飲み始めた日</span>
          <input
            className="input"
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
          />
          <span className="field__hint">
            この日より前は飲み忘れとして数えません。処方された日を入れてください。
          </span>
        </label>

        <label className="field">
          <span className="field__label">飲み終わった日</span>
          <input
            className="input"
            type="date"
            value={endDate}
            min={startDate}
            onChange={(event) => setEndDate(event.target.value)}
          />
          <span className="field__hint">
            まだ飲んでいるなら空欄のまま。日付を入れると、その日を最後に今日の画面から消えます。
            これまでの記録は残ります。
          </span>
        </label>

        <label className="field">
          <span className="field__label">メモ</span>
          <textarea
            className="textarea"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="食後に飲む　など"
          />
        </label>
      </div>

      <div className="form-actions">
        <button type="button" className="button button--quiet" onClick={onCancel}>
          やめる
        </button>
        <button type="button" className="button" onClick={submit} disabled={!canSave}>
          保存する
        </button>
      </div>

      {onDelete && (
        <div className="danger-zone">
          <p className="prose">
            削除すると、この薬のこれまでの服用記録もすべて消えます。
            記録を残したまま服用をやめる場合は、上の「飲み終わった日」を使ってください。
          </p>
          <button type="button" className="button button--danger button--wide" onClick={onDelete}>
            この薬と記録を削除する
          </button>
        </div>
      )}
    </>
  )
}
