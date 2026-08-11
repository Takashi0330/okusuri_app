import { CHARM_CAP } from '../domain/progress'
import { Mascot } from './Mascot'
import { RankBar } from './RankBar'
import type { MascotSpeech } from '../domain/mascot'
import type { Progress } from '../domain/progress'

/** 今日画面の上部。相棒のひとこと、ランクの進み具合、連続日数とお守り。 */
export function ProgressHeader({
  progress,
  speech,
}: {
  progress: Progress
  speech: MascotSpeech
}) {
  return (
    <section className="progress-header" aria-label="そだち">
      <div className="progress-header__top">
        <Mascot level={progress.rank.level} mood={speech.mood} size={92} />
        <p className="speech">{speech.text}</p>
      </div>

      <RankBar progress={progress} />

      <div className="stat-row">
        <span className="stat">
          <span className="stat__value">{progress.streak}</span>
          <span className="stat__label">にち れんぞく</span>
        </span>
        <span className="stat">
          <span className="stat__value">{progress.completedDays}</span>
          <span className="stat__label">つうさん</span>
        </span>
        <span className="stat">
          <span className="charms" aria-label={`おまもり ${progress.charms}こ`}>
            {'◆'.repeat(progress.charms)}
            <span className="charms__spent">{'◇'.repeat(CHARM_CAP - progress.charms)}</span>
          </span>
          <span className="stat__label">おまもり</span>
        </span>
      </div>
    </section>
  )
}
