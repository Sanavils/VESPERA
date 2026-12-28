import { cards, ultimate, type Card } from '../data/cards.ts'
import { heroes, king, team, units, type Id, type Hero } from '../data/units.ts'
import {
  announce,
  blocked,
  draw,
  initial,
  intent,
  living,
  next,
  random,
  targets,
  type Battle,
  type Fighter,
} from './state.ts'

type Roll = 'normal' | 'critical' | 'play'
type Kind = 'hit' | 'heal' | 'shield' | 'spell' | 'status' | 'break' | 'ultimate' | 'pass'
export type Frame = { state: Battle; source: Id; kind: Kind; title: string; affected: Id[] }
type Queue = Frame[]
function record(b: Battle, q: Queue, source: Id, kind: Kind, title: string, affected: Id[]) {
  b.log = [title, ...b.log].slice(0, 40)
  q.push({ state: structuredClone(b), source, kind, title, affected })
}
function ended(b: Battle) {
  if (!b.actors.roi.hp) b.result = 'Victoire'
  else if (!living(b).length) b.result = 'Défaite'
  return !!b.result
}
function damage(b: Battle, id: Id, amount: number) {
  const a = b.actors[id]
  const absorbed = Math.min(a.shield, amount)
  a.shield -= absorbed
  const lost = Math.min(a.hp - (id === 'varek' && b.oath ? 1 : 0), amount - absorbed)
  a.hp -= lost
  if (id === 'roi') {
    b.stats.damage += lost
    if (a.hp < king.max / 2) b.cracked = true
  } else b.stats.received += lost
  return lost
}
function charge(a: Fighter, n: number) {
  a.ult = Math.min(100, a.ult + n)
}
function addStacks(old: number[], n: number) {
  return old.concat(Array(n).fill(3)).slice(-5)
}
export function tick(b: Battle, id: Id) {
  const a = b.actors[id]
  const expire = (v: number[]) => v.map((t) => t - 1).filter((t) => t > 0)
  const amount = a.burn.length * 35 + a.bleed.length * 30 + a.poison.length * 30
  if (amount) damage(b, id, amount)
  a.burn = expire(a.burn)
  a.bleed = expire(a.bleed)
  a.poison = expire(a.poison)
  a.seed = Math.max(0, a.seed - 1)
  return amount
}
function strike(b: Battle, owner: Hero, coefficient: number, bonus: number, roll: Roll) {
  const source = b.actors[owner]
  const power = 1 + bonus + Object.values(source.boosts).reduce((a, v) => a + v, 0)
  const crit = roll === 'play' ? random(b) < 0.12 : roll === 'critical'
  const value = Math.round(
    ((heroes[owner].atk * coefficient * power * 1000) / (1000 + Math.max(0, king.def))) *
      (crit ? 1.5 : 1) *
      (b.armor ? 1 : 1.25),
  )
  source.boosts = {}
  damage(b, 'roi', value)
  return { value, crit }
}
function vengeance(b: Battle, roll: Roll) {
  const v = b.actors.varek
  if (v.hp && ++v.revenge >= 5) {
    v.revenge -= 5
    return strike(b, 'varek', 1.8, 0, roll).value
  }
  return 0
}
function support(b: Battle, c: Card, id: Hero) {
  const a = b.actors[id],
    max = heroes[id].max
  if (c.shield) {
    const gain = Math.min(c.shield, Math.floor(max / 2) - a.shield)
    a.shield += gain
    b.stats.shields += gain
  }
  if (c.heal || c.healRate) {
    const sap = !b.sap && a.hp < max * 0.4
    if (sap) b.sap = true
    const gain = Math.min(max - a.hp, Math.round((c.heal ?? max * c.healRate!) * (sap ? 1.3 : 1)))
    a.hp += gain
    b.stats.heals += gain
  }
  if (c.change) a.gauge = Math.min(10000, a.gauge + c.change)
  if (c.boost) a.boosts[c.name] = c.boost
  if (c.cleanse) {
    a.burn = []
    a.bleed = []
    a.poison = []
  }
}
// Both previews and actual plays use this resolver. Only a confirmed play rolls.
function apply(b: Battle, c: Card, target: Id, roll: Roll) {
  const source = b.actors[c.owner],
    enemy = b.actors.roi,
    ult = c.slot === 'U'
  const affected = c.target === 'team' ? targets(b, c) : [target]
  if (ult) {
    source.ult = 0
    b.usedUlt = true
  } else {
    b.energy -= c.cost
    b.hand.splice(b.hand.indexOf(c.id), 1)
    b.discard.push(c.id)
    charge(source, 25 + (c.charge ?? 0))
    if (c.owner !== b.active) {
      b.reacted = true
      if (!b.foresight && b.actors.soren.hp) {
        b.energy = Math.min(5, b.energy + 1)
        b.foresight = true
      }
    }
  }
  let hit = 0,
    crit = false,
    bonus = 0,
    echo = 0,
    counter = 0
  if (c.hit) {
    const consumed = Math.min(c.consume ?? 0, enemy.burn.length)
    bonus =
      (source.shield ? (c.onShield ?? 0) : 0) + (enemy.burn.length ? (c.onBurn ?? 0) : 0) + 0.25 * consumed
    const strikeResult = strike(b, c.owner, c.hit, bonus, roll)
    hit = strikeResult.value
    crit = strikeResult.crit
    enemy.burn.splice(0, consumed)
    const element = heroes[c.owner].element
    let burn = c.burn ?? 0
    if (element === 'Feu' && enemy.seed) {
      enemy.seed = 0
      burn += 2
    } else if (element === 'Vent' && enemy.burn.length) {
      echo = 35 * enemy.burn.length
      damage(b, 'roi', echo)
    }
    if (burn) {
      enemy.burn = addStacks(enemy.burn, burn)
      if (!ult && c.owner === 'lilith') charge(source, 5)
    }
    if (c.bleed) enemy.bleed = addStacks(enemy.bleed, c.bleed)
    if (c.seed) enemy.seed = 2
    if (!ult && b.armor) {
      b.armor = Math.max(0, b.armor - (king.weaknesses.includes(element) ? 20 : 5) - (c.extraBreak ?? 0))
      if (!b.armor) b.stats.breaks++
    }
  }
  if (c.revenge) counter = vengeance(b, roll)
  if (c.delay) enemy.gauge = Math.max(0, enemy.gauge - c.delay)
  if (c.taunt) b.taunt = true
  if (c.oath) b.oath = 3 // la fin du tour en cours n'est pas une activation suivante
  if (c.sacrifice) source.hp = Math.max(1, source.hp - Math.round(source.hp * c.sacrifice))
  for (const id of affected) if (id !== 'roi') support(b, c, id)
  ended(b)
  return { hit, crit, bonus, echo, counter, affected }
}
export function preview(state: Battle, c: Card, id: Id, critical = false) {
  const b = structuredClone(state)
  return { state: b, ...apply(b, c, id, critical ? 'critical' : 'normal') }
}
function enemyTurn(b: Battle, q: Queue) {
  const { name, direct, skipped, scope } = intent(b)
  const affected = team.filter((id) => direct[id])
  let counter = 0
  if (skipped) b.armor = 100
  else {
    if (scope === 'single') b.taunt = false
    for (const id of affected) {
      damage(b, id, direct[id]!)
      charge(b.actors[id], 10)
    }
    if (affected.includes('varek')) counter = vengeance(b, 'play')
  }
  b.move++
  announce(b)
  ended(b)
  const detail = affected.map((id) => heroes[id].name + ' −' + direct[id]).join(' · ')
  record(
    b,
    q,
    'roi',
    skipped ? 'break' : 'hit',
    skipped ? name + ' interrompu' : name + ' · ' + detail + (counter ? ' · Riposte −' + counter : ''),
    skipped ? ['roi'] : counter ? [...affected, 'roi'] : affected,
  )
}
function advance(b: Battle, q: Queue) {
  while (!b.result) {
    const id = next(b.actors)
    const amount = tick(b, id)
    if (amount) {
      ended(b)
      record(b, q, id, 'status', units[id].name + ' · Effets périodiques −' + amount, [id])
      if (b.result) return
      if (!b.actors[id].hp) continue
    }
    if (id === 'roi') {
      enemyTurn(b, q)
      continue
    }
    b.active = id
    b.turn++
    b.energy = 3 + b.carry
    b.carry = 0
    b.reacted = b.usedUlt = b.sap = false
    draw(b)
    return
  }
}
export function start(seed: number): Battle {
  const b = initial(seed)
  advance(b, [])
  return b
}
export function resolve(state: Battle, action: { cardId: string; target: Id } | null) {
  const b = structuredClone(state),
    frames: Queue = []
  const result = { state: b, frames }
  if (b.result) return result
  if (action) {
    const c = cards[action.cardId]
    if (!c || blocked(b, c) || !targets(b, c).includes(action.target)) return result
    const armor = b.armor
    const { crit, hit, counter, echo, affected } = apply(b, c, action.target, 'play')
    const kind = c.slot === 'U' ? 'ultimate' : c.hit ? 'hit' : c.heal ? 'heal' : c.shield ? 'shield' : 'spell'
    const title =
      heroes[c.owner].name +
      ' · ' +
      c.name +
      (hit ? ' −' + hit + (crit ? ' critique' : '') : '') +
      (echo ? ' · Vent −' + echo : '') +
      (counter ? ' · Serment −' + counter : '') +
      (armor && !b.armor ? ' · Rupture !' : '')
    record(b, frames, c.owner, kind, title, affected)
    if (b.result || !blocked(b, ultimate(b.active)) || b.hand.some((id) => !blocked(b, cards[id])))
      return result
  }
  if (b.active === 'varek' && b.oath) b.oath--
  b.carry = Math.min(2, b.energy)
  b.energy = 0
  b.discard.push(...b.hand.splice(0))
  if (!action) record(b, frames, b.active, 'pass', 'Fin du tour · ' + heroes[b.active].name, [])
  advance(b, frames)
  return result
}
