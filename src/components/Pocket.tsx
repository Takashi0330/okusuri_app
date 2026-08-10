import type { ReactNode } from 'react'

/**
 * PTPシートのポケット。このアプリの主役。
 * 未服用は膨らんだ未開封のポケット、服用済みは押して凹んだポケットとして描く。
 * 「今日」画面では服用1件、「履歴」画面では1日を表す。
 */
export type PocketTone = 'pending' | 'taken' | 'missed' | 'none'

type Props = {
  tone: PocketTone
  /** タップで状態が変わる場合は true。押し込むアニメーションが付く。 */
  pressable?: boolean
  children?: ReactNode
  className?: string
}

const GLYPH: Record<PocketTone, string> = {
  taken: '✓',
  pending: '',
  missed: '',
  none: '',
}

export function Pocket({ tone, pressable = false, children, className = '' }: Props) {
  const classes = ['pocket', `pocket--${tone}`]
  if (pressable) classes.push('pocket--pressable')
  if (className) classes.push(className)

  return (
    <span className={classes.join(' ')} aria-hidden="true">
      {children ?? GLYPH[tone]}
    </span>
  )
}
