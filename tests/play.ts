import { tale, unavailable, createRun, decide, restore, type Decision } from '../src/expedition/run.ts'
import { resolve, preview } from '../src/engine/combat.ts'
import { blocked, targets, cardFor, type Battle } from '../src/engine/state.ts'
import { ultimate } from '../src/data/cards.ts'
import { hostile, units, type Id } from '../src/data/units.ts'

function choose(b: Battle) {
  let best = 0,
    action: null | { cardId: string; target: Id } = null
  for (const c of [ultimate(b.active), ...b.hand.map((id) => cardFor(b, id))]) {
    if (blocked(b, c)) continue
    for (const id of targets(b, c)) {
      const p = preview(b, c, id).state
      const damage = p.stats.damage - b.stats.damage
      const value =
        (c.slot === 'U' ? 10000 : 0) +
        damage * 3 +
        (p.stats.heals - b.stats.heals) * 0.95 +
        (p.stats.shields - b.stats.shields) * 0.4 +
        (hostile(id) ? (p.actors[id].hp === 0 ? 300 : 0) + 100 * (1 - b.actors[id].hp / units[id].max) : 0) +
        (c.boost ? 80 : 0) +
        (c.delay ? 30 : 0) +
        (c.change ? 20 : 0) +
        (c.taunt ? 110 : 0) +
        (c.burn ?? 0) * 80
      if (value > best) {
        best = value
        action = { cardId: c.id, target: id }
      }
    }
  }
  return action
}
export function simulate(seed: number) {
  let r = createRun(seed)
  const steps = []
  for (let i = 0; i < 800 && r.screen !== 'end'; i++) {
    if (r.b && !r.b.result) {
      const action = choose(r.b)
      steps.push({ play: action })
      r.b = resolve(r.b, action).state
    } else {
      const d: Decision =
        r.screen === 'map'
          ? { type: 'enter' }
          : r.screen === 'battle'
            ? { type: 'finish' }
            : r.screen === 'event'
              ? { type: 'choose', index: tale(r).options.findIndex((c) => !unavailable(r, c) && !c.gift) }
              : { type: 'take', id: r.offers[0] }
      steps.push(d)
      r = decide(r, d)
    }
    r = restore(JSON.stringify(r))!
  }
  return { steps, r }
}
