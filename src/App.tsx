import { useEffect, useState } from 'react'
import { doseStatesOn, summarizeDay } from './domain/adherence'
import { useAppData } from './store/useAppData'
import { TabBar } from './components/TabBar'
import { TodayScreen } from './screens/TodayScreen'
import { HistoryScreen } from './screens/HistoryScreen'
import { MedicationsScreen } from './screens/MedicationsScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import type { Tab } from './components/TabBar'

/**
 * ホーム画面アイコンのバッジ。iOS 16.4 以降のホーム画面ウェブアプリで有効。
 * アプリが動いている間しか更新できないため、値は「最後に開いた時点の残り数」になる。
 */
type BadgeNavigator = Navigator & {
  setAppBadge?: (count?: number) => Promise<void>
  clearAppBadge?: () => Promise<void>
}

export function App() {
  const store = useAppData()
  const [tab, setTab] = useState<Tab>('today')

  const remaining = store.loading
    ? 0
    : summarizeDay(doseStatesOn(store.data, store.today, store.today)).pending

  useEffect(() => {
    const badgeNavigator = navigator as BadgeNavigator
    const applied =
      remaining > 0 ? badgeNavigator.setAppBadge?.(remaining) : badgeNavigator.clearAppBadge?.()
    applied?.catch(() => {
      // バッジに未対応でも動作に影響はない
    })
  }, [remaining])

  if (store.loading) return <div className="boot" />

  return (
    <div className="app">
      <main className="main">
        {tab === 'today' && (
          <TodayScreen store={store} onGoToMedications={() => setTab('medications')} />
        )}
        {tab === 'history' && <HistoryScreen store={store} />}
        {tab === 'medications' && <MedicationsScreen store={store} />}
        {tab === 'settings' && <SettingsScreen store={store} />}
      </main>
      <TabBar current={tab} onChange={setTab} remainingToday={remaining} />
    </div>
  )
}
