import type { DaySummary } from './adherence'
import type { Progress } from './progress'
import type { DateStr } from './types'

/**
 * マスコットの機嫌と台詞を決める。
 *
 * うるさくしないことを優先する。服用を1件記録しただけでは何も言わず、
 * その日をぜんぶ飲み終えた瞬間に褒める。飲み忘れがあっても責めない。
 *
 * ランクアップと節目の検出にも保存データを使わない。
 * 「今日ぜんぶ飲んだ結果、累計日数がちょうどランクの必要日数と一致した」ことで
 * その日が到達日だと分かる。
 */

export type MascotMood =
  /** ふだんの喜び */
  | 'cheer'
  /** まだ飲んでいない。待っている */
  | 'waiting'
  /** 連続が途切れた。なぐさめる */
  | 'gentle'
  /** ランクアップや節目のお祝い */
  | 'celebrate'

export type MascotSpeech = {
  mood: MascotMood
  text: string
}

/** この連続日数に到達したらお祝いする。 */
export const STREAK_MILESTONES = [7, 30, 100, 365] as const

const PRAISE = [
  'きょうも ぜんぶ のめたね！',
  'えらい！ ちゃんと のめました',
  'きょうの ぶんは かんぺき！',
  'よく つづけてるね。すごいよ',
  'おつかれさま。きょうも ばっちり',
] as const

const INVITE = [
  'きょうも いっしょに のもうね',
  'じゅんび できたら おしえてね',
  'まってるよ。あせらなくて いいからね',
] as const

const COMFORT = [
  'また ここから いっしょに はじめよう',
  'だいじょうぶ。きょうから また つみあげよう',
  'のこった ひも あるよね。きょうは のめるかな',
] as const

/** 日付から決まる安定した番号。再描画のたびに文言が入れ替わらないようにする。 */
function pick<T>(options: readonly T[], date: DateStr): T {
  let hash = 0
  for (let i = 0; i < date.length; i++) hash = (hash * 31 + date.charCodeAt(i)) % 100_000
  return options[hash % options.length] as T
}

type Input = {
  summary: DaySummary
  progress: Progress
  date: DateStr
}

export function mascotSpeech({ summary, progress, date }: Input): MascotSpeech {
  if (summary.total === 0) {
    return { mood: 'waiting', text: 'きょうは のむ おくすりが おやすみだよ' }
  }

  const allTaken = summary.taken === summary.total
  if (allTaken) {
    // ちょうど必要日数に届いた日だけ、そのランクへの到達日として祝う。
    // 最初のランクは必要日数が 0 なので、登録直後に祝ってしまわないよう除く。
    const justRankedUp =
      progress.rank.requiredDays > 0 && progress.completedDays === progress.rank.requiredDays

    if (justRankedUp) {
      return {
        mood: 'celebrate',
        text: `【${progress.rank.name}】に なったよ！ ここまで ありがとう`,
      }
    }

    if ((STREAK_MILESTONES as readonly number[]).includes(progress.streak)) {
      return { mood: 'celebrate', text: `${progress.streak}にち れんぞく！ すごいよ` }
    }

    return { mood: 'cheer', text: pick(PRAISE, date) }
  }

  const brokeStreak = progress.streak === 0 && progress.completedDays > 0
  if (summary.taken === 0 && brokeStreak) {
    return { mood: 'gentle', text: pick(COMFORT, date) }
  }

  if (summary.taken === 0) {
    return { mood: 'waiting', text: pick(INVITE, date) }
  }

  return { mood: 'waiting', text: `あと ${summary.pending}こ！ もうすこし` }
}
