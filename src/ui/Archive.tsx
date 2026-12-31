import { useEffect, useState } from 'react'
import { art, asset, hub, rune, plus, monsterArt, routeArt, supplemental } from '../data/art.ts'
import { species, type Enemy } from '../data/enemies.ts'
import { units } from '../data/units.ts'
import { opponents, type Battle } from '../engine/state.ts'
import { isPlace, type Scene, type Oath, stones, type Stone } from '../sanctuary/oath.ts'
import { css, Star } from './Ornaments.tsx'
import { playSound, useMusic } from './Audio.tsx'

const guideKey = 'vespera:bestiaire:1'
const manual = {
  name: 'Invocateur des noyés',
  zone: 'Marais',
  rank: 'Ordinaire',
  counter: 'Éliminez-le avant son appel ou préparez une attaque de zone.',
}
const catalogue = { ...plus.enemies, invocateur: manual }
const entries = (Object.keys(catalogue) as (keyof typeof catalogue)[]).filter(
  (id): id is Exclude<keyof typeof catalogue, 'seraphine' | 'aetherion'> =>
    id === 'invocateur' || id === 'roi' || plus.enemies[id].phase === 1,
)
type Entry = (typeof entries)[number]
export function known() {
  try {
    const seen = new Set(JSON.parse(localStorage.getItem(guideKey) ?? '[]'))
    return entries.filter((id) => seen.has(id))
  } catch {
    return []
  }
}
export function discover(b: Battle) {
  try {
    const previous = JSON.parse(localStorage.getItem(guideKey) ?? '[]')
    if (!Array.isArray(previous) || !previous.every((x) => typeof x === 'string')) return
    const list = new Set(previous)
    const count = list.size
    for (const id of opponents(b)) list.add(id === 'roi' ? id : species(id))
    if (list.size > count) localStorage.setItem(guideKey, JSON.stringify([...list]))
  } catch {
    /* La découverte reste facultative si le stockage est bloqué. */
  }
}
export function homeRoute(): Scene | 'duel' | 'expedition' | 'bestiaire' | 'souvenirs' {
  const id = location.hash.slice(1)
  if (id === 'chapelle' || isPlace(id)) return id
  if (id === 'duel' || id === 'bestiaire' || id === 'souvenirs' || id === 'expedition' || id === 'sanctuaire')
    return id
  return 'accueil' as const
}
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
export function Archive({ memories, p }: { memories: boolean; p: Oath }) {
  const [zone, filterZone] = useState(''),
    [rank, filterRank] = useState(''),
    [query, search] = useState(''),
    [selected, select] = useState<Entry>()
  const [seen] = useState(known)
  const fit = () => Math.min(innerWidth / 1536, innerHeight / 864)
  const [zoom, set] = useState(fit)
  useMusic('archives', p)
  useEffect(() => {
    const resize = () => set(fit())
    window.addEventListener('resize', resize)
    const back = (e: KeyboardEvent) => {
      if (e.key === 'Escape') location.hash = 'archives'
    }
    window.addEventListener('keydown', back)
    return () => {
      window.removeEventListener('resize', resize)
      window.removeEventListener('keydown', back)
    }
  }, [])
  const list = entries.filter((id) => {
    const data = catalogue[id]
    return (
      (!zone || zone === data.zone) &&
      (!rank || rank === data.rank) &&
      (!query || (seen.includes(id) && fold(units[id].name).includes(fold(query))))
    )
  })
  const id = selected && list.includes(selected) ? selected : list.find((x) => seen.includes(x))
  const sheet = id && catalogue[id]
  const nav = (name: string) => {
    playSound('page')
    location.hash = name
  }
  return (
    <main
      className="campaign archive"
      style={css({
        transform: 'translate(-50%, -50%) scale(' + zoom + ')',
        '--art': 'url(' + (memories ? asset(hub.scenes.archives.file) : routeArt()) + ')',
      })}
    >
      <header>
        <button className="secondary" onClick={() => nav('archives')}>
          ‹ Archives
        </button>
        <div className="x-title">
          <Star />
          <button aria-pressed={!memories} onClick={() => nav('bestiaire')}>
            Bestiaire
          </button>
          <button aria-pressed={memories} onClick={() => nav('souvenirs')}>
            Souvenirs
          </button>
          <Star />
        </div>
        <button className="secondary" onClick={() => nav('expedition')}>
          Expédition ›
        </button>
      </header>
      {memories ? (
        <section className="memory-library">
          <div className="memory-intro">
            <h1>
              Les souvenirs du serment <span>· {p.memories.length} / 3</span>
            </h1>
            <p>
              Ces scènes restent dans tes Archives. Seuls les sceaux servent à invoquer. Le premier souvenir
              rapporte 2 sceaux une seule fois.
            </p>
          </div>
          {(Object.keys(stones) as Stone[]).map((id) => (
            <article className="panel" key={id}>
              {p.memories.includes(id) ? (
                <>
                  <img className="memory-art" src={asset('vespera-fix/souvenirs/' + id + '.webp')} alt="" />
                  <h2>{stones[id][0]}</h2>
                  <p>{stones[id][1]}</p>
                </>
              ) : (
                <>
                  <img className="memory-object" src={rune(id)} alt="" />
                  <h2>{stones[id][0]}</h2>
                  <small>{p.stone === id ? 'Offrande choisie' : 'Souvenir à révéler'}</small>
                  <p>
                    {p.sealed && p.stone !== id
                      ? 'Ton sceau porte une autre offrande. Rejoue le prologue pour choisir celle-ci au Marché.'
                      : p.stone === id
                        ? 'Achève le serment et révèle cette scène au Grand portail.'
                        : 'Choisis cette offrande au Marché, puis grave-la à la Forge.'}
                  </p>
                </>
              )}
            </article>
          ))}
          <div className="memory-trail">
            <p>
              Registre des Archives　›　Guide de la Taverne　›　Marché　›　Forge　›　Voûte des
              astres　›　Grand portail
            </p>
            <button className="secondary" onClick={() => nav(p.complete ? 'accueil' : 'sanctuaire')}>
              {p.complete ? 'Accueil · Rejouer le prologue' : 'Poursuivre au sanctuaire'}
            </button>
          </div>
        </section>
      ) : (
        <div className="library">
          <section className="panel">
            <div className="filters">
              <input
                aria-label="Recherche"
                placeholder="Rechercher…"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <select aria-label="Zone" value={zone} onChange={(e) => filterZone(e.target.value)}>
                <option value="">Tous les lieux</option>
                {['Sylve', 'Marais', 'Bastion'].map((z) => (
                  <option key={z}>{z}</option>
                ))}
              </select>
              <select aria-label="Rang" value={rank} onChange={(e) => filterRank(e.target.value)}>
                <option value="">Tous les rangs</option>
                {['Ordinaire', 'Élite', 'Boss'].map((z) => (
                  <option key={z}>{z}</option>
                ))}
              </select>
            </div>
            <p>
              {seen.length} / {entries.length} adversaires découverts
            </p>
            <div className="entries">
              {list.map((x) => (
                <button
                  key={x}
                  className={x === id ? 'active-entry' : ''}
                  disabled={!seen.includes(x)}
                  onClick={() => {
                    select(x)
                    playSound('page')
                  }}
                >
                  {seen.includes(x) ? (
                    <>
                      {portrait(x)}
                      {units[x].name}
                    </>
                  ) : (
                    <>◇　Inconnu · {catalogue[x].zone}</>
                  )}
                </button>
              ))}
            </div>
          </section>
          <section className="panel page">
            {sheet && id ? (
              <>
                {portrait(id)}
                <small>
                  {sheet.zone}　·　{sheet.rank}
                </small>
                <h2>{units[id].name}</h2>
                <p>
                  {units[id].max} PV　·　{units[id].def} DEF　·　{units[id].speed} VIT
                </p>
                <h3>Intentions</h3>
                {units[id].moves.map((m, i) => (
                  <p key={i}>{describe(id, m)}</p>
                ))}
                <h3>Faiblesse · {units[id].weaknesses.join(' et ')}</h3>
                <p>{sheet.counter}</p>
              </>
            ) : (
              <>
                <Star size={72} />
                <h2>Les noms effacés</h2>
                <p>
                  {list.length
                    ? 'Rencontrez un adversaire pour révéler sa fiche.'
                    : 'Aucune fiche correspondante.'}
                </p>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  )
}
function portrait(id: Entry) {
  return id === 'invocateur' ? (
    <span className="portrait" style={monsterArt(id)} />
  ) : (
    <img
      className="portrait"
      src={id === 'roi' ? art.actors.roi.portrait : supplemental(plus.enemies[id])}
      alt=""
    />
  )
}
function describe(id: Enemy, m: { name: string; power: number; scope: string; hits?: number }) {
  const text: Record<string, string> = {
    single: 'première cible avant',
    weak: 'PV relatifs les plus bas · saignement',
    back: id === 'sonneur' ? 'lignes arrière et avant en alternance' : 'ligne arrière',
    all: id === 'invocateur' ? 'groupe · poison' : 'groupe',
    ward: 'barrière à un allié blessé ou à soi',
    heal: 'soin à un allié blessé, sinon Scalpel · 280 à l’arrière',
    rearFast: 'cible arrière la plus rapide',
    frontWeak: 'avant le plus blessé',
    fast: 'héros le plus rapide',
    parry: 'contre la prochaine attaque directe',
    mark: 'marque le dernier agresseur',
    arrow: 'héros marqué · une nouvelle barrière renvoie la flèche et retire 30 de rupture',
    summon: 'appelle un Noyeur une seule fois',
  }
  return m.name + ' · ' + (m.hits ? m.hits + ' × ' : '') + (m.power ? m.power + ' · ' : '') + text[m.scope]
}
