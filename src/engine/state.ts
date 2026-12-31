import { opening, passives } from '../ascension/progression.ts'
import { instances, species, type Enemy, type Move } from '../data/enemies.ts'
import type { Mission, Rule } from '../data/challenges.ts'
import type { Relic } from '../data/relics.ts'
import {
  defaultSlots,
  heroes,
  hostile,
  king,
  teamOf,
  units,
  type Hero,
  type Id,
  type Slots,
} from '../data/units.ts'
import { cards, deckFor, raised, type Card } from '../data/cards.ts'
import { computeSynergies, type SynergyBonus } from '../profile/rules.ts'

export function fighter(id: Id) {
  return {
    hp: units[id].max,
    def: units[id].def,
    species: hostile(id) && id !== 'roi' ? species(id) : id,
    firstHeal: false,
    firstBurn: false,
    mark: undefined as Hero | undefined,
    reflected: false,
    parry: false,
    blessed: false,
    atkRate: 0,
    armor: 60,
    move: 0,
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
  mission?: Mission
  slots: Slots
  team: Hero[]
  synergies: SynergyBonus[]
  progress: {
    lastHit?: Hero
    cloches?: boolean
    miroir?: boolean
    gant?: boolean
    lame?: boolean
    evangile?: boolean
    lys?: boolean
    wave: number
    kills: number
    attacks: number
    broken: boolean
    failed?: string
    natural: number
    bonus: boolean
    guard?: Enemy
    summoned: boolean
  }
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
  kaelArmed?: boolean
  nyxMark?: Enemy
  nyxRefunded?: boolean
  estherUsed?: boolean
  carmillaUsed?: boolean
  omen?: { enemy: Enemy; active: boolean }
  omenEnergy?: boolean
  armor: number
  move: number
  power: number
  cracked: boolean
  stats: { damage: number; heals: number; shields: number; received: number; breaks: number }
  result: null | 'Victoire' | 'Défaite'
  log: string[]
  elapsed: number
}
export function initial(seed: number, mission?: Mission, slotsInput?: Slots): Battle {
  const slots: Slots = [...(mission?.slots ?? slotsInput ?? defaultSlots)] as Slots
  const activeTeam = teamOf(slots)
  const synergies = mission || slotsInput ? computeSynergies(slots) : []
  const order: Id[] = mission ? [...activeTeam] : [...activeTeam, 'roi']
  const b: Battle = {
    mission,
    slots,
    team: activeTeam,
    synergies,
    progress: { wave: 0, kills: 0, attacks: 0, broken: false, natural: 0, bonus: false, summoned: false },
    seed,
    rng: seed,
    actors: Object.fromEntries(order.map((id) => [id, fighter(id)])) as Battle['actors'],
    active: activeTeam[0],
    turn: 0,
    hand: [],
    pile: deckFor(activeTeam).map((c) => c.id),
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
  if (mission) {
    setWave(b, 0)
    const vanguard =
      activeTeam.find((id) => id === 'varek') ??
      activeTeam.find((id) => heroes[id].roleGroup === 'Tank') ??
      activeTeam[0]
    for (const id of activeTeam) {
      const a = b.actors[id]
      if (has(b, 'prisme')) a.ult = 15
      if (has(b, 'ailes') && id === vanguard) a.gauge = 1500
      if (has(b, 'lierre')) {
        a.shield += 80
        b.stats.shields += 80
      }
      if (has(b, 'masque') && id === vanguard) {
        a.shield += 200
        b.stats.shields += 200
      }
      if (has(b, 'cuirasse')) {
        a.shield = Math.max(a.shield, 110)
        b.stats.shields += 110
      }
      if (has(b, 'bottes')) a.speed += 8
      if (has(b, 'livre')) {
        a.ult = 60
        a.hp = Math.round(a.hp * 0.9)
      }
    }
  }
  // Application unique des synergies par famille (rôle, faction, affinité) à l’initialisation du combat.
  for (const syn of synergies) {
    for (const id of syn.targets) {
      const a = b.actors[id]
      if (!a) continue
      if (syn.prop === 'roleGroup') a.atkRate = syn.value / 100
      else if (syn.prop === 'faction') {
        const gain = Math.min(syn.value, Math.floor(heroes[id].max / 2) - a.shield)
        if (gain > 0) {
          a.shield += gain
          b.stats.shields += gain
        }
      } else if (syn.prop === 'element') {
        a.ult = Math.min(100, a.ult + syn.value)
      }
    }
  }
  if (mission?.gear) {
    for (const id of activeTeam) {
      const bonus = mission.gear[id]
      const a = b.actors[id]
      a.atkRate += bonus.atk / 100
      a.speed += bonus.speed
      a.ult = Math.min(100, a.ult + bonus.ult)
      const gain = Math.max(0, Math.min(bonus.shield, Math.floor(heroes[id].max / 2) - a.shield))
      a.shield += gain
      b.stats.shields += gain
    }
  }
  if (mission?.ascension) {
    for (const id of activeTeam) {
      const bonus = opening(mission.ascension[id])
      const a = b.actors[id]
      a.speed += bonus.speed
      a.ult = Math.min(100, a.ult + bonus.ult)
      const gain = Math.max(0, Math.min(bonus.shield, Math.floor(heroes[id].max / 2) - a.shield))
      a.shield += gain
      b.stats.shields += gain
    }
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
    const find = () => b.pile.findIndex((id) => (b.actors[cards[id].owner]?.hp ?? 0) > 0 && match(cards[id]))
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
export const teamOfBattle = (b: Battle): Hero[] =>
  b.team ?? (Object.keys(b.actors) as Id[]).filter((id): id is Hero => !hostile(id))
export const slotsOfBattle = (b: Battle): Slots => b.slots ?? defaultSlots
export const living = (b: Battle) => teamOfBattle(b).filter((id) => (b.actors[id]?.hp ?? 0) > 0)
export function next(actors: Battle['actors']): Id {
  let dt = Infinity,
    first: Id = (Object.keys(actors) as Id[])[0] ?? 'roi'
  for (const id of Object.keys(actors) as Id[]) {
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
  const extra = has(b, 'sablier') && !b.progress.bonus && b.progress.natural % 5 === 0
  return Array.from({ length: 5 }, (_, i) => (!i && extra ? b.active : next(copy)))
}
export function nextEnemyInOrder(b: Battle): Enemy | undefined {
  const aliveFoes = foes(b)
  if (!aliveFoes.length) return undefined
  const copy = structuredClone(b.actors)
  for (let i = 0; i < 16; i++) {
    const id = next(copy)
    if (hostile(id) && copy[id].hp > 0) return id
  }
  return aliveFoes[0]
}
export function targets(b: Battle, c: Card): Id[] {
  if (c.target === 'enemy') {
    const guard = b.progress?.guard
    return guard && b.actors[guard]?.hp && !c.area ? [guard] : foes(b)
  }
  if (c.target === 'self') return [c.owner]
  if (c.owner !== b.active) return [b.active]
  return living(b).filter((id) => !(c.target === 'other' || c.exceptSelf) || id !== c.owner)
}
export function blocked(b: Battle, c: Card): string {
  if (b.result) return 'Combat terminé'
  if (!b.actors[c.owner]?.hp) return 'K.O.'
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

export const has = (b: Battle, key: Relic) => !!b.mission?.relics.includes(key)
export const rule = (b: Battle, key: Rule) => !!b.mission?.rules.includes(key)
export const cardFor = (b: Battle, id: string) => raised(cards[id], b.mission?.ranks)
export const opponents = (b: Battle) => (Object.keys(b.actors) as Id[]).filter(hostile)
export const foes = (b: Battle) => opponents(b).filter((id) => b.actors[id].hp > 0)
export const armorOf = (b: Battle, id: Id) => (id === 'roi' ? b.armor : (b.actors[id]?.armor ?? 0))
export function setWave(b: Battle, index: number) {
  for (const id of opponents(b)) delete b.actors[id]
  b.progress.wave = index
  b.progress.guard = undefined
  b.progress.summoned = false
  b.nyxMark = undefined
  if (b.omen && !b.actors[b.omen.enemy]) b.omen = undefined
  for (const id of instances(b.mission!.waves[index])) b.actors[id] = fighter(id)
  if (rule(b, 'break')) b.actors[b.mission!.waves[index][0]].armor = 35
}
export function intent(b: Battle, id: Enemy = 'roi') {
  const a = b.actors[id],
    moves = units[id].moves
  let move: Move =
    id === 'roi'
      ? ({ ...king.moves[b.move % king.moves.length], power: b.power } as Move)
      : (moves[a.move % moves.length] as Move)
  if (a.species === 'sonneur' && a.move % 6 === 5) move = { ...move, scope: 'front' }
  const partners = foes(b)
    .filter((x) => x !== id)
    .sort((x, y) => units[y].max - b.actors[y].hp - (units[x].max - b.actors[x].hp))
  const patient = partners[0]
  if (move.scope === 'heal' && (!patient || b.actors[patient].hp === units[patient].max))
    move = { name: 'Scalpel', scope: 'rearFast', power: 280 }
  if (move.scope === 'summon' && (b.progress.summoned || foes(b).length >= 3))
    move = { name: 'Ombres', scope: 'single', power: 390 }
  const leader = id === b.mission?.waves[0][0]
  const altar = leader && rule(b, 'altar') && a.move === 1
  if (altar) move = { name: 'Profanation', scope: 'single', power: 350 }
  if (leader && rule(b, 'break') && a.move === 1 && !b.progress.broken)
    move = { name: 'Annihilation', scope: 'all', power: 800 }

  const slots = slotsOfBattle(b)
  const row = (line: readonly (Hero | null)[]) =>
    [line[1], line[0], line[2]].filter((h): h is Hero => !!h && (b.actors[h]?.hp ?? 0) > 0)
  const front = row(slots.slice(0, 3)),
    back = row(slots.slice(3, 6))
  const fastest = (ids: Hero[]) => ids.sort((x, y) => b.actors[y].speed - b.actors[x].speed).slice(0, 1)
  const one = (): Hero[] => {
    if (move.scope === 'mark')
      return [b.progress.lastHit && b.actors[b.progress.lastHit]?.hp ? b.progress.lastHit : b.active]
    if (move.scope === 'arrow' && a.mark && b.actors[a.mark]?.hp) return [a.mark]
    if (b.taunt && b.actors.varek?.hp) return ['varek']
    if (move.scope === 'weak')
      return living(b)
        .sort((x, y) => b.actors[x].hp / units[x].max - b.actors[y].hp / units[y].max)
        .slice(0, 1)
    if (move.scope === 'fast') return fastest(living(b))
    if (move.scope === 'rearFast') return fastest(back.length ? back : front)
    if (move.scope === 'frontWeak')
      return (front.length ? front : back).sort((x, y) => b.actors[x].hp - b.actors[y].hp).slice(0, 1)
    return [...front, ...back].slice(0, 1)
  }
  const victims: Hero[] =
    ['ward', 'heal', 'summon', 'parry'].includes(move.scope) || (altar && !(b.taunt && b.actors.varek?.hp))
      ? []
      : move.scope === 'back'
        ? back.length
          ? back
          : front
        : move.scope === 'front'
          ? front.length
            ? front
            : back
          : move.scope === 'all'
            ? living(b)
            : one()
  const sealed = !!(b.omen?.active && b.omen.enemy === id && b.actors.morrigan?.hp)
  const direct: Partial<Record<Hero, number>> = {}
  for (const h of victims) {
    const raw =
      (move.hits ?? 1) *
      Math.round((move.power * (has(b, 'casque') ? 900 : 1000)) / (1000 + Math.max(0, units[h].def)))
    const dmg = sealed ? Math.round(raw * passives(b.mission?.ascension).morriganDamage) : raw
    const diverted = b.oath && h !== 'varek' && b.actors.varek?.hp ? Math.floor(dmg / 2) : 0
    direct[h] = (direct[h] ?? 0) + dmg - diverted
    if (diverted) direct.varek = (direct.varek ?? 0) + diverted
  }
  return {
    ...move,
    patient: patient ?? id,
    victims,
    direct,
    sealed,
    altar: altar && !victims.length,
    skipped: armorOf(b, id) === 0,
  }
}
