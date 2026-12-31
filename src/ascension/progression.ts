import { ids, type HeroId } from './chronicles.ts'

export const storageKey = 'vespera.eveil.v1'
export const steps = [0, 10, 25, 40, 60, 80, 100, 125, 150, 180, 215, 250, 290, 340, 400] as const
export const cap = steps[steps.length - 1]
export const gates = [5, 10, 15] as const
export const roads = ['aube', 'nuit'] as const
export type Road = (typeof roads)[number]
export type Journal = {
  version: 1
  xp: Partial<Record<HeroId, number>>
  paths: Partial<Record<HeroId, Road>>
  paid: string[]
}
export const fresh = (): Journal => ({ version: 1, xp: {}, paths: {}, paid: [] })
export function progress(xp: number) {
  if (!Number.isSafeInteger(xp) || xp < 0 || xp > cap) throw Error('Expérience de héros invalide.')
  const level = steps.filter((x) => x <= xp).length
  const base = steps[level - 1],
    target = steps[level] ?? cap
  return {
    level,
    rank: gates.filter((t) => t <= level).length,
    base,
    target,
    remaining: target - xp,
    percent: xp === cap ? 100 : Math.floor((100 * (xp - base)) / (target - base)),
  }
}
export function pick(s: Journal, h: HeroId, road: Road, owned: readonly string[]): Journal {
  if (
    !ids.includes(h) ||
    !owned.includes(h) ||
    !roads.includes(road) ||
    s.paths[h] === road ||
    progress(s.xp[h] ?? 0).level < 10
  )
    return s
  return { ...s, paths: { ...s.paths, [h]: road } }
}
export type Party = readonly (string | null)[]
function party(slots: Party): HeroId[] {
  const team = slots.filter((id): id is HeroId => id !== null && ids.includes(id as HeroId))
  if (
    team.length !== 4 ||
    new Set(team).size !== 4 ||
    slots.filter((x) => x !== null).length !== 4 ||
    (slots.length !== 4 && slots.length !== 6)
  )
    throw Error('Formation d’éveil invalide.')
  return team
}
const route = ['combat', 'defi', 'tresor', 'defi', 'recit', 'defi', 'elite', 'tresor', 'defi', 'boss']
export const gains = { combat: 10, defi: 10, elite: 20, boss: 30 } as const
export type Encounter = {
  rewardId: string
  step: number
  kind: string
  victory: boolean
  slots: Party
  phase: number
}
export function award(s: Journal, e: Encounter): Journal {
  if (
    e.victory !== true ||
    e.phase !== 1 ||
    !Number.isInteger(e.step) ||
    route[e.step] !== e.kind ||
    !Object.hasOwn(gains, e.kind) ||
    !/^r[0-9a-f]{24}$/.test(e.rewardId)
  )
    return s
  const key = e.rewardId + '-' + e.step
  if (s.paid.includes(key)) return s
  const xp = { ...s.xp }
  for (const hero of party(e.slots))
    xp[hero] = Math.min(cap, (xp[hero] ?? 0) + gains[e.kind as keyof typeof gains])
  return { ...s, xp, paid: [...s.paid, key].slice(-256) }
}
export type Frozen = { level: number; path: Road | null }
export type Snapshot = Partial<Record<HeroId, Frozen>>
export function snapshot(s: Journal, slots: Party): Snapshot {
  const out: Snapshot = {}
  for (const hero of party(slots)) {
    const level = progress(s.xp[hero] ?? 0).level
    out[hero] = { level, path: level >= 10 ? (s.paths[hero] ?? null) : null }
  }
  return out
}
function dict(x: unknown): x is Record<string, unknown> {
  return x !== null && typeof x === 'object' && !Array.isArray(x)
}
export function validSnapshot(raw: unknown, slots: Party): raw is Snapshot {
  if (!dict(raw) || Object.keys(raw).length !== 4) return false
  try {
    return party(slots).every((h) => {
      const f = raw[h]
      return (
        dict(f) &&
        Object.keys(f).length === 2 &&
        typeof f.level === 'number' &&
        Number.isInteger(f.level) &&
        f.level >= 1 &&
        f.level <= 15 &&
        (f.path === null || (f.level >= 10 && (f.path === 'aube' || f.path === 'nuit')))
      )
    })
  } catch {
    return false
  }
}
export function parse(raw: string, owned: readonly string[]): Journal {
  const fail = (): never => {
    throw Error('Registre d’éveil invalide. Original conservé.')
  }
  if (raw.length > 64000) return fail()
  const g: unknown = JSON.parse(raw)
  if (
    !dict(g) ||
    g.version !== 1 ||
    !dict(g.xp) ||
    !dict(g.paths) ||
    !Array.isArray(g.paid) ||
    g.paid.length > 256 ||
    new Set(g.paid).size !== g.paid.length ||
    g.paid.some((k) => typeof k !== 'string' || !/^r[0-9a-f]{24}-[0135689]$/.test(k))
  )
    return fail()
  const xp = g.xp
  for (const [h, n] of Object.entries(xp))
    if (
      !owned.includes(h) ||
      !ids.includes(h as HeroId) ||
      typeof n !== 'number' ||
      !Number.isSafeInteger(n) ||
      n < 0 ||
      n > cap
    )
      return fail()
  for (const [h, path] of Object.entries(g.paths)) {
    const n = xp[h]
    if (typeof n !== 'number' || n < steps[9] || !(path === 'nuit' || path === 'aube')) return fail()
  }
  return { version: 1, xp: g.xp, paths: g.paths, paid: g.paid } as Journal
}
export function opening(f?: Frozen) {
  const level = f?.level ?? 1
  return {
    shield: 3 * (level - 1) + (level >= 10 && f?.path === 'aube' ? 60 : 0),
    speed: level >= 5 ? 3 : 0,
    ult: level >= 10 && f?.path === 'nuit' ? 10 : 0,
  }
}
// Sélectionner la valeur dans la branche existante du passif, jamais créer un second déclencheur.
export function passives(s?: Snapshot) {
  const max = (h: HeroId) => s?.[h]?.level === 15
  return {
    lilithBurnUlt: max('lilith') ? 8 : 5,
    varekCounter: max('varek') ? 2.05 : 1.8,
    elowenSap: max('elowen') ? 1.45 : 1.3,
    sorenUlt: max('soren') ? 12 : 0,
    kaelShield: max('kael') ? 270 : 210,
    nyxUlt: max('nyx') ? 6 : 0,
    garenneRear: max('garenne') ? 165 : 135,
    garenneSelf: max('garenne') ? 125 : 100,
    solenneHeal: max('solenne') ? 150 : 120,
    estherHeal: max('esther') ? 165 : 135,
    carmillaHeal: max('carmilla') ? 145 : 110,
    abelDrone: max('abel') ? 0.55 : 0.45,
    morriganDamage: max('morrigan') ? 0.8 : 0.85,
  }
}

// Les montants sont consignés avant le paiement pour rejouer une transition interrompue.
export type Totals = Partial<Record<HeroId, number>>
export type Receipt = Partial<Record<HeroId, { before: number; after: number }>>
export function receipt(j: Journal, team: HeroId[], kind: string, paid: boolean): Receipt {
  const amount = paid ? 0 : (gains[kind as keyof typeof gains] ?? 0)
  return Object.fromEntries(
    team.map((h) => {
      const before = j.xp[h] ?? 0
      return [h, { before, after: Math.min(cap, before + amount) }]
    }),
  )
}
export function validTotals(value: unknown, team: HeroId[]) {
  return (
    dict(value) &&
    Object.keys(value).length === 4 &&
    team.every((h) => {
      const n = value[h]
      return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 100
    })
  )
}
export function validReceipt(value: unknown, team: HeroId[], kind: string) {
  return (
    dict(value) &&
    Object.keys(value).length === 4 &&
    team.every((h) => {
      const row = value[h]
      if (
        !dict(row) ||
        typeof row.before !== 'number' ||
        typeof row.after !== 'number' ||
        !Number.isInteger(row.before) ||
        row.before < 0 ||
        row.before > cap
      )
        return false
      return (
        row.after === row.before ||
        row.after === Math.min(cap, row.before + gains[kind as keyof typeof gains])
      )
    })
  )
}
