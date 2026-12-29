import { heroIds, team, type Hero } from './units.ts'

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
  kael: {
    A: model('Fendoir', -1, 'enemy', { hit: 1.05 }, 'Ennemi · 105 % d’ATQ'),
    B: model('Peau de loup', -1, 'self', { shield: 175, charge: 5 }, 'Soi · 175 de barrière · +5 d’ultime au lanceur'),
    C: model('Sang neuf', -1, 'self', { sacrifice: 0.08, charge: 20 }, 'Soi · +20 d’ultime au lanceur · sacrifie 8 % des PV actuels sans mourir'),
    D: model('Croisée', -1, 'enemy', { hit: 0.75, bleed: 1 }, 'Ennemi · 75 % d’ATQ · 1 cumul(s) de saignement'),
    E: model('Hache perdue', -1, 'enemy', { hit: 0.95, extraBreak: 12 }, 'Ennemi · 95 % d’ATQ · rupture +12'),
    F: model('Cor des exilés', -1, 'team', { boost: 0.26 }, 'Groupe · prochain coup +26 %'),
    G: model('Faille vive', -1, 'enemy', { hit: 1.38, area: true }, 'Tous les ennemis · 138 % d’ATQ'),
    H: model('Meute ardente', -1, 'enemy', { hit: 2.65, burn: 2 }, 'Ennemi · 265 % d’ATQ · 2 cumul(s) de brûlure'),
    U: model('Colère de l’ours', -1, 'enemy', { hit: 3.65, extraBreak: 35 }, 'Ennemi · 365 % d’ATQ · rupture +35'),
  },
  nyx: {
    A: model('Croissant', -1, 'enemy', { hit: 0.95 }, 'Ennemi · 95 % d’ATQ'),
    B: model('Brume', -1, 'self', { shield: 135, change: 550 }, 'Soi · 135 de barrière · avance de 550'),
    C: model('Œil du guet', -1, 'ally', { boost: 0.32 }, 'Allié · prochain coup +32 %'),
    D: model('Double fil', -1, 'enemy', { hit: 0.8, extraBreak: 8 }, 'Ennemi · 80 % d’ATQ · rupture +8'),
    E: model('Venin lilas', -1, 'enemy', { hit: 0.65, delay: 900 }, 'Ennemi · 65 % d’ATQ · retard de 900'),
    F: model('Pas du vide', -1, 'enemy', { hit: 1.72, delay: 1000 }, 'Ennemi · 172 % d’ATQ · retard de 1000'),
    G: model('Lune entaillée', -1, 'enemy', { hit: 1.65, bleed: 2 }, 'Ennemi · 165 % d’ATQ · 2 cumul(s) de saignement'),
    H: model('Papillon de nuit', -1, 'enemy', { hit: 2.6, delay: 1650 }, 'Ennemi · 260 % d’ATQ · retard de 1650'),
    U: model('Panthère des brumes', -1, 'enemy', { hit: 3.3, delay: 2800 }, 'Ennemi · 330 % d’ATQ · retard de 2800'),
  },
  garenne: {
    A: model('Masse d’armes', -1, 'enemy', { hit: 1 }, 'Ennemi · 100 % d’ATQ'),
    B: model('Pavois', -1, 'self', { shield: 280 }, 'Soi · 280 de barrière'),
    C: model('Chaîne de garde', -1, 'ally', { shield: 185 }, 'Allié · 185 de barrière'),
    D: model('Poing étoilé', -1, 'enemy', { hit: 0.76, extraBreak: 10 }, 'Ennemi · 76 % d’ATQ · rupture +10'),
    E: model('Huis clos', -1, 'ally', { shield: 225 }, 'Allié · 225 de barrière'),
    F: model('Épaule contre épaule', -1, 'team', { shield: 145 }, 'Groupe · 145 de barrière'),
    G: model('Secousse', -1, 'enemy', { hit: 1.25, area: true, extraBreak: 8 }, 'Tous les ennemis · 125 % d’ATQ · rupture +8'),
    H: model('Lion de pierre', -1, 'enemy', { hit: 2.25, onShield: 0.55 }, 'Ennemi · 225 % d’ATQ · +55 % si protégé'),
    U: model('Citadelle de la dernière étoile', -1, 'team', { shield: 480 }, 'Groupe · 480 de barrière'),
  },
  solenne: {
    A: model('Lame votive', -1, 'enemy', { hit: 1 }, 'Ennemi · 100 % d’ATQ'),
    B: model('Écu solaire', -1, 'self', { shield: 240 }, 'Soi · 240 de barrière'),
    C: model('Plumes jumelles', -1, 'ally', { shield: 155, change: 400 }, 'Allié · 155 de barrière · avance de 400'),
    D: model('Trait de l’aube', -1, 'enemy', { hit: 0.75, extraBreak: 12 }, 'Ennemi · 75 % d’ATQ · rupture +12'),
    E: model('Bannière haute', -1, 'ally', { boost: 0.35 }, 'Allié · prochain coup +35 %'),
    F: model('Auréole', -1, 'team', { shield: 115, heal: 65 }, 'Groupe · 115 de barrière · soigne 65 PV'),
    G: model('Arc du jour', -1, 'enemy', { hit: 1.4, area: true }, 'Tous les ennemis · 140 % d’ATQ'),
    H: model('Nef radieuse', -1, 'team', { shield: 205, boost: 0.15 }, 'Groupe · 205 de barrière · prochain coup +15 %'),
    U: model('Midi sans ombre', -1, 'team', { shield: 360, heal: 160 }, 'Groupe · 360 de barrière · soigne 160 PV'),
  },
  esther: {
    A: model('Crosse', -1, 'enemy', { hit: 1 }, 'Ennemi · 100 % d’ATQ'),
    B: model('Olivier', -1, 'ally', { heal: 240 }, 'Allié · soigne 240 PV'),
    C: model('Veilleuse', -1, 'ally', { heal: 155 }, 'Allié · soigne 155 PV'),
    D: model('Eau verte', -1, 'ally', { heal: 105, cleanse: true }, 'Allié · soigne 105 PV · purge les dégâts périodiques'),
    E: model('Bréviaire', -1, 'ally', { shield: 180, charge: 10 }, 'Allié · 180 de barrière · +10 d’ultime au lanceur'),
    F: model('Encens de jade', -1, 'team', { heal: 150 }, 'Groupe · soigne 150 PV'),
    G: model('Vitrail', -1, 'enemy', { hit: 1.7, extraBreak: 25 }, 'Ennemi · 170 % d’ATQ · rupture +25'),
    H: model('Racines profondes', -1, 'team', { heal: 240, shield: 65 }, 'Groupe · 65 de barrière · soigne 240 PV'),
    U: model('Arbre des noms', -1, 'team', { heal: 375, cleanse: true }, 'Groupe · soigne 375 PV · purge les dégâts périodiques'),
  },
  carmilla: {
    A: model('Épine', -1, 'enemy', { hit: 0.9, bleed: 1 }, 'Ennemi · 90 % d’ATQ · 1 cumul(s) de saignement'),
    B: model('Coupe rouge', -1, 'ally', { heal: 190 }, 'Allié · soigne 190 PV'),
    C: model('Rose nocturne', -1, 'ally', { heal: 140 }, 'Allié · soigne 140 PV'),
    D: model('Morsure pâle', -1, 'enemy', { hit: 0.65, bleed: 1 }, 'Ennemi · 65 % d’ATQ · 1 cumul(s) de saignement'),
    E: model('Pulsation', -1, 'ally', { heal: 160, change: 450 }, 'Allié · soigne 160 PV · avance de 450'),
    F: model('Vol de nuit', -1, 'enemy', { hit: 1.2, area: true, bleed: 1 }, 'Tous les ennemis · 120 % d’ATQ · 1 cumul(s) de saignement'),
    G: model('Lien écarlate', -1, 'ally', { heal: 390, shield: 65 }, 'Allié · 65 de barrière · soigne 390 PV'),
    H: model('Lune de sang', -1, 'team', { heal: 245 }, 'Groupe · soigne 245 PV'),
    U: model('Banquet des absents', -1, 'team', { heal: 320, boost: 0.3 }, 'Groupe · soigne 320 PV · prochain coup +30 %'),
  },
  abel: {
    A: model('Décharge', -1, 'enemy', { hit: 1 }, 'Ennemi · 100 % d’ATQ'),
    B: model('Engrenage', -1, 'ally', { shield: 155, change: 450 }, 'Allié · 155 de barrière · avance de 450'),
    C: model('Ciblage', -1, 'ally', { boost: 0.3 }, 'Allié · prochain coup +30 %'),
    D: model('Étincelle bleue', -1, 'enemy', { hit: 0.65, delay: 700 }, 'Ennemi · 65 % d’ATQ · retard de 700'),
    E: model('Remontoir', -1, 'other', { change: 1700 }, 'Autre allié · avance de 1700'),
    F: model('Longue-vue', -1, 'team', { boost: 0.29 }, 'Groupe · prochain coup +29 %'),
    G: model('Bobine', -1, 'enemy', { hit: 1.55, extraBreak: 22 }, 'Ennemi · 155 % d’ATQ · rupture +22'),
    H: model('Libellule', -1, 'enemy', { hit: 1.9, area: true }, 'Tous les ennemis · 190 % d’ATQ'),
    U: model('Oiseau mécanique', -1, 'team', { boost: 0.38, change: 1500 }, 'Groupe · avance de 1500 · prochain coup +38 %'),
  },
  morrigan: {
    A: model('Serre', -1, 'enemy', { hit: 1 }, 'Ennemi · 100 % d’ATQ'),
    B: model('Plume de nuit', -1, 'ally', { shield: 155, charge: 8 }, 'Allié · 155 de barrière · +8 d’ultime au lanceur'),
    C: model('Présage noir', -1, 'ally', { boost: 0.32 }, 'Allié · prochain coup +32 %'),
    D: model('Griffe', -1, 'enemy', { hit: 0.72, delay: 550 }, 'Ennemi · 72 % d’ATQ · retard de 550'),
    E: model('Cire froide', -1, 'enemy', { delay: 1200 }, 'Ennemi · retard de 1200'),
    F: model('Nuée', -1, 'enemy', { hit: 1.15, area: true, delay: 480 }, 'Tous les ennemis · 115 % d’ATQ · retard de 480'),
    G: model('Entrave', -1, 'enemy', { hit: 1.5, delay: 1600 }, 'Ennemi · 150 % d’ATQ · retard de 1600'),
    H: model('Couronne noire', -1, 'team', { boost: 0.37, shield: 80 }, 'Groupe · 80 de barrière · prochain coup +37 %'),
    U: model('Les mille yeux', -1, 'enemy', { hit: 1.85, area: true, delay: 2100 }, 'Tous les ennemis · 185 % d’ATQ · retard de 2100'),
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
export const deckFor = (ids: readonly Hero[]): Card[] =>
  ids.flatMap((h) =>
    (['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const).flatMap((slot) =>
      ['A', 'B'].includes(slot) ? [create(h, slot), create(h, slot, 2)] : [create(h, slot)],
    ),
  )
export const deck = deckFor(team)
export const allDeck = deckFor(heroIds)
export const ultimate = (h: Hero) => create(h, 'U')
export const cards = Object.fromEntries([...allDeck, ...heroIds.map(ultimate)].map((c) => [c.id, c]))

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
export const modelsToRaiseFor = (ids: readonly Hero[]) =>
  deckFor(ids).filter((c) => c.id.endsWith('1') && scaled.some((k) => c[k]))
export const modelsToRaise = modelsToRaiseFor(team)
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
    if (k === 'hit') {
      const oldPct = String(Math.round(n * 100))
      const newPct = String(Number((out[k]! * 100).toFixed(2)))
      out.text = out.text.replace(new RegExp('\\b' + oldPct + ' %'), newPct + ' %')
    } else {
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
