export type Tab = 'today' | 'history' | 'medications' | 'settings'

const TABS: { id: Tab; label: string; glyph: string }[] = [
  { id: 'today', label: '今日', glyph: '◗' },
  { id: 'history', label: '履歴', glyph: '▦' },
  { id: 'medications', label: '薬', glyph: '✚' },
  { id: 'settings', label: '設定', glyph: '⚙' },
]

type Props = {
  current: Tab
  onChange: (tab: Tab) => void
  /** 今日まだ飲んでいない数。0 のときはバッジを出さない。 */
  remainingToday: number
}

export function TabBar({ current, onChange, remainingToday }: Props) {
  return (
    <nav className="tabbar" aria-label="画面切り替え">
      <div className="tabbar__inner">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className="tabbar__item"
            aria-current={current === tab.id ? 'page' : undefined}
            onClick={() => onChange(tab.id)}
          >
            <span className="tabbar__glyph">
              {tab.glyph}
              {tab.id === 'today' && remainingToday > 0 && (
                <span className="tabbar__badge">{remainingToday}</span>
              )}
            </span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
    </nav>
  )
}
