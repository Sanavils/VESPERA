import { chronicles } from '../ascension/chronicles.ts'
import { HeroLevel } from '../ascension/Progress.tsx'
import { useEveil } from '../ascension/store.ts'
import { useForge } from '../forge/store.ts'
import { useMemo, useState, type ReactNode } from 'react'
import { art } from '../data/art.ts'
import { deckFor, ultimate, values, type Card } from '../data/cards.ts'
import { heroIds, heroes, isVeteran, teamOf, type Hero, type RoleGroup, type Slots } from '../data/units.ts'
import { computeSynergies, roles, upcomingSynergies, validTeam } from '../profile/rules.ts'
import type { CollectionStore } from '../profile/store.ts'
import { playSound } from '../ui/Audio.tsx'
import { rarityNames, sigilSrc } from './sigilMap.ts'

const starText = (n: number) => '★'.repeat(n)
const slotOrder = [3, 4, 5, 0, 1, 2] as const // Arrière (3,4,5) à gauche, Avant (0,1,2) à droite
const rowLabels = ['Arrière · haut', 'Arrière · centre', 'Arrière · bas', 'Avant · haut', 'Avant · centre', 'Avant · bas']

function SigilBadge({ label, size = 16 }: { label: string; size?: number }) {
  const src = sigilSrc(label)
  if (src) return <img className="vc-sigil" src={src} width={size} height={size} alt="" aria-hidden="true" />
  return <span className="vc-sigil-dot" aria-hidden="true" />
}

export function TavernView({
  guideContent,
  collection,
  defaultTab = 'formation',
  onBack,
}: {
  guideContent: ReactNode
  collection: CollectionStore
  defaultTab?: 'guide' | 'formation'
  onBack?: () => void
}) {
  const forge = useForge()
  const eveil = useEveil()
  const { c, setSlots, savePreset, warning } = collection
  const [tab, setTab] = useState<'guide' | 'formation'>(defaultTab)
  const [working, setWorking] = useState<Slots>(() => [...c.slots] as Slots)
  const [presetIdx, setPresetIdx] = useState<0 | 1 | 2>(0)
  const [selectedHero, setSelectedHero] = useState<Hero>(
    () => (eveil.origin === 'taverne' ? eveil.focus : undefined) ?? forge.focus ?? c.owned[0] ?? 'kael',
  )
  const [activeSlot, setActiveSlot] = useState<number | null>(null)
  const [pickedHero, setPickedHero] = useState<Hero | null>(null)
  const [roleFilter, setRoleFilter] = useState<string>('')
  const [starFilter, setStarFilter] = useState<string>('')
  const [folkFilter, setFolkFilter] = useState<string>('')
  const [elemFilter, setElemFilter] = useState<string>('')
  const [showUnowned, setShowUnowned] = useState(true)
  const [subTab, setSubTab] = useState<'sheet' | 'deck'>('sheet')
  const [hoverCard, setHoverCard] = useState<Card | null>(null)
  const [statusMsg, setStatusMsg] = useState('')
  const [dragData, setDragData] = useState<{ kind: 'hero'; id: Hero } | { kind: 'slot'; index: number } | null>(null)

  const folks = useMemo(() => [...new Set(heroIds.map((id) => heroes[id].folk))].sort(), [])
  const elements = useMemo(() => [...new Set(heroIds.map((id) => heroes[id].element))].sort(), [])

  const filtered = useMemo(
    () =>
      heroIds.filter((id) => {
        const h = heroes[id]
        if (!showUnowned && !c.owned.includes(id)) return false
        if (roleFilter && h.roleGroup !== roleFilter) return false
        if (starFilter && h.stars !== Number(starFilter)) return false
        if (folkFilter && h.folk !== folkFilter) return false
        if (elemFilter && h.element !== elemFilter) return false
        return true
      }),
    [c.owned, roleFilter, starFilter, folkFilter, elemFilter, showUnowned],
  )

  const team = teamOf(working)
  const isValid = validTeam(working, c.owned)
  const synergies = useMemo(() => computeSynergies(working), [working])
  const upcoming = useMemo(() => upcomingSynergies(working), [working])
  const deckList = useMemo(() => deckFor(team), [team.join(',')])
  const hero = heroes[selectedHero]
  const ownedSelected = c.owned.includes(selectedHero)

  const heroCards = useMemo(() => {
    const base = deckFor([selectedHero]).filter((card) => card.id.endsWith('1'))
    return [...base, ultimate(selectedHero)]
  }, [selectedHero])

  function applySlots(next: Slots, msg = '') {
    setWorking(next)
    if (msg) setStatusMsg(msg)
    if (validTeam(next, c.owned)) {
      setSlots(next)
      savePreset(presetIdx, next)
    }
  }

  function placeHero(heroId: Hero, targetSlot: number) {
    if (!c.owned.includes(heroId)) {
      setStatusMsg(`${heroes[heroId].name} n’est pas encore dans ta collection.`)
      return
    }
    if (targetSlot < 0 || targetSlot > 5) return
    const next = [...working] as Slots
    const existingIdx = next.indexOf(heroId)
    if (existingIdx === targetSlot) {
      setPickedHero(null)
      setActiveSlot(null)
      return
    }
    if (existingIdx >= 0) {
      const displaced = next[targetSlot]
      next[targetSlot] = heroId
      next[existingIdx] = displaced
      playSound('placer', 0.85, 1.05)
      applySlots(next, `${heroes[heroId].name} déplacé.`)
    } else {
      if (next[targetSlot] === null && team.length >= 4) {
        setStatusMsg('L’équipe est limitée à quatre Éveillés. Remplace une case occupée.')
        return
      }
      next[targetSlot] = heroId
      playSound('placer', 0.85)
      applySlots(next, `${heroes[heroId].name} placé.`)
    }
    setPickedHero(null)
    setActiveSlot(null)
  }

  function onSlotClick(slotIdx: number) {
    if (pickedHero) {
      placeHero(pickedHero, slotIdx)
      return
    }
    if (activeSlot !== null) {
      if (activeSlot === slotIdx) {
        setActiveSlot(null)
        return
      }
      const next = [...working] as Slots
      ;[next[activeSlot], next[slotIdx]] = [next[slotIdx], next[activeSlot]]
      playSound('placer', 0.85, 1.08)
      applySlots(next, 'Positions échangées.')
      setActiveSlot(null)
      return
    }
    if (working[slotIdx]) {
      setSelectedHero(working[slotIdx]!)
      setActiveSlot(slotIdx)
      playSound('selection', 0.7)
    } else {
      setActiveSlot(slotIdx)
    }
  }

  function removeFromSlot(slotIdx: number) {
    if (!working[slotIdx]) return
    const name = heroes[working[slotIdx]!].name
    const next = [...working] as Slots
    next[slotIdx] = null
    setWorking(next)
    setActiveSlot(null)
    setStatusMsg(`${name} retiré. Choisis un remplaçant (${teamOf(next).length}/4).`)
    playSound('selection', 0.6, 0.85)
  }

  function switchPreset(idx: 0 | 1 | 2) {
    setPresetIdx(idx)
    const pSlots = [...c.presets[idx].slots] as Slots
    setWorking(pSlots)
    setActiveSlot(null)
    setPickedHero(null)
    if (validTeam(pSlots, c.owned)) {
      setSlots(pSlots)
      setStatusMsg(`${c.presets[idx].name} activée.`)
    } else {
      setStatusMsg(`${c.presets[idx].name} chargée (${teamOf(pSlots).length}/4 Éveillés).`)
    }
    playSound('selection', 0.7)
  }

  function persistCurrentPreset() {
    savePreset(presetIdx, working)
    if (isValid) {
      setSlots(working)
      setStatusMsg(`${c.presets[presetIdx].name} enregistrée et active pour les nouvelles expéditions.`)
    } else {
      setStatusMsg(`${c.presets[presetIdx].name} enregistrée (complète à 4 Éveillés pour jouer).`)
    }
    playSound('etoile', 0.6)
  }

  function onHeroClick(id: Hero) {
    setSelectedHero(id)
    playSound('selection', 0.7)
    if (!c.owned.includes(id)) {
      setPickedHero(null)
      setStatusMsg(`${heroes[id].name} n’est pas encore obtenu. Va à l’Observatoire pour invoquer.`)
      return
    }
    if (activeSlot !== null) {
      placeHero(id, activeSlot)
      return
    }
    setPickedHero((prev) => (prev === id ? null : id))
    setStatusMsg(`${heroes[id].name} sélectionné. Clique sur une case de la formation.`)
  }

  if (tab === 'guide') {
    return (
      <section className="panneau vc-tavern-guide">
        <div className="vc-tabs" role="tablist" aria-label="Taverne">
          <button role="tab" aria-selected="true" onClick={() => setTab('guide')}>
            Guide du serment
          </button>
          <button role="tab" aria-selected="false" onClick={() => setTab('formation')}>
            Formation &amp; Collection ({c.owned.length}/12)
          </button>
        </div>
        {guideContent}
      </section>
    )
  }

  const inspectedCard = hoverCard ?? heroCards[0]

  return (
    <section className="vc-board" aria-label="Taverne — Formation et collection">
      <header className="vc-board-head">
        <div>
          <small>Taverne des Éveillés</small>
          <h1>Formation d’expédition</h1>
        </div>
        <div className="vc-tabs" role="tablist" aria-label="Taverne">
          <button role="tab" aria-selected="false" onClick={() => setTab('guide')}>
            Guide du serment
          </button>
          <button role="tab" aria-selected="true" onClick={() => setTab('formation')}>
            Formation &amp; Collection ({c.owned.length}/12)
          </button>
        </div>
        <div className="vc-presets">
          {([0, 1, 2] as const).map((i) => (
            <button
              key={i}
              aria-pressed={presetIdx === i}
              className={'vc-chip ' + (presetIdx === i ? 'on' : '')}
              onClick={() => switchPreset(i)}
            >
              {c.presets[i].name}
              <span className="vc-dim">{teamOf(c.presets[i].slots).length}/4</span>
            </button>
          ))}
          <button className="vc-btn primary" onClick={persistCurrentPreset}>
            Enregistrer
          </button>
        </div>
      </header>

      <div className="vc-board-grid">
        {/* Colonne gauche : Terrain 6 cases + Synergies */}
        <div className="vc-col vc-col-formation">
          <div className="vc-arena" style={{ backgroundImage: `url("${art.sceneBc('cour')}")` }}>
            <div className="vc-arena-head">
              <span>Arrière</span>
              <span className={isValid ? 'vc-ok' : 'vc-warn'}>
                {team.length} / 4 Éveillés{isValid ? ' · Prêt' : ' · Incomplet'}
              </span>
              <span>Avant</span>
            </div>
            <div className="vc-slots-grid">
              {slotOrder.map((idx, pos) => {
                const id = working[idx]
                const isFront = idx < 3
                const selected = activeSlot === idx
                return (
                  <div
                    key={idx}
                    className={[
                      'vc-slot',
                      isFront ? 'front' : 'back',
                      id ? 'filled' : 'empty',
                      selected ? 'selected' : '',
                      pickedHero && c.owned.includes(pickedHero) ? 'drop-ready' : '',
                    ].join(' ')}
                    onDragOver={(e) => {
                      if (dragData) {
                        e.preventDefault()
                        e.dataTransfer.dropEffect = 'move'
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault()
                      if (dragData?.kind === 'hero') placeHero(dragData.id, idx)
                      else if (dragData?.kind === 'slot' && dragData.index !== idx) {
                        const next = [...working] as Slots
                        ;[next[dragData.index], next[idx]] = [next[idx], next[dragData.index]]
                        playSound('placer', 0.85, 1.08)
                        applySlots(next, 'Positions échangées.')
                      }
                      setDragData(null)
                    }}
                  >
                    <button
                      type="button"
                      className="vc-slot-btn"
                      aria-label={rowLabels[pos] + (id ? ` · ${heroes[id].name}` : ' · Vide')}
                      draggable={!!id}
                      onDragStart={() => {
                        if (id) setDragData({ kind: 'slot', index: idx })
                      }}
                      onDragEnd={() => setDragData(null)}
                      onClick={() => onSlotClick(idx)}
                      onKeyDown={(e) => {
                        if ((e.key === 'Delete' || e.key === 'Backspace') && id) {
                          e.preventDefault()
                          removeFromSlot(idx)
                        }
                      }}
                    >
                      {id ? (
                        <>
                          <img className="vc-slot-sprite" src={art.actors[id].poses.idle.src} alt="" />
                          <span className="vc-slot-name">
                            <SigilBadge label={heroes[id].roleGroup} size={13} />
                            {heroes[id].name}
                          </span>
                        </>
                      ) : (
                        <span className="vc-slot-empty">{isFront ? 'Avant' : 'Arrière'}</span>
                      )}
                    </button>
                    {id && (
                      <button
                        type="button"
                        className="vc-slot-remove"
                        aria-label={`Retirer ${heroes[id].name}`}
                        title="Retirer"
                        onClick={(e) => {
                          e.stopPropagation()
                          removeFromSlot(idx)
                        }}
                      >
                        ×
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
            <p className="vc-hint" role="status">
              {statusMsg ||
                warning ||
                'Clique ou glisse un Éveillé vers une case. Les formations modifiées n’affectent pas une expédition en cours.'}
            </p>
          </div>

          {/* Synergies actives et prochains paliers */}
          <div className="vc-panel vc-synergies">
            <div className="vc-panel-head">
              <h3>Synergies</h3>
              <small>Rôle · Faction · Affinité (2 / 3 / 4)</small>
            </div>
            {synergies.length === 0 && upcoming.length === 0 && (
              <p className="vc-muted">Ajoute des Éveillés partageant un rôle, une faction ou une affinité.</p>
            )}
            <div className="vc-syn-list">
              {synergies.map((s) => (
                <div key={s.prop + s.key} className="vc-syn active">
                  <SigilBadge label={s.key} size={22} />
                  <div>
                    <strong>
                      {s.key} <span className="vc-tier">{s.n}</span>
                    </strong>
                    <span>{s.detail}</span>
                    <small>
                      {s.targets.map((id) => heroes[id].name).join(', ')}
                      {s.next ? ` · Prochain palier ${s.next.at} : ${s.next.detail}` : ''}
                    </small>
                  </div>
                </div>
              ))}
              {upcoming.map((u) => (
                <div key={u.prop + u.key} className="vc-syn next">
                  <SigilBadge label={u.key} size={20} />
                  <div>
                    <strong>
                      {u.key} <span className="vc-tier">{u.n}/{u.nextAt}</span>
                    </strong>
                    <span>Palier {u.nextAt} : {u.detail}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Colonne centre : Collection + filtres */}
        <div className="vc-col vc-col-roster vc-panel">
          <div className="vc-filters">
            <div className="vc-role-pills">
              <button className={'vc-chip ' + (!roleFilter ? 'on' : '')} onClick={() => setRoleFilter('')}>
                Tous
              </button>
              {roles.map((r: RoleGroup) => (
                <button
                  key={r}
                  className={'vc-chip ' + (roleFilter === r ? 'on' : '')}
                  onClick={() => setRoleFilter(roleFilter === r ? '' : r)}
                >
                  <SigilBadge label={r} size={14} /> {r}
                </button>
              ))}
            </div>
            <div className="vc-selects">
              <select aria-label="Rareté" value={starFilter} onChange={(e) => setStarFilter(e.target.value)}>
                <option value="">Rareté</option>
                {[3, 4, 5, 6].map((s) => (
                  <option key={s} value={s}>
                    {s}★ · {rarityNames[s]}
                  </option>
                ))}
              </select>
              <select aria-label="Espèce" value={folkFilter} onChange={(e) => setFolkFilter(e.target.value)}>
                <option value="">Espèce</option>
                {folks.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
              <select aria-label="Affinité" value={elemFilter} onChange={(e) => setElemFilter(e.target.value)}>
                <option value="">Affinité</option>
                {elements.map((el) => (
                  <option key={el}>{el}</option>
                ))}
              </select>
              <label className="vc-toggle">
                <input
                  type="checkbox"
                  checked={showUnowned}
                  onChange={() => setShowUnowned((v) => !v)}
                />
                Non obtenus
              </label>
            </div>
          </div>

          <div className="vc-roster">
            {filtered.map((id) => {
              const h = heroes[id]
              const owned = c.owned.includes(id)
              const inTeam = working.includes(id)
              const picked = pickedHero === id
              return (
                <button
                  key={id}
                  type="button"
                  draggable={owned}
                  onDragStart={() => owned && setDragData({ kind: 'hero', id })}
                  onDragEnd={() => setDragData(null)}
                  onClick={() => onHeroClick(id)}
                  aria-pressed={selectedHero === id}
                  className={[
                    'vc-hero-card',
                    `r${h.stars}`,
                    owned ? 'owned' : 'locked',
                    inTeam ? 'in-team' : '',
                    selectedHero === id ? 'selected' : '',
                    picked ? 'picked' : '',
                  ].join(' ')}
                >
                  <img src={art.actors[id].portrait} alt="" />
                  <span className="vc-hero-stars">{starText(h.stars)}</span>
                  {inTeam && <span className="vc-hero-flag">Équipe</span>}
                  {!owned && <span className="vc-hero-flag lock">Verrouillé</span>}
                  <div className="vc-hero-meta">
                    <strong>{h.name}</strong>
                    <small>
                      <SigilBadge label={h.roleGroup} size={11} /> {h.job}
                    </small>
                  </div>
                </button>
              )
            })}
            {!filtered.length && <p className="vc-muted">Aucun Éveillé ne correspond aux filtres.</p>}
          </div>
          {!c.starterDone && (
            <div className="vc-cta-row">
              <span>Ta première invocation x10 gratuite est prête à l’Observatoire.</span>
              <button className="vc-btn primary" onClick={() => (location.hash = 'astres')}>
                Invoquer ›
              </button>
            </div>
          )}
        </div>

        {/* Colonne droite : Fiche détaillée / Aperçu du deck */}
        <div className="vc-col vc-col-detail vc-panel">
          <div className="vc-tabs compact">
            <button aria-pressed={subTab === 'sheet'} onClick={() => setSubTab('sheet')}>
              Fiche
            </button>
            <button aria-pressed={subTab === 'deck'} onClick={() => setSubTab('deck')}>
              Deck ({deckList.length}/40)
            </button>
            {c.owned.includes(selectedHero) && (
              <button onClick={() => {
                forge.select(selectedHero)
                location.hash = 'forge'
              }}>Forge ›</button>
            )}
            {(ownedSelected || !c.owned.length) && (
              <button onClick={() => eveil.open(selectedHero)}>Éveil ›</button>
            )}
          </div>

          {subTab === 'sheet' ? (
            <div className="vc-sheet">
              <div className="vc-sheet-top">
                <img className="vc-sheet-portrait" src={art.actors[selectedHero].portrait} alt={hero.name} />
                <div>
                  <span className={`vc-rarity r${hero.stars}`}>
                    {starText(hero.stars)} {rarityNames[hero.stars]}
                  </span>
                  <h2>{hero.name}</h2>
                  <p className="vc-sheet-tags">
                    <span>
                      <SigilBadge label={hero.roleGroup} size={14} /> {hero.roleGroup}
                    </span>
                    <span>
                      <SigilBadge label={hero.job} size={14} /> {hero.job}
                    </span>
                    <span>{hero.folk}</span>
                    <span>
                      <SigilBadge label={hero.faction} size={14} /> {hero.faction}
                    </span>
                    <span>
                      <SigilBadge label={hero.element} size={14} /> {hero.element}
                    </span>
                  </p>
                </div>
              </div>
              {ownedSelected && <HeroLevel hero={selectedHero} />}
              <p className="vc-lore">« {hero.lore} »</p>
              <div className="vc-stats-bar">
                <div><small>PV</small><b>{hero.max}</b></div>
                <div><small>ATQ</small><b>{hero.atk}</b></div>
                <div><small>DÉF</small><b>{hero.def}</b></div>
                <div><small>VIT</small><b>{hero.speed}</b></div>
              </div>
              <div className="vc-passive">
                <small>Passif</small>
                <strong>{hero.passive}</strong>
                <p>{eveil.journal?.xp[selectedHero] === 400 ? chronicles[selectedHero].effect : hero.detail}</p>
              </div>
              {!ownedSelected && (
                <p className="vc-warn-box">
                  Non obtenu · Aperçu seul (indisponible en expédition).
                </p>
              )}

              <div className="vc-mini-cards">
                {heroCards.map((card) => {
                  const isUlt = card.slot === 'U'
                  const img = isUlt ? art.ultimate(card.owner) : art.card(`${card.owner}-${card.slot}`)
                  return (
                    <button
                      key={card.id}
                      type="button"
                      className={'vc-mini-card ' + (isUlt ? 'ult ' : '') + (inspectedCard.id === card.id ? 'on' : '')}
                      onMouseEnter={() => setHoverCard(card)}
                      onFocus={() => setHoverCard(card)}
                      onClick={() => setHoverCard(card)}
                    >
                      <img src={img} alt="" />
                      <span>{isUlt ? 'U' : card.slot}</span>
                      {!isUlt && <em>{card.cost}</em>}
                    </button>
                  )
                })}
              </div>

              <div className="vc-card-readout">
                <div className="vc-card-head">
                  <strong>{inspectedCard.name}</strong>
                  <span>
                    {inspectedCard.slot === 'U'
                      ? 'Ultime · Gratuit'
                      : `Coût ${inspectedCard.cost} · ${inspectedCard.reaction ? 'Réaction' : 'Action'}${['A', 'B'].includes(inspectedCard.slot) ? ' · ×2' : ''}`}
                  </span>
                </div>
                <p>{inspectedCard.text || values(inspectedCard).map((v) => `${v.label} ${v.value}`).join(' · ')}</p>
                {inspectedCard.condition && <small className="vc-cond">{inspectedCard.condition}</small>}
                {isVeteran(selectedHero) && (
                  <small className="vc-muted">Vétéran · illustrations et règles originales du Bastion.</small>
                )}
              </div>
            </div>
          ) : (
            <div className="vc-deck-view">
              <p className="vc-muted">
                {team.length}/4 Éveillés sélectionnés · chaque Éveillé apporte 10 cartes (A×2, B×2, C–H×1).
              </p>
              <div className="vc-deck-list">
                {deckList.map((card) => (
                  <div key={card.id} className="vc-deck-row">
                    <img src={art.card(`${card.owner}-${card.slot}`)} alt="" />
                    <div>
                      <strong>{card.name}</strong>
                      <small>
                        {heroes[card.owner].name} · {card.slot}
                        {card.reaction ? ' · Réaction' : ''}
                      </small>
                    </div>
                    <span className="vc-cost">{card.cost}</span>
                  </div>
                ))}
                {!deckList.length && <p className="vc-muted">Aucune carte tant que l’équipe est vide.</p>}
              </div>
              {onBack && (
                <button className="vc-btn" onClick={onBack}>
                  Retour
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
