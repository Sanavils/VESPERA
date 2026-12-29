import { cards, ultimate, type Card } from '../data/cards.ts'
import type { Mission } from '../data/challenges.ts'
import { instances, type Enemy } from '../data/enemies.ts'
import { hostile, heroes, king, team, units, type Id, type Hero } from '../data/units.ts'
import {
  announce,
  foes,
  opponents,
  has,
  rule,
  setWave,
  fighter,
  armorOf,
  cardFor,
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
  if (rule(b, 'intact') && living(b).length < 4) b.progress.failed = 'Un Éveillé est tombé.'
  if (rule(b, 'break') && !b.progress.broken && !b.actors[b.mission!.waves[0][0]].hp)
    b.progress.failed = 'Cible éliminée sans rupture.'
  if (
    rule(b, 'healthy') &&
    !foes(b).length &&
    living(b).filter((h) => b.actors[h].hp > heroes[h].max / 2).length < 2
  )
    b.progress.failed = 'Moins de deux héros au-dessus de 50 % de PV.'
  if (b.progress?.failed || !living(b).length) b.result = 'Défaite'
  else if (
    (!foes(b).length && !b.mission?.waves[b.progress.wave + 1]) ||
    (rule(b, 'endure') && b.progress.attacks >= 3)
  )
    b.result = 'Victoire'
  return !!b.result
}
function reinforcements(b: Battle, q: Queue) {
  if (b.result || foes(b).length) return
  setWave(b, b.progress.wave + 1)
  record(b, q, foes(b)[0], 'pass', 'Renforts · Vague ' + (b.progress.wave + 1), [])
}
function damage(b: Battle, id: Id, amount: number) {
  const a = b.actors[id]
  const absorbed = Math.min(a.shield, amount)
  a.shield -= absorbed
  const lost = Math.min(a.hp - (id === 'varek' && b.oath ? 1 : 0), amount - absorbed)
  a.hp -= lost
  if (hostile(id)) {
    b.stats.damage += lost
    if (id === 'roi' && a.hp < king.max / 2) b.cracked = true
    if (lost && !a.hp) {
      if (b.progress) b.progress.kills++
      if (has(b, 'crane') && b.progress.kills === 1) for (const h of living(b)) heal(b, h, 100, false)
      // Un mort sort de la liste avant toute propagation, chaque cible ne peut exploser qu’une fois.
      if (a.burn.length && has(b, 'couronne')) for (const other of foes(b)) damage(b, other, 150)
    }
  } else {
    b.stats.received += lost
    if (
      a.hp > 0 &&
      a.hp < heroes[id].max * 0.3 &&
      a.hp + lost >= heroes[id].max * 0.3 &&
      has(b, 'lys') &&
      !b.progress.lys
    ) {
      b.progress.lys = true
      barrier(b, id, 250)
    }
  }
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
  const amount =
    a.burn.length * (hostile(id) && has(b, 'flamme') ? 50 : 35) + a.bleed.length * 30 + a.poison.length * 30
  if (amount) damage(b, id, amount)
  a.burn = expire(a.burn)
  a.bleed = expire(a.bleed)
  a.poison = expire(a.poison)
  a.seed = Math.max(0, a.seed - 1)
  return amount
}
function barrier(b: Battle, id: Hero, value: number) {
  const a = b.actors[id]
  const gain = Math.min(value, Math.floor(heroes[id].max / 2) - a.shield)
  a.shield += gain
  b.stats.shields += gain
  if (gain > 0) for (const f of foes(b)) if (b.actors[f].mark === id) b.actors[f].reflected = true
}
function heal(b: Battle, id: Hero, base: number, card: boolean) {
  const a = b.actors[id]
  const amount = base + (has(b, 'graine') && !a.firstHeal ? 80 : 0)
  const gain = Math.min(heroes[id].max - a.hp, amount)
  if (gain) a.firstHeal = true
  if (has(b, 'coeur')) barrier(b, id, amount - gain)
  a.hp += gain
  b.stats.heals += gain
  if (card && gain && has(b, 'evangile') && !b.progress.evangile && foes(b).length) {
    b.progress.evangile = true
    damage(b, foes(b)[0], 90)
  }
}
function fracture(b: Battle, id: Enemy, value: number) {
  const before = armorOf(b, id),
    after = Math.max(0, before - value)
  if (!before) return
  if (id === 'roi') b.armor = after
  else b.actors[id].armor = after
  if (!after) {
    if (!b.stats.breaks && has(b, 'cloches')) b.progress.cloches = true
    b.stats.breaks++
    if (id === b.mission?.waves[0][0]) b.progress.broken = true
    if (b.progress?.guard === id) b.progress.guard = undefined
    b.actors[id].parry = false
  }
}
function ignite(b: Battle, a: Fighter, n: number) {
  a.burn = addStacks(a.burn, n + (has(b, 'cierge') && !a.firstBurn ? 1 : 0))
  a.firstBurn = true
}
function strike(b: Battle, id: Enemy, owner: Hero, coefficient: number, bonus: number, roll: Roll) {
  const source = b.actors[owner]
  const power = 1 + bonus + Object.values(source.boosts).reduce((a, v) => a + v, 0)
  const crit = roll === 'play' ? random(b) < (has(b, 'epee') ? 0.27 : 0.12) : roll === 'critical'
  const value = Math.round(
    ((heroes[owner].atk * coefficient * power * 1000) /
      (1000 + Math.max(0, b.actors[id].def ?? units[id].def))) *
      (crit ? (has(b, 'pacte') ? 2 : 1.5) : 1) *
      (has(b, 'gant') && !b.progress.gant ? 1.2 : 1) *
      (has(b, 'pierre') ? 1.08 : 1) *
      (has(b, 'vieilleLame') && b.actors[id].hp < units[id].max / 2 ? 1.3 : 1) *
      (armorOf(b, id) ? 1 : 1.25),
  )
  if (b.progress) {
    b.progress.lastHit = owner
    b.progress.gant = true
    if (crit && has(b, 'lame') && !b.progress.lame) {
      b.progress.lame = true
      b.actors[id].bleed = addStacks(b.actors[id].bleed, 1)
    }
  }
  source.boosts = {}
  damage(b, id, value)
  return { value, crit }
}
function vengeance(b: Battle, roll: Roll, id: Enemy) {
  const v = b.actors.varek
  if (v.hp && ++v.revenge >= 5) {
    v.revenge -= 5
    return strike(b, id, 'varek', 1.8, 0, roll).value
  }
  return 0
}
function support(b: Battle, c: Card, id: Hero) {
  const a = b.actors[id],
    max = heroes[id].max
  if (c.shield) {
    barrier(b, id, Math.round(c.shield * (has(b, 'spectre') ? 1.25 : 1)))
  }
  if (c.heal || c.healRate) {
    const sap = !b.sap && a.hp < max * 0.4
    if (sap) b.sap = true
    heal(
      b,
      id,
      Math.round((c.heal ?? max * c.healRate!) * (sap ? 1.3 : 1) * (has(b, 'ancienLys') ? 1.25 : 1)),
      true,
    )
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
    ult = c.slot === 'U'
  const affected: Id[] = c.area ? foes(b) : c.target === 'team' ? targets(b, c) : [target]
  if (ult) {
    source.ult = 0
    b.usedUlt = true
  } else {
    b.energy -= c.cost
    b.hand.splice(b.hand.indexOf(c.id), 1)
    b.discard.push(c.id)
    charge(source, 25 + (has(b, 'lune') ? 5 : 0) + (c.charge ?? 0))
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
    const boosts = source.boosts
    for (const id of affected.filter(hostile)) {
      const enemy = b.actors[id]
      if (!enemy.hp) continue
      source.boosts = boosts
      const consumed = Math.min(c.consume ?? 0, enemy.burn.length)
      bonus =
        (source.shield ? (c.onShield ?? 0) : 0) + (enemy.burn.length ? (c.onBurn ?? 0) : 0) + 0.25 * consumed
      const strikeResult = strike(b, id, c.owner, c.hit, bonus, roll)
      if (id === target) {
        hit = strikeResult.value
        crit = strikeResult.crit
      }
      enemy.burn.splice(0, consumed)
      const element = heroes[c.owner].element
      let burn = c.burn ?? 0
      if (element === 'Feu' && enemy.seed) {
        enemy.seed = 0
        burn += 2
      } else if (element === 'Vent' && enemy.burn.length) {
        echo = 35 * enemy.burn.length
        damage(b, id, echo)
        if (c.spread)
          for (const other of foes(b))
            if (other !== id) {
              ignite(b, b.actors[other], 1)
              affected.push(other)
            }
      }
      if (burn) {
        ignite(b, enemy, burn)
        if (!ult && c.owner === 'lilith') charge(source, 5)
      }
      if (c.bleed) enemy.bleed = addStacks(enemy.bleed, c.bleed)
      if (c.seed) enemy.seed = 2
      if (!ult)
        fracture(
          b,
          id,
          (units[id].weaknesses.includes(element) ? 20 : 5) + (c.extraBreak ?? 0) + (has(b, 'ronce') ? 5 : 0),
        )
      if (enemy.hp && enemy.parry && source.hp) {
        enemy.parry = false
        damage(b, c.owner, Math.round(450000 / (1000 + heroes[c.owner].def)))
        if (!affected.includes(c.owner)) affected.push(c.owner)
      }
    }
  }
  if (c.revenge && hostile(target)) counter = vengeance(b, roll, target)
  if (c.delay)
    for (const id of hostile(target) ? [target] : foes(b)) {
      const enemy = b.actors[id]
      enemy.gauge = Math.max(0, enemy.gauge - c.delay)
      if (!affected.includes(id)) affected.push(id)
    }
  if (c.taunt) b.taunt = true
  if (c.oath) b.oath = 3 // la fin du tour en cours n'est pas une activation suivante
  if (c.sacrifice) source.hp = Math.max(1, source.hp - Math.round(source.hp * c.sacrifice))
  for (const id of affected) if (!hostile(id)) support(b, c, id)
  ended(b)
  return { hit, crit, bonus, echo, counter, affected }
}
export function preview(state: Battle, c: Card, id: Id, critical = false) {
  const b = structuredClone(state)
  return { state: b, ...apply(b, c, id, critical ? 'critical' : 'normal') }
}

function enemyTurn(b: Battle, q: Queue, id: Enemy) {
  const m = intent(b, id)
  const a = b.actors[id]
  const affected: Id[] = team.filter((h) => m.direct[h])
  let detail = '',
    counter = 0
  if (b.progress?.guard === id) b.progress.guard = undefined
  a.parry = false
  if (m.skipped) {
    if (id === 'roi') b.armor = 100
    else a.armor = 60
    if (a.species === 'cerf') {
      a.mark = undefined
      a.reflected = false
    }
    affected.push(id)
  } else if (m.scope === 'mark') {
    a.mark = m.victims[0]
    a.reflected = false
    detail = heroes[a.mark].name + ' marqué'
  } else if (m.scope === 'arrow' && a.reflected) {
    a.mark = undefined
    a.reflected = false
    damage(b, id, 780)
    fracture(b, id, 30)
    affected.splice(0, affected.length, id)
    detail = 'Flèche renvoyée · −780'
  } else if (m.scope === 'parry') {
    a.parry = true
    detail = '450 à la prochaine attaque'
  } else if (m.altar) b.progress.failed = 'L’autel a été profané.'
  else if (m.scope === 'ward') {
    b.actors[m.patient].shield = Math.min(
      Math.floor(units[m.patient].max / 2),
      b.actors[m.patient].shield + m.power,
    )
    affected.push(m.patient)
    detail = units[m.patient].name + ' · +' + m.power + ' barrière'
  } else if (m.scope === 'heal') {
    const other = m.patient
    const patient = b.actors[other]
    const amount = Math.min(units[other].max - patient.hp, m.power)
    patient.hp += amount
    affected.push(other)
    detail = units[other].name + ' +' + amount
  } else if (m.scope === 'summon') {
    const dead = opponents(b).find((h) => !b.actors[h].hp)
    if (dead) delete b.actors[dead]
    const add = instances([...opponents(b), 'noyeur']).at(-1)!
    b.actors[add] = fighter(add)
    b.progress.summoned = true
    affected.push(add)
    detail = units[add].name
  } else {
    if (rule(b, 'break') && a.move === 1 && id === b.mission!.waves[0][0] && !b.progress.broken)
      b.progress.failed = 'L’attaque chargée a abouti.'
    if (['single', 'weak', 'frontWeak', 'fast', 'rearFast'].includes(m.scope)) b.taunt = false
    if (m.scope === 'arrow') {
      a.mark = undefined
      a.reflected = false
    }
    if (b.progress) b.progress.attacks++
    detail = affected.map((h) => units[h].name + ' −' + m.direct[h as Hero]).join(' · ')
    for (const h of affected) {
      if (hostile(h)) continue
      const u = b.actors[h]
      let lost = 0
      const hits = m.hits ?? 1
      for (let i = 0; i < hits && u.hp && a.hp; i++) {
        const split = Math.floor(m.direct[h]! / hits) + (i < m.direct[h]! % hits ? 1 : 0)
        const reflect = u.shield > 0 && split >= u.shield && has(b, 'miroir') && !b.progress.miroir
        lost += damage(b, h, split)
        charge(u, 10)
        if (reflect) {
          b.progress.miroir = true
          damage(b, id, 160)
          affected.push(id)
        }
      }
      if (m.effect === 'slow') u.gauge = Math.max(0, u.gauge - 1200)
      if (m.effect === 'poison' || m.effect === 'bleed') u[m.effect] = addStacks(u[m.effect], 1)
      if (m.effect === 'drain') a.hp = Math.min(units[id].max, a.hp + lost)
    }
    if (affected.includes('varek') && a.hp)
      for (let i = 0; i < (m.hits ?? 1); i++) counter += vengeance(b, 'play', id)
    if (counter) affected.push(id)
  }
  if (id === 'roi') {
    b.move++
    announce(b)
  } else a.move++
  ended(b)
  record(
    b,
    q,
    id,
    m.skipped ? 'break' : 'hit',
    m.skipped ? m.name + ' interrompu' : m.name + ' · ' + detail + (counter ? ' · Riposte −' + counter : ''),
    affected,
  )
}
function advance(b: Battle, q: Queue) {
  while (!b.result) {
    reinforcements(b, q)
    const bonus =
      has(b, 'sablier') &&
      !b.progress.bonus &&
      b.progress.natural > 0 &&
      b.progress.natural % 5 === 0 &&
      b.actors[b.active].hp > 0
    const id = bonus ? b.active : next(b.actors)
    if (bonus) b.progress.bonus = true
    const amount = tick(b, id)
    if (amount) {
      ended(b)
      record(b, q, id, 'status', units[id].name + ' · Effets périodiques −' + amount, [id])
      if (b.result) return
      if (!b.actors[id].hp) continue
    }
    if (hostile(id)) {
      enemyTurn(b, q, id)
      continue
    }
    b.active = id
    b.turn++
    if (rule(b, 'rush') && b.turn >= 8) {
      b.progress.failed = 'Huitième activation atteinte.'
      b.result = 'Défaite'
      return
    }
    if (b.progress) {
      b.progress.bonus = bonus
      if (!bonus) b.progress.natural++
    }
    b.energy = Math.min(
      5,
      (rule(b, 'curse') ? 2 : 3) +
        b.carry +
        (b.turn === 1 && has(b, 'aube') ? 2 : 0) +
        (b.turn % 3 === 0 && has(b, 'sceau') ? 1 : 0),
    )
    if (b.progress) {
      if (b.progress.cloches) b.energy = Math.min(5, b.energy + 1)
      b.progress.cloches = b.progress.lame = b.progress.evangile = false
    }
    b.carry = 0
    b.reacted = b.usedUlt = b.sap = false
    draw(b)
    return
  }
}
export function start(seed: number, mission?: Mission): Battle {
  const b = initial(seed, mission)
  advance(b, [])
  return b
}
export function resolve(state: Battle, action: { cardId: string; target: Id } | null) {
  const b = structuredClone(state),
    frames: Queue = []
  const result = { state: b, frames }
  if (b.result) return result
  if (action) {
    const c = cards[action.cardId] && cardFor(b, action.cardId)
    if (!c || blocked(b, c) || !targets(b, c).includes(action.target)) return result
    const breaks = b.stats.breaks
    const { crit, hit, counter, echo, affected } = apply(b, c, action.target, 'play')
    const kind = c.slot === 'U' ? 'ultimate' : c.hit ? 'hit' : c.heal ? 'heal' : c.shield ? 'shield' : 'spell'
    const title =
      heroes[c.owner].name +
      ' · ' +
      c.name +
      (hit ? ' −' + hit + (crit ? ' critique' : '') : '') +
      (echo ? ' · Vent −' + echo : '') +
      (counter ? ' · Serment −' + counter : '') +
      (b.stats.breaks > breaks ? ' · Rupture !' : '')
    record(b, frames, c.owner, kind, title, affected)
    reinforcements(b, frames)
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
