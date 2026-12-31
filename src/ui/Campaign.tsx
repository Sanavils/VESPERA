import { useEveil } from '../ascension/store.ts'
import { progress, receipt, type Journal } from '../ascension/progression.ts'
import { useForge } from '../forge/store.ts'
import type { Gear } from '../forge/forge.ts'
import { useSaveGuard } from '../profile/guard.ts'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  embersFor,
  freeRoll,
  lossOf,
  victoryGold,
  createRun,
  decide,
  encounter,
  key,
  kinds,
  level,
  phases,
  restore,
  route,
  score,
  tale,
  unavailable,
  type Run,
  type Decision,
} from '../expedition/run.ts'
import { plus, supplemental, art, routeArt, rune, sceneFor } from '../data/art.ts'
import { challenges } from '../data/challenges.ts'
import { cards, raised, values } from '../data/cards.ts'
import { heroes, units } from '../data/units.ts'
import { rarities, relics, type Relic, type Rune } from '../data/relics.ts'
import { foes, teamOfBattle, type Battle } from '../engine/state.ts'
import { claimExpeditionSeals, readCollectionState, type CollectionStore } from '../profile/store.ts'
import { collectionKey, validTeam, winPayout } from '../profile/rules.ts'
import { Mixer, playSound, useMusic } from './Audio.tsx'
import { Star, css } from './Ornaments.tsx'

const seed = () => crypto.getRandomValues(new Uint32Array(1))[0]
const scale = () => Math.min(innerWidth / 1536, innerHeight / 864)
const num = (n: number) => String(n).padStart(2, '0')
const icon = (name: Rune) => <img className="rune" draggable={false} src={rune(name)} alt="" />
const relicIcon = (id: Relic) =>
  id in plus.relics ? (
    <img
      className="rune"
      draggable={false}
      src={supplemental(plus.relics[id as keyof typeof plus.relics])}
      alt=""
    />
  ) : (
    icon(relics[id].icon)
  )
const title = (name: string) => (
  <div className="x-title">
    <Star />
    {name}
    <Star />
  </div>
)
type Go = (d: Decision) => void
// La graine détermine les rencontres. Le nouvel identifiant distingue les tentatives.
function attemptId() {
  return (
    'r' +
    Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, '0')).join('')
  )
}
function freshRun(...args: Parameters<typeof createRun>): Run {
  return { ...createRun(...args), rewardId: attemptId(), sealsWon: 0 }
}
function read(gear?: Gear, journal?: Journal) {
  try {
    const saved = restore(localStorage.getItem(key))
    if (saved) {
      // Ne pas rattacher la tenue actuelle à une tentative antérieure à la Forge.
      if (!saved.rewardId) {
        saved.rewardId = attemptId()
        saved.legacySeals = true
      }
      return saved
    }
  } catch {
    /* stockage facultatif */
  }
  const col = readCollectionState()
  return freshRun(seed(), validTeam(col.slots, col.owned) ? col.slots : undefined, gear, journal)
}
export function Objectives({ b, run: r, onOpen }: { b: Battle; run: Run; onOpen: () => void }) {
  const p = b.progress
  const lead = b.mission!.waves[0][0]
  const activeTeam = teamOfBattle(b)
  const hints = {
    healthy:
      'Finir avec 2 héros au-dessus de 50 % · ' +
      activeTeam.filter((h) => b.actors[h]?.hp > heroes[h].max / 2).length +
      '/' +
      activeTeam.length,
    clear: 'Ennemis restants · ' + foes(b).length,
    rush: 'Vaincre avant le tour 8 · ' + b.turn + '/7',
    endure: 'Tenir trois assauts · ' + p.attacks + '/3',
    altar:
      'Autel · ' +
      (p.failed
        ? 'perdu'
        : !b.actors[lead]?.hp || b.actors[lead].move >= 2
          ? 'sauvé'
          : 'contrer ' + units[lead].name + ' au 2ᵉ coup'),
    break: p.broken
      ? 'Rupture réussie'
      : 'Briser ' + units[lead].name + ' · ' + b.actors[lead]?.armor + ' restants',
    intact: 'Aucune perte · ' + activeTeam.filter((id) => b.actors[id]?.hp).length + '/' + activeTeam.length,
    waves: 'Vague ' + (p.wave + 1) + ' / ' + b.mission!.waves.length,
    curse: 'Malédiction · 2 énergies de base',
  }
  return (
    <button className="x-objectives panel" onClick={onOpen} title="Reliques et cartes">
      <strong>
        Étape {num(r.step + 1)} · {r.hp} PV · {r.relics.length} reliques
      </strong>
      {b.mission!.rules.map((id) => (
        <span key={id}>{hints[id]}</span>
      ))}
      {p.bonus && <span>Activation bonus</span>}
    </button>
  )
}

export function Collection({ r }: { r: Run }) {
  return (
    <div className="x-collection">
      <h2>Reliques et cartes</h2>
      <p>
        Niveau {level(r.xp)} · {r.xp} XP · {r.gold} or · {r.hp} PV globaux
      </p>
      {!r.relics.length && !Object.keys(r.ranks).length && (
        <p>
          Les premières améliorations se débloquent à 4 XP. Le premier reliquaire vous attend à l’étape 3.
        </p>
      )}
      {r.relics.map((id) => (
        <div key={id}>
          {relicIcon(id)}
          <span>
            <b>
              {relics[id].name} · {rarities[relics[id].rarity]}
              {(id === 'ancre' && r.anchorUsed) || (id === 'boussole' && r.freeUsed) ? ' · Utilisée' : ''}
            </b>
            <br />
            {relics[id].text}
          </span>
        </div>
      ))}
      {Object.entries(r.ranks).map(([id, rank]) => {
        const c = raised(cards[id + '1'], r.ranks)
        return (
          <div key={id}>
            <img
              className="rune"
              src={c.slot === 'U' ? art.actors[c.owner].portrait : art.card(`${c.owner}-${c.slot}`)}
              alt=""
            />
            <span>
              <b>
                {heroes[c.owner].name} · {c.name} · Rang {rank}
              </b>
              <br />
              {values(c)
                .map((x) => x.label + ' ' + x.value)
                .join(' · ')}
            </span>
          </div>
        )
      })}
    </div>
  )
}
function Status({ r, open }: { r: Run; open: () => void }) {
  return (
    <div className="x-status">
      <div className="life">
        <span style={{ width: r.hp + '%' }} />
        <b>♥　{r.hp} / 100</b>
      </div>
      <div className="x-level">
        Niveau {level(r.xp)}{' '}
        <span className="xp-line">
          <i style={{ width: (r.xp % 4) * 25 + '%' }} />
        </span>
        <small>{r.xp % 4} / 4 XP</small>
      </div>
      <div>
        {icon('or')}
        <b>{r.gold}</b> or
      </div>
      <button onClick={open} className="x-bag">
        {icon('coffre')}Reliques · {r.relics.length}{' '}
        {r.relics.map((id) => (
          <span key={id} title={relics[id].name}>
            {relicIcon(id)}
          </span>
        ))}
        <b>›</b>
      </button>
    </div>
  )
}
const points = [
  [108, 437],
  [249, 420],
  [391, 405],
  [536, 379],
  [680, 361],
  [824, 332],
  [968, 307],
  [1111, 272],
  [1255, 238],
  [1400, 207],
]
function Atlas({ r, go, from }: { r: Run; go: Go; from: number }) {
  const [view, setView] = useState(r.step)
  const [walk, setWalk] = useState(from)
  useEffect(() => {
    const t = setTimeout(() => setWalk(r.step), 60)
    return () => clearTimeout(t)
  }, [r.step])
  const k = kinds[route[view]],
    mission = encounter(r, view)
  const current = view === r.step
  const elite = mission.waves[0][0]
  const strategy =
    elite === 'cerf'
      ? 'Après la marque, une barrière renvoie la flèche.'
      : elite === 'sonneur'
        ? 'Le glas vise une ligne à chaque troisième action.'
        : elite === 'corvin'
          ? 'Évitez sa riposte avec des soutiens.'
          : ''
  const pos = points[walk] ?? points[r.step]
  return (
    <>
      <div className="x-phases">
        {phases.map((p, i) => (
          <div
            key={p.title}
            className={i ? 'locked' : ''}
            title={i ? 'Verrouillée · ' + p.length + ' étapes' : 'Phase en cours'}
          >
            {i ? (
              <svg
                width="16"
                height="19"
                viewBox="0 0 16 19"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M4 8V5a4 4 0 0 1 8 0v3M2 8h12v9H2zM8 11v3" />
              </svg>
            ) : (
              <Star size={20} />
            )}{' '}
            {['I', 'II', 'III'][i]} · {p.title}
          </div>
        ))}
      </div>
      <section className="atlas" style={{ backgroundImage: 'url(' + routeArt() + ')' }}>
        <svg className="trail" viewBox="0 0 1536 670">
          {points.slice(1).map(([x, y], i) => {
            const [a, b] = points[i]
            return (
              <g key={x} className={i < r.step ? 'done' : ''}>
                <path d={`M${a} ${b} L${x} ${y}`} stroke="#180c24" strokeWidth="7" />
                <path
                  d={`M${a} ${b} L${x} ${y}`}
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeDasharray={i < r.step ? '' : '7 5'}
                />
                <rect
                  x={(a + x) / 2 - 5}
                  y={(b + y) / 2 - 5}
                  width="10"
                  height="10"
                  fill="currentColor"
                  transform={`rotate(35 ${(a + x) / 2} ${(b + y) / 2})`}
                />
              </g>
            )
          })}
        </svg>
        <img
          className="traveler"
          style={{ left: pos[0], top: pos[1] }}
          src={
            art.actors[
              r.team.find((id) => id === 'varek') ??
                r.team.find((id) => heroes[id].roleGroup === 'Tank') ??
                r.team[0]
            ].poses.idle.src
          }
          alt="Chef d’expédition"
        />
        {points.map(([x, y], i) => {
          const state = i < r.step ? (r.history[i] ? 'won' : 'lost') : i === r.step ? 'current' : 'future'
          const label = kinds[route[i]].title
          return (
            <button
              key={i}
              style={{ left: x, top: y }}
              className={['waypoint', state, view === i ? 'view' : ''].join(' ')}
              onClick={() => {
                if (view === i && i === r.step) go({ type: 'enter' })
                else setView(i)
              }}
              title={label}
              aria-label={'Étape ' + (i + 1) + ' · ' + label}
              aria-current={i === r.step ? 'step' : undefined}
            >
              <Star size={i === 9 ? 130 : 106} />
              <span>{route[i] === 'recit' ? '?' : icon(kinds[route[i]].icon)}</span>
              <b>
                {state === 'won' ? '✓ ' : state === 'lost' ? '× ' : ''}
                {num(i + 1)}
              </b>
            </button>
          )
        })}
        <div className="x-brief">
          <div>
            <small>
              {current
                ? 'Étape en cours'
                : view > r.step
                  ? 'À venir'
                  : r.history[view]
                    ? 'Terminée'
                    : 'Échec'}
              　{num(view + 1)} / 10
            </small>
            <h2>{k.title}</h2>
            <p>{sceneFor(mission.scene).title}</p>
          </div>
          <div className="x-goal">
            {k.loss ? (
              <>
                <b>{mission.waves[0].map((id) => units[id].name).join(' · ')}</b>
                <p>{mission.rules.map((rule) => challenges[rule]).join(' ') + ' ' + strategy}</p>
              </>
            ) : route[view] === 'recit' ? (
              <>
                <b>Une rencontre dans la brume</b>
                <p>Vos décisions peuvent changer le cours de l’expédition.</p>
              </>
            ) : (
              <>
                <b>Reliquaire</b>
                <p>Choisissez une relique parmi trois.</p>
              </>
            )}
          </div>
          <div>
            {current ? (
              <button className="primary enter" onClick={() => go({ type: 'enter' })}>
                Continuer　›
              </button>
            ) : (
              <button className="secondary" onClick={() => setView(r.step)}>
                Revenir à l’étape {r.step + 1}
              </button>
            )}
            {k.loss > 0 && (
              <p className="risk">
                Victoire +{victoryGold({ ...r, step: view })} or　·　Échec −{lossOf({ ...r, step: view })} PV
              </p>
            )}
          </div>
        </div>
      </section>
    </>
  )
}
function Offers({ r, go }: { r: Run; go: Go }) {
  const [choice, select] = useState('')
  const loot = r.screen === 'relic'
  return (
    <section className="x-offers">
      <p>
        {loot
          ? 'Reliquaire · Étape ' + num(r.step + 1)
          : 'Équipe · Niveau ' + level(r.xp) + ' · ' + r.xp + ' XP'}
      </p>
      <div className="x-trio">
        {r.offers.map((id) => {
          const item = loot ? relics[id as Relic] : null
          const c = !loot ? cards[id + '1'] : null
          const rank = r.ranks[id] ?? 1
          const after = c && raised(c, { [id]: rank + 1 })
          const before = c ? values(raised(c, r.ranks)) : []
          return (
            <button
              key={id}
              className={'x-option tier' + (item?.rarity ?? 1)}
              aria-pressed={choice === id}
              onClick={() => {
                select(id)
                playSound('card')
              }}
            >
              <Star size={24} />
              {item ? (
                <>
                  {relicIcon(id as Relic)}
                  <small>{rarities[item.rarity]}</small>
                  <h2>{item.name}</h2>
                  <p>{item.text}</p>
                </>
              ) : (
                c &&
                after && (
                  <>
                    <img
                      className="rune"
                      src={c.slot === 'U' ? art.actors[c.owner].portrait : art.card(`${c.owner}-${c.slot}`)}
                      alt=""
                    />
                    <small>
                      {heroes[c.owner].name} · Rang {rank} → <em>{rank + 1}</em>
                    </small>
                    <h2>{c.name}</h2>
                    {values(after).map((v, i) => (
                      <div className="compare" key={v.label}>
                        {v.label}　{before[i].value} → <em>{v.value}</em>
                      </div>
                    ))}
                    <p>{after.text || 'Frappe une cible ennemie.'}</p>
                  </>
                )
              )}
            </button>
          )
        })}
      </div>
      <div className="x-actions">
        {loot ? (
          <button
            className="secondary reroll"
            onClick={() => {
              select('')
              go({ type: 'roll' })
            }}
            disabled={(!freeRoll(r) && r.gold < 50) || r.rerolled}
          >
            {r.rerolled
              ? 'Relance utilisée'
              : freeRoll(r)
                ? 'Relancer · gratuit'
                : r.gold < 50
                  ? 'Relance · ' + (50 - r.gold) + ' or manquants'
                  : 'Relancer · 50 or'}
          </button>
        ) : (
          <small>Toutes les copies du modèle seront améliorées.</small>
        )}
        <button disabled={!choice} className="primary take" onClick={() => go({ type: 'take', id: choice })}>
          {loot ? 'Choisir' : 'Améliorer'}
        </button>
      </div>
    </section>
  )
}
function Story({ r, go }: { r: Run; go: Go }) {
  const e = tale(r)
  return (
    <section className="x-story panel">
      <img className="story-art" src={supplemental(plus.events[e.id])} alt="" />
      <h2>{e.title}</h2>
      <p>{e.text}</p>
      {e.options.map((c, index) => {
        const reason = unavailable(r, c)
        return (
          <button
            className="x-choice"
            disabled={!!reason}
            key={index}
            onClick={() => go({ type: 'choose', index })}
          >
            <b>{c.label}</b>
            <span>
              {[
                c.hp && (c.hp > 0 ? '+' : '') + Math.min(100 - r.hp, c.hp) + ' PV',
                c.gold && (c.gold > 0 ? '+' : '') + c.gold + ' or',
                c.gift === 'card' ? 'Amélioration' : c.gift ? relics[c.gift].name : null,
              ]
                .filter(Boolean)
                .join(' · ') || 'Sans effet'}
            </span>
            {reason && <small>{reason}</small>}
          </button>
        )
      })}
    </section>
  )
}
function Summary({ r, restart }: { r: Run; restart: () => void }) {
  const stats = r.stats
  return (
    <section className="x-summary">
      <h1>{r.hp ? 'Victoire' : 'Défaite'}</h1>
      {r.hp > 0 && (
        <div className="memory">
          Mémoire de Varek · I<br />« J’ai gardé la porte. Qui devait revenir ? »
        </div>
      )}
      <div className="party">
        {r.team.map((h) => (
          <img key={h} src={art.actors[h].poses.idle.src} alt={heroes[h].name} />
        ))}
      </div>
      <aside className="panel">
        <h2>Score　{score(r).toLocaleString('fr-FR')}</h2>
        {Object.entries({
          'Temps de jeu':
            Math.floor(r.elapsed / 60000) + ' min ' + num(Math.floor(r.elapsed / 1000) % 60) + ' s',
          Étapes: r.step + ' / 10',
          'Défis réussis': stats.won,
          'Défis échoués': stats.failed,
          'Ennemis éliminés': stats.kills,
          Dégâts: stats.damage,
          Soins: stats.heals,
          Reliques: r.relics.map((id) => relics[id].name).join(' · ') || '—',
          Améliorations:
            Object.entries(r.ranks)
              .map(([id, n]) => cards[id + '1'].name + ' ' + n)
              .join(' · ') || '—',
        }).map(([k, v]) => (
          <p key={k}>
            <span>{k}</span>
            <b>{v}</b>
          </p>
        ))}
        {r.xpWon && (
          <div className="xp-totals" aria-label="Expérience permanente">
            {r.team.map((h) => (
              <span key={h}>
                {heroes[h].name} +{r.xpWon![h]} XP
              </span>
            ))}
          </div>
        )}
        <small>
          Sceaux gagnés · {r.sealsWon ?? 0} · Braises · {r.embersWon ?? 0} · Graine {r.seed} ·{' '}
          {r.hp ? 'Phase II verrouillée' : 'Fin de la tentative'}
        </small>
        <button className="primary" onClick={restart}>
          Nouvelle expédition
        </button>
      </aside>
    </section>
  )
}

type CombatView = (
  r: Run,
  persist: (b: Battle) => void,
  finish: () => void,
  abandon: () => void,
  warning: string,
  seals: number,
) => ReactNode
export function Campaign({ combat, collection }: { combat: CombatView; collection?: CollectionStore }) {
  const forge = useForge()
  const eveil = useEveil()
  const [r, set] = useState(() => read(forge.gear, eveil.journal))
  useMusic(r.b?.mission?.scene ?? 'archives')
  const store = useRef(r),
    since = useRef(Date.now()),
    from = useRef(r.step)
  const [zoom, resize] = useState(scale)
  const [menu, show] = useState<'bag' | 'options' | 'new' | 'confirm'>()
  const guard = useSaveGuard(key, restore)
  const error =
    guard.warning ||
    collection?.warning ||
    forge.warning ||
    eveil.warning ||
    (collection && r.screen === 'battle' && !r.team.every((h) => collection.c.owned.includes(h))
      ? 'Équipe hors collection. Vérifie ton tirage à l’Observatoire et recharge la partie.'
      : '')
  const [input, edit] = useState('')
  const save = (value: Run, reset = false) => {
    const now = Date.now()
    const next = {
      ...value,
      elapsed: reset ? 0 : store.current.elapsed + (document.hidden ? 0 : Math.max(0, now - since.current)),
    }
    since.current = now
    if (!guard.write(next) && store.current.b?.result === 'Victoire') return store.current
    store.current = next
    return next
  }
  useEffect(() => {
    const fit = () => resize(scale())
    const flush = () => {
      if (store.current.screen !== 'end') save(store.current)
    }
    const visibility = () => {
      if (store.current.screen === 'end') return
      if (document.hidden) store.current.elapsed += Date.now() - since.current
      since.current = Date.now()
      flush()
    }
    flush()
    // L’accès direct sans collection utilise la formation historique, comme à la reprise.
    if (
      !collection?.c.owned.length &&
      !collection?.warning &&
      guard.unchanged() &&
      localStorage.getItem(collectionKey) === null
    )
      collection?.reload()
    window.addEventListener('resize', fit)
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.removeEventListener('resize', fit)
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])
  useEffect(() => {
    const keydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && r.screen !== 'battle') show(menu ? undefined : 'options')
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [menu, r.screen])
  const go: Go = (d) => {
    if (store.current.screen !== r.screen || store.current.step !== r.step || store.current.picks !== r.picks)
      return
    const last = store.current
    const next = decide(last, d)
    if (next === last) return
    if (d.type === 'finish' && last.screen === 'battle' && last.b?.result === 'Victoire') {
      const kind = route[last.step]
      if (error || !last.rewardId || kind === 'recit' || kind === 'tresor' || !guard.unchanged()) return
      const journal = eveil.journal
      if (!journal) return
      const paidXp = journal.paid.includes(last.rewardId + '-' + last.step)
      const pendingXp = last.pendingXp ?? receipt(journal, last.team, kind, paidXp)
      const payout = winPayout(collection?.c ?? readCollectionState(), last)
      // Journaliser la victoire et son identifiant avant toute écriture dans les autres clés.
      const pendingSeals = last.pendingSeals ?? payout?.amount
      const pending = { ...last, pendingSeals, pendingXp }
      if (!guard.write(pending)) return
      store.current = pending
      if (!eveil.pay(last) || !guard.unchanged()) return
      next.xpWon = {}
      let levelUp = false,
        awakened = false
      for (const h of last.team) {
        const { before, after } = pendingXp[h]!
        next.xpWon[h] = (last.xpWon?.[h] ?? 0) + after - before
        levelUp ||= progress(after).level > progress(before).level
        awakened ||= progress(after).rank > progress(before).rank
      }
      delete next.pendingXp
      if (!paidXp && levelUp) playSound(awakened ? 'eveil-eveil' : 'eveil-rang')
      if (!forge.pay(last.rewardId, last.step, kind)) return
      next.embersWon = (last.embersWon ?? 0) + embersFor(last)
      if (payout) {
        const { key, amount } = payout
        if (!guard.unchanged()) return
        const paid = collection ? collection.claimSeals(key, amount) : claimExpeditionSeals(key, amount)
        if (!paid) return
      }
      delete next.pendingSeals
      if (pendingSeals) next.sealsWon = (last.sealsWon ?? 0) + pendingSeals
    }
    if (next.step !== last.step) from.current = last.step
    if (d.type === 'enter') from.current = last.step
    if (!(d.type === 'finish' && next.xpWon))
      playSound(d.type === 'take' ? 'relique' : d.type === 'roll' || d.type === 'choose' ? 'piece' : 'card')
    set(save(next))
  }
  if (r.screen === 'battle')
    return (
      <>
        {combat(
          r,
          (b) => {
            if (store.current.screen === 'battle') save({ ...store.current, b })
          },
          () => go({ type: 'finish' }),
          () => go({ type: 'abandon' }),
          error,
          winPayout(collection?.c ?? readCollectionState(), r)?.amount ?? 0,
        )}
        {error && (
          <div role="alert" className="x-error">
            {error}
          </div>
        )}
      </>
    )
  const heading = {
    map: 'Expédition',
    relic: 'Choisis une relique',
    upgrade: 'Améliore une carte',
    event: 'Événement',
    end: 'Les terres profanées',
  }[r.screen]
  const scene = r.screen === 'event' ? sceneFor('marais').backdrop : routeArt()
  return (
    <main
      className={'campaign ' + (r.screen === 'end' ? 'summary' : r.screen)}
      style={css({ transform: 'translate(-50%, -50%) scale(' + zoom + ')', '--art': 'url(' + scene + ')' })}
    >
      <header>
        <button className="secondary" onClick={() => (location.hash = 'sanctuaire')}>
          ‹ Sanctuaire
        </button>
        {title(heading)}
        <nav className="x-nav">
          <button className="secondary" onClick={() => (location.hash = 'bestiaire')}>
            Bestiaire
          </button>
          <button className="secondary" onClick={() => show('options')}>
            Menu　☰
          </button>
        </nav>
      </header>
      {r.screen === 'map' ? (
        <Atlas key={r.rewardId} r={r} go={go} from={from.current} />
      ) : r.screen === 'event' ? (
        <Story r={r} go={go} />
      ) : r.screen === 'end' ? (
        <Summary r={r} restart={() => show('new')} />
      ) : (
        <Offers key={r.screen + r.step + ':' + r.picks} r={r} go={go} />
      )}
      <Status r={r} open={() => show('bag')} />
      {error && (
        <div role="alert" className="x-error">
          {error}
        </div>
      )}
      {menu && (
        <div className="x-shade" onClick={() => show(undefined)}>
          <section role="dialog" className="panel x-menu" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => show(undefined)}>
              ×
            </button>
            {menu === 'confirm' ? (
              <>
                <h2>Abandonner l’expédition ?</h2>
                <p>Votre bestiaire restera acquis.</p>
                <div className="x-actions">
                  <button className="secondary" onClick={() => show('options')}>
                    Annuler
                  </button>
                  <button
                    className="primary"
                    onClick={() => {
                      show(undefined)
                      go({ type: 'abandon' })
                    }}
                  >
                    Confirmer l’abandon
                  </button>
                </div>
              </>
            ) : menu === 'bag' ? (
              <Collection r={r} />
            ) : menu === 'new' ? (
              <>
                <h2>Nouvelle expédition</h2>
                <p>La tentative actuelle sera remplacée.</p>
                <label>
                  Graine facultative　
                  <input
                    type="number"
                    min="0"
                    max="4294967295"
                    value={input}
                    placeholder="Aléatoire"
                    onChange={(e) => edit(e.target.value)}
                  />
                </label>
                <div className="x-actions">
                  <button className="secondary" onClick={() => show(undefined)}>
                    Annuler
                  </button>
                  <button
                    className="primary"
                    disabled={!!input && (!Number.isInteger(+input) || +input < 0 || +input > 4294967295)}
                    onClick={() => {
                      from.current = 0
                      const col = collection?.c ?? readCollectionState()
                      set(
                        save(
                          freshRun(
                            input ? +input : seed(),
                            validTeam(col.slots, col.owned) ? col.slots : undefined,
                            forge.gear,
                            eveil.journal,
                          ),
                          true,
                        ),
                      )
                      show(undefined)
                      edit('')
                    }}
                  >
                    Commencer
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2>Expédition</h2>
                <p>Graine {r.seed} · Sauvegarde locale</p>
                <div className="settings">
                  <Mixer />
                </div>
                {r.screen !== 'end' && (
                  <button className="secondary" onClick={() => show('confirm')}>
                    Abandonner l’expédition
                  </button>
                )}
                <div className="x-actions">
                  <button className="secondary" onClick={() => (location.hash = 'duel')}>
                    Duel libre
                  </button>
                  <button className="secondary" onClick={() => show('new')}>
                    Nouvelle expédition
                  </button>
                  <button className="primary" onClick={() => show(undefined)}>
                    Reprendre
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  )
}
