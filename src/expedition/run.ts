import {
  snapshot as freezeHeroes,
  validSnapshot as validHeroes,
  validReceipt,
  validTotals,
  type Receipt,
  type Totals,
  type Snapshot,
  type Journal,
} from '../ascension/progression.ts'
import {
  defaultSlots,
  isHero,
  team as defaultTeam,
  teamOf,
  units,
  type Hero,
  type Slots,
} from '../data/units.ts'
import { snapshot, validSnapshot, income, type Gear, type Loadout } from '../forge/forge.ts'
import { start } from '../engine/combat.ts'
import type { Battle } from '../engine/state.ts'
import { cards, modelsToRaiseFor, modelId, type Ranks } from '../data/cards.ts'
import { treasures, relics, type Relic } from '../data/relics.ts'
import { events, type Choice } from '../data/events.ts'
import type { Mission, Rule } from '../data/challenges.ts'
import type { Enemy } from '../data/enemies.ts'
import { validSlotsShape, validTeam } from '../profile/rules.ts'

export const phases = [
  { title: 'Les terres profanées', length: 10 },
  { title: 'La cathédrale écarlate', length: 10 },
  { title: 'Le trône de l’Éclipse', length: 8 },
]
export const route = [
  'combat',
  'defi',
  'tresor',
  'defi',
  'recit',
  'defi',
  'elite',
  'tresor',
  'defi',
  'boss',
] as const
export const kinds = {
  combat: { title: 'Combat', gold: 20, loss: 5, icon: 'combat' },
  defi: { title: 'Défi', gold: 30, loss: 8, icon: 'cendres' },
  tresor: { title: 'Récompense', gold: 0, loss: 0, icon: 'coffre' },
  recit: { title: 'Événement', gold: 0, loss: 0, icon: 'astrolabe' },
  elite: { title: 'Défi élite', gold: 50, loss: 15, icon: 'elite' },
  boss: { title: 'Roi sans visage', gold: 75, loss: 25, icon: 'boss' },
} as const
export const level = (xp: number) => Math.min(15, 1 + Math.floor(xp / 4))
export const milestone = (xp: number) => ([7, 15].includes(level(xp)) ? 'awakening' : 'card')
export type Screen = 'map' | 'battle' | 'relic' | 'event' | 'upgrade' | 'end'
export interface Run {
  version: 2
  phase: 1
  team: Hero[]
  slots?: Slots
  freeUsed?: boolean
  anchorUsed?: boolean
  seed: number
  rewardId?: string
  sealsWon?: number
  legacySeals?: boolean
  pendingSeals?: number
  ascension?: Snapshot
  pendingXp?: Receipt
  xpWon?: Totals
  gear?: Loadout
  embersWon?: number
  step: number
  hp: number
  gold: number
  xp: number
  elapsed: number
  screen: Screen
  history: boolean[]
  relics: Relic[]
  ranks: Ranks
  b?: Battle
  offers: string[]
  rerolled: boolean
  picks: number
  stats: { won: number; failed: number; kills: number; damage: number; heals: number; attempts: number }
}
export const key = 'vespera:expedition:2'
export function embersFor(r: Run) {
  const kind = route[r.step]
  return kind === 'recit' || kind === 'tresor' ? 0 : (income[kind] ?? 0)
}
export function createRun(seed: number, slots: Slots = defaultSlots, gear?: Gear, journal?: Journal): Run {
  const frozen: Slots = validTeam(slots) ? ([...slots] as Slots) : ([...defaultSlots] as Slots)
  return {
    version: 2,
    phase: 1,
    team: teamOf(frozen),
    ...(journal && { ascension: freezeHeroes(journal, teamOf(frozen)) }),
    ...(gear && { gear: snapshot(gear, teamOf(frozen)), embersWon: 0 }),
    slots: frozen,
    seed: seed >>> 0,
    step: 0,
    hp: 100,
    gold: 0,
    xp: 0,
    elapsed: 0,
    screen: 'map',
    history: [],
    relics: [],
    ranks: {},
    offers: [],
    picks: 0,
    rerolled: false,
    stats: { won: 0, failed: 0, kills: 0, damage: 0, heals: 0, attempts: 0 },
  }
}
function slotsFromRun(r: Pick<Run, 'slots' | 'team'>): Slots {
  if (r.slots && validTeam(r.slots)) return [...r.slots] as Slots
  if (r.team.length === 4 && r.team.every((id) => defaultTeam.includes(id))) return [...defaultSlots] as Slots
  return [r.team[0] ?? null, r.team[1] ?? null, null, r.team[2] ?? null, r.team[3] ?? null, null]
}
function validBattle(b: Battle, expectedTeam: readonly Hero[] = defaultTeam) {
  const activeTeam =
    Array.isArray(b.team) && b.team.length === 4 && new Set(b.team).size === 4 && b.team.every(isHero)
      ? b.team
      : expectedTeam
  if (
    !activeTeam.includes(b.active) ||
    !Number.isInteger(b.rng) ||
    !b.stats ||
    !b.log ||
    !activeTeam.every((id) => b.actors[id])
  )
    return false
  if (b.slots && (!validSlotsShape(b.slots) || !validTeam(b.slots))) return false
  const ids = [...b.hand, ...b.pile, ...b.discard]
  if (
    b.pile.length + b.hand.length + b.discard.length !== 40 ||
    new Set(ids).size !== 40 ||
    !ids.every((id) => cards[id] && cards[id].slot !== 'U' && activeTeam.includes(cards[id].owner))
  )
    return false
  return Object.entries(b.actors).every(
    ([id, a]) =>
      Object.hasOwn(units, id) &&
      Number.isFinite(a.hp) &&
      a.hp >= 0 &&
      Number.isFinite(a.speed) &&
      a.speed > 0 &&
      Number.isFinite(a.gauge),
  )
}
export function duelSave(
  raw: string | null,
): { version: 1; b: Battle; speed: number; reduced: boolean } | undefined {
  try {
    const data = JSON.parse(raw ?? 'null')
    if (
      data?.version === 1 &&
      data.b?.actors?.roi &&
      !data.b.mission &&
      validBattle(data.b) &&
      [1, 2, 3].includes(data.speed) &&
      typeof data.reduced === 'boolean'
    )
      return data
  } catch {}
}
export function restore(raw: string | null): Run | undefined {
  try {
    const r: Run = JSON.parse(raw ?? 'null')
    if (
      r?.version !== 2 ||
      r.phase !== 1 ||
      !Number.isInteger(r.seed) ||
      (r.rewardId !== undefined && (typeof r.rewardId !== 'string' || !/^r[0-9a-f]{24}$/.test(r.rewardId))) ||
      (r.sealsWon !== undefined && (!Number.isSafeInteger(r.sealsWon) || r.sealsWon < 0)) ||
      !Number.isInteger(r.step) ||
      r.step < 0 ||
      r.step > 10 ||
      r.history.length !== r.step ||
      !r.stats ||
      !r.history.every((v) => typeof v === 'boolean')
    )
      return
    if (
      !['map', 'battle', 'upgrade', 'event', 'relic', 'end'].includes(r.screen) ||
      ![r.hp, r.gold, r.xp, r.elapsed].every((x) => Number.isFinite(x) && x >= 0) ||
      r.hp > 100
    )
      return
    if ((r.step === 10 && !['end', 'upgrade'].includes(r.screen)) || (r.hp === 0 && r.screen !== 'end'))
      return
    if (
      !Array.isArray(r.team) ||
      r.team.length !== 4 ||
      new Set(r.team).size !== 4 ||
      !r.team.every((id) => typeof id === 'string' && isHero(id))
    )
      return
    if (r.xpWon !== undefined && !validTotals(r.xpWon, r.team)) return
    if (
      r.pendingXp !== undefined &&
      (r.screen !== 'battle' ||
        r.b?.result !== 'Victoire' ||
        !r.rewardId ||
        !validReceipt(r.pendingXp, r.team, route[r.step]))
    )
      return
    if (r.ascension !== undefined && !validHeroes(r.ascension, r.team)) return
    if (r.gear !== undefined && !validSnapshot(r.gear, r.team)) return
    if (
      r.embersWon !== undefined &&
      (!Number.isSafeInteger(r.embersWon) || r.embersWon < 0 || r.embersWon > 110)
    )
      return
    if (
      r.pendingSeals !== undefined &&
      (r.screen !== 'battle' ||
        r.b?.result !== 'Victoire' ||
        !(r.step === 6 ? [2, 3] : r.step === 9 ? [3, 8] : []).includes(r.pendingSeals))
    )
      return
    if (r.legacySeals !== undefined && typeof r.legacySeals !== 'boolean') return
    if (r.slots !== undefined && !validTeam(r.slots, r.team)) return
    if (
      !r.relics.every((x) => Object.hasOwn(relics, x)) ||
      !Object.entries(r.ranks).every(([id, n]) => cards[id + '1'] && n >= 1 && n <= 5)
    )
      return
    if (
      r.screen === 'battle' &&
      (!embersFor(r) ||
        !r.b?.mission ||
        !validBattle(r.b, r.team) ||
        !r.b.progress ||
        !Object.keys(r.b.actors).some((id) => !r.team.includes(id as Hero)))
    )
      return
    if (r.screen === 'upgrade' || r.screen === 'relic') {
      if (
        r.offers.length !== 3 ||
        new Set(r.offers).size !== 3 ||
        !r.offers.every((id) => (r.screen === 'upgrade' ? cards[id + '1'] : Object.hasOwn(relics, id)))
      )
        return
    }
    // Compatibilité ascendante : les sauvegardes antérieures sans `slots` reprennent la formation historique.
    if (!r.slots) r.slots = slotsFromRun(r)
    if (r.b?.mission) {
      // La copie de la tentative fait autorité, y compris pour les anciens combats sans bonus.
      if (r.ascension) r.b.mission.ascension = r.ascension
      else delete r.b.mission.ascension
      if (r.gear) r.b.mission.gear = r.gear
      else delete r.b.mission.gear
    }
    if (r.b && !r.b.slots) r.b.slots = [...r.slots] as Slots
    if (r.b && !r.b.team) r.b.team = [...r.team]
    if (r.b && !r.b.synergies) r.b.synergies = []
    return r
  } catch {
    /* Une entrée invalide ne doit pas bloquer l’accueil. */
  }
}
function hash(n: number) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return (n ^ (n >>> 16)) >>> 0
}
function pick<T>(r: Run, stream: number, list: readonly T[], step = r.step) {
  return list[hash(r.seed + step * 9973 + stream * 137) % list.length]
}
function three<T>(r: Run, list: T[], salt: number) {
  return Array.from({ length: 3 }, (_, i) => {
    const entry = pick(r, salt + i, list)
    list.splice(list.indexOf(entry), 1)
    return entry
  })
}
export const tale = (r: Run) =>
  pick(
    r,
    4,
    events.filter((e) => e.options.filter((c) => !unavailable(r, c)).length >= 2),
  )
export const freeRoll = (r: Run) => !r.freeUsed && r.relics.includes('boussole')
export const lossOf = (r: Run) =>
  Math.max(0, kinds[route[r.step]].loss - (!r.anchorUsed && r.relics.includes('ancre') ? 5 : 0))

export function encounter(r: Run, step = r.step): Mission {
  const scene = step < 3 ? 'sylve' : step < 6 ? 'marais' : 'bastion'
  const choose = <T>(stream: number, list: readonly T[]) => pick(r, stream, list, step)
  let rules: Rule[] = ['clear']

  if (route[step] === 'defi') {
    const pool: Rule[] = ['rush', 'endure', 'altar', 'break', 'intact', 'waves', 'curse']
    for (const i of [1, 3, 5, 8]) {
      const rule = pick(r, 1, pool, i)
      if (i === step) {
        rules = [rule]
        break
      }
      pool.splice(pool.indexOf(rule), 1)
    }
  }
  if (step === 6) {
    const elite = choose<Enemy>(3, ['cerf', 'sonneur', 'corvin'])
    return {
      scene: elite === 'cerf' ? 'sylve' : elite === 'sonneur' ? 'marais' : 'bastion',
      waves: [[elite]],
      rules: elite === 'sonneur' ? ['intact', 'healthy'] : ['intact', 'curse'],
      ranks: { ...r.ranks },
      relics: [...r.relics],
      slots: slotsFromRun(r),
    }
  }
  const groups: Enemy[][] =
    step < 3
      ? [['vigie', 'ronce'], ['colosse'], ['veilleuse', 'vigie'], ['ronce', 'ronce']]
      : step < 6
        ? [
            ['noyeur', 'medecin'],
            ['noyeur', 'noyeur'],
            ['invocateur', 'medecin'],
            ['medecin', 'noyeur', 'medecin'],
          ]
        : [
            ['archer', 'bourreau'],
            ['bourreau', 'archer', 'archer'],
            ['bourreau', 'bourreau'],
          ]
  let group = choose(2, groups)
  if (rules.includes('break') || rules.includes('altar'))
    group = step < 3 ? ['colosse', 'ronce'] : step < 6 ? ['noyeur', 'medecin'] : ['bourreau', 'archer']
  if (rules.includes('rush'))
    group = step < 3 ? ['vigie', 'ronce'] : step < 6 ? ['noyeur', 'medecin'] : ['archer', 'archer']
  if (step === 9) group = ['roi']
  const waves: Enemy[][] = rules.includes('waves')
    ? [step < 3 ? ['vigie'] : step < 6 ? ['noyeur'] : ['archer'], group]
    : [group]
  return { scene, waves, rules, ranks: { ...r.ranks }, relics: [...r.relics], slots: slotsFromRun(r) }
}
export const victoryGold = (r: Run) =>
  kinds[route[r.step]].gold + (r.relics.includes('bourse') ? 15 : r.relics.includes('obole') ? 10 : 0)
export const score = (r: Run) =>
  Math.round(
    r.step * 500 +
      r.stats.won * 800 +
      r.stats.kills * 100 +
      (r.stats.damage + r.stats.heals) / 10 +
      r.hp * 15 +
      r.gold +
      (r.step === 10 ? 5000 : 0),
  )
function offer(r: Run) {
  const multi = route.some(
    (_, i) =>
      i > r.step &&
      kinds[route[i]].loss &&
      encounter(r, i).waves.some((g) => g.length > 1 || g.includes('invocateur')),
  )
  const pool = (Object.keys(treasures) as Relic[]).filter(
    (id) =>
      !r.relics.includes(id) &&
      !r.offers.includes(id) &&
      (id !== 'couronne' || multi) &&
      (r.step < 7 || !['lettre', 'boussole'].includes(id)),
  )
  r.offers = three(r, pool, r.rerolled ? 31 : 21)
}
export function unavailable(r: Run, c: Choice) {
  if (c.gift && c.gift !== 'card' && r.relics.includes(c.gift)) return 'Relique déjà acquise.'
  if (r.hp + (c.hp ?? 0) <= 0) return 'Il faut conserver au moins 1 PV.'
  if (r.gold + (c.gold ?? 0) < 0) return 'Or insuffisant.'
  if ((c.hp ?? 0) > 0 && r.hp === 100 && (c.gold ?? 0) <= 0) return 'Vie globale déjà pleine.'
  return ''
}
function nextScreen(r: Run) {
  r.offers = []
  if (r.picks) {
    r.offers = three(
      r,
      modelsToRaiseFor(r.team)
        .map(modelId)
        .filter((id) => (r.ranks[id] ?? 1) < 5),
      44 + r.picks * 3,
    )
    r.screen = 'upgrade'
  } else r.screen = r.step === route.length || !r.hp ? 'end' : 'map'
}
function advance(r: Run, won: boolean, extra = 0) {
  if (['recit', 'tresor'].includes(route[r.step]) && r.relics.includes('lettre') && r.step > 2)
    r.hp = Math.min(100, r.hp + 3)
  const previous = level(r.xp)
  r.xp += r.step === 9 ? 4 : 2
  r.step++
  r.history.push(won)
  r.picks = extra + Number(level(r.xp) > previous && milestone(r.xp) === 'card')
  nextScreen(r)
}
export type Decision =
  | { type: 'enter' | 'finish' | 'roll' | 'abandon' }
  | { type: 'take'; id: string }
  | { type: 'choose'; index: number }
export function decide(run: Run, d: Decision): Run {
  const r = structuredClone(run)
  const kind = route[r.step]
  if (d.type === 'abandon' && r.screen !== 'end') {
    if (r.b) {
      r.stats.kills += r.b.progress.kills
      r.stats.damage += r.b.stats.damage
      r.stats.heals += r.b.stats.heals
    }
    r.hp = 0
    r.screen = 'end'
    delete r.b
    r.offers = []
    return r
  }
  if (d.type === 'enter' && r.screen === 'map') {
    if (kind === 'tresor') {
      r.screen = 'relic'
      r.rerolled = false
      offer(r)
    } else if (kind === 'recit') r.screen = 'event'
    else {
      r.screen = 'battle'
      const mission = encounter(r)
      if (r.ascension) mission.ascension = r.ascension
      if (r.gear) mission.gear = r.gear
      r.b = start(hash(r.seed + 997 * r.step + r.stats.attempts), mission)
    }
  } else if (d.type === 'roll' && r.screen === 'relic' && !r.rerolled && (freeRoll(r) || r.gold >= 50)) {
    if (freeRoll(r)) r.freeUsed = true
    else r.gold -= 50
    r.rerolled = true
    offer(r)
  } else if (d.type === 'take' && r.offers.includes(d.id)) {
    if (r.screen === 'relic') {
      r.relics.push(d.id as Relic)
      advance(r, true)
    } else if (r.screen === 'upgrade') {
      r.ranks[d.id] = (r.ranks[d.id] ?? 1) + 1
      r.picks--
      nextScreen(r)
    }
  } else if (d.type === 'choose' && r.screen === 'event') {
    const c = tale(r).options[d.index]
    if (!c || unavailable(r, c)) return run
    r.hp = Math.min(100, r.hp + (c.hp ?? 0))
    r.gold += c.gold ?? 0
    if (c.gift && c.gift !== 'card') r.relics.push(c.gift)
    advance(r, true, Number(c.gift === 'card'))
  } else if (d.type === 'finish' && r.screen === 'battle' && r.b?.result) {
    const win = r.b.result === 'Victoire'
    r.stats.damage += r.b.stats.damage
    r.stats.heals += r.b.stats.heals
    r.stats.kills += r.b.progress.kills
    if (kind === 'defi' || kind === 'elite') r.stats[win ? 'won' : 'failed']++
    delete r.b
    if (win) {
      r.gold += victoryGold(r)
      if (r.relics.includes('reliquaire')) r.hp = Math.min(100, r.hp + 6)
    } else {
      r.hp = Math.max(0, r.hp - lossOf(r))
      if (r.relics.includes('ancre')) r.anchorUsed = true
      if (!r.hp) {
        r.screen = 'end'
        return r
      }
      if (kind === 'boss') {
        r.stats.attempts++
        r.screen = 'map'
        return r
      }
    }
    advance(r, win)
  } else return run
  return r
}
