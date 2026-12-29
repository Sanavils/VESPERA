import type { Id } from './units.ts'
import { actors, poses, symbols, type Manifest, type Pose } from './pack.ts'

type Sprite = { src: string; left: number; bottom: number; height: number }
type Character = { portrait: string; poses: Record<Pose, Sprite> }
type Embedded = { manifest: Manifest; resources: Record<string, string> }
const embedded = document.getElementById('vespera-pack')
const offline: Embedded | undefined = embedded ? JSON.parse(embedded.textContent!) : undefined
embedded?.remove()
const pack: Manifest = offline?.manifest ?? import.meta.env.VESPERA_MANIFEST
const cache = new Map<string, string>()
// En mode autonome, seuls les médias demandés sont décodés, une seule fois.
function url(file: string) {
  if (!offline) return import.meta.env.BASE_URL + 'vespera/' + file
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
  return { id, title, ground: Math.round(864 * groundY), backdrop: url(file) }
}
// Prévisualisation artistique locale uniquement, le combat livré reste au Bastion.
const preview = import.meta.env.DEV ? new URLSearchParams(location.search).get('scene') : null
export const scene = sceneFor(preview === 'sylve' || preview === 'marais' ? preview : 'bastion')
// Les hauteurs décrivent la pose de repos, les pieds sont le point fixe.
export const layout: Record<Id, { x: number; height: number }> = {
  elowen: { x: 144, height: 275 },
  soren: { x: 310, height: 259 },
  lilith: { x: 474, height: 256 },
  varek: { x: 648, height: 239 },
  roi: { x: 1195, height: 480 },
}
function sprite(id: Id, pose: Pose): Sprite {
  const { file, width, height, originX, originY, heightFactor } = pack.actors[id][pose]
  const h = layout[id].height * heightFactor
  return { src: url(file), height: h, left: (-originX * width * h) / height, bottom: (originY - 1) * h }
}
const characters = {} as Record<Id, Character>
for (const id of actors) {
  const frames = {} as Character['poses']
  for (const pose of poses) frames[pose] = sprite(id, pose)
  characters[id] = { portrait: url(pack.portraits[id]), poses: frames }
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
    for (const pose of poses.slice(1)) {
      const img = new Image()
      img.src = characters[id].poses[pose].src
      void img.decode().catch(() => {})
    }
  }
}
