import { team, type Hero } from './units.ts'

export type Target = 'enemy' | 'ally' | 'other' | 'self' | 'team'
export type Effect = {
  hit?: number
  extraBreak?: number
  burn?: number
  bleed?: number
  seed?: boolean
  consume?: number
  onShield?: number
  onBurn?: number
  spread?: boolean
  area?: boolean
  shield?: number
  heal?: number
  healRate?: number
  change?: number
  delay?: number
  charge?: number
  boost?: number
  taunt?: boolean
  revenge?: number
  sacrifice?: number
  cleanse?: boolean
  oath?: boolean
  exceptSelf?: boolean
}
export interface Model extends Effect {
  name: string
  art: number
  target: Target
  text: string
  condition?: string
}
function model(
  name: string,
  art: number,
  target: Target,
  effects: Effect,
  text = '',
  condition?: string,
): Model {
  return { name, art, target, ...effects, text, condition }
}
const costs = { A: 1, B: 1, C: 1, D: 1, E: 1, F: 2, G: 2, H: 3, U: 0 }
type Slot = keyof typeof costs
export type Card = Model & { id: string; owner: Hero; slot: Slot; cost: number; reaction: boolean }
const models: Record<Hero, Record<Slot, Model>> = {
  varek: {
    A: model('Entaille', 4, 'enemy', { hit: 1 }),
    B: model('Rempart', 5, 'self', { shield: 280 }, 'Gagne 280 de barrière.', 'Renforce Riposte de 50 %.'),
    C: model('Interposition', 5, 'ally', { shield: 180 }, 'Confère 180 de barrière.'),
    D: model('Représailles', 6, 'enemy', { hit: 0.7, revenge: 1 }, 'Gagne 1 vengeance.'),
    E: model(
      'Défi',
      6,
      'self',
      { taunt: true, shield: 160 },
      'Provoque le prochain coup simple et gagne 160 de barrière.',
    ),
    F: model(
      'Riposte',
      7,
      'enemy',
      { hit: 1.8, onShield: 0.5, bleed: 2 },
      'Pose 2 saignements pour 3 activations.',
      '+50 % si Varek a une barrière.',
    ),
    G: model('Brise-garde', 4, 'enemy', { hit: 1.6, extraBreak: 20 }, 'Brise 20 points supplémentaires.'),
    H: model(
      'Pacte funeste',
      6,
      'team',
      { sacrifice: 0.15, shield: 240 },
      'Sacrifie 15 % de ses PV actuels sans mourir. Donne 240 de barrière à chacun.',
    ),
    U: model(
      'Le dernier serment',
      7,
      'self',
      { oath: true },
      'Détourne 50 % des dégâts directs des alliés et reste à 1 PV minimum jusqu’à la fin de ses 2 prochaines activations.',
    ),
  },
  lilith: {
    A: model('Braise', 0, 'enemy', { hit: 1 }),
    B: model(
      'Voile ardent',
      1,
      'self',
      { shield: 180, charge: 10 },
      'Gagne 180 de barrière et 10 d’ultime en plus.',
    ),
    C: model('Étincelle', 2, 'enemy', { hit: 0.7, burn: 1 }, 'Pose 1 brûlure.'),
    D: model('Ferveur', 3, 'ally', { boost: 0.3 }, 'Le prochain coup de la cible gagne 30 % de dégâts.'),
    E: model('Morsure', 2, 'enemy', { hit: 0.95, onBurn: 0.4 }, '', '+40 % si la cible brûle déjà.'),
    F: model('Fournaise', 0, 'enemy', { hit: 1.8, burn: 2 }, 'Pose 2 brûlures.'),
    G: model('Pluie de cendres', 2, 'enemy', { hit: 1.4, area: true }, 'Frappe tous les ennemis.'),
    H: model(
      'Bûcher',
      3,
      'enemy',
      { hit: 2.7, consume: 3 },
      'Consomme jusqu’à 3 brûlures.',
      '+25 % par brûlure consommée.',
    ),
    U: model('Soleil noir', 3, 'enemy', { hit: 3.2, burn: 3 }, 'Pose 3 brûlures après la frappe.'),
  },
  soren: {
    A: model('Rafale', 8, 'enemy', { hit: 1 }),
    B: model(
      'Présage',
      9,
      'ally',
      { shield: 160, change: 500 },
      'Confère 160 de barrière et avance la jauge de 500.',
    ),
    C: model('Impulsion', 10, 'other', { change: 2000 }, 'Avance la jauge de 2 000.'),
    D: model('Lame d’air', 10, 'enemy', { hit: 0.75, extraBreak: 10 }, 'Brise 10 points supplémentaires.'),
    E: model('Contretemps', 11, 'enemy', { delay: 1000 }, 'Recule la jauge de 1 000.'),
    F: model('Bourrasque', 8, 'enemy', { hit: 1.7, spread: true }, 'Propage 1 brûlure aux autres ennemis.'),
    G: model(
      'Conjonction',
      9,
      'team',
      { boost: 0.35 },
      'Le prochain coup de chaque allié gagne 35 % de dégâts.',
    ),
    H: model('Fracture céleste', 11, 'enemy', { hit: 2.3, delay: 2000 }, 'Recule la jauge de 2 000.'),
    U: model(
      'Heure suspendue',
      11,
      'team',
      { change: 2500, exceptSelf: true, delay: 2500 },
      'Avance les autres alliés de 2 500 et recule chaque ennemi de 2 500.',
    ),
  },
  elowen: {
    A: model('Épine', 12, 'enemy', { hit: 1 }),
    B: model('Rosée', 13, 'ally', { heal: 240 }, 'Rend 240 PV.'),
    C: model('Secours', 13, 'ally', { heal: 180 }, 'Rend 180 PV.'),
    D: model('Écorce', 14, 'ally', { shield: 180 }, 'Confère 180 de barrière.'),
    E: model('Ronce', 12, 'enemy', { hit: 0.95, seed: true }, 'Pose 1 graine pour 2 activations.'),
    F: model('Floraison', 15, 'team', { heal: 210 }, 'Rend 210 PV à chaque allié.'),
    G: model(
      'Racines',
      12,
      'enemy',
      { hit: 1.65, seed: true, extraBreak: 10 },
      'Pose 1 graine et brise 10 points supplémentaires.',
    ),
    H: model(
      'Refuge',
      14,
      'team',
      { shield: 280, heal: 150 },
      'Donne 280 de barrière et rend 150 PV à chaque allié.',
    ),
    U: model(
      'Aube sylvestre',
      15,
      'team',
      { healRate: 0.35, cleanse: true },
      'Rend 35 % des PV max de chacun et retire tous les dégâts périodiques alliés.',
    ),
  },
}
function create(owner: Hero, slot: Slot, copy = 1): Card {
  return {
    ...models[owner][slot],
    id: owner + slot + copy,
    owner,
    slot,
    cost: costs[slot],
    reaction: slot === 'C' || slot === 'D',
  }
}
export const deck = team.flatMap((h) =>
  (['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const).flatMap((slot) =>
    ['A', 'B'].includes(slot) ? [create(h, slot), create(h, slot, 2)] : [create(h, slot)],
  ),
)
export const ultimate = (h: Hero) => create(h, 'U')
export const cards = Object.fromEntries([...deck, ...team.map(ultimate)].map((c) => [c.id, c]))

export const modelId = (c: Card) => c.owner + c.slot
export type Ranks = Record<string, number>
const scaled = ['hit', 'shield', 'heal', 'change', 'boost', 'delay', 'charge', 'extraBreak'] as const
const labels = {
  hit: 'Puissance',
  shield: 'Barrière',
  heal: 'Soin',
  change: 'Avance',
  boost: 'Bonus',
  delay: 'Retard',
  charge: 'Ultime',
  extraBreak: 'Rupture',
}
export const modelsToRaise = deck.filter((c) => c.id.endsWith('1') && scaled.some((k) => c[k]))
export function values(c: Card) {
  return scaled.flatMap((k) =>
    c[k]
      ? [
          {
            label: labels[k],
            value: k === 'hit' || k === 'boost' ? Number((c[k]! * 100).toFixed(2)) + ' %' : String(c[k]),
          },
        ]
      : [],
  )
}
export function raised(c: Card, ranks: Ranks = {}): Card {
  const rank = ranks[modelId(c)] ?? 1
  if (rank === 1) return c
  const out = { ...c }
  for (const k of scaled) {
    const n = c[k]
    if (!n) continue
    const factor = 1 + 0.15 * (rank - 1)
    if (k === 'hit' || k === 'boost') out[k] = n * factor
    else out[k] = Math.round(n * factor)
    if (k !== 'hit') {
      const percent = k === 'boost' ? 100 : 1
      const old = String(Math.round(n * percent)).replace(/(\d)(?=\d{3}$)/, '$1 ?')
      out.text = out.text.replace(
        new RegExp('\\b' + old + '\\b'),
        String(Number((out[k]! * percent).toFixed(2))),
      )
    }
  }
  return out
}
