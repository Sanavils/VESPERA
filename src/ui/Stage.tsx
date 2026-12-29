import type { Shot } from './sequence.ts'
import { art, layout } from '../data/art.ts'
import { heroes, king, units, type Id, type Hero } from '../data/units.ts'
import { intent, type Battle } from '../engine/state.ts'
import type { Frame } from '../engine/combat.ts'
import { css, Icon, Portrait, Star } from './Ornaments.tsx'

const positions: Id[] = ['elowen', 'soren', 'lilith', 'varek', 'roi']
export function statuses(b: Battle, id: Id, details = false) {
  const u = b.actors[id]
  const stack = (n: number[], name: string) =>
    n.length ? name + ' ×' + n.length + (details ? ' (' + n.join(', ') + ' tours)' : '') : ''
  return [
    stack(u.burn, 'Brûlure'),
    stack(u.bleed, 'Saignement'),
    stack(u.poison, 'Poison'),
    u.seed ? 'Graine ' + u.seed : '',
    u.revenge ? 'Vengeance ' + u.revenge + '/5' : '',
    id === 'varek' && b.oath ? 'Serment ' + Math.min(2, b.oath) : '',
    id === 'varek' && b.taunt ? 'Défi' : '',
    ...Object.entries(u.boosts).map(([k, v]) => k + ' +' + Math.round(v * 100) + ' %'),
    id === 'roi' && b.cracked ? 'Couronne fissurée' : '',
    id === 'roi' && !b.armor ? 'Vulnérable +25 %' : '',
  ].filter(Boolean)
}
export function UnitInfo({ b, id }: { b: Battle; id: Id }) {
  const a = b.actors[id]
  const line = id === 'lilith' || id === 'varek' ? 'Avant' : 'Arrière'
  return (
    <div className="info">
      <h3>
        <Portrait id={id} />
        {units[id].name}
      </h3>
      {id !== 'roi' && (
        <div>
          {heroes[id].role} · {heroes[id].element} · {line}
        </div>
      )}
      <p>
        {a.hp} / {units[id].max} PV · Barrière {a.shield}
      </p>
      <p>
        {id !== 'roi' ? 'ATQ ' + heroes[id].atk + ' · ' : ''}DEF {units[id].def} · VIT {a.speed}
      </p>
      <div>Jauge {Math.floor(a.gauge)} / 10 000</div>
      {id === 'roi' ? (
        <p>
          Faiblesses · Feu et Vent
          <br />
          Rupture {b.armor} / 100
        </p>
      ) : (
        <>
          <p>Ultime {a.ult} / 100</p>
          <strong>{heroes[id].passive}</strong>
          <div>{heroes[id].detail}</div>
        </>
      )}
      {statuses(b, id, true).map((x) => (
        <p key={x}>{x}</p>
      ))}
    </div>
  )
}
export function Intent({ b }: { b: Battle }) {
  const move = intent(b)
  const hits = Object.entries(move.direct) as [Hero, number][]
  return (
    <div tabIndex={0} className={'intent panel ' + (move.skipped ? 'broken' : '')}>
      <Icon
        name={
          move.skipped
            ? 'shield'
            : move.scope === 'single'
              ? 'sword'
              : move.scope === 'all'
                ? 'boss'
                : 'combat'
        }
      />
      <div>
        <strong>{move.name}</strong>
        <div className="attackLine">
          {move.skipped ? (
            'Interrompu'
          ) : (
            <>
              <Icon name="target" />
              {hits.length === 1
                ? heroes[hits[0][0]].name
                : move.scope === 'all'
                  ? 'Équipe'
                  : 'Ligne ciblée'}{' '}
              <b>{hits.length === 1 ? '−' + hits[0][1] : '−' + Math.round(b.power) + ' brut'}</b>
            </>
          )}
        </div>
      </div>
      {move.scope === 'all' && <span className="danger">✧</span>}
      <div className="tip">
        <h3>{move.name}</h3>
        {move.skipped ? (
          'L’action est annulée. Les effets périodiques s’appliquent encore.'
        ) : (
          <>
            {hits.map(([id, n]) => (
              <p key={id}>
                {heroes[id].name} · {n} dégâts
                <br />
                Perte de PV prévue ·{' '}
                {Math.min(
                  b.actors[id].hp - (b.oath && id === 'varek' ? 1 : 0),
                  Math.max(0, n - b.actors[id].shield),
                )}
              </p>
            ))}
            <div>Brisez le Roi pour annuler cette attaque ou préparez vos barrières.</div>
          </>
        )}
        <p>
          Cycle {1 + Math.floor(b.move / king.moves.length)} ·{' '}
          {b.cracked ? 'Couronne fissurée' : 'Couronne intacte'}
        </p>
      </div>
    </div>
  )
}
function Meter({ value, max, after, kind }: { value: number; max: number; after?: number; kind: string }) {
  return (
    <div className={'meter ' + kind}>
      <div className="fill" style={{ width: (value / max) * 100 + '%' }} />
      {after !== undefined && value !== after && (
        <div
          className="forecast"
          style={{
            left: (Math.min(value, after) / max) * 100 + '%',
            width: (Math.abs(value - after) / max) * 100 + '%',
          }}
        />
      )}
    </div>
  )
}
type Props = {
  b: Battle
  projected?: Battle
  legal: Id[]
  aim?: Id
  selecting: boolean
  setAim: (id?: Id) => void
  choose: (id: Id) => void
  inspect: (id: Id) => void
  shot?: Shot
  frame?: Frame
  previous?: Battle
}
export function Stage({
  b,
  projected,
  legal,
  aim,
  selecting,
  setAim,
  choose,
  inspect,
  frame,
  shot,
  previous,
}: Props) {
  return (
    <>
      {positions.map((id) => {
        const boss = id === 'roi',
          a = b.actors[id],
          p = projected?.actors[id],
          before = previous?.actors[id]
        const pos = layout[id],
          active = !boss && b.active === id,
          valid = legal.includes(id)
        const delta = (p?.hp ?? a.hp) - a.hp,
          shield = (p?.shield ?? a.shield) - a.shield
        const changes = before
          ? [a.hp - before.hp, a.shield - before.shield, Math.round(a.gauge - before.gauge)]
          : [0, 0, 0]
        const hit = frame?.affected.includes(id),
          source = shot?.frame.source === id && !['status', 'break', 'pass'].includes(shot.style)
        const guard =
          shot?.phase !== 'return' &&
          hit &&
          ((!!before && (before.hp > a.hp || before.shield !== a.shield)) || shot?.style === 'ward')
        const pose =
          !a.hp || guard
            ? 'guard'
            : !source || shot?.phase === 'return'
              ? 'idle'
              : shot?.phase === 'windup'
                ? 'windup'
                : shot?.style === 'ward'
                  ? 'guard'
                  : 'action'
        const sprite = art.actors[id].poses[pose]
        const labels = statuses(b, id)
        const hp = p?.hp ?? a.hp
        return (
          <button
            key={id}
            data-unit={id}
            aria-label={units[id].name}
            className={[
              'unit',
              id,
              boss ? 'boss' : 'hero',
              a.hp ? '' : 'dead',
              valid ? 'valid' : '',
              active ? 'active' : '',
              aim === id ? 'aim' : '',
              source ? 'acting' : '',
              before?.hp && !a.hp ? 'dying' : '',
              hit ? 'impact' : '',
              selecting ? 'targeting' : '',
            ].join(' ')}
            style={css({
              left: pos.x,
              '--focus': 704 - pos.x + 'px',
              '--x': sprite.left + 'px',
              '--bottom': sprite.bottom + 'px',
              '--sprite': sprite.height + 'px',
              '--height': pos.height + 'px',
              '--delay': -positions.indexOf(id) * 0.6 + 's',
            })}
            onMouseEnter={() => setAim(id)}
            onMouseLeave={() => setAim()}
            onFocus={() => setAim(id)}
            onBlur={() => setAim()}
            onClick={() => (selecting ? choose(id) : inspect(id))}
            onContextMenu={(e) => {
              e.preventDefault()
              inspect(id)
            }}
          >
            <div className="floor">{active && <Star size={30} />}</div>
            <div className="figure" data-pose={pose}>
              <img src={sprite.src} alt="" draggable="false" />
            </div>
            {boss && b.cracked && <div className="crack">ϟ</div>}
            {valid && (
              <div className="marker">
                <Icon name="target" />
              </div>
            )}
            <div className="bars">
              {boss ? (
                <div className="bossName">
                  <Icon name="fire" />
                  {king.name}
                  <Icon name="wind" />
                </div>
              ) : null}
              <Meter kind="hp" value={a.hp} max={units[id].max} after={p?.hp} />
              {boss && <Meter kind="armor" value={b.armor} max={100} after={projected?.armor} />}
              <span className="health">
                {hp ? hp.toLocaleString('fr-FR') + ' / ' + units[id].max.toLocaleString('fr-FR') : 'K.O.'}
              </span>
              {boss && <span className="resistance">Rupture {projected?.armor ?? b.armor}</span>}
              {!!a.shield && (
                <span className="barrier">
                  <Icon name="shield" />
                  {a.shield}
                </span>
              )}
            </div>
            {!!labels.length && !!a.hp && (
              <div className="status">
                {labels.map((l) => (
                  <span key={l}>{l}</span>
                ))}
              </div>
            )}
            {(delta !== 0 || shield !== 0 || (boss && projected && b.armor !== projected.armor)) && (
              <div className="estimate">
                {!!delta && (
                  <b className={delta > 0 ? 'plus' : ''}>
                    {delta > 0 ? '+' : ''}
                    {delta} PV
                  </b>
                )}
                {!!shield && <b className="cyan">+{shield} barrière</b>}
                {boss && projected && b.armor !== projected.armor && (
                  <b className="violet">
                    {projected.armor ? '−' + (b.armor - projected.armor) + ' rupture' : 'Rupture !'}
                  </b>
                )}
              </div>
            )}
            {frame && before && !!(changes[0] || changes[1] || (hit && changes[2])) && (
              <div className="float">
                {!!changes[0] && (
                  <b className={changes[0] > 0 ? 'plus' : ''}>
                    {changes[0] > 0 ? '+' : ''}
                    {changes[0]}
                  </b>
                )}
                {!!changes[1] && (
                  <b className="cyan">
                    {changes[1] > 0 ? '+' : ''}
                    {changes[1]} ◆
                  </b>
                )}
                {!changes[0] && !changes[1] && hit && !!changes[2] && (
                  <b>
                    {changes[2] > 0 ? '+' : ''}
                    {changes[2]} jauge
                  </b>
                )}
              </div>
            )}
          </button>
        )
      })}
    </>
  )
}
