import { useEffect, useRef, useState, type ReactNode } from 'react'
import { art } from '../data/art.ts'
import { heroes, type Hero } from '../data/units.ts'
import {
  previewStarter,
  baseRates,
  duplicateShards,
  maxRerolls,
  pity5Limit,
  pity6Limit,
} from '../profile/rules.ts'
import type { Prefs } from './oath.ts'
import type { CollectionStore } from '../profile/store.ts'
import { playSound, useMusic } from '../ui/Audio.tsx'
import { rarityFx, rarityNames, sigilSrc } from './sigilMap.ts'

const starText = (n: number) => '★'.repeat(n)

export function ObservatoryView({
  puzzleContent,
  collection,
  prefs,
  defaultTab = 'invocation',
}: {
  puzzleContent: ReactNode
  collection: CollectionStore
  prefs: Prefs
  defaultTab?: 'puzzle' | 'invocation'
}) {
  const { c, warning, starter, confirm, pull } = collection
  const [tab, setTab] = useState<'puzzle' | 'invocation'>(defaultTab)
  const [panel, setPanel] = useState<'none' | 'odds' | 'history'>('none')
  const [reveal, setReveal] = useState<{
    items: { id: Hero; gain: number; isNew: boolean }[]
    index: number
    done: boolean
  } | null>(null)
  const timer = useRef<number>(0)

  const reduced = prefs.reduce
  useMusic(tab === 'invocation' ? 'invocation' : 'place', prefs)

  useEffect(() => {
    if (!reveal || reveal.done) return
    const item = reveal.items[reveal.index]
    if (!item) return
    const stars = heroes[item.id].stars
    playSound(rarityFx[stars], stars >= 5 ? 0.95 : 0.75)
    const echo =
      !item.isNew && item.gain > 0 ? window.setTimeout(() => playSound('doublon', 0.5), 180) : undefined
    const delay = reduced ? 120 : stars === 6 ? 1200 : stars === 5 ? 950 : stars === 4 ? 620 : 420
    timer.current = window.setTimeout(() => {
      if (reveal.index + 1 >= reveal.items.length) setReveal({ ...reveal, done: true })
      else setReveal({ ...reveal, index: reveal.index + 1 })
    }, delay)
    return () => {
      clearTimeout(timer.current)
      clearTimeout(echo)
    }
  }, [reveal, reduced])

  function startReveal(items: { id: Hero; gain: number; isNew: boolean }[]) {
    if (!items.length) return
    setPanel('none')
    playSound('ouverture', 0.78)
    setReveal({ items, index: 0, done: reduced })
  }

  function skipReveal() {
    clearTimeout(timer.current)
    setReveal((r) => (r ? { ...r, index: r.items.length - 1, done: true } : null))
  }

  function doStarter() {
    const next = starter()
    if (next !== c && next.pending) {
      startReveal(previewStarter(next))
    }
  }

  function doConfirm() {
    const next = confirm()
    if (next.starterDone && next.total >= 10) {
      playSound('legendaire', 0.9)
      setReveal(null)
    }
  }

  function doPull(n: 1 | 10) {
    const prevOwned = new Set(c.owned)
    const next = pull(n)
    if (next.total === c.total) return
    const drawn = next.log.slice(0, n).reverse()
    startReveal(
      drawn.map((entry) => ({
        id: entry.id,
        gain: entry.gain,
        isNew: !prevOwned.has(entry.id) && entry.gain === 0,
      })),
    )
  }

  if (tab === 'puzzle') {
    return (
      <section className="panneau vc-obs-puzzle">
        <div className="vc-tabs" role="tablist" aria-label="Observatoire">
          <button role="tab" aria-selected="true" onClick={() => setTab('puzzle')}>
            Voûte des astres
          </button>
          <button role="tab" aria-selected="false" onClick={() => setTab('invocation')}>
            Invocations
          </button>
        </div>
        {puzzleContent}
      </section>
    )
  }

  const pendingPreview = previewStarter(c)
  const showingPending = !c.starterDone && c.pending
  const currentReveal = reveal && !reveal.done ? reveal.items[reveal.index] : null
  const revealStars = currentReveal ? heroes[currentReveal.id].stars : 3
  const revealFxKey = rarityFx[revealStars]

  return (
    <section className="vc-board vc-observatory" aria-label="Observatoire astral — Invocations">
      <header className="vc-board-head" inert={!!currentReveal}>
        <div>
          <small>Observatoire astral</small>
          <h1>{!c.starterDone ? 'L’appel inaugural' : 'Invocations célestes'}</h1>
        </div>
        <div className="vc-tabs" role="tablist" aria-label="Observatoire">
          <button role="tab" aria-selected="false" onClick={() => setTab('puzzle')}>
            Voûte des astres
          </button>
          <button role="tab" aria-selected="true" onClick={() => setTab('invocation')}>
            Invocations
          </button>
        </div>
        <div className="vc-currencies">
          <span className="vc-pill" title="Sceaux d’invocation gratuits">
            Sceaux <b>{c.seals}</b>
          </span>
          <span className="vc-pill" title="Fragments de doublons (100 = 1 sceau au Marché)">
            Fragments <b>{c.shards}</b>
          </span>
          <button className="vc-chip" onClick={() => setPanel(panel === 'odds' ? 'none' : 'odds')}>
            Probabilités
          </button>
          <button className="vc-chip" onClick={() => setPanel(panel === 'history' ? 'none' : 'history')}>
            Historique ({c.log.length})
          </button>
        </div>
      </header>

      <div className="vc-obs-body" inert={!!currentReveal}>
        {/* Bandeau central */}
        {!c.starterDone ? (
          <div className="vc-banner">
            <div className="vc-banner-info">
              <span className="vc-tag">Gratuit · Unique</span>
              <h2>Première série de dix Éveillés</h2>
              <p>
                Un Éveillé légendaire 5★ et les quatre rôles sont garantis. Tu peux relancer la série trois
                fois. Une fois confirmée, elle rejoint ta collection et tu reçois 5 sceaux.
              </p>
              <div className="vc-pity-row">
                <span>
                  Relances restantes :{' '}
                  <b>
                    {maxRerolls - c.rerolls} / {maxRerolls}
                  </b>
                </span>
                <span>Aucun compteur ordinaire consommé</span>
              </div>
              {warning && <p className="vc-warn-box">{warning}</p>}
              <div className="vc-banner-actions">
                {!showingPending ? (
                  <button className="vc-btn primary large" disabled={!!warning} onClick={doStarter}>
                    Lancer l’invocation gratuite ×10
                  </button>
                ) : (
                  <>
                    <button
                      className="vc-btn"
                      disabled={!!warning || c.rerolls >= maxRerolls}
                      onClick={doStarter}
                    >
                      {c.rerolls >= maxRerolls
                        ? 'Aucune relance restante'
                        : `Relancer (${maxRerolls - c.rerolls} rest.)`}
                    </button>
                    <button className="vc-btn primary large" disabled={!!warning} onClick={doConfirm}>
                      Confirmer · +5 sceaux
                    </button>
                  </>
                )}
              </div>
            </div>

            {panel === 'none' && showingPending && c.pending && (
              <div className="vc-results-grid">
                {c.pending.map((id, i) => {
                  const h = heroes[id]
                  const isDup = !pendingPreview[i].isNew
                  return (
                    <div key={id + '-' + i} className={`vc-pull-card r${h.stars}`}>
                      <img className="vc-pull-fx" src={art.fx(rarityFx[h.stars])} alt="" aria-hidden="true" />
                      <img className="vc-pull-portrait" src={art.actors[id].portrait} alt={h.name} />
                      <span className="vc-pull-stars">{starText(h.stars)}</span>
                      <strong>{h.name}</strong>
                      <small>
                        {sigilSrc(h.roleGroup) && <img src={sigilSrc(h.roleGroup)} alt="" />} {h.roleGroup}
                      </small>
                      {isDup ? (
                        <em className="vc-dup-badge">Doublon +{pendingPreview[i].gain} fr.</em>
                      ) : (
                        <em className="vc-new-badge">Nouveau</em>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="vc-banner">
            <div className="vc-banner-info">
              <span className="vc-tag">Bannière des Éveillés</span>
              <h2>Les étoiles répondent</h2>
              <p role="status">
                {c.seals === 0
                  ? 'Aucun sceau disponible.'
                  : c.seals === 1
                    ? '1 invocation disponible.'
                    : c.seals + ' invocations disponibles.'}
                {c.seals < 10 &&
                  ' Il manque ' + (10 - c.seals) + (c.seals === 9 ? ' sceau' : ' sceaux') + ' pour ×10.'}
              </p>
              <div className="vc-pity-row">
                <span>
                  Garantie 5★+ :{' '}
                  <b>
                    {c.pity5} / {pity5Limit}
                  </b>
                  <progress aria-label="Garantie 5 étoiles" value={c.pity5} max={pity5Limit} />
                </span>
                <span>
                  Garantie 6★ :{' '}
                  <b>
                    {c.pity6} / {pity6Limit}
                  </b>
                  <progress aria-label="Garantie 6 étoiles" value={c.pity6} max={pity6Limit} />
                </span>
                <span>
                  Collection : <b>{c.owned.length} / 12</b>
                </span>
              </div>
              {warning && <p className="vc-warn-box">{warning}</p>}
              <div className="vc-banner-actions">
                <button
                  className={c.seals < 10 && c.seals > 0 ? 'vc-btn primary' : 'vc-btn'}
                  disabled={!!warning || c.seals < 1}
                  onClick={() => doPull(1)}
                >
                  Invoquer ×1 · 1 sceau
                </button>
                <button
                  className={c.seals >= 10 ? 'vc-btn primary' : 'vc-btn'}
                  disabled={!!warning || c.seals < 10}
                  onClick={() => doPull(10)}
                >
                  Invoquer ×10 · 10 sceaux
                </button>
              </div>
              <div className="vc-sources">
                <small>Gagner des sceaux</small>
                <div>
                  Élite · étape 7 <b>3 la première fois, puis 2</b>
                </div>
                <div>
                  Roi · étape 10 <b>8 la première fois, puis 3</b>
                </div>
                <div>
                  Premier souvenir{' '}
                  <b>{c.claimed.includes('once:memory') ? '2 déjà reçus' : '2 une seule fois'}</b>
                </div>
                <div>
                  Marché <b>100 fragments = 1 sceau</b>
                </div>
              </div>
              <div className="vc-banner-actions vc-links">
                <button className="vc-btn" onClick={() => (location.hash = 'portail')}>
                  Expédition
                </button>
                <button className="vc-btn" onClick={() => (location.hash = 'marche')}>
                  Marché · {c.shards} fragments
                </button>
                <button className="vc-btn" onClick={() => (location.hash = 'taverne')}>
                  Taverne
                </button>
              </div>
            </div>

            {panel === 'none' && reveal?.done && (
              <div className="vc-results-grid">
                {reveal.items.map((item, i) => {
                  const h = heroes[item.id]
                  return (
                    <div key={item.id + '-' + i} className={`vc-pull-card r${h.stars}`}>
                      <img className="vc-pull-fx" src={art.fx(rarityFx[h.stars])} alt="" aria-hidden="true" />
                      <img className="vc-pull-portrait" src={art.actors[item.id].portrait} alt={h.name} />
                      <span className="vc-pull-stars">{starText(h.stars)}</span>
                      <strong>{h.name}</strong>
                      <small>{h.roleGroup}</small>
                      {item.gain > 0 ? (
                        <em className="vc-dup-badge">+{item.gain} fr.</em>
                      ) : (
                        <em className="vc-new-badge">Nouveau</em>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* Panneau probabilités ou historique */}
        {panel === 'odds' && (
          <aside className="vc-panel vc-obs-side">
            <div className="vc-panel-head">
              <h3>Probabilités &amp; garanties</h3>
              <button className="vc-chip" onClick={() => setPanel('none')}>
                Fermer
              </button>
            </div>
            <ul className="vc-odds-list">
              {[3, 4, 5, 6].map((stars, i) => (
                <li key={stars} className={`r${stars}`}>
                  <span>
                    {starText(stars)} {rarityNames[stars]}
                  </span>
                  <b>{baseRates[i]} %</b>
                  <small>Doublon : +{duplicateShards[i]} fragments</small>
                </li>
              ))}
            </ul>
            <p className="vc-muted">
              Équiprobabilité entre les héros de même rareté. Au 30ᵉ tirage sans 5★+, la distribution passe à
              98 % de 5★ et 2 % de 6★. Au 80ᵉ tirage sans 6★, le 6★ est garanti en priorité et remet les deux
              compteurs à zéro.
            </p>
            <p className="vc-muted">Monnaie entièrement gratuite : aucun paiement ni achat réel.</p>
          </aside>
        )}

        {panel === 'history' && (
          <aside className="vc-panel vc-obs-side">
            <div className="vc-panel-head">
              <h3>100 derniers tirages validés</h3>
              <button className="vc-chip" onClick={() => setPanel('none')}>
                Fermer
              </button>
            </div>
            <div className="vc-history-list">
              {c.log.length === 0 && <p className="vc-muted">Aucun tirage confirmé pour l’instant.</p>}
              {c.log.map((entry) => {
                const h = heroes[entry.id]
                return (
                  <div key={entry.n} className={`vc-hist-row r${h.stars}`}>
                    <span className="vc-dim">#{entry.n}</span>
                    <img src={art.actors[entry.id].portrait} alt="" />
                    <div>
                      <strong>{h.name}</strong>
                      <small>
                        {starText(h.stars)} {entry.free ? '· Inaugural' : ''}
                      </small>
                    </div>
                    <span>{entry.gain > 0 ? `+${entry.gain} fr.` : 'Nouveau'}</span>
                  </div>
                )
              })}
            </div>
          </aside>
        )}
      </div>

      {/* Superposition d’animation de révélation */}
      {currentReveal && (
        <div
          className={`vc-reveal r${heroes[currentReveal.id].stars}`}
          role="dialog"
          aria-modal="true"
          aria-label="Révélation d’invocation"
        >
          <div className="vc-reveal-bg">
            <img className="vc-fx-sigil" src={art.fx(revealFxKey)} alt="" aria-hidden="true" />
            <img className="vc-fx-flash" src={art.fx(`${revealFxKey}-flash`)} alt="" aria-hidden="true" />
          </div>
          <div className="vc-reveal-card">
            <span className="vc-reveal-count">
              {reveal!.index + 1} / {reveal!.items.length}
            </span>
            <img
              className="vc-reveal-portrait"
              src={art.actors[currentReveal.id].portrait}
              alt={heroes[currentReveal.id].name}
            />
            <div className="vc-reveal-stars">{starText(heroes[currentReveal.id].stars)}</div>
            <h2>{heroes[currentReveal.id].name}</h2>
            <p>
              {heroes[currentReveal.id].job} · {heroes[currentReveal.id].faction}
            </p>
            {!currentReveal.isNew && currentReveal.gain > 0 && (
              <em className="vc-dup-badge">Doublon · +{currentReveal.gain} fragments</em>
            )}
          </div>
          <button autoFocus className="vc-btn vc-skip" onClick={skipReveal}>
            Passer l’animation
          </button>
        </div>
      )}
    </section>
  )
}
