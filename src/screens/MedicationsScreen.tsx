import { useState } from 'react'
import { formatDayShort } from '../domain/formatting'
import { deleteMedication, upsertMedication } from '../domain/mutations'
import { MedicationForm } from '../components/MedicationForm'
import type { Medication } from '../domain/types'
import type { Store } from '../store/useAppData'

type Editing = { mode: 'new' } | { mode: 'edit'; medication: Medication } | null

export function MedicationsScreen({ store }: { store: Store }) {
  const { data, today, update } = store
  const [editing, setEditing] = useState<Editing>(null)

  if (editing) {
    const initial = editing.mode === 'edit' ? editing.medication : null
    return (
      <MedicationForm
        initial={initial}
        settings={data.settings}
        today={today}
        onSave={(medication) => {
          update((current) => upsertMedication(current, medication))
          setEditing(null)
        }}
        onDelete={
          initial
            ? () => {
                const ok = window.confirm(
                  `「${initial.name}」と、この薬の服用記録をすべて削除します。元に戻せません。`,
                )
                if (!ok) return
                update((current) => deleteMedication(current, initial.id))
                setEditing(null)
              }
            : null
        }
        onCancel={() => setEditing(null)}
      />
    )
  }

  const active = data.medications.filter((m) => m.endDate === null || m.endDate >= today)
  const ended = data.medications.filter((m) => m.endDate !== null && m.endDate < today)

  return (
    <>
      <header className="screen-head">
        <p className="screen-eyebrow">MEDICATIONS</p>
        <h1 className="screen-title">薬</h1>
      </header>

      {data.medications.length === 0 ? (
        <div className="empty">
          <p className="empty__title">まだ登録がありません</p>
          <p className="empty__body">薬の名前と飲むタイミングを登録すると記録を始められます。</p>
          <button type="button" className="button" onClick={() => setEditing({ mode: 'new' })}>
            薬を登録する
          </button>
        </div>
      ) : (
        <>
          {active.map((medication) => (
            <MedicationRow
              key={medication.id}
              medication={medication}
              slotLabels={data.settings.slotLabels}
              onEdit={() => setEditing({ mode: 'edit', medication })}
            />
          ))}

          <button
            type="button"
            className="button button--quiet button--wide"
            onClick={() => setEditing({ mode: 'new' })}
          >
            薬を追加する
          </button>

          {ended.length > 0 && (
            <>
              <h2 className="section-title">飲み終わった薬</h2>
              {ended.map((medication) => (
                <MedicationRow
                  key={medication.id}
                  medication={medication}
                  slotLabels={data.settings.slotLabels}
                  onEdit={() => setEditing({ mode: 'edit', medication })}
                />
              ))}
            </>
          )}
        </>
      )}
    </>
  )
}

function MedicationRow({
  medication,
  slotLabels,
  onEdit,
}: {
  medication: Medication
  slotLabels: Record<string, string>
  onEdit: () => void
}) {
  const isEnded = medication.endDate !== null
  return (
    <button
      type="button"
      className={`med-row${isEnded ? ' med-row--ended' : ''}`}
      onClick={onEdit}
    >
      <span className="med-row__body">
        <span className="med-row__name">{medication.name}</span>
        <span className="med-row__meta">
          {medication.dose || '量の記載なし'}
          {isEnded && ` · ${formatDayShort(medication.endDate as string)} まで`}
        </span>
        <span className="slot-chips">
          {medication.slots.length === 0 ? (
            <span className="slot-chip">タイミング未設定</span>
          ) : (
            medication.slots.map((slot) => (
              <span key={slot} className="slot-chip">
                {slotLabels[slot]}
              </span>
            ))
          )}
        </span>
      </span>
      <span className="med-row__chevron" aria-hidden="true">
        ›
      </span>
    </button>
  )
}
