import type { Id } from './units.ts'
import { actors, poses, catalog, type Pose } from './pack.ts'
export type SceneId = 'bastion' | 'forest' | 'swamp'
type Sprite = { src: string; left: number; bottom: number; height: number }
type Character = { portrait: string; poses: Record<Pose, Sprite> }
// Coordonnées de la scène en 1536 × 864. Chaque fichier est autonome.
const legacy = {
  backdrop: '/art/hall.webp',
  atlas: '/art/spells.webp',
  actors: {
    lilith: { body: '/art/lilith.webp', portrait: '/art/lilith-face.png' },
    soren: { body: '/art/soren.webp', portrait: '/art/soren-face.png' },
    elowen: { body: '/art/elowen.webp', portrait: '/art/elowen-face.png' },
    varek: { body: '/art/varek.webp', portrait: '/art/varek-face.png' },
    roi: { body: '/art/roi.webp', portrait: '/art/roi-face.png' },
  },
}
export const layout: Record<Id, { x: number; offset: number; height: number }> = {
  elowen: { x: 149, offset: -93, height: 302 },
  soren: { x: 313, offset: -90, height: 268 },
  lilith: { x: 462, offset: -106, height: 254 },
  varek: { x: 633, offset: -115, height: 252 },
  roi: { x: 1195, offset: -280, height: 512 },
}

type Embedded = { manifest: unknown; resources: Record<string, string> }
const embedded = document.getElementById('vespera-pack')?.textContent
const pack: Embedded = embedded
  ? JSON.parse(embedded)
  : { manifest: import.meta.env.VESPERA_MANIFEST, resources: {} }
const { files, meta } = catalog(pack.manifest)
function url(key: string) {
  const path = files.get(key)
  return path ? (pack.resources[path] ?? '/vespera/' + path) : ''
}
function byPrefix(prefix: string) {
  return Object.fromEntries(
    [...files.keys()].filter((k) => k.startsWith(prefix)).map((k) => [k.slice(prefix.length), url(k)]),
  )
}
function sprite(id: Id, pose: Pose): Sprite {
  const fallback = layout[id],
    key = id + '.' + pose
  if (!url(key))
    return { src: legacy.actors[id].body, left: fallback.offset, bottom: 0, height: fallback.height }
  const data = meta.get(key) ?? {}
  const anchor = (data.anchor ?? data.pivot ?? {}) as Record<string, number>
  const size = (data.size ?? data.canvas ?? {}) as Record<string, number>
  const w = Number(data.width ?? data.w ?? size.width ?? size.w ?? size[0])
  const h = Number(data.height ?? data.h ?? size.height ?? size.h ?? size[1])
  const ax = Number(anchor.x ?? anchor[0] ?? data.anchorX ?? 0.5)
  const ay = Number(anchor.y ?? anchor[1] ?? data.anchorY ?? 1)
  const height = Number(data.displayHeight ?? fallback.height)
  return {
    src: url(key),
    height,
    left: w && h ? (-(ax <= 1 ? ax * w : ax) * height) / h : fallback.offset,
    bottom: h ? (ay <= 1 ? ay : ay / h) * height - height : 0,
  }
}
const characters = {} as Record<Id, Character>
for (const id of actors) {
  const frames = {} as Character['poses']
  for (const pose of poses) frames[pose] = sprite(id, pose)
  characters[id] = { portrait: url(id + '.portrait') || legacy.actors[id].portrait, poses: frames }
}
export const art = {
  actors: characters,
  hasPack: !!pack.manifest,
  logo: url('logo'),
  cards: byPrefix('card.'),
  icons: byPrefix('icon.'),
  audio: byPrefix('audio.'),
  scene: 'bastion' as SceneId,
  scenes: {
    bastion: url('scene.bastion') || legacy.backdrop,
    forest: url('scene.forest'),
    swamp: url('scene.swamp'),
  },
  atlas: legacy.atlas,
}
export function prepareSprites(ids: Id[]) {
  for (const id of new Set(ids)) {
    for (const pose of art.hasPack ? poses.slice(1) : []) {
      const img = new Image()
      img.src = characters[id].poses[pose].src
      void img.decode().catch(() => {})
    }
  }
}
