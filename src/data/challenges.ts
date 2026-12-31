import type { Enemy } from './enemies.ts'
import type { Ranks } from './cards.ts'
import type { Relic } from './relics.ts'
import type { Slots } from './units.ts'

export const challenges = {
  healthy: 'Terminez avec au moins deux héros au-dessus de la moitié de leurs PV.',
  clear: 'Éliminez tous les ennemis.',
  rush: 'Gagnez avant la 8ᵉ activation alliée.',
  endure: 'Survivez à 3 attaques ou éliminez tous les ennemis.',
  altar: 'Gardez l’autel intact. Provoquez, brisez ou tuez le porteur avant sa deuxième action.',
  break: 'Brisez la cible avant sa deuxième action. La tuer sans la briser échoue.',
  intact: 'Gagnez sans perdre un seul héros.',
  waves: 'Éliminez deux vagues successives.',
  curse: 'Gagnez avec 2 énergies de base par activation.',
}
export type Rule = keyof typeof challenges
export interface Mission {
  waves: Enemy[][]
  rules: Rule[]
  scene: 'sylve' | 'marais' | 'bastion'
  ranks: Ranks
  relics: Relic[]
  slots?: Slots
  ascension?: import('../ascension/progression.ts').Snapshot
  gear?: import('../forge/forge.ts').Loadout
}
