import type manifest from '../../public/vespera/manifest.json'
export type Manifest = typeof manifest
export const actors = ['varek', 'lilith', 'soren', 'elowen', 'roi'] as const
export const poses = ['idle', 'windup', 'action', 'guard'] as const
export type Pose = (typeof poses)[number]
export const symbols = { sword: 'espadon', combat: 'combat', boss: 'boss' } as const

// Une seule liste pour la validation des chemins et l'export du combat hors ligne.
export function combatFiles(pack: Manifest) {
  const paths = [
    pack.logo,
    ...Object.values(pack.backgrounds).map((scene) => scene.file),
    ...Object.values(pack.sounds),
    ...Object.values(symbols).map((key) => pack.icons[key]),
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
      const key = (id + '-' + slot) as keyof Manifest['cards']
      const card = pack.cards[key]
      if (card.hero !== id || card.slot !== slot) throw Error('Illustration invalide ' + key)
      paths.push(card.file)
    }
  }
  if (paths.some((p) => !p || p.includes('..') || p.startsWith('/')) || new Set(paths).size !== paths.length)
    throw Error('Chemin manquant ou dupliqué dans le manifeste')
  return paths
}
