import { art, asset } from '../data/art.ts'
import { heroes, type Hero } from '../data/units.ts'
import { route, type Run } from '../expedition/run.ts'
import { progress, receipt, cap, type Frozen } from './progression.ts'
import { chronicles } from './chronicles.ts'
import { useEveil } from './store.ts'

export const icon = (name: string) => asset('vespera-eveil/' + name + '.webp')
export function passive(h: Hero, f?: Frozen) {
  return f?.level === 15 ? chronicles[h].title + ' · ' + chronicles[h].effect : heroes[h].detail
}
export function Bar({ xp }: { xp: number }) {
  const { level, target, percent } = progress(xp)
  return (
    <span
      className="ev-bar"
      role="progressbar"
      aria-label="Expérience permanente"
      aria-valuetext={'Niveau ' + level + ' · ' + xp + ' XP sur ' + target}
      aria-valuenow={percent}
    >
      <i style={{ width: percent + '%' }} />
    </span>
  )
}
export function HeroLevel({ hero: h }: { hero: Hero }) {
  const { journal } = useEveil()
  if (!journal) return null
  const xp = journal.xp[h] ?? 0
  const { level, target } = progress(xp)
  return (
    <div className="xp-sheet">
      <strong>
        Niv. {level} · {xp} / {target} XP
      </strong>
      <span>
        {journal.paths[h] === 'aube'
          ? 'Voie de l’Aube'
          : journal.paths[h] === 'nuit'
            ? 'Voie de la Nuit'
            : level >= 10
              ? 'Choisir une voie'
              : 'Voie au niveau 10'}
      </span>
      <Bar xp={xp} />
    </div>
  )
}
export function VictoryXp({ run: r }: { run: Run }) {
  const { journal } = useEveil()
  if (!journal) return null
  const paid = journal.paid.includes(r.rewardId + '-' + r.step)
  const rows = r.pendingXp ?? receipt(journal, r.team, route[r.step], paid)
  return (
    <div className="xp-victory">
      <strong>{paid ? 'Expérience enregistrée' : 'Expérience des Éveillés · à la validation'}</strong>
      {r.team.map((h) => {
        const { before, after } = rows[h]!
        const prev = progress(before),
          next = progress(after),
          gate = prev.rank !== next.rank
        const label = gate
          ? ['', 'Éveil I', 'Éveil II', 'Éveil III'][next.rank]
          : after === cap
            ? 'Niveau maximal'
            : next.level > prev.level
              ? 'Niveau gagné'
              : ''
        return (
          <div
            className={'xp-gain' + (gate ? ' xp-gate' : '') + (next.level > prev.level ? ' xp-up' : '')}
            key={h}
          >
            <img alt="" src={gate ? icon(h) : art.actors[h].portrait} />
            <b>{heroes[h].name}</b>
            <span>+{after - before} XP</span>
            <span>
              Niv. {prev.level !== next.level ? prev.level + ' → ' : ''}
              {next.level}
            </span>
            <div>
              {after} / {next.target} XP
              <Bar xp={after} />
            </div>
            <em>{label}</em>
          </div>
        )
      })}
    </div>
  )
}
