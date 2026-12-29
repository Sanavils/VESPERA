import { species, type Mob } from './enemies.ts'
import type { Battle } from '../engine/state.ts'
import { opponents, slotsOfBattle } from '../engine/state.ts'
import { hostile, isVeteran, type Hero, type Id } from './units.ts'
import {
  actors,
  newHeroes,
  poses,
  symbols,
  routeFile,
  type BcManifest,
  type HubManifest,
  type Manifest,
  type NewHero,
  type Plus,
  type Pose,
} from './pack.ts'

type Original = (typeof actors)[number]
type Sprite = { src: string; left: number; bottom: number; height: number }
type Character = { portrait: string; poses: Record<Pose, Sprite> }
type Embedded = { resources: Record<string, string> }
const embedded = document.getElementById('vespera-pack')
const offline: Embedded | undefined = embedded ? JSON.parse(embedded.textContent!) : undefined
embedded?.remove()
const pack: Manifest = import.meta.env.VESPERA_MANIFEST
export const hub: HubManifest = import.meta.env.VESPERA_HUB
export const plus: Plus = import.meta.env.VESPERA_PLUS
export const bc: BcManifest = import.meta.env.VESPERA_BC
export const supplemental = (a: { file: string }) => asset('vespera-plus/' + a.file)
export const bcAsset = (file: string) => asset('vespera-bc/' + file)
const url = (path: string) => asset('vespera-base/' + path)
const cache = new Map<string, string>()
// En mode autonome, seuls les médias demandés sont décodés, une seule fois.
export function asset(file: string) {
  if (!offline) return new URL(import.meta.env.BASE_URL + file, document.baseURI).href
  const cached = cache.get(file)
  if (cached) return cached
  const data = offline.resources[file]
  if (!data) throw Error('Média absent du fichier autonome · ' + file)
  const comma = data.indexOf(',')
  const raw = atob(data.slice(comma + 1))
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  const value = URL.createObjectURL(new Blob([bytes], { type: data.slice(5, data.indexOf(';')) }))
  cache.set(file, value)
  delete offline.resources[file]
  return value
}
export type SceneId = keyof Manifest['backgrounds']
export function sceneFor(id: SceneId) {
  const { title, groundY, file } = pack.backgrounds[id]
  return {
    id,
    title,
    ground: Math.round(864 * groundY),
    get backdrop() {
      return url(file)
    },
  }
}
// Prévisualisation artistique locale uniquement, le combat livré reste au Bastion.
const preview = import.meta.env.DEV ? new URLSearchParams(location.search).get('scene') : null
export const scene = sceneFor(preview === 'sylve' || preview === 'marais' ? preview : 'bastion')
// Les hauteurs décrivent la pose de repos, les pieds sont le point fixe.
export const layout: Record<Hero | 'roi', { x: number; height: number }> = {
  elowen: { x: 144, height: 275 },
  soren: { x: 310, height: 259 },
  lilith: { x: 474, height: 256 },
  varek: { x: 648, height: 239 },
  kael: { x: 560, height: 252 },
  nyx: { x: 560, height: 248 },
  garenne: { x: 560, height: 250 },
  solenne: { x: 560, height: 255 },
  esther: { x: 225, height: 258 },
  carmilla: { x: 225, height: 256 },
  abel: { x: 225, height: 252 },
  morrigan: { x: 225, height: 258 },
  roi: { x: 1195, height: 480 },
}
// Coordonnées fixes par case de formation (0..2 = avant, 3..5 = arrière).
// Pour l’équipe historique [lilith, varek, null, elowen, null, soren], les x correspondent exactement à la maquette.
const slotCoords: { x: number; height: number }[] = [
  { x: 474, height: 256 },
  { x: 648, height: 248 },
  { x: 562, height: 252 },
  { x: 144, height: 266 },
  { x: 232, height: 260 },
  { x: 310, height: 259 },
]
function spriteBase(id: Original, pose: Pose): Sprite {
  const { file, width, height, originX, originY, heightFactor } = pack.actors[id][pose]
  const h = layout[id].height * heightFactor
  return { src: url(file), height: h, left: (-originX * width * h) / height, bottom: (originY - 1) * h }
}
function spriteBc(id: NewHero, pose: Pose, baseHeight?: number): Sprite {
  const { file, width, height, originX, originY, heightFactor } = bc.actors[id][pose]
  const h = (baseHeight ?? layout[id].height) * heightFactor
  return { src: bcAsset(file), height: h, left: (-originX * width * h) / height, bottom: (originY - 1) * h }
}
const characters = {} as Record<Hero | 'roi', Character>
for (const id of actors) {
  const frames = {} as Character['poses']
  for (const pose of poses) Object.defineProperty(frames, pose, { get: () => spriteBase(id, pose) })
  characters[id] = {
    get portrait() {
      return url(pack.portraits[id])
    },
    poses: frames,
  }
}
for (const id of newHeroes) {
  const frames = {} as Character['poses']
  for (const pose of poses) Object.defineProperty(frames, pose, { get: () => spriteBc(id, pose) })
  characters[id] = {
    get portrait() {
      return bcAsset(bc.heroes[id].portrait)
    },
    poses: frames,
  }
}
export function heroSprite(id: Hero, pose: Pose, baseHeight: number): Sprite {
  if (isVeteran(id)) {
    const a = pack.actors[id as Exclude<Original, 'roi'>][pose]
    const h = baseHeight * a.heightFactor
    return { src: url(a.file), height: h, left: (-a.originX * a.width * h) / a.height, bottom: (a.originY - 1) * h }
  }
  return spriteBc(id as NewHero, pose, baseHeight)
}
export const art = {
  actors: characters,
  logo: url(pack.logo),
  card(key: string) {
    if (key in pack.cards) return url(pack.cards[key as keyof Manifest['cards']].file)
    if (key in bc.cards) return bcAsset(bc.cards[key as keyof BcManifest['cards']].file)
    return ''
  },
  ultimate(id: Hero) {
    if (id in plus.ultimates) return supplemental(plus.ultimates[id as keyof typeof plus.ultimates])
    return bcAsset(bc.ultimates[id as NewHero].file)
  },
  sigil(key: keyof BcManifest['sigils']) {
    return bcAsset(bc.sigils[key].file)
  },
  fx(key: keyof BcManifest['fx']) {
    return bcAsset(bc.fx[key].file)
  },
  sceneBc(key: 'cour' | 'astres') {
    return key === 'astres' ? asset(hub.scenes.astres.file) : bcAsset(bc.backgrounds.cour.file)
  },
  icons: Object.fromEntries(Object.entries(symbols).map(([name, key]) => [name, url(pack.icons[key])])),
  audio: {
    music: url(pack.sounds.bastion),
    card: url(pack.sounds.carte),
    hit: url(pack.sounds.lame),
    shield: url(pack.sounds.garde),
  },
}
export function prepareSprites(ids: Id[]) {
  for (const id of new Set(ids)) {
    if (isMob(id)) {
      const k = species(id)
      const group = k === 'invocateur' ? bc.actors.invocateur : plus.actors[k]
      for (const pose of poses) {
        const img = new Image()
        img.src = k === 'invocateur' ? bcAsset(group[pose].file) : supplemental(group[pose])
        void img.decode().catch(() => {})
      }
      continue
    }
    for (const pose of poses.slice(1)) {
      const img = new Image()
      img.src = characters[id].poses[pose].src
      void img.decode().catch(() => {})
    }
  }
}

export const isMob = (id: Id): id is Mob => hostile(id) && id !== 'roi'
export const routeArt = () => asset(routeFile)
export const rune = (key: keyof Manifest['icons']) => url(pack.icons[key])
export const battleScene = (b: Battle) => (b.mission ? sceneFor(b.mission.scene) : scene)
export function monsterArt(id: Mob) {
  const k = species(id)
  if (k === 'invocateur')
    return {
      backgroundImage: 'url(' + bcAsset(bc.actors.invocateur.idle.file) + ')',
      backgroundSize: 'contain',
      backgroundRepeat: 'no-repeat',
      backgroundPosition: 'center bottom',
    }
  return {
    backgroundImage: 'url(' + supplemental(plus.enemies[k]) + ')',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  }
}
export function monsterSprite(id: Mob, pose: Pose, size: number) {
  const k = species(id)
  if (k === 'invocateur') {
    const a = bc.actors.invocateur[pose],
      height = size * a.heightFactor
    return {
      left: (-a.originX * a.width * height) / a.height,
      bottom: (a.originY - 1) * height,
      height,
      src: bcAsset(a.file),
    }
  }
  const a = plus.actors[k][pose],
    height = size * a.heightFactor
  return {
    left: (-a.originX * a.width * height) / a.height,
    bottom: (a.originY - 1) * height,
    height,
    src: supplemental(a),
  }
}
export function locationOf(b: Battle, id: Id) {
  if (id === 'roi') return layout.roi
  if (!isMob(id)) {
    const slots = slotsOfBattle(b)
    const idx = slots.indexOf(id)
    if (idx >= 0) {
      // Préserver exactement la composition historique quand l’équipe est par défaut.
      const isHistorical = slots.every((s, i) => s === ['lilith', 'varek', null, 'elowen', null, 'soren'][i])
      if (isHistorical) return layout[id]
      const row = idx < 3 ? slots.slice(0, 3) : slots.slice(3, 6)
      const col = idx % 3
      const occupiedCount = row.filter(Boolean).length
      if (occupiedCount === 1) return { x: idx < 3 ? 565 : 225, height: idx < 3 ? 250 : 262 }
      if (occupiedCount === 2) {
        const orderInRow = row.slice(0, col).filter(Boolean).length
        return idx < 3
          ? { x: orderInRow === 0 ? 480 : 650, height: orderInRow === 0 ? 254 : 244 }
          : { x: orderInRow === 0 ? 145 : 310, height: orderInRow === 0 ? 264 : 258 }
      }
      if (idx < 3) {
        return { x: [452, 560, 668][col], height: [248, 254, 240][col] }
      }
      return { x: [108, 214, 320][col], height: [258, 264, 252][col] }
    }
    return slotCoords[0]
  }
  const group = opponents(b)
  const n = group.length
  return {
    x: 1160 + (group.indexOf(id) - (n - 1) / 2) * (n === 3 ? 224 : 302),
    height: n === 3 ? 238 : n === 2 ? 305 : 365,
  }
}
