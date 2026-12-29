import { art } from '../data/art.ts'
import type { BcManifest } from '../data/pack.ts'

type SigilKey = keyof BcManifest['sigils']

const map: Record<string, SigilKey> = {
  DPS: 'dps',
  Tank: 'tank',
  Soin: 'soin',
  Support: 'support',
  Feu: 'feu',
  Vent: 'vent',
  Nature: 'nature',
  Lumière: 'lumiere',
  Ténèbres: 'tenebres',
  Foudre: 'foudre',
  Assassin: 'assassin',
  Berserker: 'berserker',
  Gardienne: 'gardienne',
  Paladine: 'paladine',
  Prêtresse: 'pretresse',
  Hémomancienne: 'hemomancienne',
  Invocateur: 'invocateur',
  Occultiste: 'occultiste',
  Chœur: 'choeur',
  Bastion: 'bastion',
}

export function sigilSrc(label: string): string | undefined {
  const key = map[label]
  return key ? art.sigil(key) : undefined
}

export const rarityNames: Record<number, string> = {
  3: 'Rare',
  4: 'Épique',
  5: 'Légendaire',
  6: 'Mythique',
}

export const rarityFx: Record<number, 'rare' | 'epique' | 'legendaire' | 'mythique'> = {
  3: 'rare',
  4: 'epique',
  5: 'legendaire',
  6: 'mythique',
}
