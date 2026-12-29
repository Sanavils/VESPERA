import type manifest from '../../public/vespera-base/manifest.json'
export type Rune = keyof typeof manifest.icons
export const rarities = ['Commune', 'Rare', 'Épique', 'Légendaire']
function item(name: string, icon: Rune, rarity: number, text: string) {
  return { name, icon, rarity, text }
}
const legacy = {
  cuirasse: item(
    'Cuirasse oubliée',
    'armure',
    0,
    'À l’entrée en combat, chaque héros gagne 110 de barrière.',
  ),
  bottes: item('Pas du pèlerin', 'bottes', 0, 'Au début de chaque combat, les héros gagnent 8 de vitesse.'),
  pierre: item('Pierre solaire', 'cristal', 0, 'Chaque frappe alliée inflige 8 % de dégâts supplémentaires.'),
  ronce: item(
    'Épine du veilleur',
    'espadon',
    0,
    'Chaque attaque par carte retire 5 points de rupture en plus.',
  ),
  couronne: item(
    'Couronne de cendres',
    'cendres',
    2,
    'La mort d’un ennemi en feu inflige 150 dégâts aux autres ennemis.',
  ),
  coeur: item('Cœur du martyr', 'amulette', 2, 'Les soins excédentaires se transforment en barrière.'),
  vieilleLame: item(
    'Lame du traître',
    'rapiere',
    1,
    'Les frappes contre un ennemi sous la moitié de ses PV infligent 30 % de dégâts en plus.',
  ),
  sablier: item(
    'Sablier brisé',
    'astrolabe',
    3,
    'Toutes les 5 activations alliées naturelles, le héros actif rejoue une fois.',
  ),
  livre: item(
    'Évangile interdit',
    'sceptre',
    3,
    'Au début du combat, les alliés perdent 10 % de leurs PV et gagnent 60 % d’ultime.',
  ),
  casque: item('Heaume de l’aube', 'heaume', 0, 'Chaque coup direct ennemi inflige 10 % de dégâts en moins.'),
  lune: item('Lune d’argent', 'anneau', 1, 'Chaque carte jouée charge 5 points d’ultime supplémentaires.'),
  bourse: item('Denier des morts', 'or', 0, 'Chaque victoire rapporte 15 pièces d’or supplémentaires.'),
  reliquaire: item(
    'Reliquaire du roi',
    'coffre',
    2,
    'À chaque victoire, récupérez 6 PV globaux, sans dépasser 100.',
  ),
  flamme: item(
    'Braise éternelle',
    'cendres',
    1,
    'Chaque brûlure inflige 15 dégâts supplémentaires au début du tour adverse.',
  ),
  pacte: item(
    'Pacte de verre',
    'cristal',
    2,
    'Chaque coup critique inflige 200 % des dégâts au lieu de 150 %.',
  ),
  ancienLys: item(
    'Lys du crépuscule',
    'amulette',
    1,
    'Les cartes de soin rendent 25 % de PV supplémentaires.',
  ),
  spectre: item(
    'Linceul royal',
    'armure',
    1,
    'Chaque carte de barrière confère 25 % de protection supplémentaire.',
  ),
  aube: item(
    'Aube captive',
    'astrolabe',
    1,
    'Le premier héros à jouer dans chaque combat commence avec 2 énergies en plus.',
  ),
  epee: item(
    'Épée des élus',
    'espadon',
    2,
    'Les frappes ont 15 points de chance de critique supplémentaires.',
  ),
  sceau: item(
    'Sceau de l’Éclipse',
    'anneau',
    3,
    'Chaque troisième activation alliée commence avec 1 énergie en plus, maximum 5.',
  ),
}
export const treasures = {
  coeur: item(
    'Cœur du martyr',
    'amulette',
    1,
    'Convertit les soins excédentaires en barrière, dans la limite habituelle.',
  ),
  sablier: item(
    'Sablier brisé',
    'amulette',
    3,
    'Toutes les 5 activations alliées naturelles, le héros actif rejoue une fois. Le bonus ne fait pas progresser le compteur.',
  ),
  couronne: item(
    'Couronne de cendres',
    'amulette',
    1,
    'La mort d’un ennemi en feu inflige 150 dégâts bruts aux ennemis encore vivants. Une fois par victime.',
  ),
  lame: item(
    'Lame du traître',
    'amulette',
    1,
    'Le premier critique direct de chaque activation alliée pose 1 saignement sur sa cible.',
  ),
  evangile: item(
    'Évangile interdit',
    'amulette',
    2,
    'Le premier soin effectif de chaque activation inflige 90 dégâts bruts au premier ennemi vivant.',
  ),
  lierre: item(
    'Lierre d’argent',
    'amulette',
    0,
    'À l’ouverture du combat, chaque héros reçoit 80 de barrière.',
  ),
  cloches: item(
    'Cloches jumelles',
    'amulette',
    1,
    'La première rupture de chaque combat accorde 1 énergie à la prochaine activation alliée.',
  ),
  ailes: item(
    'Ailes votives',
    'amulette',
    0,
    'Au début du combat, le héros le plus lent avance de 1 500 sur sa jauge.',
  ),
  miroir: item(
    'Miroir des noyés',
    'amulette',
    1,
    'La première barrière épuisée par une attaque renvoie 160 dégâts à l’attaquant par combat.',
  ),
  gant: item(
    'Gantelet du veilleur',
    'amulette',
    0,
    'La première attaque directe alliée du combat inflige 20 % de dégâts supplémentaires.',
  ),
  graine: item(
    'Graine de l’aube',
    'amulette',
    0,
    'Le premier soin reçu par chaque héros en combat est augmenté de 80 PV.',
  ),
  crane: item(
    'Crâne de bronze',
    'amulette',
    1,
    'La première élimination du combat rend 100 PV à chaque héros vivant.',
  ),
  prisme: item('Prisme du chœur', 'amulette', 1, 'Chaque héros commence le combat avec 15 points d’ultime.'),
  obole: item('Obole stellaire', 'amulette', 0, 'Une victoire de combat rapporte 10 pièces supplémentaires.'),
  boussole: item(
    'Boussole d’exil',
    'amulette',
    0,
    'La première relance de reliques après acquisition est gratuite, une seule fois.',
  ),
  lettre: item(
    'Lettre scellée',
    'amulette',
    1,
    'Franchir une étape non combattue rend 3 PV d’expédition, dès l’étape suivante.',
  ),
  cierge: item('Cierge noir', 'amulette', 0, 'La première brûlure appliquée à chaque ennemi gagne 1 cumul.'),
  masque: item(
    'Masque du vieux chêne',
    'amulette',
    0,
    'Le héros avant le plus lent reçoit 200 de barrière au début du combat.',
  ),
  ancre: item(
    'Ancre de jade',
    'amulette',
    1,
    'La prochaine défaite coûte 5 PV d’expédition de moins, une fois par tentative.',
  ),
  lys: item(
    'Lys de givre',
    'amulette',
    2,
    'La première fois qu’un héros passe sous 30 % de PV sans mourir, il gagne 250 de barrière. Une fois par combat.',
  ),
}
export const relics = { ...legacy, ...treasures }
export type Relic = keyof typeof relics
