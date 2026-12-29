import type { Relic } from './relics.ts'
import type { Plus } from './pack.ts'
export interface Choice {
  label: string
  hp?: number
  gold?: number
  gift?: Relic | 'card'
}
function event(id: keyof Plus['events'], title: string, text: string, ...options: Choice[]) {
  return { title, id, text, options }
}
export const events = [
  event(
    'marchand',
    'Le marchand aveugle',
    '« Une pièce pour chaque nom oublié. »',
    { label: 'Acheter un baume', gold: -20, hp: 8 },
    { label: 'Payer une gravure', gold: -35, gift: 'card' },
    { label: 'Refuser' },
  ),
  event(
    'source',
    'Le reflet du cerf',
    'Le cerf boit dans un ciel sans lune.',
    { label: 'Boire', hp: 5 },
    { label: 'Suivre ses traces', gold: 15 },
  ),
  event(
    'pont',
    'La dîme du pont',
    'Les cordes saignent sous tes pas.',
    { label: 'Payer', gold: -15 },
    { label: 'Traverser de force', hp: -3 },
  ),
  event(
    'passeur',
    'Le passeur muet',
    'Il indique une place vide.',
    { label: 'Céder son sang', hp: -5, gold: 30 },
    { label: 'Rester sur la rive' },
  ),
  event(
    'cloche',
    'Le glas sous les eaux',
    'Une voix répond à ton nom.',
    { label: 'Plonger', gold: 40, hp: -7 },
    { label: 'Partir' },
  ),
  event(
    'parchemin',
    'L’acte effacé',
    'Un nom réapparaît sous ta main.',
    { label: 'Vendre le parchemin', gold: 25 },
    { label: 'Garder le parchemin', hp: 4 },
  ),
  event(
    'forge',
    'Les dernières braises',
    'Le forgeron propose un marché.',
    { label: 'Acheter le gantelet', gold: -30, gift: 'gant' },
    { label: 'Refuser' },
  ),
  event(
    'banniere',
    'Sous les étendards',
    'Personne n’a quitté le champ de bataille.',
    { label: 'Fouiller le camp', gold: 20 },
    { label: 'Se recueillir', hp: 6 },
  ),
  event(
    'lys',
    'La floraison blanche',
    'Le premier lys se brise au toucher.',
    { label: 'Cueillir le lys', hp: 8 },
    { label: 'Le vendre', gold: 20 },
  ),
  event(
    'miroir',
    'Le miroir des absents',
    'Ton reflet te tourne le dos.',
    { label: 'Accepter le marché', hp: -8, gift: 'miroir' },
    { label: 'Couvrir la glace' },
  ),
]
