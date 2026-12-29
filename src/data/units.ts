import { enemies, extras, type Enemy } from './enemies.ts'
export const formation = {
  front: ['lilith', 'varek', null],
  back: ['elowen', null, 'soren'],
} as const
export const heroes = {
  lilith: {
    name: 'Lilith',
    role: 'Arcaniste',
    element: 'Feu',
    max: 1200,
    atk: 300,
    def: 135,
    speed: 125,
    color: '#ff647c',
    passive: 'Incandescence',
    detail: 'Poser une brûlure donne 5 d’ultime, une fois par carte.',
  },
  varek: {
    name: 'Varek',
    role: 'Tank revenant',
    element: 'Ténèbres',
    max: 1850,
    atk: 215,
    def: 340,
    speed: 92,
    color: '#c3a0ff',
    passive: 'Serment brisé',
    detail: 'Chaque attaque subie donne 1 vengeance. À 5, contre-attaque à 180 %.',
  },
  elowen: {
    name: 'Elowen',
    role: 'Soigneuse druide',
    element: 'Nature',
    max: 980,
    atk: 165,
    def: 110,
    speed: 100,
    color: '#80ffc5',
    passive: 'Sève',
    detail: 'Le premier soin de l’activation sur une cible sous 40 % de PV est renforcé de 30 %.',
  },
  soren: {
    name: 'Soren',
    role: 'Oracle',
    element: 'Vent',
    max: 1050,
    atk: 190,
    def: 125,
    speed: 110,
    color: '#78eaff',
    passive: 'Clairvoyance',
    detail: 'La première réaction du combat rembourse 1 énergie.',
  },
}
export const king = {
  name: 'Le Roi sans visage',
  max: 7500,
  def: 138,
  speed: 105,
  weaknesses: ['Feu', 'Vent'],
  moves: [
    { name: 'Fendre', power: 650, scope: 'single' },
    { name: 'Dîme royale', power: 520, scope: 'back' },
    { name: 'Décret du roi', power: 900, scope: 'all' },
  ],
}
export type Hero = keyof typeof heroes
export type Id = Hero | Enemy
export const hostile = (id: Id): id is Enemy => !(id in heroes)
export const units = { ...heroes, ...enemies, ...extras, roi: king }
export const team = [...formation.front, ...formation.back].filter((id): id is Hero => id !== null)
export const order: Id[] = [...team, 'roi']
