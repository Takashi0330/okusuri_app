import { describe, expect, test } from 'vitest'
import { mascotSpeech, STREAK_MILESTONES } from './mascot'
import { RANKS, rankFor } from './progress'
import type { DaySummary } from './adherence'
import type { Progress } from './progress'

function summary(over: Partial<DaySummary> = {}): DaySummary {
  return { total: 2, taken: 0, missed: 0, pending: 2, status: 'pending', ...over }
}

function progress(over: Partial<Progress> = {}): Progress {
  const completedDays = over.completedDays ?? 5
  const rank = over.rank ?? rankFor(completedDays)
  return {
    completedDays,
    streak: 5,
    bestStreak: 5,
    charms: 0,
    rank,
    nextRank: null,
    daysToNextRank: 0,
    ...over,
  }
}

const allDone = summary({ taken: 2, pending: 0, status: 'complete' })

describe('予定が無い日', () => {
  test('おやすみとして扱い、急かさない', () => {
    const speech = mascotSpeech({
      summary: summary({ total: 0, pending: 0, status: 'none' }),
      progress: progress(),
      date: '2026-08-10',
    })
    expect(speech.mood).toBe('waiting')
    expect(speech.text).toContain('おやすみ')
  })
})

describe('ぜんぶ飲んだとき', () => {
  test('喜ぶ', () => {
    const speech = mascotSpeech({ summary: allDone, progress: progress(), date: '2026-08-10' })
    expect(['cheer', 'celebrate']).toContain(speech.mood)
  })

  test('ちょうどランクに到達した日はお祝いし、ランク名を言う', () => {
    const target = RANKS[2]!
    const speech = mascotSpeech({
      summary: allDone,
      progress: progress({ completedDays: target.requiredDays, rank: target, streak: 3 }),
      date: '2026-08-10',
    })
    expect(speech.mood).toBe('celebrate')
    expect(speech.text).toContain(target.name)
  })

  test('最初のランクは到達扱いにしない（登録直後に祝わない）', () => {
    const first = RANKS[0]!
    const speech = mascotSpeech({
      summary: allDone,
      progress: progress({ completedDays: first.requiredDays, rank: first, streak: 1 }),
      date: '2026-08-10',
    })
    expect(speech.mood).toBe('cheer')
  })

  test('連続の節目はお祝いし、日数を言う', () => {
    const milestone = STREAK_MILESTONES[0]!
    const speech = mascotSpeech({
      summary: allDone,
      progress: progress({ streak: milestone, completedDays: milestone + 1 }),
      date: '2026-08-10',
    })
    expect(speech.mood).toBe('celebrate')
    expect(speech.text).toContain(String(milestone))
  })

  test('ランク到達と連続の節目が重なったらランク到達を優先する', () => {
    const target = RANKS[1]!
    const speech = mascotSpeech({
      summary: allDone,
      progress: progress({
        completedDays: target.requiredDays,
        rank: target,
        streak: STREAK_MILESTONES[0]!,
      }),
      date: '2026-08-10',
    })
    expect(speech.text).toContain(target.name)
  })
})

describe('まだ残っているとき', () => {
  test('残りの数を伝える', () => {
    const speech = mascotSpeech({
      summary: summary({ total: 3, taken: 1, pending: 2, status: 'partial' }),
      progress: progress(),
      date: '2026-08-10',
    })
    expect(speech.mood).toBe('waiting')
    expect(speech.text).toContain('2')
  })

  test('まだ1つも飲んでいなければ誘う', () => {
    const speech = mascotSpeech({ summary: summary(), progress: progress(), date: '2026-08-10' })
    expect(speech.mood).toBe('waiting')
    expect(speech.text.length).toBeGreaterThan(0)
  })
})

describe('連続が途切れた直後', () => {
  test('責めずに、また始めようと声をかける', () => {
    const speech = mascotSpeech({
      summary: summary(),
      progress: progress({ streak: 0, completedDays: 12 }),
      date: '2026-08-10',
    })
    expect(speech.mood).toBe('gentle')
    expect(speech.text).not.toContain('ダメ')
  })

  test('まだ一度も飲めていない初日は、途切れた扱いにしない', () => {
    const speech = mascotSpeech({
      summary: summary(),
      progress: progress({ streak: 0, completedDays: 0 }),
      date: '2026-08-10',
    })
    expect(speech.mood).toBe('waiting')
  })
})

describe('文言の安定性', () => {
  test('同じ日・同じ状況なら何度呼んでも同じ文言になる', () => {
    const input = { summary: allDone, progress: progress(), date: '2026-08-10' }
    expect(mascotSpeech(input).text).toBe(mascotSpeech(input).text)
  })

  test('日が変われば選ばれる文言も変わりうる', () => {
    const texts = new Set(
      ['2026-08-10', '2026-08-11', '2026-08-12', '2026-08-13', '2026-08-14'].map(
        (date) => mascotSpeech({ summary: allDone, progress: progress(), date }).text,
      ),
    )
    expect(texts.size).toBeGreaterThan(1)
  })
})
