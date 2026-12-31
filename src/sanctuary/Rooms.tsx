import { useEveil } from '../ascension/store.ts'
import { Forge } from '../forge/Forge.tsx'
import { useState } from 'react'
import { heroes } from '../data/units.ts'
import { art, rune } from '../data/art.ts'
import { key, restore } from '../expedition/run.ts'
import { shardsPerSeal, validTeam } from '../profile/rules.ts'
import type { CollectionStore } from '../profile/store.ts'
import { playSound } from '../ui/Audio.tsx'
import {
  destination,
  guides,
  hint,
  marks,
  stones,
  type Action,
  type Oath,
  type Place,
  type Stone,
} from './oath.ts'
import { buildings } from './places.ts'
import { TavernView } from './Tavern.tsx'
import { ObservatoryView } from './Observatory.tsx'

export function go(id: string) {
  playSound(id === 'portail' ? 'seuil' : 'page')
  location.hash = id
}
function portalLabel() {
  try {
    const run = restore(localStorage.getItem(key))
    if (run)
      return run.screen === 'end'
        ? 'Voir le bilan de l’expédition'
        : 'Reprendre l’expédition · étape ' + (run.step + 1)
  } catch {
    /* Le mode temporaire reste accessible. */
  }
  return 'Lancer l’expédition'
}
type RoomProps = {
  place: Place
  p: Oath
  act: (a: Action) => void
  journal: () => void
  collection: CollectionStore
}
const headings = {
  archives: ['Feuillet I', 'Le registre des absents'],
  taverne: ['Les Éveillés', 'Choisir un guide'],
  marche: ['Étal des oubliés', 'Le prix du souvenir'],
  forge: ['Le maître des sceaux', 'La marque du roi'],
  astres: ['La voûte étoilée', 'Les trois astres'],
  portail: ['Bastion déchu', 'Le Roi sans visage'],
}
function hasSavedRun() {
  try {
    return !!restore(localStorage.getItem(key))
  } catch {
    return false
  }
}
export function Room({ place, p, act, journal, collection }: RoomProps) {
  const [hero, choose] = useState<keyof typeof guides>(
    (p.hero && p.hero in guides ? p.hero : 'varek') as keyof typeof guides,
  )
  const eveil = useEveil()
  const [stone, pick] = useState<Stone>(p.stone || 'cendres')
  const [feedback, tell] = useState('')
  const unit = heroes[hero]
  const next = destination(p)
  const follow = (
    <button className="action principal" onClick={() => go(next)}>
      {buildings[next][0]} ›
    </button>
  )
  function guideBody() {
    return (
      <>
        <div className="rangee">
          {(Object.keys(guides) as (keyof typeof guides)[]).map((id) => (
            <button
              key={id}
              aria-pressed={hero === id}
              className={'choix ' + (hero === id ? 'ok' : '')}
              onClick={() => {
                choose(id)
                playSound('page')
              }}
            >
              <img src={art.actors[id].portrait} alt="" />
              <span>{heroes[id].name}</span>
            </button>
          ))}
        </div>
        <h3>
          {unit.name} · {unit.role}
        </h3>
        <div className="chiffres">
          {unit.element}　{unit.max} PV　{unit.atk} ATQ　{unit.def} DÉF　{unit.speed} VIT
        </div>
        <blockquote>« {guides[hero]} »</blockquote>
        <p className="note">Ton guide t’accompagne en ville. Le choix du guide n’accorde aucun déblocage.</p>
        {p.hero === hero ? (
          follow
        ) : (
          <button
            className="action principal"
            onClick={() => {
              act({ type: 'hero', id: hero })
              playSound('etoile')
            }}
          >
            Choisir {unit.name}
          </button>
        )}
      </>
    )
  }
  function observatoryPuzzleBody() {
    if (!p.sealed)
      return (
        <>
          <p>Il manque une pièce au centre du mécanisme. Sa forme est celle du sceau royal.</p>
          {follow}
        </>
      )
    if (p.runes.length === 3)
      return (
        <>
          <img className="icone" src={rune('astrolabe')} alt="" />
          <p>
            Une ligne d’or traverse les trois anneaux. Une inscription se détache sur la pierre du Grand
            portail.
          </p>
          {follow}
        </>
      )
    return (
      <>
        <p>Effleure les trois signes dans l’ordre du registre.</p>
        <div className="rangee">
          {(
            [
              ['Soleil', '☼'],
              ['Lune', '☽'],
              ['Couronne', '♛'],
            ] as const
          ).map(([id, g]) => (
            <button
              key={id}
              className={'choix ' + (p.runes.includes(id) ? 'ok' : '')}
              onClick={() => {
                const ok = marks[p.runes.length] === id
                tell(ok ? 'Un anneau s’illumine.' : 'Les anneaux s’éteignent. Recommence.')
                playSound('etoile', 1, ok ? 1 + p.runes.length * 0.18 : 0.62)
                act({ type: 'rune', id })
              }}
            >
              <em aria-hidden="true">{g}</em>
              <span>{id}</span>
            </button>
          ))}
        </div>
        <div className="chiffres">{marks.map((_, i) => p.runes[i] || '◇').join('　›　')}</div>
        <p role="status">{feedback || 'Les anneaux sont immobiles.'}</p>
        <button className="action" onClick={journal}>
          Relire le registre
        </button>
      </>
    )
  }
  if (place === 'taverne') {
    return (
      <TavernView
        collection={collection}
        defaultTab={p.started && !p.hero && eveil.origin !== 'taverne' ? 'guide' : 'formation'}
        guideContent={
          <>
            <small>Taverne　/　{headings.taverne[0]}</small>
            <h1>{headings.taverne[1]}</h1>
            {guideBody()}
          </>
        }
      />
    )
  }
  if (place === 'astres') {
    return (
      <ObservatoryView
        collection={collection}
        prefs={p}
        defaultTab={p.sealed && p.runes.length < 3 ? 'puzzle' : 'invocation'}
        puzzleContent={
          <>
            <small>Observatoire　/　{headings.astres[0]}</small>
            <h1>{headings.astres[1]}</h1>
            {observatoryPuzzleBody()}
          </>
        }
      />
    )
  }
  function content() {
    switch (place) {
      case 'archives':
        return (
          <>
            <p>
              Quand la mort s’arrêta, le roi fit graver les noms de ses sujets sur les remparts. Chaque matin,
              l’un d’eux disparaissait.
            </p>
            <blockquote>{hint}</blockquote>
            <p className="note">Une note en marge indique comment aligner les astres.</p>
            {p.read ? (
              follow
            ) : (
              <button
                className="action principal"
                onClick={() => {
                  act({ type: 'read' })
                  playSound('page')
                }}
              >
                Copier dans le journal
              </button>
            )}
            <div className="filet" />
            <button className="action" onClick={() => go('bestiaire')}>
              Bestiaire
            </button>
            <button className="action" onClick={() => go('souvenirs')}>
              Souvenirs · {p.memories.length}/3
            </button>
          </>
        )
      case 'marche': {
        const exchangeBlock = (
          <div className="vc-market-exchange">
            <small>Échange astral</small>
            <p className="note">
              Sceaux : <b>{collection.c.seals}</b> · Fragments : <b>{collection.c.shards}</b> /{' '}
              {shardsPerSeal}
            </p>
            <button
              className="action"
              disabled={!!collection.warning || collection.c.shards < shardsPerSeal}
              onClick={() => {
                collection.exchange()
                playSound('piece')
              }}
            >
              Échanger {shardsPerSeal} fragments → 1 sceau
            </button>
          </div>
        )
        if (!p.hero)
          return (
            <>
              <p>
                « Je ne connais plus le nom de mes clients. Reviens avec quelqu’un qui se souvient du tien. »
              </p>
              <button className="action principal" onClick={() => go('taverne')}>
                Taverne ›
              </button>
              {exchangeBlock}
            </>
          )
        if (p.sealed && p.stone)
          return (
            <>
              <img className="icone" src={rune(p.stone)} alt="" />
              <h3>{stones[p.stone][0]}</h3>
              <p>Ton offrande est déjà sertie dans le sceau. Le marchand a refermé son coffre.</p>
              {follow}
              {exchangeBlock}
            </>
          )
        return (
          <>
            <p>
              « Pour toi, {heroes[p.hero].name}, je cède un objet du palais. Chacun rendra une mémoire
              différente au portail. »
            </p>
            <div className="rangee">
              {(Object.keys(stones) as Stone[]).map((id) => (
                <button
                  key={id}
                  aria-pressed={id === stone}
                  className={'choix ' + (id === stone ? 'ok' : '')}
                  onClick={() => {
                    pick(id)
                    playSound('piece')
                  }}
                >
                  <img src={rune(id)} alt="" />
                  <span>{stones[id][0]}</span>
                </button>
              ))}
            </div>
            <p className="note">Offrande gratuite. Tu peux changer d’avis jusqu’à la gravure.</p>
            {p.stone === stone ? (
              follow
            ) : (
              <button
                className="action principal"
                onClick={() => {
                  act({ type: 'stone', id: stone })
                  playSound('piece')
                }}
              >
                Prendre l’offrande
              </button>
            )}
            {exchangeBlock}
          </>
        )
      }
      case 'forge':
        if (p.sealed)
          return (
            <>
              <img className="icone" src={rune('amulette')} alt="" />
              <p>Le sceau porte la marque de ton offrande. Trois encoches attendent la lumière des astres.</p>
              {follow}
            </>
          )
        if (!p.read || !p.stone)
          return (
            <>
              <p>« Pour graver le sceau, il me faut le serment du registre et une offrande du palais. »</p>
              {follow}
            </>
          )
        return (
          <>
            <img className="icone" src={rune(p.stone)} alt="" />
            <h3>{stones[p.stone][0]}</h3>
            <p>Après la gravure, ton choix sera définitif pour ce prologue.</p>
            <button
              className="action principal"
              onClick={() => {
                act({ type: 'forge' })
                playSound('enclume')
              }}
            >
              Graver le sceau
            </button>
            <button className="action" onClick={() => go('marche')}>
              Changer
            </button>
          </>
        )
      case 'portail': {
        const saved = hasSavedRun()
        const needsStarter = !collection.c.starterDone && !collection.c.legacy && !saved
        const readyTeam = validTeam(collection.c.slots, collection.c.owned)
        return (
          <>
            {p.complete && p.stone ? (
              <>
                <blockquote>{stones[p.stone][1]}</blockquote>
                <button className="action" onClick={() => go('souvenirs')}>
                  Souvenirs · {p.memories.length}/3
                </button>
              </>
            ) : p.runes.length === 3 ? (
              <>
                <p>Une cinquième empreinte se dessine entre les vôtres. Le sceau brûle dans ta main.</p>
                {!p.memories.length && !collection.c.claimed.includes('once:memory') && (
                  <p className="indice">Premier souvenir · +2 sceaux d’invocation</p>
                )}
                <button
                  className="action principal"
                  onClick={() => {
                    act({ type: 'end' })
                    playSound('seuil')
                  }}
                >
                  Révéler le souvenir
                </button>
              </>
            ) : (
              <>
                <p>Le chemin du bastion est ouvert. L’inscription sur l’arche reste illisible.</p>
                <button className="action" onClick={() => go(next)}>
                  Poursuivre le serment
                </button>
              </>
            )}
            <div className="filet" />
            <small>Phase I · Expédition</small>
            {needsStarter ? (
              <>
                <p className="note">
                  À l’Observatoire, ouvre l’onglet Invocations puis confirme ta série de 10 tirages gratuits.
                </p>
                <button className="action principal" onClick={() => go('astres')}>
                  Observatoire · Invocation gratuite ›
                </button>
              </>
            ) : !saved && !readyTeam ? (
              <>
                <p className="note">Complète une équipe de quatre Éveillés à la Taverne.</p>
                <button className="action principal" onClick={() => go('taverne')}>
                  Former l’équipe ›
                </button>
              </>
            ) : (
              <button className="action principal" onClick={() => go('expedition')}>
                {portalLabel()}
              </button>
            )}
            <p className="note">Duel d’entraînement · Les quatre Éveillés historiques contre le Roi.</p>
            <button className="action" onClick={() => go('duel')}>
              Duel
            </button>
          </>
        )
      }
      default:
        return null
    }
  }
  const panel = (
    <section className="panneau">
      <small>
        {buildings[place][0]}　/　{headings[place][0]}
      </small>
      <h1>{place === 'portail' && p.complete ? 'La cinquième voix' : headings[place][1]}</h1>
      {content()}
    </section>
  )
  return place === 'forge' ? (
    <Forge owned={collection.c.owned} quest={panel} pending={!!(p.read && p.stone && !p.sealed)} />
  ) : (
    panel
  )
}
