// Forge de VESPERA, 03D. Règles sans interface, stockage ou hasard.
export const slots = ['arme', 'armure', 'talisman'] as const
export type Slot = (typeof slots)[number]
export const sets = [
  {
    id: 'brasier',
    name: 'Brasier du roi',
    color: '#f59770',
    style: 'Assaut',
    names: ['Fendrecendre', 'Cuirasse du parjure', 'Larme du roi'],
    story: 'Le roi fit jeter ses serments au feu. Le métal en a gardé les mots.',
    two: { atk: 4 },
    three: { ult: 10 },
  },
  {
    id: 'rempart',
    name: 'Rempart de givre',
    color: '#98c8ff',
    style: 'Protection',
    names: ['Marteau du guet', 'Bastion de verre', 'Vœu de la sentinelle'],
    story: 'Quand les cloches se turent, les gardes du nord restèrent debout dans la glace.',
    two: { shield: 60 },
    three: { shield: 80 },
  },
  {
    id: 'lys',
    name: 'Lys des absents',
    color: '#b8df8c',
    style: 'Soin',
    names: ['Rameau de l’aube', 'Aube du sanctuaire', 'Lys de mémoire'],
    story: 'Elowen a brodé chaque pétale pour un nom oublié du jardin.',
    two: { heal: 5 },
    three: { heal: 7 },
  },
  {
    id: 'eclipse',
    name: 'Œil de l’éclipse',
    color: '#c6a3ff',
    style: 'Initiative',
    names: ['Croissant du veilleur', 'Mantelet nocturne', 'Lune captive'],
    story: 'Un œil est resté ouvert dans la nuit où la couronne a perdu son ombre.',
    two: { speed: 3 },
    three: { ult: 15 },
  },
] as const
export type SetId = (typeof sets)[number]['id']
export type ItemId = `${SetId}-${Slot}`
export const items = sets.flatMap((set) =>
  slots.map((slot, i) => ({
    id: (set.id + '-' + slot) as ItemId,
    set: set.id,
    slot,
    name: set.names[i],
  })),
)
export const media = sets.flatMap((s) =>
  [...slots, 'embleme'].map((k) => 'vespera-forge/equipements/' + s.id + '-' + k + '.webp'),
)
export const cost = [30, 15, 20, 25, 30] as const // index 0 pour créer, 1..4 pour améliorer
export const storageKey = 'vespera.forge.v1'
export type Gear = {
  version: 1
  embers: number
  levels: Partial<Record<ItemId, number>>
  worn: Record<string, Partial<Record<Slot, ItemId>>>
  paid: string[]
}
export type Stats = { atk: number; shield: number; speed: number; ult: number; heal: number }
export const empty = (): Stats => ({ atk: 0, shield: 0, speed: 0, ult: 0, heal: 0 })
export const initialGear = (): Gear => ({ version: 1, embers: 120, levels: {}, worn: {}, paid: [] })
export function itemStats(slot: Slot, lvl: number): Stats {
  const b = empty()
  if (lvl < 1 || lvl > 5 || !Number.isInteger(lvl)) return b
  if (slot === 'arme') b.atk = 1 + lvl
  if (slot === 'armure') b.shield = 25 + 15 * lvl
  if (slot === 'talisman') b.speed = 1 + lvl
  return b
}
function add(b: Stats, delta: Partial<Stats>) {
  for (const key of Object.keys(b) as (keyof Stats)[]) b[key] += delta[key] ?? 0
}
export function bonuses(g: Gear, hero: string): Stats {
  const b = empty(),
    equipped = Object.values(g.worn[hero] ?? {})
  for (const item of items)
    if (equipped.includes(item.id)) add(b, itemStats(item.slot, g.levels[item.id] ?? 0))
  for (const s of sets) {
    const count = equipped.filter((id) => id?.startsWith(s.id + '-')).length
    if (count >= 2) add(b, s.two)
    if (count === 3) add(b, s.three)
  }
  return b
}
export function temper(g: Gear, id: ItemId): Gear {
  const l = g.levels[id] ?? 0
  if (!items.some((x) => x.id === id) || l >= 5 || g.embers < cost[l]) return g
  return { ...g, embers: g.embers - cost[l], levels: { ...g.levels, [id]: l + 1 } }
}
export function owner(g: Gear, id: ItemId) {
  return Object.keys(g.worn).find((h) => Object.values(g.worn[h]).includes(id))
}
// Le transfert est explicite et doit avoir été confirmé dans l'interface.
export function equip(g: Gear, owned: readonly string[], h: string, id: ItemId, transfer = false): Gear {
  const item = items.find((i) => i.id === id),
    prev = owner(g, id)
  if (!owned.includes(h) || !item || !g.levels[id] || prev === h || (prev && !transfer)) return g
  const worn = { ...g.worn }
  if (prev) {
    worn[prev] = { ...worn[prev] }
    delete worn[prev][item.slot]
    if (!Object.keys(worn[prev]).length) delete worn[prev]
  }
  worn[h] = { ...worn[h], [item.slot]: id }
  return { ...g, worn }
}
export function remove(g: Gear, h: string, slot: Slot): Gear {
  if (!g.worn[h]?.[slot]) return g
  const worn = { ...g.worn, [h]: { ...g.worn[h] } }
  delete worn[h][slot]
  if (!Object.keys(worn[h]).length) delete worn[h]
  return { ...g, worn }
}
// Une seule tentative active. Payer uniquement lors de la validation de la victoire.
export const income = { combat: 10, defi: 10, elite: 20, boss: 40 } as const
export function reward(g: Gear, runId: string, step: number, kind: keyof typeof income): Gear {
  if (
    !/^r[a-f0-9]{24}$/.test(runId) ||
    !Number.isSafeInteger(step) ||
    step < 0 ||
    step > 99 ||
    !Object.hasOwn(income, kind)
  )
    return g
  const key = runId + '-' + step
  if (g.paid.includes(key) || !Number.isSafeInteger(g.embers + income[kind])) return g
  return { ...g, embers: g.embers + income[kind], paid: [...g.paid, key].slice(-256) }
}
export function snapshot(g: Gear, team: readonly string[]) {
  return Object.fromEntries(team.map((h) => [h, bonuses(g, h)])) as Record<string, Stats>
}
export function parseGear(raw: string, owned: readonly string[]): Gear {
  function fail(): never {
    throw Error('Sauvegarde de la Forge invalide. Original conservé.')
  }
  if (raw.length > 64000) fail()
  const g = JSON.parse(raw) as Gear
  const dict = (x: unknown) => x !== null && typeof x === 'object' && !Array.isArray(x)
  if (
    !dict(g) ||
    g.version !== 1 ||
    !Number.isSafeInteger(g.embers) ||
    g.embers < 0 ||
    !dict(g.levels) ||
    !dict(g.worn) ||
    !Array.isArray(g.paid) ||
    g.paid.length > 256 ||
    g.paid.some((k) => typeof k !== 'string' || !/^r[a-f0-9]{24}-([0-9]|[1-9][0-9])$/.test(k)) ||
    new Set(g.paid).size !== g.paid.length
  )
    fail()
  for (const [id, l] of Object.entries(g.levels))
    if (!items.some((i) => i.id === id) || typeof l !== 'number' || !Number.isInteger(l) || l < 1 || l > 5)
      fail()
  const used = new Set<string>()
  for (const [h, gear] of Object.entries(g.worn)) {
    if (!owned.includes(h) || !dict(gear)) fail()
    for (const [s, id] of Object.entries(gear)) {
      if (!id || !items.some((i) => i.id === id && i.slot === s) || !g.levels[id] || used.has(id)) fail()
      used.add(id)
    }
  }
  return g
}

export type Loadout = ReturnType<typeof snapshot>
// Avec trois emplacements, les bonus ne peuvent venir que d’une seule famille.
// Retirer ses bonus laisse uniquement les valeurs possibles des trois pièces.
export function validSnapshot(value: Loadout, team: readonly string[]) {
  if (!value || Array.isArray(value) || Object.keys(value).length !== team.length) return false
  const tiers = [empty()]
  for (const s of sets) {
    const b = empty()
    add(b, s.two)
    tiers.push({ ...b })
    add(b, s.three)
    tiers.push(b)
  }
  return team.every((h) => {
    const b = value[h]
    if (!b || Object.keys(b).length !== 5 || !Object.values(b).every(Number.isSafeInteger)) return false
    return tiers.some((t, i) => {
      const a = b.atk - t.atk,
        d = b.shield - t.shield,
        v = b.speed - t.speed
      return (
        b.ult === t.ult &&
        b.heal === t.heal &&
        (a === 0 || (a >= 2 && a <= 6)) &&
        (d === 0 || (d >= 40 && d <= 100 && (d - 40) % 15 === 0)) &&
        (v === 0 || (v >= 2 && v <= 6)) &&
        [a, d, v].filter(Boolean).length >= (i === 0 ? 0 : i % 2 ? 2 : 3)
      )
    })
  })
}
