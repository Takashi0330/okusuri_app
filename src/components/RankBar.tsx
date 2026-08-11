import type { Progress } from '../domain/progress'

/** いまのランクと、次のランクまでの進み具合。 */
export function RankBar({ progress }: { progress: Progress }) {
  const from = progress.rank.requiredDays
  const to = progress.nextRank?.requiredDays ?? from
  const percent =
    to > from ? Math.min(100, ((progress.completedDays - from) / (to - from)) * 100) : 100

  return (
    <div className="rank-bar">
      <div className="rank-bar__labels">
        <span className="rank-bar__name">{progress.rank.name}</span>
        <span className="rank-bar__next">
          {progress.nextRank === null
            ? 'さいこうランク'
            : `${progress.nextRank.name}まで あと${progress.daysToNextRank}日`}
        </span>
      </div>
      <div
        className="rank-bar__track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        aria-label={`${progress.rank.name}の進み具合`}
      >
        <div className="rank-bar__fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}
