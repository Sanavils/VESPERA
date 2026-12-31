import { media as awakeningMedia } from '../ascension/chronicles.ts'
import { media } from '../forge/forge.ts'
import type manifest from '../../public/vespera-base/manifest.json'
import type expansion from '../../public/vespera-plus/manifest.json'
export type Manifest = typeof manifest
export type Plus = typeof expansion
export const actors = ['varek', 'lilith', 'soren', 'elowen', 'roi'] as const
export const poses = ['idle', 'windup', 'action', 'guard'] as const
export type Pose = (typeof poses)[number]
export const symbols = { sword: 'espadon', combat: 'combat', boss: 'boss' } as const
export const routeFile = 'expedition/route.webp'
export const fallbackFile = 'expedition/fallback.webp'
export function combatFiles(pack: Manifest) {
  const paths = [
    pack.logo,
    ...Object.values(pack.backgrounds).map((x) => x.file),
    ...Object.values(pack.sounds),
    ...Object.values(pack.icons),
  ]
  for (const id of actors) {
    paths.push(pack.portraits[id])
    for (const pose of poses) {
      const sprite = pack.actors[id][pose]
      if (
        !(
          sprite.width > 0 &&
          sprite.height > 0 &&
          sprite.heightFactor > 0 &&
          sprite.originX >= 0 &&
          sprite.originY >= 0
        )
      )
        throw Error('Pose invalide ' + id + ' ' + pose)
      paths.push(sprite.file)
    }
    if (id === 'roi') continue
    for (const slot of 'ABCDEFGH') {
      const key = (id + '-' + slot) as keyof Manifest['cards'],
        card = pack.cards[key]
      if (card.hero !== id || card.slot !== slot) throw Error('Illustration invalide ' + key)
      paths.push(card.file)
    }
  }
  return paths
}
export function gameFiles(base: Manifest, plus: Plus) {
  const paths = [routeFile, fallbackFile, ...combatFiles(base).map((p) => 'vespera-base/' + p)]
  const add = (a: { file: string }) => paths.push('vespera-plus/' + a.file)
  for (const [id, enemy] of Object.entries(plus.enemies)) {
    if (enemy.phase !== 1 || id === 'roi') continue
    add(enemy)
    for (const pose of poses) add(plus.actors[id as keyof Plus['actors']][pose])
  }
  for (const section of [plus.events, plus.relics, plus.sounds, plus.status, plus.ultimates])
    Object.values(section).forEach(add)
  if (paths.some((p) => !p || p.includes('..') || p.startsWith('/')) || new Set(paths).size !== paths.length)
    throw Error('Chemin manquant ou dupliqué')
  return paths
}

export type HubManifest = typeof import('../../public/vespera-hub/manifest.json')
export type BcManifest = typeof import('../../public/vespera-bc/manifest.json')
export const newHeroes = [
  'kael',
  'nyx',
  'garenne',
  'solenne',
  'esther',
  'carmilla',
  'abel',
  'morrigan',
] as const
export type NewHero = (typeof newHeroes)[number]
export function hubFiles(hub: HubManifest) {
  return [
    hub.font,
    ...Object.values(hub.scenes).map((x) => x.file),
    ...Object.values(hub.audio).map((x) => x.file),
    ...hub.portraits,
    ...hub.objects,
    hub.logo,
  ]
}
export function bcFiles(bc: BcManifest) {
  const paths: string[] = []
  const add = (rel: string) => paths.push('vespera-bc/' + rel)
  for (const id of newHeroes) {
    add(bc.heroes[id].portrait)
    for (const pose of poses) {
      const sprite = bc.actors[id][pose]
      if (
        !(
          sprite.width > 0 &&
          sprite.height > 0 &&
          sprite.heightFactor > 0 &&
          sprite.originX >= 0 &&
          sprite.originY >= 0
        )
      )
        throw Error('Pose invalide ' + id + ' ' + pose)
      add(sprite.file)
    }
    for (const slot of 'ABCDEFGH') {
      const key = (id + '-' + slot) as keyof BcManifest['cards']
      add(bc.cards[key].file)
    }
    add(bc.ultimates[id].file)
  }
  for (const pose of poses) add(bc.actors.invocateur[pose].file)
  for (const s of Object.values(bc.sigils)) add(s.file)
  for (const f of Object.values(bc.fx)) add(f.file)
  add(bc.backgrounds.cour.file)
  for (const a of Object.values(bc.audio)) add(a.file)
  if (paths.some((p) => !p || p.includes('..') || p.startsWith('/')) || new Set(paths).size !== paths.length)
    throw Error('Chemin BC manquant ou dupliqué')
  return paths
}
export const fixFiles = [
  ...[...actors.filter(id => id !== 'roi'), ...newHeroes].map(id=>'vespera-fix/audio/'+id+'.mp3'),
  ...['cendres','cristal','anneau'].map(id=>'vespera-fix/souvenirs/'+id+'.webp'),
]
export function allFiles(pack: Manifest, plus: Plus, hub: HubManifest, bc?: BcManifest) {
  return [...new Set([...gameFiles(pack, plus), ...hubFiles(hub), ...media, ...awakeningMedia, ...(bc ? [...bcFiles(bc), ...fixFiles] : [])])]
}
