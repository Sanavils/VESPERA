import { passive } from '../ascension/Progress.tsx'
import type { Shot } from './sequence.ts'
import {
  art,
  heroSprite,
  locationOf,
  monsterSprite,
  monsterArt,
  isMob,
  plus,
  supplemental,
} from '../data/art.ts'
import { heroes, hostile, king, units, type Id, type Hero } from '../data/units.ts'
import { opponents, armorOf, intent, slotsOfBattle, teamOfBattle, type Battle } from '../engine/state.ts'
import type { Frame } from '../engine/combat.ts'
import { css, Icon, Portrait, Star } from './Ornaments.tsx'

const symbols: Record<string, keyof typeof plus.status> = {
  Brûlure: 'brulure',
  Poison: 'poison',
  Saignement: 'saignement',
  Graine: 'graine',
  Vengeance: 'riposte',
  Riposte: 'riposte',
  Défi: 'provocation',
  Vulnérable: 'rupture',
  Serment: 'barriere',
}
function badge(label: string) {
  const key = symbols[label.split(' ')[0]]
  if (!key && !label.startsWith('Ramure')) return null
  return <img className="mark-icon" src={supplemental(key ? plus.status[key] : plus.enemies.cerf)} alt="" />
}
export function statuses(b: Battle, id: Id, details = false) {
  const u = b.actors[id]
  const stack = (n: number[], name: string) =>
    n.length ? name + ' ×' + n.length + (details ? ' (' + n.join(', ') + ' tours)' : '') : ''
  return [
    b.actors.cerf?.mark === id ? (b.actors.cerf.reflected ? 'Ramure · Renvoi prêt' : 'Ramure · Marqué') : '',
    u.parry ? 'Riposte · 450' : '',
    stack(u.burn, 'Brûlure'),
    stack(u.bleed, 'Saignement'),
    stack(u.poison, 'Poison'),
    u.seed ? 'Graine ' + u.seed : '',
    u.revenge ? 'Vengeance ' + u.revenge + '/5' : '',
    id === 'varek' && b.oath ? 'Serment ' + Math.min(2, b.oath) : '',
    id === 'varek' && b.taunt ? 'Défi' : '',
    id === 'kael' && b.kaelArmed ? 'Dette de sang' : '',
    b.nyxMark === id && b.actors.nyx?.hp ? 'Dernière trace' : '',
    u.blessed ? 'Veillée' : '',
    b.omen?.active && b.omen.enemy === id && b.actors.morrigan?.hp ? 'Sentence −15 %' : '',
    ...Object.entries(u.boosts).map(([k, v]) => k + ' +' + Math.round(v * 100) + ' %'),
    id === 'roi' && b.cracked ? 'Couronne fissurée' : '',
    b.progress?.guard === id ? 'Provocation' : '',
    hostile(id) && !armorOf(b, id) ? 'Vulnérable +25 %' : '',
  ].filter(Boolean)
}
export function UnitInfo({ b, id }: { b: Battle; id: Id }) {
  const a = b.actors[id]
  const slots = slotsOfBattle(b)
  const slotIdx = !hostile(id) ? slots.indexOf(id) : -1
  const line = slotIdx >= 0 && slotIdx < 3 ? 'Avant' : 'Arrière'
  return (
    <div className="info">
      <h3>
        <Portrait id={id} />
        {units[id].name}
      </h3>
      {!hostile(id) && (
        <div>
          {heroes[id].roleGroup} · {heroes[id].job} · {heroes[id].element} · {heroes[id].faction} · {line}
        </div>
      )}
      <p>
        {a.hp} / {units[id].max} PV · Barrière {a.shield}
      </p>
      <p>
        {!hostile(id) && (
          <>
            ATQ {heroes[id].atk}
            {a.atkRate ? ' (+' + Math.round(a.atkRate * 100) + ' %)' : ''} ·{' '}
          </>
        )}
        DEF {a.def ?? units[id].def} · VIT {a.speed}
      </p>
      <div>Jauge {Math.floor(a.gauge)} / 10 000</div>
      {hostile(id) ? (
        <p>
          Faiblesses · {units[id].weaknesses.join(' et ')}
          <br />
          Rupture {armorOf(b, id)} / {id === 'roi' ? 100 : 60}
          <br />
          {units[id].moves.map((m) => m.name).join(' → ')}
          <br />
          {intentDescription(b, id)}
        </p>
      ) : (
        <>
          <p>Ultime {a.ult} / 100</p>
          {!!b.mission?.gear?.[id]?.heal && <div>Soins par carte +{b.mission.gear[id].heal} %</div>}
          <strong>{heroes[id].passive}</strong>
          <div>{passive(id, b.mission?.ascension?.[id])}</div>
          {b.mission?.ascension?.[id] && (
            <small>
              Éveil · Niv. {b.mission.ascension[id].level} ·{' '}
              {b.mission.ascension[id].path === 'nuit'
                ? 'Nuit'
                : b.mission.ascension[id].path === 'aube'
                  ? 'Aube'
                  : 'Sans voie'}
            </small>
          )}
        </>
      )}
      {isMob(id) && (
        <p>
          {id === 'cerf'
            ? 'Ramure désigne le dernier agresseur. Après la marque, une barrière renvoie la flèche et retire 30 de rupture.'
            : id === 'sonneur'
              ? 'Le glas frappe une ligne toutes les trois activations.'
              : id === 'corvin'
                ? 'Pendant la garde, Corvin riposte à la prochaine attaque directe.'
                : ''}
        </p>
      )}
      {statuses(b, id, true).map((x) => (
        <p key={x}>{x}</p>
      ))}
    </div>
  )
}

function intentDescription(b: Battle, id: Parameters<typeof intent>[1]) {
  const m = intent(b, id)
  if (m.skipped) return 'Action interrompue'
  if (m.altar) return 'Vise l’autel !'
  if (m.scope === 'ward') return 'Barrière +' + m.power
  if (m.scope === 'parry') return 'Arme une riposte · 450'
  if (m.scope === 'mark') return 'Ramure · ' + heroes[m.victims[0]].name
  if (m.scope === 'arrow' && id && b.actors[id].reflected) return 'Renvoi · −780 PV'
  if (m.scope === 'heal') return 'Soin · +' + m.power + ' PV'
  if (m.scope === 'summon') return 'Invoque un noyeur'
  const entries = Object.entries(m.direct)
  const effect = m.effect
    ? { slow: ' · Retard', bleed: ' · Saignement', drain: ' · Vol de vie', poison: ' · Poison' }[m.effect]
    : ''
  return (
    (entries.length === 1
      ? heroes[entries[0][0] as Hero].name + ' −' + entries[0][1]
      : (m.scope === 'back' ? 'Arrière' : m.scope === 'front' ? 'Avant' : 'Groupe') +
        ' −' +
        m.power +
        ' brut') + effect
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
        {move.scope === 'all' && <img style={{ width: 73 }} src={supplemental(plus.ultimates.roi)} alt="" />}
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
  const activeTeam = teamOfBattle(b)
  const slots = slotsOfBattle(b)
  const sortedHeroes = [...activeTeam].sort((a, z) => {
    const ia = slots.indexOf(a)
    const iz = slots.indexOf(z)
    const rank = (i: number) => (i >= 3 ? i - 3 : i + 3)
    return rank(ia) - rank(iz)
  })
  const positions: Id[] = [...sortedHeroes, ...opponents(b)]
  return (
    <>
      {positions.map((id) => {
        const boss = hostile(id),
          a = b.actors[id],
          p = projected?.actors[id],
          before = previous?.actors[id]
        const pos = locationOf(b, id),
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
        const sprite = isMob(id)
          ? monsterSprite(id, pose, pos.height)
          : id === 'roi'
            ? art.actors.roi.poses[pose]
            : heroSprite(id, pose, pos.height)
        const armor = armorOf(b, id),
          afterArmor = projected ? armorOf(projected, id) : armor
        const m = isMob(id) && a.hp ? intent(b, id) : null
        const labels = statuses(b, id)
        const hp = p?.hp ?? a.hp
        return (
          <button
            key={id}
            data-unit={id}
            aria-label={units[id].name}
            className={[
              'unit',
              isMob(id) ? 'mob' : '',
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
              {isMob(id) && !sprite.src ? (
                <span className="monster" style={monsterArt(id)} />
              ) : (
                <img src={sprite.src} alt="" draggable="false" />
              )}
            </div>
            {m && isMob(id) && (
              <div className="mob-intent" title={units[id].weaknesses.join(' · ')}>
                <strong>{m.name}</strong>
                <small>{intentDescription(b, id)}</small>
                {id === 'sonneur' && a.move % 3 === 1 && (
                  <small>Glas suivant · {a.move % 6 === 1 ? 'arrière' : 'avant'}</small>
                )}
                <em>{units[id].weaknesses.join(' · ')}</em>
              </div>
            )}
            {boss && b.cracked && <div className="crack">ϟ</div>}
            {valid && (
              <div className="marker">
                <Icon name="target" />
              </div>
            )}
            <div className="bars">
              {boss ? (
                <div className="bossName">
                  {id === 'roi' && <Icon name="fire" />}
                  {units[id].name}
                  {id === 'roi' && <Icon name="wind" />}
                </div>
              ) : null}
              <Meter kind="hp" value={a.hp} max={units[id].max} after={p?.hp} />
              {boss && <Meter kind="armor" value={armor} max={id === 'roi' ? 100 : 60} after={afterArmor} />}
              <span className="health">
                {hp ? hp.toLocaleString('fr-FR') + ' / ' + units[id].max.toLocaleString('fr-FR') : 'K.O.'}
              </span>
              {boss && <span className="resistance">Rupture {afterArmor}</span>}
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
                  <span key={l}>
                    {badge(l)}
                    {l}
                  </span>
                ))}
              </div>
            )}
            {(delta !== 0 || shield !== 0 || (boss && projected && armor !== afterArmor)) && (
              <div className="estimate">
                {!!delta && (
                  <b className={delta > 0 ? 'plus' : ''}>
                    {delta > 0 ? '+' : ''}
                    {delta} PV
                  </b>
                )}
                {!!shield && (
                  <b className="cyan">
                    {shield > 0 ? '+' : ''}
                    {shield} barrière
                  </b>
                )}
                {boss && projected && armor !== afterArmor && (
                  <b className="violet">
                    {afterArmor ? '−' + (armor - afterArmor) + ' rupture' : 'Rupture !'}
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
