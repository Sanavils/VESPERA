export type Move = {
  name: string
  power: number
  scope:
    | 'single'
    | 'back'
    | 'all'
    | 'weak'
    | 'ward'
    | 'heal'
    | 'summon'
    | 'rearFast'
    | 'fast'
    | 'frontWeak'
    | 'front'
    | 'mark'
    | 'arrow'
    | 'parry'
  effect?: 'poison' | 'bleed' | 'slow' | 'drain'
  hits?: number
}
function foe(name: string, max: number, def: number, speed: number, weaknesses: string[], moves: Move[]) {
  return { name, max, def, speed, weaknesses, moves }
}
export const enemies = {
  vigie: foe(
    'Vigie des ramures',
    950,
    72,
    98,
    ['Feu'],
    [{ name: 'Perce-bois', power: 380, scope: 'single' }],
  ),
  ronce: foe(
    'Lame des ronces',
    780,
    55,
    120,
    ['Vent'],
    [{ name: 'Entaille', power: 260, scope: 'weak', effect: 'bleed' }],
  ),
  veilleuse: foe(
    'Veilleuse égarée',
    840,
    68,
    106,
    ['Ténèbres'],
    [{ name: 'Feu follet', power: 230, scope: 'back' }],
  ),
  colosse: foe(
    'Colosse de mousse',
    1580,
    175,
    78,
    ['Feu'],
    [
      { name: 'Couvert', power: 300, scope: 'ward' },
      { name: 'Choc', power: 510, scope: 'single' },
    ],
  ),
  medecin: foe(
    'Médecin des eaux mortes',
    990,
    62,
    102,
    ['Nature'],
    [{ name: 'Suture', power: 350, scope: 'heal' }],
  ),
  noyeur: foe(
    'Noyeur sans sépulture',
    1450,
    94,
    93,
    ['Vent'],
    [
      { name: 'Ressac', power: 340, scope: 'single' },
      { name: 'Déferlante', power: 220, scope: 'all' },
    ],
  ),
  archer: foe(
    'Archer des braises',
    1080,
    79,
    118,
    ['Nature'],
    [{ name: 'Flèche pourpre', power: 430, scope: 'rearFast' }],
  ),
  bourreau: foe(
    'Bourreau du rempart',
    1980,
    142,
    84,
    ['Ténèbres'],
    [
      { name: 'Sentence', power: 360, scope: 'frontWeak' },
      { name: 'Exécution', power: 800, scope: 'frontWeak' },
    ],
  ),
  invocateur: foe(
    'Invocateur des noyés',
    1030,
    90,
    90,
    ['Vent', 'Feu'],
    [
      { name: 'Appel', power: 0, scope: 'summon' },
      { name: 'Peste', power: 165, scope: 'all', effect: 'poison' },
    ],
  ),
  cerf: foe(
    'Cerf des brumes',
    3650,
    110,
    115,
    ['Feu'],
    [
      { name: 'Ramure', power: 0, scope: 'mark' },
      { name: 'Flèche des brumes', power: 780, scope: 'arrow' },
    ],
  ),
  sonneur: foe(
    'Sonneur englouti',
    4100,
    128,
    95,
    ['Vent'],
    [
      { name: 'Marée', power: 410, scope: 'single' },
      { name: 'Marée haute', power: 410, scope: 'single' },
      { name: 'Glas', power: 720, scope: 'back' },
    ],
  ),
  corvin: foe(
    'Corvin, lame du deuil',
    3350,
    98,
    128,
    ['Nature'],
    [
      { name: 'Double estoc', power: 280, scope: 'fast', hits: 2 },
      { name: 'Riposte', power: 450, scope: 'parry' },
    ],
  ),
}
export type Species = keyof typeof enemies
export type Mob = Species | `${Species}-2` | `${Species}-3`
export type Enemy = Mob | 'roi'
export const species = (id: Mob) => id.split('-')[0] as Species
export function instances(group: Enemy[]) {
  return group.map((key, i) => (group.indexOf(key) === i ? key : key + '-' + (i + 1))) as Enemy[]
}
export const extras = Object.fromEntries(
  Object.entries(enemies).flatMap(([k, v]) =>
    [2, 3].map((n) => [k + '-' + n, { ...v, name: v.name + ' ' + n }]),
  ),
) as Record<Exclude<Mob, Species>, (typeof enemies)[Species]>
