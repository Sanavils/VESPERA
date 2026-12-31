import { Chapelle } from '../ascension/Chapelle.tsx'
import { useEveil } from '../ascension/store.ts'
import { useEffect, useRef, useState } from 'react'
import { asset, hub, rune } from '../data/art.ts'
import { heroes } from '../data/units.ts'
import { playSound, useMusic } from '../ui/Audio.tsx'
import {
  change,
  destination,
  hint,
  isPlace,
  parseOath,
  route,
  step,
  stones,
  type Oath,
  type Scene,
} from './oath.ts'
import { buildings, icons, tasks } from './places.ts'
import { go, Room } from './Rooms.tsx'
import type { Save } from './save.ts'
import type { CollectionStore } from '../profile/store.ts'

type Panel = 'journal' | 'settings' | 'credits' | 'restart' | Oath
function download(p: Oath) {
  const file = new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = 'Vespera-serment.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
function Dialog({ panel, show, state }: { panel: Panel; show: (v?: Panel) => void; state: Save }) {
  const ref = useRef<HTMLDialogElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const [error, warn] = useState('')
  const { p, act, replace, warning } = state
  const n = step(p)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  async function read(f: File) {
    if (f.size > 64000) return warn('Fichier trop volumineux (64 ko maximum).')
    try {
      const next = parseOath(await f.text())
      if (ref.current?.open) show(next)
    } catch {
      warn('Sauvegarde invalide. Ta progression est intacte.')
    }
  }
  function render() {
    switch (panel) {
      case 'journal':
        return (
          <>
            <small>Journal · {n}/6</small>
            <h2>Le premier serment</h2>
            {route.map((id, i) => (
              <div key={id} className={'rang ' + (i < n ? 'fait' : i === n ? 'indice' : 'note')}>
                {tasks[i]}
              </div>
            ))}
            <div className="filet" />
            {p.hero && <p>Guide · {heroes[p.hero].name}</p>}
            {p.stone && <p>Offrande · {stones[p.stone][0]}</p>}
            {p.read && <blockquote>{hint}</blockquote>}
            {p.complete && p.stone && <p>{stones[p.stone][1]}</p>}
            <button
              className="action principal"
              onClick={() => {
                show()
                go(destination(p))
              }}
            >
              {tasks[n]}
            </button>
          </>
        )
      case 'settings':
        return (
          <>
            <h2>Paramètres</h2>
            <small>Sanctuaire</small>
            {(['music', 'fx'] as const).map((key) => (
              <label key={key}>
                {key === 'music' ? 'Musique' : 'Effets sonores'}
                <input
                  type="range"
                  aria-label={key === 'music' ? 'Musique' : 'Effets sonores'}
                  min="0"
                  max="100"
                  value={p[key]}
                  onChange={(e) => act({ type: 'prefs', patch: { [key]: Number(e.target.value) } })}
                  onPointerUp={() => key === 'fx' && playSound('etoile')}
                />
                <output>{p[key]} %</output>
              </label>
            ))}
            {(['mute', 'reduce'] as const).map((key) => (
              <label key={key}>
                {key === 'mute' ? 'Muet' : 'Mouvements réduits'}
                <input
                  type="checkbox"
                  checked={p[key]}
                  onChange={() => act({ type: 'prefs', patch: { [key]: !p[key] } })}
                />
              </label>
            ))}
            <div className="filet" />
            <small>Sauvegarde du sanctuaire</small>
            <p className="note">
              Cet export contient le Serment, les souvenirs et les préférences. La collection, les
              invocations, les équipements, les braises, l’éveil, l’expédition et le duel sont enregistrés
              séparément dans ce navigateur.
            </p>
            {warning && <p className="indice">{warning} Partie temporaire.</p>}
            <button className="action" onClick={() => download(p)}>
              Exporter
            </button>
            <button className="action" onClick={() => file.current?.click()}>
              Importer
            </button>
            <input
              hidden
              ref={file}
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (f) void read(f)
              }}
            />
            {error && <p role="alert">{error}</p>}
          </>
        )
      case 'credits':
        return (
          <>
            <h2>Crédits</h2>
            <p>Un jeu de Sanavils.</p>
            <p>Direction du projet · Hassen</p>
            <p>Création visuelle et sonore assistée par IA.</p>
            <p>Typographie · Cormorant Garamond, SIL OFL.</p>
          </>
        )
      default: {
        const restart = panel === 'restart'
        return (
          <>
            <h2>{restart ? 'Nouveau serment' : 'Importer le serment'}</h2>
            {warning && <p className="indice">{warning} La confirmation remplacera aussi la copie locale.</p>}
            <p>
              {restart
                ? 'Recommencer le prologue ? Les souvenirs et réglages restent acquis.'
                : 'Remplacer le prologue, les souvenirs et les réglages du sanctuaire par ceux du fichier ?'}
            </p>
            {!restart && (
              <p className="indice">
                Serment · {step(panel)}/6　Souvenirs · {panel.memories.length}/3
              </p>
            )}
            <p className="note">
              Le duel, le bestiaire, la collection, les invocations et l’expédition restent intacts.
            </p>
            <button className="action" onClick={() => show()}>
              Annuler
            </button>
            <button
              className="action principal"
              onClick={() => {
                const next = restart ? change(p, { type: 'reset' }) : panel
                replace(next)
                show()
                go(next.started ? 'sanctuaire' : 'accueil')
              }}
            >
              {restart ? 'Recommencer' : 'Confirmer l’import'}
            </button>
          </>
        )
      }
    }
  }
  return (
    <dialog aria-label={panel === 'journal' ? 'Journal' : 'Sanctuaire'} ref={ref} onCancel={() => show()}>
      <button className="fermer" aria-label="Fermer" onClick={() => show()}>
        ×
      </button>
      {render()}
    </dialog>
  )
}

function icon(path: string) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  )
}
function MapView({ p }: { p: Oath }) {
  const n = step(p)
  const eveil = useEveil()
  return (
    <>
      <nav className="carte" aria-label="Lieux du sanctuaire">
        {route.map((id) => {
          const [name, x, y, d] = buildings[id]
          return (
            <button
              key={id}
              className={'lieu ' + (route.at(n) === id ? 'suivant' : '')}
              style={{ left: x + '%', top: y + '%' }}
              onClick={() => go(id)}
            >
              {icon(d)}
              {name}
            </button>
          )
        })}
        <button className="lieu ev-link" style={{ left: '52%', top: '74%' }} onClick={() => eveil.open()}>
          {icon('M12 2v6m-3-3h6M4 21V12l8-5 8 5v9H4zm6 0v-6l2-2 2 2v6')}
          Chapelle des Noms
        </button>
      </nav>
      <button className="quete" onClick={() => go(destination(p))}>
        <img src={rune('astrolabe')} alt="" />
        <span>
          <small>Le premier serment · {n}/6</small>
          <strong>{tasks[n]}</strong>
        </span>
      </button>
    </>
  )
}
export function Sanctuary({
  scene,
  state,
  collection,
}: {
  scene: Scene
  state: Save
  collection: CollectionStore
}) {
  const { p, warning, act } = state
  const home = scene === 'accueil'
  const town = scene === 'sanctuaire'
  const eveil = useEveil()
  const back = town ? 'accueil' : scene === 'chapelle' ? eveil.origin : 'sanctuaire'
  const [panel, show] = useState<Panel>()
  const [error, warn] = useState('')
  const journal = () => {
    playSound('page')
    show('journal')
  }
  useMusic(home ? 'aurore' : scene === 'astres' ? undefined : 'place', p)
  useEffect(() => {
    show(undefined)
    warn('')
    if (scene === 'taverne' && eveil.origin === 'taverne') eveil.returned()
    if (!home) act({ type: 'start' })
    if (isPlace(scene)) act({ type: 'visit', id: scene })
  }, [scene, home, act])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
      if (document.querySelector('.forge-confirm[open], .ev-page[open]')) return
      const skip = document.querySelector<HTMLButtonElement>('.vc-skip')
      if (skip) {
        if (e.key === 'Escape') skip.click()
        if (e.key === 'Tab') {
          e.preventDefault()
          skip.focus()
        }
        return
      }
      if (!home && e.key.toLowerCase() === 'j') {
        if (panel === 'journal') show(undefined)
        else if (!panel) journal()
      }
      if (e.key === 'Escape' && !panel) {
        if (home) show('settings')
        else go(back)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [panel, home, back])
  return (
    <div id="vespera" data-scene={scene} className={p.reduce ? 'repos' : ''}>
      <div
        id="decor"
        key={scene}
        className="entree"
        style={{
          backgroundImage:
            'url("' +
            asset(scene === 'chapelle' ? 'vespera-eveil/chapelle.webp' : hub.scenes[scene].file) +
            '")',
        }}
      />
      <div id="lueurs" aria-hidden="true">
        <b />
        {Array.from({ length: 35 }, (_, i) => (
          <i
            key={i}
            style={{
              top: 30 + ((i * 39) % 78) + '%',
              left: ((i * 47) % 99) + '%',
              animationDelay: -i * 1.6 + 's',
              animationDuration: 5 + (i % 8) + 's',
            }}
          />
        ))}
      </div>
      <div id="vue">
        {home ? (
          <>
            <section className="accueil">
              <img src={asset(hub.logo)} alt="Vespera" />
              <small className="surtitre">Le premier serment</small>
              <div className="filet" />
              {p.started && <button onClick={() => go('sanctuaire')}>Continuer</button>}
              {!p.started && warning && (
                <button onClick={() => go('sanctuaire')}>Jouer sans sauvegarder</button>
              )}
              <button onClick={() => (p.started || warning ? show('restart') : go('sanctuaire'))}>
                {p.started ? 'Rejouer le prologue' : 'Nouvelle partie'}
              </button>
              <button onClick={() => show('settings')}>Paramètres</button>
              <button onClick={() => show('credits')}>Crédits</button>
              <div className="filet" />
            </section>
            <nav className="raccourcis" aria-label="Accès rapide">
              <button onClick={() => go('expedition')}>Expédition</button>
              <button onClick={() => go('duel')}>Duel</button>
              <button onClick={() => go('bestiaire')}>Bestiaire</button>
            </nav>
          </>
        ) : (
          <>
            <button className="retour" onClick={() => go(back)}>
              <b>‹</b>
              {town ? 'Menu principal' : back === 'taverne' ? 'Taverne' : 'Sanctuaire'}
            </button>
            {town && <h1 className="town-name">{hub.scenes.sanctuaire.name}</h1>}
            {town ? (
              <MapView p={p} />
            ) : scene === 'chapelle' ? (
              <Chapelle owned={collection.c.owned} />
            ) : (
              <Room key={scene} place={scene} p={p} act={act} journal={journal} collection={collection} />
            )}
            <button className="action carnet" onClick={journal}>
              Journal　[J]
            </button>
          </>
        )}
        <div className="outils">
          <button
            className="outil"
            title={p.mute ? 'Activer le son' : 'Couper le son'}
            onClick={() => act({ type: 'prefs', patch: { mute: !p.mute } })}
          >
            {icon(p.mute ? icons.muet : icons.son)}
          </button>
          {!home && (
            <button className="outil" title="Paramètres" onClick={() => show('settings')}>
              {icon(icons.reglage)}
            </button>
          )}
          {document.fullscreenEnabled && (
            <button
              className="outil"
              title="Plein écran"
              onClick={() =>
                void (
                  document.fullscreenElement
                    ? document.exitFullscreen()
                    : document.documentElement.requestFullscreen()
                ).catch(() => warn('Plein écran indisponible.'))
              }
            >
              {icon(icons.plein)}
            </button>
          )}
        </div>
        {(warning || collection.warning || error) && (
          <div id="alerte" role="status">
            {warning ? warning + ' Partie temporaire.' : collection.warning || error}
          </div>
        )}
      </div>
      {panel && (
        <Dialog key={typeof panel === 'string' ? panel : 'import'} panel={panel} show={show} state={state} />
      )}
    </div>
  )
}
