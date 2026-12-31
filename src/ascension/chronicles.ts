// Les valeurs de base restent celles du moteur en l’absence de signature.
export const chronicles = {
  lilith: {
    name: 'Lilith',
    title: 'Encre ardente',
    effect: 'Incandescence accorde 8 points d’ultime au lieu de 5, une fois par carte éligible.',
    story: [
      'Le papier du roi avait pris feu avant même que Lilith approche sa torche. Sur ses paumes, une écriture rouge refusait de refroidir.',
      'Elle plongea ses mains dans l’eau du bénitier. Douze noms se déplièrent à la surface. Le treizième resta sous sa peau.',
      'Lilith prononça le dernier nom. Une cinquième bougie s’alluma sur la table dressée pour quatre.',
    ],
  },
  varek: {
    name: 'Varek',
    title: 'Le dernier veilleur',
    effect: 'La contre-attaque à 5 charges de vengeance passe de 180 à 205 % de l’ATQ.',
    story: [
      'Chaque matin, Varek grattait le givre sur le rempart. Il cherchait les initiales de la sentinelle qui devait le relever.',
      'Sous le lichen, il découvrit la paume minuscule d’un enfant moulée dans le mortier. Son vieux gantelet en épousait les contours.',
      'Au premier rayon du jour, une voix demanda le mot de passe. Varek répondit enfin avec le prénom que lui donnait sa mère.',
    ],
  },
  elowen: {
    name: 'Elowen',
    title: 'Le jardin des voix',
    effect: 'Sève renforce le soin de 45 % au lieu de 30 % sous le même seuil de 40 % des PV.',
    story: [
      'Une rangée de lys blancs avait poussé dans la nuit. Elowen en compta douze et trouva au bout du sillon une paire de bottes sèches.',
      'Elle s’agenouilla près du premier lys. De la terre montait le bruit des pas de quelqu’un qui cherchait la sortie.',
      'Elowen déplaça une seule pierre du jardin. Au matin, les bottes avaient disparu. Une traînée de pollen gagnait la chapelle.',
    ],
  },
  soren: {
    name: 'Soren',
    title: 'La cinquième ombre',
    effect: 'Lors du premier remboursement de Clairvoyance, Soren gagne aussi 12 points d’ultime.',
    story: [
      'À la traversée du portail, Soren avait vu cinq silhouettes. Il traça leur position dans la poussière de la nef.',
      'Quand il retourna le sablier, le cinquième dessin leva le bras. Les quatre autres répétèrent son geste avec un battement de retard.',
      'Soren effaça son propre dessin. La cinquième ombre resta. Il lui laissa assez de poussière pour écrire.',
    ],
  },
  kael: {
    name: 'Kael',
    title: 'La dette acquittée',
    effect: 'Si un soin convertit Dette de sang, Kael gagne 270 de barrière au lieu de 210.',
    story: [
      'À côté du nom de Kael, le registre portait la date de demain. Il l’avait rayée avec le tranchant de sa hache.',
      'Le lendemain, le fer de la lame portait la même date. À chaque affûtage, une goutte de sang perlait sur la pierre.',
      'Kael offrit la hache au forgeron. Dans le métal en fusion apparut le visage du scribe qui avait signé son décès.',
    ],
  },
  nyx: {
    name: 'Nyx',
    title: 'À pas de velours',
    effect: 'Quand Dernière trace se déclenche, Nyx gagne aussi 6 points d’ultime, une fois par activation.',
    story: [
      'Nyx savait compter les hommes du roi aux marches qui ne craquaient pas. Cette nuit, tout l’escalier se tut.',
      'En haut, douze masques vides pendaient à des fils noirs. Une respiration venait du sien.',
      'Elle ôta son masque et le posa sur une marche. Le bois craqua enfin. Derrière elle, quelqu’un prit la fuite.',
    ],
  },
  garenne: {
    name: 'Garenne',
    title: 'Derrière la porte',
    effect:
      'Seconde ligne donne 165 de barrière à l’allié derrière Garenne au lieu de 135, ou 125 à Garenne au lieu de 100.',
    story: [
      'Garenne connaissait chaque brique de la porte murée. La première fois qu’on y frappa, elle répondit par trois coups.',
      'Le même signal revint vingt ans plus tard. Dans la poussière du seuil, une clé de cuivre brillait encore.',
      'La clé ouvrait le cadenas de son bouclier. À l’intérieur, un billet de sa main disait « Quand tu seras prête, frappe une quatrième fois. »',
    ],
  },
  solenne: {
    name: 'Solenne',
    title: 'Les ailes rendues',
    effect: 'Or intact soigne 150 PV au lieu de 120 si Solenne conserve sa barrière.',
    story: [
      'Au péage du Sanctuaire, Solenne avait laissé ses ailes et gardé le reçu. Le préposé avait inscrit deux objets sur la même ligne.',
      'Chaque soir, une plume tombait du plafond de sa chambre. Solenne en fit un manteau pour les blessés du bastion.',
      'À l’aube, le manteau se déploya au-dessus des lits. Sur le reçu, une main invisible venait de barrer le prix.',
    ],
  },
  esther: {
    name: 'Esther',
    title: 'Le dernier couplet',
    effect: 'La bénédiction de Veillée rend 165 PV au lieu de 135 avant l’attaque ennemie.',
    story: [
      'Les berceuses du dortoir avaient toutes perdu leur dernier couplet. Esther le cherchait entre les pages du registre.',
      'Elle y trouva cinq notes tracées au crayon. Un enfant avait dessiné une petite porte à la suite de la portée.',
      'Esther fredonna les notes. À la dernière mesure, une voix d’enfant lui souffla son propre prénom.',
    ],
  },
  carmilla: {
    name: 'Carmilla',
    title: 'Le prix du calice',
    effect: 'Le saignement consommé par Dîme vermeille ajoute 145 PV au lieu de 110 avant plafonnement.',
    story: [
      'Un soldat sans blessure tendit son poignet à Carmilla. Dans le calice, elle vit une place de marché sous la neige.',
      'Au centre de la place, une fillette comptait ses pièces. Carmilla reconnut les deux dents cassées de son premier sourire.',
      'Elle rendit le calice au soldat. « Père ? » Il sourit, et la neige fondit dans la coupe.',
    ],
  },
  abel: {
    name: 'Abel',
    title: 'Le cylindre de cuivre',
    effect: 'Le tir de Sentinelle passe de 45 à 55 % de l’ATQ, sans critique, réaction, charge ni rupture.',
    story: [
      'Le cylindre répétait chaque soir « Rentre avant la nuit ». Abel avait oublié à quoi ressemblait la maison.',
      'En remontant le mécanisme à l’envers, il découvrit une seconde piste. On y entendait des coups de marteau et un bébé qui riait.',
      'Son oiseau de cuivre reconnut le rire. Il déplia ses ailes et prit la direction de la vieille forge.',
    ],
  },
  morrigan: {
    name: 'Morrigan',
    title: 'Le nom des corbeaux',
    effect:
      'Sentence réduit de 20 % les dégâts de l’intention scellée au lieu de 15 %. Le gain en cas de rupture reste identique.',
    story: [
      'Chaque corbeau revenait avec un nom dans son bec. Morrigan les cousait un à un dans la doublure de sa cape.',
      'Un matin, le plus vieux lui rapporta un fil noir. En tirant dessus, elle défit une couture qu’elle ne se rappelait pas avoir faite.',
      'Sous la doublure, des centaines de mains avaient brodé le même mot. Morrigan lut son nom à voix haute. Le roi lui répondit.',
    ],
  },
} as const
export type HeroId = keyof typeof chronicles
export const ids = Object.keys(chronicles) as HeroId[]
export const media = [
  ...[...ids, 'xp', 'palier-1', 'palier-2', 'palier-3', 'chapelle', 'aube', 'nuit'].map((id) => id + '.webp'),
  'rang.mp3',
  'eveil.mp3',
  'page.mp3',
].map((file) => 'vespera-eveil/' + file)
