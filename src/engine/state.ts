import { formation, order, team, units, king, type Id, type Hero } from '../data/units.ts'
import { cards, deck, type Card } from '../data/cards.ts'

function fighter(id: Id) {
  return {
    hp: units[id].max,
    speed: units[id].speed,
    gauge: 0,
    shield: 0,
    ult: 0,
    revenge: 0,
    burn: [] as number[],
    bleed: [] as number[],
    poison: [] as number[],
    seed: 0,
    boosts: {} as Record<string, number>,
  }
}
export type Fighter = ReturnType<typeof fighter>
export interface Battle {
  seed: number
  rng: number
  actors: Record<Id, Fighter>
  active: Hero
  turn: number
  hand: string[]
  pile: string[]
  discard: string[]
  energy: number
  carry: number
  reacted: boolean
  foresight: boolean
  sap: boolean
  usedUlt: boolean
  oath: number
  taunt: boolean
  armor: number
  move: number
  power: number
  cracked: boolean
  stats: { damage: number; heals: number; shields: number; received: number; breaks: number }
  result: null | 'Victoire' | 'Défaite'
  log: string[]
  elapsed: number
}
export function initial(seed: number): Battle {
  const b: Battle = {
    seed,
    rng: seed,
    actors: Object.fromEntries(order.map((id) => [id, fighter(id)])) as Battle['actors'],
    active: team[0],
    turn: 0,
    hand: [],
    pile: deck.map((c) => c.id),
    discard: [],
    energy: 0,
    carry: 0,
    reacted: false,
    foresight: false,
    sap: false,
    usedUlt: false,
    oath: 0,
    taunt: false,
    armor: 100,
    move: 0,
    power: king.moves[0].power,
    cracked: false,
    stats: { damage: 0, heals: 0, shields: 0, received: 0, breaks: 0 },
    result: null,
    log: [],
    elapsed: 0,
  }
  shuffle(b, b.pile)
  return b
}
export function random(b: Battle) {
  b.rng = (Math.imul(1664525, b.rng) + 1013904223) >>> 0
  return b.rng / 4294967296
}
function shuffle(b: Battle, pile: string[]) {
  for (let i = pile.length - 1; i > 0; i--) {
    const j = Math.floor(random(b) * (i + 1))
    ;[pile[i], pile[j]] = [pile[j], pile[i]]
  }
}
export function draw(b: Battle) {
  function take(match: (c: Card) => boolean) {
    const find = () => b.pile.findIndex((id) => b.actors[cards[id].owner].hp > 0 && match(cards[id]))
    let index = find()
    if (index < 0) {
      shuffle(b, b.discard)
      b.pile.push(...b.discard.splice(0))
      index = find()
    }
    if (index < 0) throw Error('Paquet incomplet')
    b.hand.push(...b.pile.splice(index, 1))
  }
  take((c) => c.owner === b.active && c.slot === 'A')
  take((c) => c.owner === b.active && c.slot !== 'A' && c.cost <= 2)
  while (b.hand.length < 6) take(() => true)
}
export const living = (b: Battle) => team.filter((id) => b.actors[id].hp > 0)
export function next(actors: Battle['actors']): Id {
  let dt = Infinity,
    first: Id = 'roi'
  for (const id of order) {
    const a = actors[id],
      wait = (10000 - a.gauge) / a.speed
    if (a.hp > 0 && wait < dt - 1e-9) {
      first = id
      dt = wait
    }
  }
  for (const a of Object.values(actors)) {
    if (a.hp > 0) a.gauge = Math.min(10000, a.gauge + a.speed * dt)
  }
  actors[first].gauge = 0
  return first
}
export function timeline(b: Battle) {
  const copy = structuredClone(b.actors)
  return Array.from({ length: 5 }, () => next(copy))
}
export function targets(b: Battle, c: Card): Id[] {
  if (c.target === 'enemy') return ['roi']
  if (c.target === 'self') return [c.owner]
  if (c.owner !== b.active) return [b.active]
  return living(b).filter((id) => !(c.target === 'other' || c.exceptSelf) || id !== c.owner)
}
export function blocked(b: Battle, c: Card): string {
  if (b.result) return 'Combat terminé'
  if (!b.actors[c.owner].hp) return 'K.O.'
  if (c.slot === 'U') {
    if (c.owner !== b.active) return 'Hors tour'
    if (b.usedUlt) return 'Ultime utilisé'
    if (b.actors[c.owner].ult < 100) return 'En charge'
  } else if (!b.hand.includes(c.id)) return 'Hors main'
  if (c.owner !== b.active) {
    if (!c.reaction) return 'Hors tour'
    if (b.reacted) return 'Réaction utilisée'
  }
  if (b.energy < c.cost) return 'Énergie insuffisante'
  if (!targets(b, c).length) return 'Aucune cible'
  return ''
}
export function announce(b: Battle) {
  const m = king.moves[b.move % king.moves.length]
  const cycle = Math.floor(b.move / king.moves.length) + 1
  b.power = (m.power * (100 + (b.cracked ? 20 : 0) + 15 * Math.max(0, cycle - 2))) / 100
}
export function intent(b: Battle) {
  const move = king.moves[b.move % king.moves.length]
  const row = (line: readonly (Hero | null)[]) =>
    [line[1], line[0], line[2]].filter((h): h is Hero => !!h && b.actors[h].hp > 0)
  const front = row(formation.front),
    back = row(formation.back)
  const single = b.taunt && b.actors.varek.hp ? ['varek' as const] : [...front, ...back].slice(0, 1)
  const victims =
    move.scope === 'single' ? single : move.scope === 'back' ? (back.length ? back : front) : living(b)
  const direct: Partial<Record<Hero, number>> = {}
  for (const id of victims) {
    const dmg = Math.round((b.power * 1000) / (1000 + Math.max(0, units[id].def)))
    const diverted = b.oath && id !== 'varek' ? Math.floor(dmg / 2) : 0
    direct[id] = (direct[id] ?? 0) + dmg - diverted
    if (diverted) direct.varek = (direct.varek ?? 0) + diverted
  }
  return { ...move, victims, direct, skipped: b.armor === 0 }
}
