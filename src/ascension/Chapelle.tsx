import { useEffect, useRef, useState } from 'react'
import { heroes, type Hero } from '../data/units.ts'
import { art } from '../data/art.ts'
import { playSound } from '../ui/Audio.tsx'
import { chronicles } from './chronicles.ts'
import { progress, cap, gates, steps, roads, opening } from './progression.ts'
import { Bar, icon } from './Progress.tsx'
import { useEveil } from './store.ts'

const romans = ['I', 'II', 'III']
const names = { aube: 'Aube', nuit: 'Nuit' }
function Page({ hero, index, close }: { hero: Hero; index: number; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const panel = ref.current!
    panel.showModal()
    return () => panel.close()
  }, [])
  return (
    <dialog ref={ref} className="ev-page" onCancel={close} aria-label="Chronique">
      <img src={icon(hero)} alt="" />
      <small>
        {heroes[hero].name}　/　Chronique {romans[index]}
      </small>
      <h2>{chronicles[hero].title}</h2>
      <blockquote>{chronicles[hero].story[index]}</blockquote>
      <button className="action" onClick={close}>
        Refermer
      </button>
    </dialog>
  )
}

export function Chapelle({ owned }: { owned: Hero[] }) {
  const { journal, focus, select, warning, choose } = useEveil()
  const h = focus && owned.includes(focus) ? focus : owned[0]
  const [page, show] = useState<number>()
  const [message, tell] = useState('')
  if (!journal || !h)
    return (
      <section className="panneau">
        <small>Sanctuaire　/　Éveil</small>
        <h1>La Chapelle des Noms</h1>
        {warning ? (
          <p role="alert">{warning}</p>
        ) : (
          <>
            <p>
              Aucun Éveillé dans ta collection. Confirme ta première invocation pour découvrir les chroniques
              de tes héros.
            </p>
            <button className="action principal" onClick={() => (location.hash = 'astres')}>
              Vers l’Observatoire ›
            </button>
          </>
        )}
      </section>
    )
  const xp = journal.xp[h] ?? 0
  const { level, target, remaining, rank } = progress(xp)
  const path = journal.paths[h] ?? null
  const bonus = opening({ level, path })
  const story = chronicles[h]
  return (
    <>
      <h1 className="ev-title">La Chapelle des Noms</h1>
      <section className="ev-grid" aria-label="Éveil des héros">
        <aside className="ev-panel ev-list">
          <small>Éveillés　/　{owned.length} sur 12</small>
          <div>
            {owned.map((id) => {
              const n = journal.xp[id] ?? 0
              const { level } = progress(n)
              return (
                <button
                  key={id}
                  aria-pressed={id === h}
                  onClick={() => {
                    select(id)
                    tell('')
                    playSound('selection')
                  }}
                >
                  <img src={art.actors[id].portrait} alt="" />
                  <span>
                    {heroes[id].name}
                    <b>Niv. {level}</b>
                    <Bar xp={n} />
                  </span>
                </button>
              )
            })}
          </div>
          <p>Chaque victoire rapporte de l’expérience aux quatre combattants, même K.O.</p>
          <div className="ev-yield">
            Combat ou défi <b>10 XP</b>Élite <b>20 XP</b>Roi sans visage <b>30 XP</b>
          </div>
        </aside>
        <div className="ev-stage" key={h}>
          <div className="ev-figure">
            <img src={art.actors[h].poses.idle.src} alt={heroes[h].name} />
          </div>
          <div className="ev-hero">
            <small>
              {heroes[h].job}　·　{heroes[h].element}　·　{heroes[h].faction}
            </small>
            <h2>{heroes[h].name}</h2>
            <div className="ev-level">
              <strong>Niveau {level}</strong>
              <span>
                {xp} / {target} XP
              </span>
              <img src={icon('xp')} alt="" />
            </div>
            <Bar xp={xp} />
            <div>{xp === cap ? 'Niveau maximal' : remaining + ' XP avant le niveau ' + (level + 1)}</div>
            <div className="ev-bonus">
              {level === 1
                ? 'Premier bonus au niveau 2'
                : [
                    '+' + bonus.shield + ' de barrière',
                    bonus.speed && '+3 de vitesse',
                    bonus.ult && '+10 d’ultime',
                  ]
                    .filter(Boolean)
                    .join('　·　')}
            </div>
          </div>
        </div>
        <aside className="ev-panel ev-info">
          <div className="ev-emblem" key={h + path}>
            <img src={icon(h)} alt="" />
            <div>
              <small>{level === 15 ? 'Signature active' : 'Signature · Niveau 15'}</small>
              <h2>{story.title}</h2>
            </div>
          </div>
          <p>{story.effect}</p>
          <small>Chroniques　/　{rank} sur 3</small>
          {gates.map((gate, i) => {
            const unlocked = gate <= level
            return (
              <button
                className="ev-gate"
                key={gate}
                disabled={!unlocked}
                onClick={() => {
                  show(i)
                  playSound('eveil-page')
                }}
              >
                <img alt="" src={icon('palier-' + (i + 1))} />
                <span>
                  <b>
                    {romans[i]} · Niveau {gate}
                  </b>
                  {['+3 de vitesse', 'Choix de la voie', 'Passif amélioré'][i]}
                </span>
                <em>{unlocked ? 'Lire ›' : 'Encore ' + (steps[gate - 1] - xp) + ' XP'}</em>
              </button>
            )
          })}
          <small>
            {level < 10 ? 'Voies · Niveau 10' : path ? 'Voie active · ' + names[path] : 'Choisir une voie'}
          </small>
          <div className="ev-roads">
            {roads.map((road) => (
              <button
                key={road}
                disabled={level < 10 || !!warning}
                aria-pressed={path === road}
                onClick={() => {
                  if (choose(h, road)) {
                    playSound('etoile')
                    tell(names[road] + ' choisie pour ' + heroes[h].name + '.')
                  }
                }}
              >
                <img src={icon(road)} alt="" />
                <span>
                  <b>
                    {path === road ? '✓ ' : ''}
                    {names[road]}
                  </b>
                  {road === 'aube' ? '+60 de barrière' : '+10 d’ultime'}
                </span>
              </button>
            ))}
          </div>
          <div>Choix gratuit et réversible dès le niveau 10.</div>
        </aside>
      </section>
      <footer className="ev-foot" role={warning ? 'alert' : 'status'}>
        {warning || message + ' Les niveaux et la voie prennent effet au départ de la prochaine expédition.'}
      </footer>
      {page !== undefined && <Page hero={h} index={page} close={() => show(undefined)} />}
    </>
  )
}
