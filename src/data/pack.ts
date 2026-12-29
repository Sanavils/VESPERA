// Adaptateur des ressources. Le moteur ne connaît ni les fichiers ni les poses.
export const actors = ['varek', 'lilith', 'soren', 'elowen', 'roi'] as const
export const poses = ['idle', 'windup', 'action', 'guard'] as const
export type Pose = (typeof poses)[number]
type Entry = Record<string, unknown>
const clean = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
const aliases = {
  varek: /varek/,
  lilith: /lilith/,
  soren: /soren/,
  elowen: /elowen/,
  roi: /\broi\b|king|boss|faceless/,
}
export const pathOf = (path: string) =>
  path
    .replaceAll('\\', '/')
    .replace(/^.*?vespera\//i, '')
    .replace(/^(\.\/|\/)+/, '')
export function catalog(manifest: unknown) {
  const files = new Map<string, string>()
  const meta = new Map<string, Entry>()
  function visit(value: unknown, keys: string[], parent: Entry) {
    if (value && typeof value === 'object') {
      const obj = value as Entry
      const tags = ['id', 'key', 'owner', 'character', 'slot', 'pose', 'name', 'type', 'role', 'label']
        .map((k) => obj[k])
        .filter((t) => typeof t === 'string')
        .join(' ')
      const props = { ...parent, ...obj }
      for (const [key, child] of Object.entries(obj)) visit(child, [...keys, tags, key], props)
      return
    }
    if (typeof value !== 'string' || !/[.](png|webp|mp3|jpg|jpeg|ogg|wav)$/i.test(value)) return
    const path = pathOf(value)
    if (path.split('/').includes('..') || path.includes(':')) return
    const description = clean(keys.join(' ') + ' ' + path)
    const owner = actors.find((a) => aliases[a].test(description))
    const pose = poses.find((p) => description.split(' ').includes(p))
    let label = ''
    if (/\.(mp3|wav|ogg)$/i.test(path)) {
      if (/shield|barrier|bouclier|guard|block/.test(description)) label = 'audio.shield'
      else if (/card|carte|draw|pioche|flip/.test(description)) label = 'audio.card'
      else if (/hit|slash|strike|frappe|impact|attack/.test(description)) label = 'audio.hit'
      else label = 'audio.music'
    } else if (/logo|wordmark/.test(description)) label = 'logo'
    else if (
      /background|decor|arena|environment|environnement|scene|bastion|foret|forest|marais|swamp/.test(
        description,
      )
    ) {
      if (/bastion|fortress|fallen/.test(description)) label = 'scene.bastion'
      if (/foret|forest|wood/.test(description)) label = 'scene.forest'
      if (/marais|swamp|marsh|bog/.test(description)) label = 'scene.swamp'
    } else if (owner && /portrait|avatar|headshot|face icon/.test(description)) label = owner + '.portrait'
    else if (owner && pose) label = owner + '.' + pose
    else if (
      owner &&
      (/card|carte|illustration/.test(description) ||
        /\b(varek|lilith|soren|elowen) [a-hu]\b/.test(description))
    ) {
      const slot = String(
        parent.slot ??
          description.match(/\b(?:varek|lilith|soren|elowen) ([a-hu])\b/)?.[1] ??
          description.match(/\b([a-hu])\b/)?.[1] ??
          '',
      ).toUpperCase()
      if (/^[A-HU]$/.test(slot)) label = 'card.' + owner + '-' + slot
    } else if (/icon|icone|ui /.test(description)) {
      const symbols = {
        fire: /fire|feu/,
        wind: /wind|vent/,
        shield: /shield|bouclier/,
        cards: /deck|draw|pioche/,
        discard: /discard|defausse/,
        sword: /sword|attaque|attack/,
        target: /target|cible/,
        book: /book|journal/,
        pause: /pause/,
        bolt: /reaction|energy|energie/,
      }
      const icon = Object.entries(symbols).find(([, re]) => re.test(description))
      if (icon) label = 'icon.' + icon[0]
    }
    if (label) {
      files.set(label, path)
      meta.set(label, parent)
    }
  }
  visit(manifest, [], {})
  return { files, meta }
}
export function validatePack(manifest: unknown) {
  const index = catalog(manifest)
  const expected = [
    'logo',
    'scene.bastion',
    'scene.forest',
    'scene.swamp',
    'audio.music',
    'audio.hit',
    'audio.card',
    'audio.shield',
  ]
  for (const a of actors) {
    for (const pose of [...poses, 'portrait']) expected.push(a + '.' + pose)
    if (a !== 'roi') for (const slot of 'ABCDEFGH') expected.push('card.' + a + '-' + slot)
  }
  const missing = expected.filter((key) => !index.files.has(key))
  if (missing.length)
    throw Error('Manifeste incomplet · ' + missing.slice(0, 5).join(', ') + ' (' + missing.length + ')')
  return index
}
