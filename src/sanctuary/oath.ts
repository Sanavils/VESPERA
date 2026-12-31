import type { Hero } from '../data/units.ts'

export const oathKey = 'vespera.sanctuaire.v1'
export const guides = {
  varek: 'La porte reconnaîtra mon serment. J’aimerais pouvoir dire la même chose de mon nom.',
  lilith: 'J’ai brûlé la liste du roi de mes propres mains. Les lettres ont survécu aux flammes.',
  soren: 'La dernière fois que nous avons franchi cette porte, nous étions cinq.',
  elowen: 'Dans le jardin des absents, une fleur se referme chaque fois qu’un nom disparaît.',
} as const
export const stones = {
  cendres: [
    'Cendres du trône',
    'Varek pose la main sur la pierre. « Je reconnais cette écriture. C’est la mienne. »',
  ],
  cristal: [
    'Éclat de nuit',
    'Sous la couronne, un reflet ouvre les yeux. Une enfant rit de l’autre côté du verre.',
  ],
  anneau: [
    'Anneau sans nom',
    'Une toute petite main a tracé ces mots au dos de l’anneau. « Attends-moi à la porte. »',
  ],
} as const
export const hint = '« La Lune veille sur la Couronne. Le Soleil vient en dernier, pour lire ce qui reste. »'
export const route = ['archives', 'taverne', 'marche', 'forge', 'astres', 'portail'] as const
export const marks = ['Lune', 'Couronne', 'Soleil'] as const
export type Stone = keyof typeof stones
export type Place = (typeof route)[number]
export type Scene = Place | 'accueil' | 'sanctuaire' | 'chapelle'
export type Mark = (typeof marks)[number]
export type Prefs = { music: number; fx: number; mute: boolean; reduce: boolean }
export interface Oath extends Prefs {
  version: 1
  started: boolean
  read: boolean
  hero: Hero | ''
  stone: Stone | ''
  sealed: boolean
  runes: Mark[]
  complete: boolean
  seen: Place[]
  memories: Stone[]
}
export function fresh(p?: Prefs): Oath {
  return {
    version: 1,
    started: false,
    read: false,
    hero: '',
    stone: '',
    sealed: false,
    runes: [],
    complete: false,
    seen: [],
    memories: [],
    music: p?.music ?? 32,
    fx: p?.fx ?? 55,
    mute: p?.mute ?? false,
    reduce: p?.reduce ?? false,
  }
}
export const step = (p: Oath) =>
  !p.read ? 0 : !p.hero ? 1 : !p.stone ? 2 : !p.sealed ? 3 : p.runes.length < 3 ? 4 : p.complete ? 6 : 5
export const destination = (p: Oath): Place => route.at(step(p)) ?? 'portail'
export function isPlace(id: string): id is Place {
  return route.some((x) => x === id)
}
export type Action =
  | { type: 'start' | 'read' | 'forge' | 'end' | 'reset' }
  | { type: 'visit'; id: Place }
  | { type: 'hero'; id: Hero }
  | { type: 'stone'; id: Stone }
  | { type: 'rune'; id: Mark }
  | { type: 'prefs'; patch: Partial<Prefs> }
export function change(p: Oath, a: Action): Oath {
  if (a.type === 'reset') return { ...fresh(p), started: true, memories: p.memories }
  if (a.type === 'prefs') return { ...p, ...a.patch }
  if (a.type === 'start') return p.started ? p : { ...p, started: true }
  if (!p.started) return p
  switch (a.type) {
    case 'visit':
      if (!p.seen.includes(a.id)) return { ...p, seen: [...p.seen, a.id] }
      break
    case 'read':
      return { ...p, read: true }
    case 'hero':
      return { ...p, hero: a.id }
    case 'stone':
      if (p.hero && !p.sealed) return { ...p, stone: a.id }
      break
    case 'forge':
      if (p.stone && p.read) return { ...p, sealed: true }
      break
    case 'rune':
      if (p.sealed && p.runes.length < 3)
        return { ...p, runes: a.id === marks[p.runes.length] ? [...p.runes, a.id] : [] }
      break
    case 'end':
      if (p.runes.length === 3 && p.stone && !p.complete)
        return { ...p, complete: true, memories: [...new Set([...p.memories, p.stone])] }
      break
  }
  return p
}
const stone = (x: unknown): x is Stone => typeof x === 'string' && Object.hasOwn(stones, x)
function list(x: unknown, max: number): x is unknown[] {
  return Array.isArray(x) && x.length <= max && new Set(x).size === x.length
}
export function parseOath(raw: string): Oath {
  if (raw.length > 64000) throw Error('Fichier trop volumineux.')
  const p = JSON.parse(raw)
  if (!p || p.version !== 1 || Object.keys(p).some((k) => !Object.hasOwn(fresh(), k)))
    throw Error('Format de sauvegarde inconnu.')
  // Les parties de la démonstration v1 ne contenaient que le souvenir actif.
  if (!Object.hasOwn(p, 'memories')) p.memories = p.complete ? [p.stone] : []
  const valid =
    ['started', 'read', 'sealed', 'complete', 'mute', 'reduce'].every((k) => typeof p[k] === 'boolean') &&
    ['music', 'fx'].every((k) => Number.isInteger(p[k]) && p[k] >= 0 && p[k] <= 100) &&
    (p.hero === '' || (typeof p.hero === 'string' && Object.hasOwn(guides, p.hero))) &&
    (p.stone === '' || stone(p.stone)) &&
    list(p.memories, 3) &&
    p.memories.every(stone) &&
    list(p.seen, 6) &&
    p.seen.every((id: unknown) => typeof id === 'string' && isPlace(id)) &&
    list(p.runes, 3) &&
    p.runes.every((r: unknown, i: number) => r === marks[i]) &&
    (!p.stone || p.hero) &&
    (!p.sealed || (p.stone && p.read)) &&
    (!p.runes.length || p.sealed) &&
    (!p.complete || (p.runes.length === 3 && p.memories.includes(p.stone))) &&
    (p.started || !(p.read || p.hero || p.seen.length))
  if (!valid) throw Error('Sauvegarde incohérente.')
  return p
}
