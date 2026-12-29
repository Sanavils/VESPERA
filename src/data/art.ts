import { species, type Mob } from './enemies.ts'
import type { Battle } from '../engine/state.ts'
import { opponents } from '../engine/state.ts'
import { hostile } from './units.ts'
type Original = (typeof actors)[number]
import type { Id } from './units.ts'
import {
  actors,
  poses,
  symbols,
  routeFile,
  fallbackFile,
  type Plus,
  type HubManifest,
  type Manifest,
  type Pose,
} from './pack.ts'

type Sprite = { src: string; left: number; bottom: number; height: number }
type Character = { portrait: string; poses: Record<Pose, Sprite> }
type Embedded = { resources: Record<string, string> }
const embedded = document.getElementById('vespera-pack')
const offline: Embedded | undefined = embedded ? JSON.parse(embedded.textContent!) : undefined
embedded?.remove()
const pack: Manifest = import.meta.env.VESPERA_MANIFEST
export const hub: HubManifest = import.meta.env.VESPERA_HUB
export const plus: Plus = import.meta.env.VESPERA_PLUS
export const supplemental = (a: { file: string }) => asset('vespera-plus/' + a.file)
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
export const layout: Record<Original, { x: number; height: number }> = {
  elowen: { x: 144, height: 275 },
  soren: { x: 310, height: 259 },
  lilith: { x: 474, height: 256 },
  varek: { x: 648, height: 239 },
  roi: { x: 1195, height: 480 },
}
function sprite(id: Original, pose: Pose): Sprite {
  const { file, width, height, originX, originY, heightFactor } = pack.actors[id][pose]
  const h = layout[id].height * heightFactor
  return { src: url(file), height: h, left: (-originX * width * h) / height, bottom: (originY - 1) * h }
}
const characters = {} as Record<Original, Character>
for (const id of actors) {
  const frames = {} as Character['poses']
  for (const pose of poses) Object.defineProperty(frames, pose, { get: () => sprite(id, pose) })
  characters[id] = {
    get portrait() {
      return url(pack.portraits[id])
    },
    poses: frames,
  }
}
export const art = {
  actors: characters,
  logo: url(pack.logo),
  card(id: keyof Manifest['cards']) {
    return url(pack.cards[id].file)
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
      if (k !== 'invocateur')
        for (const pose of poses) {
          const img = new Image()
          img.src = supplemental(plus.actors[k][pose])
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
      backgroundImage: 'url(' + asset(fallbackFile) + ')',
      backgroundSize: '400% 200%',
      backgroundPosition: '33.33% 100%',
    }
  return {
    backgroundImage: 'url(' + supplemental(plus.enemies[k]) + ')',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  }
}
export function monsterSprite(id: Mob, pose: Pose, size: number) {
  const k = species(id)
  if (k === 'invocateur') return { left: -size / 2, bottom: 0, height: size, src: '' }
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
  if (!isMob(id)) return layout[id]
  const group = opponents(b)
  const n = group.length
  return {
    x: 1160 + (group.indexOf(id) - (n - 1) / 2) * (n === 3 ? 224 : 302),
    height: n === 3 ? 238 : n === 2 ? 305 : 365,
  }
}
