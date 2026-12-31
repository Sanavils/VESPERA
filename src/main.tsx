import { EveilContext, useEveilStore } from './ascension/store.ts'
import { VictoryXp } from './ascension/Progress.tsx'
import { ForgeContext, useForgeStore } from './forge/store.ts'
import { useSaveGuard } from './profile/guard.ts'
import { Sanctuary } from './sanctuary/Sanctuary.tsx'
import { useOath } from './sanctuary/save.ts'
import { useCollection } from './profile/store.ts'
import { Archive, discover, homeRoute } from './ui/Archive.tsx'
import { Campaign, Objectives, Collection } from './ui/Campaign.tsx'
import { duelSave, embersFor, lossOf, route, kinds, victoryGold, type Run } from './expedition/run.ts'
import { useLayoutEffect, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/cinzel/latin-600.css'
import '@fontsource/alegreya/latin-500.css'
import '@fontsource/alegreya/latin-700.css'
import './ui/style.css'
import './ui/motion.css'
import './ui/expedition.css'
import './sanctuary/sanctuary.css'
import './sanctuary/tavern-observatory.css'
import './forge/forge.css'
import './ascension/chapelle.css'
import { Mixer, useMusic, useGameSound, playSound } from './ui/Audio.tsx'
import { present, type Shot } from './ui/sequence.ts'
import { Cinematic, Effects, Atmosphere } from './ui/Effects.tsx'
import { cards, ultimate, type Card } from './data/cards.ts'
import { heroes, hostile, units, type Id } from './data/units.ts'
import { art, asset, hub, battleScene, prepareSprites } from './data/art.ts'
import { preview, resolve, start } from './engine/combat.ts'
import { cardFor, blocked, targets, timeline, type Battle } from './engine/state.ts'
import { Hand, Detail, targetName } from './ui/Hand.tsx'
import { Intent, Stage, UnitInfo } from './ui/Stage.tsx'
import { css, Icon, Portrait, Star } from './ui/Ornaments.tsx'

const saveKey = 'vespera:combat:1'
const initial = () => {
  try {
    const data = duelSave(localStorage.getItem(saveKey))
    if (data) return data
  } catch {
    /* navigation sans stockage local */
  }
  return {
    version: 1,
    b: start(825),
    speed: 1,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  }
}
type Dialog =
  | 'confirm'
  | 'collection'
  | 'menu'
  | 'log'
  | 'pile'
  | 'discard'
  | 'help'
  | { card: Card }
  | { unit: Id }
const scale = () => Math.min(innerWidth / 1536, innerHeight / 864)
function time(ms: number) {
  const seconds = Math.floor(ms / 1000)
  return Math.floor(seconds / 60) + ' min ' + String(seconds % 60).padStart(2, '0') + ' s'
}
function Combat({
  run,
  persist,
  finish,
  abandon,
  back,
  warning,
  seals = 0,
}: {
  run?: Run
  persist?: (b: Battle) => void
  finish?: () => void
  abandon?: () => void
  back?: () => void
  warning?: string
  seals?: number
}) {
  const guard = useSaveGuard(saveKey, duelSave, !run)
  const [loaded] = useState(() => {
    const saved = initial()
    if (run)
      try {
        Object.assign(saved, JSON.parse(localStorage.getItem('vespera:options') ?? '{}'))
      } catch {}
    return saved
  })
  useEffect(() => {
    prepareSprites(Object.keys((run?.b ?? loaded.b).actors) as Id[])
  }, [loaded])
  const [b, setB] = useState(run?.b ?? loaded.b),
    [speed, setSpeed] = useState(loaded.speed),
    [reduced, setReduced] = useState(loaded.reduced)
  const [zoom, setZoom] = useState(scale)
  const [selected, select] = useState<Card>(),
    [hover, setHover] = useState<Card>(),
    [aim, setAim] = useState<Id>()
  const [dialog, open] = useState<Dialog>(),
    [shot, setShot] = useState<Shot>()
  const scene = battleScene(b)
  useMusic(scene.id)
  const kind = run && kinds[route[run.step]]
  const frame = shot?.frame
  const landed = shot?.phase === 'impact' || shot?.phase === 'return'
  const locked = useRef(false),
    timer = useRef<number>(0),
    since = useRef(Date.now())
  const dragging = useRef<Card | undefined>(undefined)
  const [notice, setNotice] = useState('')
  const toast = useRef<number>(0)
  const visible = shot ? (landed ? shot.frame.state : shot.before) : b
  const over = selected ?? hover
  const legal = selected ? targets(b, selected) : []
  const showing = over && !blocked(b, over) ? over : undefined
  const valid = showing ? targets(b, showing) : []
  const target =
    aim && valid.includes(aim)
      ? aim
      : valid.length === 1 || showing?.area || showing?.target === 'team'
        ? valid[0]
        : undefined
  const forecast = showing && target ? preview(b, showing, target).state : undefined
  function save(state: Battle) {
    discover(state)
    if (run) {
      persist?.(state)
      try {
        localStorage.setItem('vespera:options', JSON.stringify({ speed, reduced }))
      } catch {}
      return
    }
    guard.write({ version: 1, b: state, speed, reduced })
  }
  useEffect(() => {
    function resize() {
      setZoom(scale())
    }
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  useEffect(() => {
    save(b)
  }, [b, speed, reduced])
  useEffect(() => {
    if (!dialog) since.current = Date.now()
    const d = document.querySelector<HTMLDialogElement>('main > dialog')
    if (dialog || b.result) d?.showModal()
    else d?.close()
  }, [dialog, b.result])
  function hint(s: string) {
    clearTimeout(toast.current)
    setNotice(s)
    toast.current = window.setTimeout(() => setNotice(''), 1650)
  }
  function cancel() {
    clearTimeout(timer.current)
    select(undefined)
    setHover(undefined)
    setAim(undefined)
    setNotice('')
  }
  function inspect(d: Dialog) {
    if (locked.current || b.result) return
    cancel()
    if (!dialog) setB({ ...b, elapsed: b.elapsed + Date.now() - since.current })
    open(d)
  }
  function restart(fresh: boolean) {
    cancel()
    open(undefined)
    since.current = Date.now()
    setB(start(fresh ? crypto.getRandomValues(new Uint32Array(1))[0] : b.seed))
  }
  async function play(action: { cardId: string; target: Id } | null) {
    if (locked.current || dialog || b.result) return
    locked.current = true
    const { state, frames } = resolve(b, action)
    cancel()
    state.elapsed += Date.now() - since.current
    save(state)
    let before = b
    for (const f of frames) {
      const card = action && f === frames[0] ? cardFor(b, action.cardId) : undefined
      await present(f, before, card, speed, reduced, setShot)
      before = f.state
    }
    since.current = Date.now()
    if (run && state.turn !== b.turn && !state.result) playSound('pioche', 0.45)
    setB(state)
    setShot(undefined)
    locked.current = false
  }
  function pick(c: Card) {
    if (locked.current || dialog || b.result) return
    cancel()
    if (blocked(b, c)) {
      hint(heroes[c.owner].name + ' · ' + blocked(b, c))
      return
    }
    if (selected?.id !== c.id) {
      playSound('card', 0.45, 1.15)
      select(c)
    }
  }
  function choose(id: Id, c = selected) {
    if (!c || !targets(b, c).includes(id)) {
      hint('Cible attendue · ' + (c ? targetName(b, c) : ''))
      return
    }
    void play({ cardId: c.id, target: id })
  }
  function onHover(c?: Card) {
    clearTimeout(timer.current)
    if (!c || locked.current || dialog || selected) {
      setHover(undefined)
      return
    }
    timer.current = window.setTimeout(() => setHover(c), 155)
  }
  useLayoutEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.repeat || locked.current || b.result || e.ctrlKey || e.altKey || e.metaKey) return
      if (e.key === 'Escape') {
        e.preventDefault()
        if (dialog) open(undefined)
        else if (selected || hover) cancel()
        else inspect('menu')
        return
      }
      if (dialog) return
      if (/^[1-6]$/.test(e.key)) {
        const c = b.hand[Number(e.key) - 1] && cardFor(b, b.hand[Number(e.key) - 1])
        if (c) pick(c)
      }
      if (e.key.toLowerCase() === 'u') pick(ultimate(b.active))
      if (selected && ['ArrowLeft', 'ArrowRight'].includes(e.key) && legal.length) {
        e.preventDefault()
        const i = aim ? legal.indexOf(aim) : -1
        setAim(legal[i < 0 ? 0 : (i + (e.key === 'ArrowRight' ? 1 : -1) + legal.length) % legal.length])
      }
      if (selected && e.key === 'Enter' && target) {
        e.preventDefault()
        choose(target)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const controls = (
    <div className="settings">
      <div>
        Animation{' '}
        {[1, 2, 3].map((n) => (
          <button key={n} className={speed === n ? 'on' : ''} onClick={() => setSpeed(n)}>
            ×{n}
          </button>
        ))}
      </div>
      <label>
        <input type="checkbox" checked={reduced} onChange={() => setReduced(!reduced)} /> Mouvements réduits
      </label>
      <Mixer />
    </div>
  )
  const replay =
    run && kind ? (
      b.result ? (
        <div className="choices">
          <button disabled={!!warning && b.result === 'Victoire'} onClick={finish}>
            {b.result === 'Victoire'
              ? 'Continuer · +' +
                victoryGold(run) +
                ' or · +' +
                embersFor(run) +
                ' braises' +
                (seals ? ' · +' + seals + ' sceaux' : '')
              : 'Continuer · −' + lossOf(run) + ' PV'}
          </button>
        </div>
      ) : (
        <div className="choices">
          <button onClick={() => open('collection')}>Reliques et cartes</button>
          <button onClick={() => open('confirm')}>Abandonner</button>
        </div>
      )
    ) : (
      <div className="choices">
        <button onClick={back}>Expédition</button>
        <button onClick={() => restart(false)}>Rejouer · même graine</button>
        <button onClick={() => restart(true)}>Nouvelle graine</button>
      </div>
    )
  const sequence = [visible.active, ...timeline(forecast ?? visible)]
  const info = (id: Id) => inspect({ unit: id })
  return (
    <main
      className={[
        reduced ? 'reduced' : '',
        shot
          ? [
              'busy',
              shot.frame.kind === 'ultimate' ? 'finisher' : shot.frame.kind,
              'fx-' + shot.style,
              'phase-' + shot.phase,
              shot.finishing ? 'finishing' : '',
            ].join(' ')
          : '',
      ].join(' ')}
      style={css({
        transform: 'translate(-50%, -50%) scale(' + zoom + ')',
        '--duration': (shot?.duration ?? 0) + 'ms',
        '--pace': 1 / speed,
        '--fx': frame && !hostile(frame.source) ? heroes[frame.source].color : '#e4acff',
      })}
      onDragOver={(e) => {
        const id = (e.target as HTMLElement).closest<HTMLElement>('[data-unit]')?.dataset.unit as
          | Id
          | undefined
        if (dragging.current && id && targets(b, dragging.current).includes(id)) {
          e.preventDefault()
          e.dataTransfer.dropEffect = 'move'
          setAim(id)
        } else setAim(undefined)
      }}
      onDrop={(e) => {
        e.preventDefault()
        const id = (e.target as HTMLElement).closest<HTMLElement>('[data-unit]')?.dataset.unit as
          | Id
          | undefined
        if (id && dragging.current) choose(id, dragging.current)
        dragging.current = undefined
      }}
      onDragEnd={() => {
        dragging.current = undefined
        cancel()
      }}
    >
      <div className="brand">
        <div className="logo">
          <img src={art.logo} alt="Vespera" draggable="false" />
        </div>
        <div className="counters">
          <button onClick={() => inspect('log')} title="Journal de combat">
            Tour {visible.turn}
          </button>
          <button onClick={() => inspect('pile')} aria-label="Pioche" title="Pioche">
            <Icon name="cards" />
            {visible.pile.length}
          </button>
          <button onClick={() => inspect('discard')} aria-label="Défausse" title="Défausse">
            <Icon name="discard" />
            {visible.discard.length}
          </button>
        </div>
      </div>
      <div className="timeline">
        <Star />
        {sequence.map((id, i) => (
          <button key={i} title={(i ? 'À suivre · ' : 'Actif · ') + units[id].name} onClick={() => info(id)}>
            <Portrait id={id} />
          </button>
        ))}
        <Star />
      </div>
      <div className="tools">
        <button onClick={() => inspect('help')} aria-label="Aide" title="Guide du combat">
          <Icon name="book" />
        </button>
        <button aria-label="Vitesse" onClick={() => setSpeed((speed % 3) + 1)}>
          ×{speed}
        </button>
        <button aria-label="Pause" onClick={() => inspect('menu')}>
          <Icon name="pause" />
        </button>
      </div>
      {visible.actors.roi && <Intent b={visible} />}
      {run && <Objectives run={run} b={visible} onOpen={() => inspect('collection')} />}
      <div className="world">
        <div className="camera" style={css({ '--ground': scene.ground + 'px' })}>
          <div className="landscape" style={{ backgroundImage: 'url(' + scene.backdrop + ')' }} />
          <Atmosphere scene={scene.id} />
          <Stage
            b={visible}
            projected={forecast}
            shot={shot}
            frame={landed ? frame : undefined}
            previous={shot?.before}
            legal={legal}
            aim={aim}
            setAim={setAim}
            selecting={!!selected}
            choose={choose}
            inspect={info}
          />
          <Effects shot={shot} reduced={reduced} />
        </div>
      </div>
      {shot && <Cinematic shot={shot} />}
      <Hand
        shot={shot}
        b={visible}
        selected={selected}
        hover={hover}
        disabled={!!frame}
        onHover={onHover}
        pick={pick}
        inspect={(c) => inspect({ card: c })}
        end={() => void play(null)}
        info={info}
        drag={(c) => {
          dragging.current = c
          cancel()
          select(c)
        }}
      />
      {guard.warning && (
        <div className="x-error" role="alert">
          {guard.warning}
        </div>
      )}
      {over && !frame && !dialog && <Detail b={b} c={over} aim={aim} />}
      {selected && (
        <button className="prompt panel" onClick={cancel}>
          {targetName(b, selected)} · Annuler <kbd>Échap</kbd>
        </button>
      )}
      {((frame && frame.kind !== 'ultimate' && (landed || frame.kind === 'pass')) || notice) && (
        <div className="announcement panel" role="status">
          {frame?.title || notice}
        </div>
      )}
      <dialog
        onCancel={(e) => {
          e.preventDefault()
          if (!b.result) open(undefined)
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget && !b.result) open(undefined)
        }}
        style={css({ '--zoom': zoom })}
      >
        <div className="modal">
          {!b.result && (
            <button className="close" onClick={() => open(undefined)} aria-label="Fermer">
              ×
            </button>
          )}
          {b.result ? (
            <>
              <div className="subtitle">Vespera · {kind?.title ?? 'Le Roi sans visage'}</div>
              <h1>{b.result}</h1>
              <p>
                {b.turn} tours · {time(b.elapsed)} · Graine {b.seed}
              </p>
              <div className="stats">
                {Object.entries({
                  Dégâts: b.stats.damage,
                  Soins: b.stats.heals,
                  Barrières: b.stats.shields,
                  'PV perdus': b.stats.received,
                  Ruptures: b.stats.breaks,
                }).map(([k, v]) => (
                  <div key={k}>
                    <b>{v}</b>
                    {k}
                  </div>
                ))}
              </div>
              <p>{b.log[0]}</p>
              {(warning || guard.warning) && <p role="alert">{warning || guard.warning}</p>}
              {b.progress?.failed && <p>{b.progress.failed}</p>}
              {run && b.result === 'Défaite' && (
                <p>
                  {run.hp <= lossOf(run)
                    ? 'Fin de l’expédition.'
                    : run.step === 9
                      ? 'Le Roi doit être vaincu. Vous pourrez réessayer.'
                      : 'La route continue sans or de victoire.'}
                </p>
              )}
              {!run && b.result === 'Défaite' && (
                <p>Utilisez le Feu et le Vent pour briser le Roi avant son Décret.</p>
              )}
              {run && b.result === 'Victoire' && <VictoryXp run={run} />}
              {replay}
              <button className="to-hub" onClick={() => (location.hash = 'sanctuaire')}>
                ‹ Retour au sanctuaire
              </button>
            </>
          ) : dialog === 'confirm' ? (
            <>
              <h1>Abandonner ?</h1>
              <p>Cette expédition prendra fin. Le bestiaire restera acquis.</p>
              <div className="choices">
                <button onClick={() => open('menu')}>Annuler</button>
                <button onClick={abandon}>Confirmer l’abandon</button>
              </div>
            </>
          ) : dialog === 'collection' && run ? (
            <Collection r={run} />
          ) : dialog === 'menu' ? (
            <>
              <h1>Pause</h1>
              <p>
                Tour {b.turn} · Graine {b.seed}
              </p>
              {controls}
              <div className="choices">
                <button onClick={() => open(undefined)}>Reprendre</button>
                <button onClick={() => open('help')}>Guide du combat</button>
              </div>
              {replay}
              <button className="to-hub" onClick={() => (location.hash = 'sanctuaire')}>
                ‹ Retour au sanctuaire
              </button>
            </>
          ) : dialog === 'help' ? (
            <>
              <h1>Guide du combat</h1>
              <article>
                <p>
                  Choisissez une carte avec un clic ou les touches 1 à 6. Cliquez sur la cible éclairée ou
                  glissez la carte dessus. Les flèches changent de cible, Entrée confirme. Échap annule. Le
                  clic droit inspecte une carte.
                </p>
                <p>
                  Le portrait lumineux indique qui joue. Chaque activation donne 3 énergies et conserve
                  jusqu’à 2 points du tour précédent. Les cartes restantes sont défaussées.
                </p>
                <p>
                  Une carte Réaction d’un autre héros peut être jouée par tour. Un soutien en réaction vise le
                  héros actif. L’ultime (U) est gratuit à 100 %.
                </p>
                <p>
                  Les faiblesses retirent 20 de rupture, les autres attaques 5. À zéro, la cible perd sa
                  prochaine attaque. Le Vent réactive les brûlures. Le Feu consume la graine.
                </p>
                <p>
                  Conseil · Avec Varek, jouez Rempart puis Riposte pour 3 énergies. Les dégâts passent de 340
                  à 510 hors critique.
                </p>
                <p>Cliquez sur un héros pour ses statistiques ou sur le compteur de tours pour le journal.</p>
              </article>
            </>
          ) : dialog === 'log' ? (
            <>
              <h1>Journal de combat</h1>
              <article>
                {b.log.map((l, i) => (
                  <p key={i}>{l}</p>
                ))}
                <p>Ouverture · Graine {b.seed}</p>
              </article>
            </>
          ) : dialog === 'pile' || dialog === 'discard' ? (
            <>
              <h1>
                {dialog === 'pile' ? 'Pioche' : 'Défausse'} · {b[dialog].length}
              </h1>
              <article>
                {dialog === 'pile'
                  ? 'Inventaire par héros, ordre de pioche masqué.'
                  : 'De la dernière carte à la première.'}
                {(dialog === 'pile' ? [...b.pile].sort() : [...b.discard].reverse()).map((id) => (
                  <button key={id} className="row" onClick={() => open({ card: cardFor(b, id) })}>
                    <Portrait id={cards[id].owner} />
                    {heroes[cards[id].owner].name} · {cards[id].name}
                    <span>{cards[id].cost} ◆</span>
                  </button>
                ))}
              </article>
            </>
          ) : dialog && typeof dialog === 'object' && 'unit' in dialog ? (
            <UnitInfo id={dialog.unit} b={b} />
          ) : dialog && typeof dialog === 'object' && 'card' in dialog ? (
            <Detail b={b} c={dialog.card} expand />
          ) : null}
        </div>
      </dialog>
    </main>
  )
}
function App() {
  useGameSound()
  const [route, change] = useState(homeRoute)
  const oath = useOath()
  const collection = useCollection()
  const forge = useForgeStore(collection, !oath.warning)
  const eveil = useEveilStore(collection, !oath.warning)
  useEffect(() => {
    if (!collection.warning) collection.collectGifts(!oath.warning && oath.p.memories.length > 0)
  }, [collection.c, collection.warning, oath.warning, oath.p.memories.length])
  useEffect(() => {
    const update = () => change(homeRoute())
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  if (route === 'bestiaire' || route === 'souvenirs')
    return <Archive memories={route === 'souvenirs'} p={oath.p} />
  if (route === 'duel')
    return (
      <Combat
        back={() => {
          location.hash = 'expedition'
        }}
      />
    )
  return (
    <EveilContext.Provider value={eveil}>
      <ForgeContext.Provider value={forge}>
        {route !== 'expedition' ? (
          <Sanctuary scene={route} state={oath} collection={collection} />
        ) : (
          <Campaign
            collection={collection}
            combat={(run, persist, finish, abandon, warning, seals) => (
              <Combat
                warning={warning}
                seals={seals}
                abandon={abandon}
                run={run}
                persist={persist}
                finish={finish}
              />
            )}
          />
        )}
      </ForgeContext.Provider>
    </EveilContext.Provider>
  )
}
createRoot(document.getElementById('root')!).render(
  <>
    {' '}
    <style>
      {'@font-face{font-family:Serment;src:url("' +
        asset(hub.font) +
        '") format("truetype");font-weight:700;font-display:swap}'}
    </style>
    <App />
  </>,
)
