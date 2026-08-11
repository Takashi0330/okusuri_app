import { addDays } from './logicalDay'
import { scheduledDosesOn } from './schedule'
import type { AppData, DateStr } from './types'

/**
 * 「そだち」の計算。
 *
 * 設計の要は、正直に記録しても損をしないこと。飲み忘れを申告してもランクは絶対に下がらず、
 * 連続記録も「お守り」が一定回数まで身代わりになる。厳しくすると、飲んでいないのに
 * 「飲んだ」を押す動機が生まれ、記録が信用できなくなってアプリの意味が失われる。
 *
 * 連続日数もお守りの残数も保存しない。服薬記録を古い順に1回走査すれば一意に定まるため、
 * すべてここで導出する。おかげで AppData の形は変わらず、バックアップの互換性も保たれる。
 */

/** お守りを持てる上限。 */
export const CHARM_CAP = 3

/** この日数だけ達成するたびにお守りが1個たまる。 */
export const CHARM_EVERY_DAYS = 7

export type Rank = {
  level: number
  name: string
  /** このランクになるのに必要な、累計の「ぜんぶ飲んだ日」の数。 */
  requiredDays: number
}

/** 相棒との関係が育っていく形で名前をつけている。 */
export const RANKS: readonly Rank[] = [
  { level: 1, name: 'はじめまして', requiredDays: 0 },
  { level: 2, name: 'こんにちは', requiredDays: 3 },
  { level: 3, name: 'なかよし', requiredDays: 14 },
  { level: 4, name: 'あいぼう', requiredDays: 50 },
  { level: 5, name: 'しんゆう', requiredDays: 150 },
  { level: 6, name: 'でんせつ', requiredDays: 365 },
]

export function rankFor(completedDays: number): Rank {
  let reached = RANKS[0] as Rank
  for (const rank of RANKS) {
    if (completedDays >= rank.requiredDays) reached = rank
  }
  return reached
}

function rankAfter(rank: Rank): Rank | null {
  return RANKS.find((candidate) => candidate.level === rank.level + 1) ?? null
}

export type Progress = {
  /** 累計の「ぜんぶ飲んだ日」。減ることはない。 */
  completedDays: number
  /** いまの連続日数。お守りが尽きた状態で飲み忘れると 0 に戻る。 */
  streak: number
  bestStreak: number
  /** いま持っているお守りの数。 */
  charms: number
  rank: Rank
  /** 最高ランクに到達していれば null。 */
  nextRank: Rank | null
  /** 次のランクまであと何日。次が無ければ 0。 */
  daysToNextRank: number
}

function doseKey(medicationId: string, date: DateStr, slot: string): string {
  return `${medicationId}|${date}|${slot}`
}

function earliestStartDate(data: AppData): DateStr | null {
  let earliest: DateStr | null = null
  for (const medication of data.medications) {
    if (earliest === null || medication.startDate < earliest) earliest = medication.startDate
  }
  return earliest
}

export function computeProgress(data: AppData, today: DateStr): Progress {
  // 日ごとに記録を線形探索すると日数×記録数になるため、先に引ける形にしておく
  const taken = new Set(
    data.records.map((record) => doseKey(record.medicationId, record.date, record.slot)),
  )

  let completedDays = 0
  let streak = 0
  let bestStreak = 0
  let charms = 0

  const start = earliestStartDate(data)
  if (start !== null) {
    for (let date = start; date <= today; date = addDays(date, 1)) {
      const doses = scheduledDosesOn(data.medications, date, data.settings.slotOrder)

      // 予定が無い日（服用期間の外、薬を登録する前）は判定から外し、連続を切らない
      if (doses.length === 0) continue

      const allTaken = doses.every((dose) => taken.has(doseKey(dose.medication.id, date, dose.slot)))

      if (allTaken) {
        completedDays++
        streak++
        if (streak > bestStreak) bestStreak = streak
        if (completedDays % CHARM_EVERY_DAYS === 0 && charms < CHARM_CAP) charms++
      } else if (date !== today) {
        // 当日の未完了はまだ途中なので失敗にしない
        if (charms > 0) charms--
        else streak = 0
      }
    }
  }

  const rank = rankFor(completedDays)
  const nextRank = rankAfter(rank)

  return {
    completedDays,
    streak,
    bestStreak,
    charms,
    rank,
    nextRank,
    daysToNextRank: nextRank === null ? 0 : nextRank.requiredDays - completedDays,
  }
}
