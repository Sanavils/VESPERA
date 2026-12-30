import {
  defaultSlots,
  heroIds,
  heroes,
  isHero,
  teamOf,
  veteranIds,
  type Faction,
  type Hero,
  type RoleGroup,
  type Slots,
} from '../data/units.ts'
import { deckFor, type Card } from '../data/cards.ts'

export const collectionKey = 'vespera.collection.v1'
export const roles: RoleGroup[] = ['DPS', 'Tank', 'Soin', 'Support']
export const baseRates = [60, 28, 10, 2] as const
export const duplicateShards = [10, 20, 40, 80] as const
export const shardsPerSeal = 100
export const pity5Limit = 30
export const pity6Limit = 80
export const maxRerolls = 3

export type PullEntry = { id: Hero; gain: number; n: number; free: boolean }
export type Preset = { name: string; slots: Slots }
export interface CollectionState {
  version: 1
  legacy: boolean
  starterDone: boolean
  owned: Hero[]
  pending: Hero[] | null
  rerolls: number
  log: PullEntry[]
  shards: number
  seals: number
  pity5: number
  pity6: number
  total: number
  slots: Slots
  presets: [Preset, Preset, Preset]
  claimed: string[]
}

export type SynergyBonus = {
  prop: 'roleGroup' | 'faction' | 'element'
  label: 'Rôle' | 'Faction' | 'Affinité'
  key: string
  n: number
  value: number
  detail: string
  targets: Hero[]
  next?: { at: number; value: number; detail: string }
}

const emptySlots = (): Slots => [null, null, null, null, null, null]
export const cloneSlots = (s: Slots): Slots => [...s] as Slots

export function defaultPresets(slots: Slots = emptySlots()): [Preset, Preset, Preset] {
  return [
    { name: 'Équipe I', slots: cloneSlots(slots) },
    { name: 'Équipe II', slots: emptySlots() },
    { name: 'Équipe III', slots: emptySlots() },
  ]
}

export function initialCollection(legacy = false): CollectionState {
  const owned = legacy ? [...veteranIds] : []
  const slots = legacy ? cloneSlots(defaultSlots) : emptySlots()
  return {
    version: 1,
    legacy,
    starterDone: false,
    owned,
    pending: null,
    rerolls: 0,
    log: [],
    shards: 0,
    seals: 0,
    pity5: 0,
    pity6: 0,
    total: 0,
    slots,
    presets: defaultPresets(slots),
    claimed: [],
  }
}

function pick<T>(list: readonly T[], rand: () => number): T {
  const idx = Math.min(list.length - 1, Math.max(0, Math.floor(rand() * list.length)))
  return list[idx]
}

function drawOne(
  rand: () => number,
  filter: (id: Hero) => boolean = () => true,
  p5 = 0,
  p6 = 0,
): Hero {
  const pool = heroIds.filter(filter)
  const chances = p6 >= pity6Limit - 1 ? [0, 0, 0, 100] : p5 >= pity5Limit - 1 ? [0, 0, 98, 2] : baseRates
  const buckets = chances
    .map((weight, i) => ({ weight, pool: pool.filter((id) => heroes[id].stars === i + 3) }))
    .filter((b) => b.weight > 0 && b.pool.length > 0)
  const totalWeight = buckets.reduce((s, b) => s + b.weight, 0)
  if (!totalWeight) throw Error('Aucun héros éligible')
  let roll = rand() * totalWeight
  for (const b of buckets) {
    roll -= b.weight
    if (roll < 0) return pick(b.pool, rand)
  }
  return pick(buckets[buckets.length - 1].pool, rand)
}

/**
 * Première série gratuite de 10 invocations :
 * - 1 héros 5★ tiré uniformément
 * - 1 représentant de chaque rôle (DPS, Tank, Soin, Support) distinct de ce premier héros
 * - 5 tirages ordinaires
 * - Mélange complet. Ne modifie ni `owned`, ni `shards`, ni `pity5`/`pity6` tant que non confirmée.
 */
export function rollStarter(state: CollectionState, rand: () => number = Math.random): CollectionState {
  if (state.starterDone || (state.rerolls >= maxRerolls && state.pending)) return state
  const guaranteed = pick(
    heroIds.filter((x) => heroes[x].stars === 5),
    rand,
  )
  const list: Hero[] = roles.map((role) =>
    drawOne(rand, (x) => x !== guaranteed && heroes[x].roleGroup === role),
  )
  list.push(guaranteed)
  while (list.length < 10) list.push(drawOne(rand))
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return {
    ...state,
    pending: list,
    rerolls: state.rerolls + (state.pending ? 1 : 0),
  }
}

function award(s: CollectionState, id: Hero, free: boolean) {
  const stars = heroes[id].stars
  const duplicate = s.owned.includes(id)
  const gain = duplicate ? duplicateShards[stars - 3] : 0
  if (!duplicate) s.owned.push(id)
  s.shards += gain
  s.log.unshift({ id, gain, n: ++s.total, free })
  if (s.log.length > 100) s.log.length = 100
  if (!free) {
    s.pity5 = stars >= 5 ? 0 : s.pity5 + 1
    s.pity6 = stars === 6 ? 0 : s.pity6 + 1
  }
}

function cloneState(s: CollectionState): CollectionState {
  return {
    ...s,
    owned: [...s.owned],
    pending: s.pending ? [...s.pending] : null,
    log: s.log.map((x) => ({ ...x })),
    slots: cloneSlots(s.slots),
    presets: s.presets.map((p) => ({ name: p.name, slots: cloneSlots(p.slots) })) as CollectionState['presets'],
    claimed: [...s.claimed],
  }
}

function autoFillSlots(owned: Hero[]): Slots {
  const chosen: Hero[] = []
  for (const role of roles) {
    const match = owned
      .filter((id) => heroes[id].roleGroup === role && !chosen.includes(id))
      .sort((a, b) => heroes[b].stars - heroes[a].stars)[0]
    if (match) chosen.push(match)
  }
  for (const id of owned) {
    if (chosen.length >= 4) break
    if (!chosen.includes(id)) chosen.push(id)
  }
  const front: (Hero | null)[] = []
  const back: (Hero | null)[] = []
  for (const id of chosen) {
    const rg = heroes[id].roleGroup
    if ((rg === 'Tank' || rg === 'DPS') && front.length < 3) front.push(id)
    else if (back.length < 3) back.push(id)
    else front.push(id)
  }
  while (front.length < 3) front.push(null)
  while (back.length < 3) back.push(null)
  return [front[0], front[1], front[2], back[0], back[1], back[2]]
}

export function confirmStarter(state: CollectionState): CollectionState {
  if (!state.pending || state.starterDone) return state
  const s = cloneState(state)
  for (const id of s.pending!) award(s, id, true)
  s.pending = null
  s.starterDone = true
  if (!validTeam(s.slots, s.owned)) {
    const filled = autoFillSlots(s.owned)
    if (validTeam(filled, s.owned)) {
      s.slots = filled
      if (!validTeam(s.presets[0].slots, s.owned)) s.presets[0] = { ...s.presets[0], slots: cloneSlots(filled) }
    }
  }
  return s
}

export function pullStandard(
  state: CollectionState,
  count: 1 | 10,
  rand: () => number = Math.random,
): CollectionState {
  if (!state.starterDone || state.pending || (count !== 1 && count !== 10)) return state
  if (state.seals < count) return state
  const s = cloneState(state)
  s.seals -= count
  for (let i = 0; i < count; i++) {
    award(s, drawOne(rand, () => true, s.pity5, s.pity6), false)
  }
  return s
}

export function exchangeShardsForSeal(state: CollectionState): CollectionState {
  if (state.shards < shardsPerSeal) return state
  const s = cloneState(state)
  s.shards -= shardsPerSeal
  s.seals += 1
  return s
}

export function grantSeals(state: CollectionState, rewardKey: string, amount: number): CollectionState {
  if (!rewardKey || !Number.isSafeInteger(amount) || amount <= 0 || state.claimed.includes(rewardKey))
    return state
  const s = cloneState(state)
  s.seals += amount
  s.claimed.push(rewardKey)
  // Reconnaître les victoires des anciens profils avant toute rotation du journal.
  for (const kind of ['elite', 'boss']) {
    if (!s.claimed.includes('once:' + kind) &&
        s.claimed.some((key) => key.startsWith('exp:') && key.endsWith(':' + kind)))
      s.claimed.push('once:' + kind)
  }
  // Les récompenses de profil ne doivent jamais expirer avec l’historique des combats.
  while (s.claimed.length > 200) {
    const index = s.claimed.findIndex((k) => !k.startsWith('once:'))
    if (index < 0) break
    s.claimed.splice(index, 1)
  }
  return s
}

export function profileGifts(s: CollectionState, memory: boolean) {
  const next = s.starterDone ? grantSeals(s, 'once:welcome', 5) : s
  return memory ? grantSeals(next, 'once:memory', 2) : next
}

export function winPayout(s: CollectionState, run: { seed: number; rewardId?: string; legacySeals?: boolean; step: number }) {
  const type = run.step === 6 ? 'elite' : run.step === 9 ? 'boss' : null
  if (!type) return
  const key = 'exp:' + (run.legacySeals ? run.seed : run.rewardId ?? run.seed) + ':' + type
  if (s.claimed.includes(key)) return
  const first = !s.claimed.includes('once:' + type) &&
    !s.claimed.some((id) => id.startsWith('exp:') && id.endsWith(':' + type))
  return { key, amount: type === 'elite' ? (first ? 3 : 2) : (first ? 8 : 3) }
}

export function previewStarter(s: CollectionState) {
  const seen = new Set(s.owned)
  return (s.pending ?? []).map((id) => {
    const isNew = !seen.has(id)
    seen.add(id)
    return { id, isNew, gain: isNew ? 0 : duplicateShards[heroes[id].stars - 3] }
  })
}

export function validSlotsShape(slots: unknown): slots is Slots {
  if (!Array.isArray(slots) || slots.length !== 6) return false
  const seen = new Set<string>()
  for (const id of slots) {
    if (id === null) continue
    if (typeof id !== 'string' || !isHero(id) || seen.has(id)) return false
    seen.add(id)
  }
  return true
}

export function validTeam(slots: unknown, owned: readonly Hero[] = heroIds): slots is Slots {
  if (!validSlotsShape(slots)) return false
  const team = teamOf(slots)
  return team.length === 4 && new Set(team).size === 4 && team.every((id) => owned.includes(id))
}

export function setFormation(state: CollectionState, slots: Slots): CollectionState {
  if (!validTeam(slots, state.owned)) return state
  const s = cloneState(state)
  s.slots = cloneSlots(slots)
  return s
}

export function savePreset(
  state: CollectionState,
  index: 0 | 1 | 2,
  slots: Slots,
  name?: string,
): CollectionState {
  if (!validSlotsShape(slots)) return state
  const used = teamOf(slots)
  if (!used.every((id) => state.owned.includes(id))) return state
  const s = cloneState(state)
  s.presets[index] = {
    name: (name ?? s.presets[index].name).trim().slice(0, 24) || `Équipe ${['I', 'II', 'III'][index]}`,
    slots: cloneSlots(slots),
  }
  return s
}

export function deckFromSlots(slots: Slots): Card[] {
  if (!validTeam(slots)) throw Error('Choisir quatre Éveillés différents')
  return deckFor(teamOf(slots))
}

const synergyLevels = {
  roleGroup: { label: 'Rôle' as const, levels: [5, 9, 12], fmt: (v: number) => `ATQ +${v} %` },
  faction: { label: 'Faction' as const, levels: [60, 100, 150], fmt: (v: number) => `${v} de barrière initiale` },
  element: { label: 'Affinité' as const, levels: [5, 10, 15], fmt: (v: number) => `Ultime initial +${v}` },
}

export function computeSynergies(slots: readonly (Hero | null)[]): SynergyBonus[] {
  const team = teamOf(slots)
  const out: SynergyBonus[] = []
  for (const prop of ['roleGroup', 'faction', 'element'] as const) {
    const cfg = synergyLevels[prop]
    const counts = new Map<string, number>()
    for (const id of team) {
      const k = heroes[id][prop] as string
      counts.set(k, (counts.get(k) ?? 0) + 1)
    }
    for (const [key, n] of counts) {
      if (n < 2) continue
      const idx = Math.min(2, n - 2)
      const value = cfg.levels[idx]
      const nextAt = n < 4 ? n + 1 : undefined
      const maxAvailable = heroIds.filter((id) => (heroes[id][prop] as string) === key).length
      const next =
        nextAt && nextAt <= maxAvailable
          ? { at: nextAt, value: cfg.levels[nextAt - 2], detail: cfg.fmt(cfg.levels[nextAt - 2]) }
          : undefined
      out.push({
        prop,
        label: cfg.label,
        key,
        n,
        value,
        detail: cfg.fmt(value),
        targets: team.filter((id) => (heroes[id][prop] as string) === key),
        next,
      })
    }
  }
  return out
}

export function upcomingSynergies(slots: readonly (Hero | null)[]) {
  const team = teamOf(slots)
  const out: { prop: 'roleGroup' | 'faction' | 'element'; label: string; key: string; n: number; nextAt: number; detail: string }[] = []
  for (const prop of ['roleGroup', 'faction', 'element'] as const) {
    const cfg = synergyLevels[prop]
    const counts = new Map<string, number>()
    for (const id of team) {
      const k = heroes[id][prop] as string
      counts.set(k, (counts.get(k) ?? 0) + 1)
    }
    for (const [key, n] of counts) {
      if (n !== 1) continue
      const maxAvailable = heroIds.filter((id) => (heroes[id][prop] as string) === key).length
      if (maxAvailable < 2) continue
      out.push({ prop, label: cfg.label, key, n, nextAt: 2, detail: cfg.fmt(cfg.levels[0]) })
    }
  }
  return out
}

export const factions: Faction[] = ['Bastion', 'Veilleurs', 'Chœur']

export function isValidCollection(s: unknown): s is CollectionState {
  if (!s || typeof s !== 'object') return false
  const c = s as Record<string, unknown>
  if (c.version !== 1 || typeof c.legacy !== 'boolean' || typeof c.starterDone !== 'boolean') return false
  if (!Array.isArray(c.owned) || c.owned.length > heroIds.length || new Set(c.owned).size !== c.owned.length)
    return false
  if (!c.owned.every((x) => typeof x === 'string' && isHero(x))) return false
  if (!Array.isArray(c.log) || c.log.length > 100) return false
  if (!['pity5', 'pity6', 'total', 'rerolls', 'shards', 'seals'].every((k) => Number.isSafeInteger(c[k]) && (c[k] as number) >= 0))
    return false
  const rerolls = c.rerolls as number
  const pity5 = c.pity5 as number
  const pity6 = c.pity6 as number
  const total = c.total as number
  const owned = c.owned as Hero[]
  const log = c.log as PullEntry[]
  if (rerolls > maxRerolls || pity5 >= pity5Limit || pity6 >= pity6Limit || pity5 > pity6) return false
  if (c.pending !== null) {
    if (
      c.starterDone ||
      !Array.isArray(c.pending) ||
      c.pending.length !== 10 ||
      !c.pending.every((id) => typeof id === 'string' && isHero(id)) ||
      !roles.every((role) => (c.pending as Hero[]).some((x) => heroes[x].roleGroup === role)) ||
      !(c.pending as Hero[]).some((x) => heroes[x].stars === 5)
    )
      return false
  }
  if (!validSlotsShape(c.slots)) return false
  if (!teamOf(c.slots).every((id) => owned.includes(id))) return false
  if (!Array.isArray(c.presets) || c.presets.length !== 3) return false
  for (const p of c.presets) {
    if (!p || typeof p !== 'object' || typeof (p as Preset).name !== 'string') return false
    if (!validSlotsShape((p as Preset).slots)) return false
    if (!teamOf((p as Preset).slots).every((id) => owned.includes(id))) return false
  }
  if (!Array.isArray(c.claimed) || !c.claimed.every((x) => typeof x === 'string')) return false
  if (total === 0) {
    if (log.length !== 0 || c.shards !== 0 || pity5 !== 0 || pity6 !== 0 || c.starterDone) return false
    if (!c.legacy && owned.length !== 0) return false
    if (c.legacy && !veteranIds.every((id) => owned.includes(id))) return false
    return true
  }
  if (!c.starterDone || total < 10 || c.pending !== null || owned.length < 5) return false
  if (log.length !== Math.min(total, 100)) return false
  for (let i = 0; i < log.length; i++) {
    const x = log[i]
    if (!x || typeof x !== 'object' || typeof x.id !== 'string' || !isHero(x.id)) return false
    if (!owned.includes(x.id) || x.n !== total - i || typeof x.free !== 'boolean') return false
    if (x.gain !== 0 && x.gain !== duplicateShards[heroes[x.id].stars - 3]) return false
  }
  return true
}

export function parseCollection(raw: string): CollectionState {
  if (raw.length > 128000) throw Error('Sauvegarde de collection trop volumineuse.')
  const parsed: unknown = JSON.parse(raw)
  if (!isValidCollection(parsed)) throw Error('Sauvegarde de collection invalide.')
  return parsed
}

/**
 * Détecte une progression antérieure par ses données de jeu réelles
 * (expédition, duel, bestiaire ou serment démarré), jamais par les seuls réglages audio.
 */
export function hasLegacyProgress(storage: Pick<Storage, 'getItem'>): boolean {
  try {
    if (storage.getItem('vespera:expedition:2')) return true
    if (storage.getItem('vespera:combat:1')) return true
    const bestiary = storage.getItem('vespera:bestiaire:1')
    if (bestiary) {
      const arr = JSON.parse(bestiary)
      if (Array.isArray(arr) && arr.length > 0) return true
    }
    const oathRaw = storage.getItem('vespera.sanctuaire.v1')
    if (oathRaw) {
      const oath = JSON.parse(oathRaw)
      if (
        oath &&
        (oath.read ||
          oath.hero ||
          oath.stone ||
          oath.sealed ||
          oath.complete ||
          (Array.isArray(oath.memories) && oath.memories.length > 0))
      )
        return true
    }
  } catch {
    /* Ne pas bloquer sur une ancienne clé corrompue. */
  }
  return false
}
