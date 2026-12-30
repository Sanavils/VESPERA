import { useEffect, useRef, useState, type ReactNode } from 'react'
import { art, asset } from '../data/art.ts'
import { heroes, type Hero } from '../data/units.ts'
import { playSound } from '../ui/Audio.tsx'
import { useForge } from './store.ts'
import {
  bonuses,
  cost,
  equip,
  items,
  itemStats,
  owner,
  remove,
  sets,
  slots,
  temper,
  type Gear,
  type ItemId,
  type Slot,
  type Stats,
} from './forge.ts'

const ranks = ['Plan', 'I', 'II', 'III', 'IV', 'V']
const labels = { arme: 'Arme', armure: 'Armure', talisman: 'Talisman' }
const stats = {
  atk: '% ATQ',
  shield: 'barrière',
  speed: 'vitesse',
  ult: 'ultime initial',
  heal: '% soins par carte',
}
const keys = Object.keys(stats) as (keyof Stats)[]
const describe = (values: Partial<Stats>) =>
  keys
    .filter((k) => values[k])
    .map((k) => '+' + values[k] + ' ' + stats[k])
    .join(' · ')
const picture = (id: string) => asset('vespera-forge/equipements/' + id + '.webp')
const byId = (id: ItemId) => items.find((i) => i.id === id)!
const name = (id: string) => heroes[id as Hero].name

function Transfer({
  children,
  close,
  confirm,
}: {
  children: ReactNode
  close: () => void
  confirm: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const panel = ref.current!
    panel.showModal()
    return () => panel.close()
  }, [])
  return (
    <dialog className="forge-confirm" ref={ref} aria-label="Transfert" onCancel={close}>
      <small>Forge　/　Changement de porteur</small>
      <h2>Transférer la pièce ?</h2>
      {children}
      <button className="action" onClick={close}>
        Annuler
      </button>
      <button className="action principal" onClick={confirm}>
        Confirmer le transfert
      </button>
    </dialog>
  )
}

export function Forge({ owned, quest, pending }: { owned: Hero[]; quest: ReactNode; pending: boolean }) {
  const { gear, warning } = useForge()
  const [oath, switchTab] = useState(pending)
  return (
    <>
      <header className="forge-head">
        <h1>La Forge</h1>
        <div className="vc-tabs" aria-label="Forge">
          <button aria-pressed={oath} onClick={() => switchTab(true)}>
            Serment
          </button>
          <button aria-pressed={!oath} onClick={() => switchTab(false)}>
            Équipements
          </button>
        </div>
        <strong>✦　{gear?.embers ?? '—'} braises</strong>
      </header>
      {oath && quest}
      {!oath && !gear && (
        <section className="panneau" role="alert">
          {warning}
        </section>
      )}
      {gear && (
        <div hidden={oath}>
          <Workshop owned={owned} gear={gear} />
        </div>
      )}
    </>
  )
}

function Workshop({ owned, gear: g }: { owned: Hero[]; gear: Gear }) {
  const { focus, select, warning, commit } = useForge()
  const hero = focus && owned.includes(focus) ? focus : owned[0]
  const [filter, filterBy] = useState<Slot>()
  const [chosen, choose] = useState<ItemId>('brasier-arme')
  const [peek, inspect] = useState<ItemId>()
  const [confirm, ask] = useState(false)
  const [message, tell] = useState('')
  const [spark, flash] = useState(0)
  const lock = useRef({ key: '', until: 0 })
  const id = confirm ? chosen : (peek ?? chosen)
  const item = byId(id),
    set = sets.find((s) => s.id === item.set)!
  const lvl = g.levels[id] ?? 0,
    price = cost[lvl]
  const from = owner(g, id)
  const worn = g.worn[hero] ?? {}
  const replaced = worn[item.slot]
  const here = !!hero && from === hero
  const count = Object.values(worn).filter((i) => i.startsWith(set.id + '-')).length
  const plan = lvl ? g : { ...g, levels: { ...g.levels, [id]: 1 } }
  const change = here ? remove(g, hero, item.slot) : equip(plan, owned, hero, id, true)
  const before = bonuses(g, hero),
    after = bonuses(change, hero)
  const changes = keys.filter((k) => before[k] !== after[k])
  const available = !!hero && !warning
  function pick(next: ItemId) {
    choose(next)
    inspect(undefined)
    tell('')
  }
  function apply(next: Gear, action: string, craft = false) {
    const key = id + ':' + hero + (craft ? ':forge' : ':port')
    if (!available || (key === lock.current.key && Date.now() < lock.current.until) || !commit(next)) return
    lock.current = { key, until: Date.now() + 320 }
    playSound(craft ? 'enclume' : 'placer')
    tell(item.name + ' · ' + action)
    if (craft) flash((n) => n + 1)
  }
  return (
    <>
      <section className="vc-board forge-grid" aria-label="Équipements">
        <aside className="forge-panel forge-left">
          <small>Éveillés　/　{owned.length}</small>
          {hero ? (
            <>
              <div className="forge-party">
                {owned.map((h) => (
                  <button
                    key={h}
                    title={name(h) + ' · ' + heroes[h].job}
                    aria-label={name(h)}
                    aria-pressed={hero === h}
                    onClick={() => {
                      select(h)
                      tell('')
                      playSound('selection')
                    }}
                  >
                    <img alt="" src={art.actors[h].portrait} />
                  </button>
                ))}
              </div>
              <div className="forge-line">
                <h2>{name(hero)}</h2>
                <span>
                  {heroes[hero].job} ·{' '}
                  {
                    { Tank: 'Défense', DPS: 'Attaque', Soin: 'Soin', Support: 'Soutien' }[
                      heroes[hero].roleGroup
                    ]
                  }
                </span>
              </div>
              <div className="forge-slots">
                {slots.map((slot) => {
                  const equipped = worn[slot]
                  return (
                    <button
                      key={slot}
                      onClick={() => {
                        filterBy(slot)
                        pick(equipped ?? ((item.set + '-' + slot) as ItemId))
                      }}
                    >
                      {equipped ? <img src={picture(equipped)} alt="" /> : <i>＋</i>}
                      <span>
                        {labels[slot]}
                        {equipped && ' · ' + ranks[g.levels[equipped]!]}
                        <b>{equipped ? byId(equipped).name : 'Emplacement libre'}</b>
                      </span>
                    </button>
                  )
                })}
              </div>
              <div className="forge-totals">
                <small>Bonus du porteur</small>
                {describe(before) || 'Aucun bonus actif'}
              </div>
            </>
          ) : (
            <div className="forge-empty">
              <h2>Aucun Éveillé</h2>
              <p>
                Invoque tes premiers Éveillés et confirme le tirage pour les équiper. Tu peux déjà consulter
                les douze plans.
              </p>
              <button className="action" onClick={() => (location.hash = 'astres')}>
                Vers l’Observatoire ›
              </button>
            </div>
          )}
          <div className="forge-note">Les changements prennent effet à la prochaine expédition.</div>
        </aside>
        <section className="forge-panel forge-inventory">
          <div className="forge-line">
            <h2>Panoplies</h2>
            <small>{Object.keys(g.levels).length} / 12 forgés</small>
          </div>
          <nav aria-label="Filtrer les équipements">
            {[undefined, ...slots].map((slot) => (
              <button
                key={slot ?? 'tout'}
                aria-pressed={filter === slot}
                onClick={() => {
                  filterBy(slot)
                  if (slot) pick((item.set + '-' + slot) as ItemId)
                }}
              >
                {slot ? labels[slot] : 'Tout'}
              </button>
            ))}
          </nav>
          {sets.map((s) => (
            <div key={s.id} className="forge-row">
              <strong style={{ color: s.color }} title={s.name}>
                <img src={picture(s.id + '-embleme')} alt="" />
                {s.style}
              </strong>
              {items
                .filter((i) => i.set === s.id && (!filter || i.slot === filter))
                .map((i) => {
                  const rank = g.levels[i.id] ?? 0,
                    h = owner(g, i.id)
                  const status = rank
                    ? ranks[rank] + ' · ' + (h ? name(h) : 'Réserve')
                    : 'Plan · ' + cost[0] + ' ✦'
                  return (
                    <button
                      key={i.id}
                      aria-label={i.name + ' · ' + status}
                      aria-pressed={chosen === i.id}
                      data-gear={i.id}
                      onMouseEnter={() => inspect(i.id)}
                      onMouseLeave={() => inspect(undefined)}
                      onFocus={() => inspect(i.id)}
                      onBlur={() => inspect(undefined)}
                      onClick={() => {
                        pick(i.id)
                        playSound('selection')
                      }}
                    >
                      <img src={picture(i.id)} alt="" />
                      {filter && <b>{i.name}</b>}
                      <span>{status}</span>
                    </button>
                  )
                })}
            </div>
          ))}
        </section>
        <aside className="forge-panel forge-detail" aria-live="polite">
          <div className="forge-line">
            <small>{labels[item.slot]}</small>
            <small>
              {lvl ? 'Rang ' + ranks[lvl] + ' · ' + (from ? name(from) : 'Réserve') : 'Plan disponible'}
            </small>
          </div>
          <div className="forge-art">
            <img key={id} src={picture(id)} alt="" />
            {spark > 0 && (
              <div key={spark} className="forge-sparks" aria-hidden="true">
                {Array.from({ length: 18 }, (_, i) => (
                  <i key={i} style={{ transform: 'rotate(' + 20 * i + 'deg)' }} />
                ))}
              </div>
            )}
          </div>
          <h2>{item.name}</h2>
          <div className="forge-gold">
            {describe(itemStats(item.slot, lvl || 1))}
            {lvl > 0 &&
              price &&
              '　→　' + describe(itemStats(item.slot, lvl + 1)) + ' au rang ' + ranks[lvl + 1]}
          </div>
          <p>{set.story}</p>
          <div className="forge-set">
            <h3 style={{ color: set.color }}>
              {set.name} · {count}/3
            </h3>
            {[set.two, set.three].map((effect, i) => (
              <div key={i} className={count >= i + 2 ? 'forge-gold' : ''}>
                {count >= i + 2 ? '◆ Actif' : '◇ ' + (i + 2 - count) + ' à équiper'}　·　{i + 2} pièces　
                {describe(effect)}
              </div>
            ))}
          </div>
          {hero && (
            <div className="forge-compare">
              <b>
                {name(hero)} · {here ? 'après retrait' : 'après équipement'}
              </b>
              <div>
                {changes.map((k) => (
                  <span key={k}>
                    {before[k]} → {after[k]} {stats[k]}
                  </span>
                ))}
                {!changes.length && 'Bonus inchangés'}
              </div>
            </div>
          )}
          <div className="forge-cost">
            {!price
              ? 'Rang maximal atteint'
              : price > g.embers
                ? 'Il manque ' + (price - g.embers) + ' braises'
                : 'Coût · ' + price + ' braises　/　Solde après achat · ' + (g.embers - price)}
          </div>
          <div className="forge-actions">
            {price && (
              <button
                className="forge-primary"
                disabled={!available || g.embers < price}
                onClick={(e) => {
                  if (e.detail < 2) apply(temper(g, id), 'Rang ' + ranks[lvl + 1] + ' atteint', true)
                }}
              >
                {lvl ? 'Améliorer' : 'Forger'} · {price} ✦
              </button>
            )}
            {lvl > 0 && (
              <button
                disabled={!available}
                onClick={(e) => {
                  if (e.detail > 1) return
                  if (from && !here) {
                    pick(id)
                    ask(true)
                  } else apply(change, here ? 'En réserve' : 'Équipé par ' + name(hero))
                }}
              >
                {here ? 'Retirer' : from ? 'Transférer' : 'Équiper'}
              </button>
            )}
          </div>
        </aside>
      </section>
      <footer className="forge-foot">
        <span role={warning ? 'alert' : 'status'}>
          {warning || message || 'Sélectionne un plan ou une pièce pour en garder le détail.'}
        </span>
        <span>Gains en braises　·　Combat ou défi +10　·　Élite +20　·　Roi +40</span>
      </footer>
      {confirm && from && (
        <Transfer
          close={() => ask(false)}
          confirm={() => {
            apply(change, 'Transféré à ' + name(hero))
            ask(false)
          }}
        >
          <p>
            <b>
              {item.name} · {ranks[lvl]}
            </b>{' '}
            quittera {name(from)} pour rejoindre {name(hero)}.
          </p>
          <p>
            {replaced ? byId(replaced).name + ' retournera en réserve.' : 'L’emplacement est libre.'}{' '}
            Transfert gratuit, rangs conservés.
          </p>
        </Transfer>
      )}
    </>
  )
}
