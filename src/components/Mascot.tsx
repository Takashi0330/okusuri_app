import { useId } from 'react'
import type { MascotMood } from '../domain/mascot'

/**
 * 相棒のカプセル生物。
 *
 * 6枚を別々に描くのではなく、1つの基本形にランクごとの装飾を足し引きして作る。
 * ランクが上がると色が変わり、手・ほっぺ・マフラー・王冠・きらきらが順に増える。
 *
 * 表情は機嫌で変わる。ポケット意匠が担うのはデータの表示だけで、
 * 性格と声はこのマスコットが担当する。
 */

type Props = {
  /** 1〜6。範囲外は丸められる。 */
  level: number
  mood: MascotMood
  /** 描画サイズ（px）。既定 104。 */
  size?: number
}

type Skin = { top: string; bottom: string; edge: string }

const SKINS: readonly Skin[] = [
  { top: '#bcdff4', bottom: '#eaf5fc', edge: '#8bc0e2' }, // 1 はじめまして
  { top: '#93cdec', bottom: '#e2f1fb', edge: '#66a8d2' }, // 2 こんにちは
  { top: '#7fd0ba', bottom: '#ddf3ec', edge: '#4aa693' }, // 3 なかよし
  { top: '#f3c17c', bottom: '#fdeeda', edge: '#d5994a' }, // 4 あいぼう
  { top: '#bda9ea', bottom: '#efe9fb', edge: '#8f7dc6' }, // 5 しんゆう
  { top: '#f2d264', bottom: '#fdf4d3', edge: '#cfa927' }, // 6 でんせつ
]

const INK = '#3d3550'

function Sparkle({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <path
      d="M0 -5.5 L1.5 -1.5 L5.5 0 L1.5 1.5 L0 5.5 L-1.5 1.5 L-5.5 0 L-1.5 -1.5 Z"
      transform={`translate(${x} ${y}) scale(${scale})`}
      fill="#f6d979"
    />
  )
}

function Eyes({ mood }: { mood: MascotMood }) {
  if (mood === 'celebrate') {
    // うれしくて目を細めている
    return (
      <g stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M34 54 q6 -7 12 0" />
        <path d="M54 54 q6 -7 12 0" />
      </g>
    )
  }

  const droop = mood === 'gentle' ? 2 : 0
  return (
    <g>
      <circle cx="40" cy={52 + droop} r="5" fill={INK} />
      <circle cx="60" cy={52 + droop} r="5" fill={INK} />
      <circle cx="38.2" cy={50.2 + droop} r="1.7" fill="#fff" />
      <circle cx="58.2" cy={50.2 + droop} r="1.7" fill="#fff" />
    </g>
  )
}

function Mouth({ mood }: { mood: MascotMood }) {
  if (mood === 'celebrate') {
    return <ellipse cx="50" cy="63" rx="5.5" ry="4.5" fill={INK} />
  }
  const path =
    mood === 'cheer' ? 'M43 60 q7 7 14 0' : mood === 'gentle' ? 'M46 63 q4 3 8 0' : 'M45 62 q5 4 10 0'
  return <path d={path} stroke={INK} strokeWidth="2.6" strokeLinecap="round" fill="none" />
}

export function Mascot({ level, mood, size = 104 }: Props) {
  const clipId = useId()
  const index = Math.min(SKINS.length, Math.max(1, Math.round(level))) - 1
  const skin = SKINS[index] as Skin

  const hasArms = index >= 1
  const hasCheeks = index >= 2
  const hasScarf = index >= 3
  const hasCrown = index >= 4
  const hasSparkles = index >= 5

  return (
    <svg
      className={`mascot mascot--${mood}`}
      width={size}
      height={size * 1.2}
      viewBox="0 0 100 120"
      role="img"
      aria-label="相棒"
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="24" y="28" width="52" height="72" rx="26" />
        </clipPath>
      </defs>

      {hasSparkles && (
        <g className="mascot__sparkles">
          <Sparkle x={16} y={38} />
          <Sparkle x={86} y={50} scale={0.75} />
          <Sparkle x={78} y={18} scale={0.55} />
        </g>
      )}

      {/* 足 */}
      <ellipse cx="39" cy="101" rx="8" ry="4.5" fill={skin.edge} />
      <ellipse cx="61" cy="101" rx="8" ry="4.5" fill={skin.edge} />

      {hasArms && (
        <g stroke={skin.edge} strokeWidth="4.5" strokeLinecap="round" fill="none">
          <path d="M25 68 q-9 1 -11 9" />
          <path d="M75 68 q9 1 11 9" />
        </g>
      )}

      {/* カプセルの本体。上下で色を分け、継ぎ目を描く */}
      <g clipPath={`url(#${clipId})`}>
        <rect x="24" y="28" width="52" height="40" fill={skin.top} />
        <rect x="24" y="68" width="52" height="32" fill={skin.bottom} />
        <path d="M24 68 h52" stroke={skin.edge} strokeWidth="1.5" opacity="0.55" />
        <ellipse cx="38" cy="40" rx="9" ry="6" fill="#fff" opacity="0.34" />
      </g>
      <rect
        x="24"
        y="28"
        width="52"
        height="72"
        rx="26"
        fill="none"
        stroke={skin.edge}
        strokeWidth="2.5"
      />

      {hasCheeks && (
        <g fill="#f2a0b2" opacity="0.75">
          <ellipse cx="32" cy="61" rx="4.6" ry="3.1" />
          <ellipse cx="68" cy="61" rx="4.6" ry="3.1" />
        </g>
      )}

      <Eyes mood={mood} />
      <Mouth mood={mood} />

      {hasScarf && (
        <g>
          <path d="M28 79 q22 9 44 0 v7 q-22 9 -44 0 z" fill="#e8798f" />
          <path d="M68 85 l9 4 l-3 9 l-8 -6 z" fill="#d76a80" />
        </g>
      )}

      {hasCrown && (
        <g>
          <path d="M37 27 l3 -12 l7 7 l3 -10 l3 10 l7 -7 l3 12 z" fill="#f0c454" stroke="#d2a52f" strokeWidth="1.6" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  )
}
