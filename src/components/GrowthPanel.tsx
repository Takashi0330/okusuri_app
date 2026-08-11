import { CHARM_CAP, CHARM_EVERY_DAYS, RANKS } from '../domain/progress'
import { Mascot } from './Mascot'
import { RankBar } from './RankBar'
import type { Progress } from '../domain/progress'

/** 履歴画面の「そだち」パネル。これまでの積み上げとランクの一覧。 */
export function GrowthPanel({ progress }: { progress: Progress }) {
  return (
    <section className="growth" aria-label="そだち">
      <div className="growth__top">
        <Mascot level={progress.rank.level} mood="cheer" size={72} />
        <div className="growth__headline">
          <h2 className="growth__rank">{progress.rank.name}</h2>
          <p className="growth__caption">
            ぜんぶ飲めた日 {progress.completedDays}日 · さいこう連続 {progress.bestStreak}日
          </p>
        </div>
      </div>

      <RankBar progress={progress} />

      <div className="stat-row">
        <span className="stat">
          <span className="stat__value">{progress.streak}</span>
          <span className="stat__label">いま れんぞく</span>
        </span>
        <span className="stat">
          <span className="stat__value">{progress.bestStreak}</span>
          <span className="stat__label">さいこう</span>
        </span>
        <span className="stat">
          <span className="charms" aria-label={`おまもり ${progress.charms}こ`}>
            {'◆'.repeat(progress.charms)}
            <span className="charms__spent">{'◇'.repeat(CHARM_CAP - progress.charms)}</span>
          </span>
          <span className="stat__label">おまもり</span>
        </span>
      </div>

      <p className="prose" style={{ margin: '14px 0 0' }}>
        おまもりは、ぜんぶ飲めた日が{CHARM_EVERY_DAYS}日たまるごとに1こ増えます（最大{CHARM_CAP}こ）。
        飲み忘れた日があると、おまもりが身がわりになって連続がとぎれません。
        飲み忘れてもランクは下がらないので、正直につけて大丈夫です。
      </p>

      <ol className="rank-list">
        {RANKS.map((rank) => {
          const reached = progress.completedDays >= rank.requiredDays
          const current = rank.level === progress.rank.level
          const classes = ['rank-list__item']
          if (reached) classes.push('rank-list__item--reached')
          if (current) classes.push('rank-list__item--current')
          if (!reached) classes.push('rank-list__item--locked')

          return (
            <li key={rank.level} className={classes.join(' ')}>
              <span className="rank-list__badge">{reached ? '✓' : rank.level}</span>
              <span className="rank-list__name">{rank.name}</span>
              <span className="rank-list__req">
                {rank.requiredDays === 0 ? 'さいしょ' : `${rank.requiredDays}日`}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
