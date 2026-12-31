import { passive } from '../ascension/Progress.tsx'
import type { Shot } from './sequence.ts'
import { values, modelId, ultimate, type Card } from '../data/cards.ts'
import { heroes, units, type Id } from '../data/units.ts'
import { has, cardFor, armorOf, blocked, targets, type Battle } from '../engine/state.ts'
import { preview } from '../engine/combat.ts'
import { Edge, Icon, Portrait, Ring, Spell, Star, css, Sigil } from './Ornaments.tsx'

export function targetName(b: Battle, c: Card) {
  if (c.target === 'team') return c.exceptSelf ? 'Autres alliés' : 'Toute l’équipe'
  if (c.area) return 'Tous les ennemis'
  if (c.target === 'enemy') return 'Ennemi'
  if (c.target === 'self') return 'Soi-même'
  if (c.owner !== b.active) return heroes[b.active].name
  return c.target === 'ally' ? 'Un allié' : 'Un autre allié'
}
export function Detail({ b, c, aim, expand = false }: { b: Battle; c: Card; aim?: Id; expand?: boolean }) {
  const legal = targets(b, c),
    target = aim && legal.includes(aim) ? aim : legal[0]
  const normal = target && preview(b, c, target),
    crit = target && preview(b, c, target, true)
  const reason = blocked(b, c)
  const reaction = c.reaction && b.active !== c.owner
  const ult = c.slot === 'U'
  return (
    <section
      className={'detail ' + (expand ? 'inspect' : '')}
      style={css({ '--accent': heroes[c.owner].color })}
    >
      <Edge wide />
      <Spell card={c} />
      <div className="gem">{c.cost}</div>
      <div className="detailBody">
        <small>
          {heroes[c.owner].name} · {ult ? 'Ultime' : targetName(b, c)}
        </small>
        <h2>
          {c.name}
          {b.mission?.ranks[modelId(c)] ? ' · ' + b.mission.ranks[modelId(c)] : ''}
        </h2>
        <div className="line">
          <Star size={22} />
        </div>
        <div>
          {!!normal?.hit && (
            <>
              Inflige <b>{normal.hit} dégâts</b>.{' '}
            </>
          )}
          {c.text}
        </div>
        {!expand && !!normal?.hit && (
          <div className="battle-values">
            Critique {crit?.hit} · Rupture −{armorOf(b, target!) - armorOf(normal.state, target!)}
          </div>
        )}
        {!!normal?.echo && <div className="cyan">Vent · +{normal.echo} dégâts de brûlure</div>}
        {!!normal?.drone && <div>Sentinelle · {normal.drone} dégâts</div>}
        {!!normal?.counter && <div>Contre-attaque · {normal.counter}</div>}
        {c.condition && (
          <div className="condition">
            {c.condition}
            {normal?.bonus ? ' ✓' : ''}
          </div>
        )}
        {reaction && (
          <div className="condition">
            Réaction ·{' '}
            {reason || (!b.foresight && b.actors.soren?.hp ? '1 énergie remboursée' : '1 par activation')}
          </div>
        )}
        {reason && !reaction && <div className="condition">{reason}</div>}
      </div>
      {expand && (
        <div className="explain">
          <h3>
            {ult ? 'Ultime gratuit' : c.reaction ? 'Réaction' : 'Action'} · {heroes[c.owner].element}
          </h3>
          <p>
            Coût {c.cost} · Cible · {targetName(b, c)}
          </p>
          {!!normal?.hit && (
            <p>
              Frappe {normal.hit} · Critique {crit?.hit} ({has(b, 'epee') ? 27 : 12} %)
              <br />
              Rupture −{armorOf(b, target!) - armorOf(normal.state, target!)}
            </p>
          )}
          {c.reaction && (
            <p>
              Une seule carte Réaction d’un autre héros vivant par activation. Les soutiens visent alors le
              héros actif.
            </p>
          )}
          {!!c.shield && <p>La barrière absorbe les dégâts avant les PV, jusqu’à 50 % des PV max.</p>}
          {!!c.bleed && <p>Saignement · 30 dégâts par charge à chaque activation, 5 charges au maximum.</p>}
          {(c.burn || c.onBurn || c.consume || c.seed || heroes[c.owner].element === 'Feu') && (
            <p>
              Feu sur une graine · 2 brûlures supplémentaires. Brûlure · {has(b, 'flamme') ? 50 : 35} dégâts
              par charge sur 3 activations, maximum 5.
            </p>
          )}
          {heroes[c.owner].element === 'Vent' && (
            <p>Vent sur une cible en feu · déclenche les brûlures sans réduire leur durée.</p>
          )}
          {c.hit && (
            <p>
              À 0 de rupture, le Roi perd sa prochaine action et subit 25 % de dégâts directs supplémentaires
              jusque-là.
            </p>
          )}
          <p>
            {heroes[c.owner].passive} · {passive(c.owner,b.mission?.ascension?.[c.owner])}
          </p>
        </div>
      )}
    </section>
  )
}
type HandProps = {
  shot?: Shot
  b: Battle
  selected?: Card
  hover?: Card
  disabled: boolean
  onHover: (c?: Card) => void
  pick: (c: Card) => void
  inspect: (c: Card) => void
  end: () => void
  info: (id: Id) => void
  drag: (c: Card) => void
}
export function Hand({
  shot,
  b,
  selected,
  hover,
  disabled,
  onHover,
  pick,
  inspect,
  end,
  info,
  drag,
}: HandProps) {
  const active = b.actors[b.active],
    ult = ultimate(b.active),
    h = heroes[b.active]
  function events(c: Card) {
    return {
      onMouseEnter: () => onHover(c),
      onMouseLeave: () => onHover(),
      onFocus: () => onHover(c),
      onBlur: () => onHover(),
      onClick: () => pick(c),
      onContextMenu: (e: React.MouseEvent) => {
        e.preventDefault()
        inspect(c)
      },
      draggable: !disabled && !blocked(b, c),
      onDragStart: (e: React.DragEvent) => {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', c.id)
        drag(c)
      },
    }
  }
  return (
    <div className="hud">
      <button className="leader" onClick={() => info(b.active)} aria-label={'Détails de ' + h.name}>
        <div className="plaque">
          {h.name}
          <Star />
        </div>
        <div className="medallion">
          <Portrait id={b.active} />
          <Ring />
        </div>
        <div className="energy" aria-label={b.energy + ' énergie'}>
          {Array.from({ length: Math.max(3, b.energy) }, (_, i) => (
            <i key={i} className={i < b.energy ? 'lit' : ''}>
              <Star size={27} />
            </i>
          ))}
        </div>
        <div className="energyLabel">Énergie · {b.energy}</div>
      </button>
      <div className="hand">
        {b.hand.map((id, i) => {
          const c = cardFor(b, id),
            reason = blocked(b, c),
            pos = i - (b.hand.length - 1) / 2
          const reaction = c.reaction && c.owner !== b.active
          return (
            <button
              key={id + b.turn}
              aria-label={
                i +
                1 +
                ' · ' +
                c.name +
                ' · ' +
                c.cost +
                ' énergie · ' +
                units[c.owner].name +
                (reason ? ' · ' + reason : '')
              }
              aria-disabled={!!reason || disabled}
              data-card={id}
              {...events(c)}
              className={
                'card ' +
                (reason ? 'dim ' : '') +
                (shot?.card?.id === id || shot?.style === 'pass' ? 'discarding ' : '') +
                (selected?.id === id ? 'chosen ' : hover?.id === id ? 'lift ' : '')
              }
              style={css({
                '--r': pos * 2.35 + 'deg',
                '--y': pos * pos * 2.45 + 'px',
                '--accent': heroes[c.owner].color,
                '--i': i,
                '--from': -580 - pos * 142 + 'px',
              })}
            >
              <div className="cardFace">
                <Edge />
                {b.mission?.ranks[modelId(c)] && (
                  <div className="rank">+{b.mission.ranks[modelId(c)] - 1}</div>
                )}
                <Spell card={c} />
                <div className="gem">{c.cost}</div>
                {!reason && !reaction && (
                  <div className="snippet">
                    {values(c)
                      .slice(0, 1)
                      .map((x) => (x.label === 'Puissance' ? 'ATQ' : x.label) + ' ' + x.value)
                      .join('')}
                  </div>
                )}
                {reaction && !reason && (
                  <div className="react">
                    <Icon name="bolt" />
                    Réaction
                  </div>
                )}
                {reason && <div className="reason">{reason}</div>}
                <div className={'cardName ' + (c.name.length > 12 ? 'long' : '')}>{c.name}</div>
              </div>
            </button>
          )
        })}
      </div>
      <button
        className={'ultimate ' + (active.ult === 100 ? 'ready' : '')}
        aria-label={ult.name + ' · Ultime ' + active.ult + ' %'}
        {...events(ult)}
      >
        <div className="orb" style={css({ '--aura': h.color })}>
          <Sigil id={b.active} />
        </div>
        <Ring progress={active.ult} />
        <div className="ultLabel">{active.ult === 100 ? 'Ultime' : active.ult + ' %'}</div>
      </button>
      <button className="end" disabled={disabled} onClick={end}>
        <span>Fin du tour</span>
      </button>
    </div>
  )
}
