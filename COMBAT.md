# Vespera • Combat jouable 0.1

Les règles chiffrées ci-dessous sont des hypothèses de prototype. Le but du premier lot est qu’un joueur puisse gagner ou perdre face au Roi sans visage, comprendre son erreur et recommencer. Entrée directe en combat, possibilité de rejouer avec la même graine ou une nouvelle. Le premier boss doit annoncer son attaque assez tôt pour permettre une réponse.

## 1 • État et tours

- Équipe de 4 héros sur 6 emplacements, arrière et avant comportant chacun 3 cases. Formation initiale de haut en bas, arrière [Elowen, vide, Soren], avant [Lilith, Varek, vide]. Les attaques de mêlée ordinaires ciblent en priorité l'avant, puis l'arrière s'il est vide. En cas d’égalité, commencer au centre, puis en haut, puis en bas. La provocation remplace la cible d’un coup simple. Montrer la cible avant résolution.
- Horloge virtuelle, sans compte à rebours réel. Chaque unité commence à 0 sur une jauge de 10 000. Avancer de la durée minimale pour qu'une jauge atteigne le seuil, chaque jauge gagne VIT × durée. Le joueur peut réfléchir sans pression. Soustraire 10 000 à l'acteur, conserver les autres jauges. Égalités par emplacement fixe, avant puis arrière, haut vers bas, puis ennemis. Les changements de vitesse conservent la jauge accumulée. Montrer les 5 prochains portraits et réactualiser après chaque effet.
- Début d’activation d’une unité, résoudre poison et saignement, retirer les K.O., vérifier la fin. Un héros K.O. ne joue plus, ses cartes sont inaccessibles. Les ennemis agissent automatiquement selon leur intention visible. Un héros vivant ouvre sa main. Le joueur peut jouer plusieurs cartes puis terminer. Si aucune option légale ne reste, terminer automatiquement après résolution, sauf ultime disponible. Prévoir Annuler avant validation de la cible. Les cartes non utilisées rejoignent la défausse en fin d'activation.
- 3 points d’énergie partagés à chaque activation alliée. Jusqu’à 2 points inutilisés passent au prochain allié, plafond de 5. Aucun report entre combats. Chaque héros a une jauge d'ultime indépendante de 0 à 100. Gagne 25 par carte jouée par ce héros, même en réaction, et 10 par attaque ennemie reçue, même absorbée. Une attaque multiple compte une fois. À 100, déclenchement volontaire gratuit pendant son propre tour, une fois maximum par activation. Les ultimes ne se rechargent pas eux-mêmes.
- Fin immédiate si le boss tombe ou si les quatre héros sont K.O. En cas de K.O. simultané des deux camps, victoire si le boss est mort. Afficher résultat, durée, dégâts, soins, boucliers et relance. La pénalité d’expédition intervient dans le lot campagne.

## 2 • Pioche et réaction

Chaque héros apporte 10 cartes physiques. Un paquet commun de 40. Huit modèles par héros, A et B en deux exemplaires chacun, C à H en un exemplaire. Coûts respectifs A/B/C/D/E/F/G/H = 1/1/1/1/1/2/2/3. Les cartes C et D ont le mot-clé Réaction. Les cartes A et B sont les actions standard. Les futures cartes universelles remplacent un exemplaire B au choix sans retirer la dernière copie et sans augmenter le paquet.

1. Mélanger avec un générateur pseudo-aléatoire déterministe pour le jeu. Chercher dans la pioche la première carte A du héros actif, puis une carte différente de A du même héros coûtant 2 ou moins. Laisser les cartes sautées dans le même ordre. Si une recherche échoue, mélanger la défausse, l’ajouter sous la pioche et réessayer. Compléter à six cartes depuis le dessus, en ignorant les propriétaires K.O. Identifiant unique pour chaque copie. Ne défausser les cartes de cette main qu’une fois la pioche terminée.
2. Garantir ainsi deux actions abordables. Les quatre autres cartes sont aléatoires. Le héros actif utilise ses propres cartes. Une fois par activation, il peut aussi jouer une carte C ou D d’un autre héros vivant en payant son coût. Cette action hors tour n’avance pas le tour de cet allié et n’ouvre pas d’autre réaction. Le coût et les conditions du bouton doivent être visibles. Pas de fenêtre chronométrée.
3. En V0.1, aucune carte conservée entre les mains. Si une option n’a aucune cible utile, permettre de passer. Afficher une raison sur les cartes grisées. Montrer les compteurs pioche et défausse. Les cartes de soutien sans cible indiquée bénéficient au héros actif lorsqu’elles sont jouées en réaction. Lorsqu'elles sont jouées par leur propriétaire, choisir un allié vivant, soi-même inclus.
4. Si les deux garanties rendent les tours trop semblables, tester ensuite la variante A ou une autre attaque à 1. Ne modifier qu'un paramètre à la fois.

## 3 • Matrice des héros

| Héros | Rôle | PV | ATQ | DEF | VIT | Affinité |
|---|---|---:|---:|---:|---:|---|
| Varek | Tank revenant | 1 850 | 215 | 340 | 92 | Ténèbres |
| Lilith | DPS arcaniste | 1 200 | 300 | 135 | 125 | Feu |
| Soren | Support oracle | 1 050 | 190 | 125 | 110 | Vent |
| Elowen | Soigneuse druide | 980 | 165 | 110 | 100 | Nature |

Tous les pourcentages offensifs sont des coefficients d’ATQ du propriétaire. À défaut de mention, une attaque cible un ennemi et utilise l’affinité du héros. Une barrière est un bouclier. Limite cumulée de 50 % des PV max de la cible, absorption avant les PV, valable jusqu’à épuisement ou fin du combat. Aucun soin au-delà du maximum. Les bonus indiqués pour le prochain coup expirent dès le coup correspondant et ne se cumulent pas avec eux-mêmes.

### Varek
- A Entaille ×2 — 100 %.
- B Rempart ×2 — gagne 280 de barrière.
- C Interposition — donne 180 de barrière à un allié.
- D Représailles — 70 % et gagne 1 charge de vengeance.
- E Défi — provoque le prochain coup simple et gagne 160 de barrière.
- F Riposte — 180 %, +50 % si Varek a une barrière avant la frappe. Pose 2 saignements durant 3 activations de la cible.
- G Brise-garde — 160 % et retire 20 de rupture supplémentaires.
- H Pacte funeste — sacrifie 15 % de ses PV actuels sans mourir et confère 240 de barrière à chaque allié vivant, Varek inclus.
- Passif Serment brisé — gagne 1 vengeance par attaque ennemie reçue. À 5, consomme les 5 et contre-attaque à 180 %. Pas de boucle.
- Ultime Le dernier serment — avant ses deux prochaines activations, redirige vers lui 50 % des dégâts directs destinés aux autres et ne peut pas descendre sous 1 PV. Expire à la fin de sa deuxième activation suivante. Redirection calculée après défense, avant barrières. Ne redirige jamais deux fois.

### Lilith
- A Braise ×2 — 100 %.
- B Voile ardent ×2 — gagne 180 de barrière et 10 d’ultime.
- C Étincelle — 70 %, pose 1 brûlure.
- D Ferveur — le prochain coup de l'allié ciblé gagne 30 % de dégâts.
- E Morsure — 95 %, gagne 40 % si la cible brûle déjà.
- F Fournaise — 180 %, pose 2 brûlures.
- G Pluie de cendres — 140 % à tous les ennemis.
- H Bûcher — 270 %, +25 % par brûlure consommée, maximum 3.
- Passif Incandescence — gagne 5 d’ultime quand elle pose une ou plusieurs brûlures, une fois par carte.
- Ultime Soleil noir — 320 % à tous les ennemis puis 3 brûlures à chacun.

### Soren
- A Rafale ×2 — 100 %.
- B Présage ×2 — 160 de barrière à un allié et avance sa jauge de 500.
- C Impulsion — avance un autre allié de 2 000. En réaction, avance le héros actif de 2 000 pour sa prochaine activation.
- D Lame d’air — 75 % et retire 10 de rupture supplémentaires.
- E Contretemps — recule un ennemi de 1 000, minimum 0.
- F Bourrasque — 170 %, propage une brûlure existante à tous les autres ennemis.
- G Conjonction — +35 % au prochain coup de chaque allié vivant.
- H Fracture céleste — 230 %, recule la cible de 2 000.
- Passif Clairvoyance — la première réaction jouée par l’équipe par combat rend 1 énergie, sans dépasser 5.
- Ultime Heure suspendue — avance les autres alliés de 2 500 et recule les ennemis de 2 500. Plafonner toute avance à 10 000 pour éviter les tours en boucle.

### Elowen
- A Épine ×2 — 100 %.
- B Rosée ×2 — rend 240 PV à un allié.
- C Secours — rend 180 PV à un allié.
- D Écorce — confère 180 de barrière à un allié.
- E Ronce — 95 % et pose 1 graine sur la cible.
- F Floraison — rend 210 PV à chaque allié vivant.
- G Racines — 165 %, pose une graine et retire 10 de rupture supplémentaires.
- H Refuge — donne 280 de barrière à toute l’équipe et soigne chacun de 150.
- Passif Sève — le premier soin de chaque activation sur une cible sous 40 % de PV gagne 30 %.
- Ultime Aube sylvestre — soigne chaque allié vivant de 35 % de ses PV max et retire tous les dégâts périodiques alliés.

## 4 • Calculs et lisibilité

- Dégâts directs = arrondi final de ATQ × coefficient × (1 + somme des bonus de dégâts) × 1000 / (1000 + DEF) × critique × vulnérabilité. DEF minimum 0. Critique allié de base 12 %, multiplicateur 1,5, sinon 1. Les ennemis du tutoriel ne critiquent pas. Vulnérabilité de rupture ×1,25, sinon 1. Pas d'arrondi intermédiaire. Afficher la valeur normale, puis le potentiel critique dans l’inspection. Le survol ne tire jamais le résultat.
- Exemple vérifiable, contre 138 DEF, Riposte de Varek inflige 340 hors critique, ou 510 après Rempart. Coût combiné 3. La description est recalculée après Rempart. C’est le premier combo à enseigner.
- Saignement = 30 dégâts fixes par charge par activation, brûlure = 35, maximum 5 charges de chaque. Chacune dure 3 activations de la cible, conserver les 5 plus récentes. Pas de critique ni de réduction par défense, les barrières absorbent. Une graine dure 2 activations de la cible, maximum 1. Un impact Feu sur graine la consomme et ajoute 2 brûlures. Un impact Vent sur une cible qui brûle déclenche immédiatement une fois ses dégâts de brûlure sans diminuer leur durée. Une réaction élémentaire par impact. Pas de réaction en chaîne.
- Jauge de rupture ennemie de 100. Par carte offensive, retirer 20 si affinité faible, 5 sinon, une fois par cible, plus le bonus imprimé. À 0, interrompre l’intention annoncée, supprimer la prochaine action ennemie et ouvrir la vulnérabilité. À l’activation annulée, les dégâts périodiques se résolvent, puis la jauge revient à 100, la vulnérabilité cesse et l’intention suivante est affichée. Une cible déjà brisée ne perd plus de rupture.

## 5 • Premier affrontement

Roi sans visage, 7 500 PV, 138 DEF, 105 VIT. Faible au Feu et au Vent. Première intention visible dès l'ouverture. Les valeurs sont des dégâts bruts soumis à la DEF de la cible. Une seule attaque par activation. Les trois intentions tournent dans l'ordre suivant.

1. Fendre — 650 sur la première cible de première ligne.
2. Dîme royale — 520 sur toute la ligne arrière, ou sur l’avant si l’arrière est vide.
3. Décret du roi — 900 à toute l’équipe. Le pictogramme de cette attaque annonce qu’une rupture l’annulera. Le joueur peut aussi préparer ses barrières.
4. Retour au début. Dès que ses PV passent sous 50 %, sa couronne se fissure et ses attaques futures gagnent 20 %. Ne changer ni cible ni montant d’une action déjà annoncée. Au-delà du deuxième cycle, +15 % supplémentaires par cycle. Les actions annulées avancent le cycle.

Points de réglage prioritaires pendant les essais humains : si le boss ne joue jamais son Décret, augmenter sa résistance à la rupture ou sa vitesse avant de gonfler ses PV. Si une stratégie de dégâts sans protection gagne systématiquement, renforcer l’intention annoncée. Ne jamais rendre un rôle obligatoire.

## 6 • Présentation PC et essais

- Conserver le combat latéral, les quatre héros lisibles, le boss monumental et les six cartes. Indiquer l’intention au-dessus de l'ennemi avec icône de cible, dégâts prévus et détail au survol. Distinguer vie d’expédition, PV des héros et niveau d’équipe. Pour le combat isolé, masquer les valeurs de campagne qui ne servent pas.
- Survol ou focus clavier, lever une carte après un court délai avec nom, coût, illustration, cible, effet et bonus conditionnel. Réduire la carte agrandie d’environ 10 % par rapport à la référence 02. Ne pas masquer les barres. Clic ou touche 1 à 6 pour sélectionner, clic cible ou glisser-déposer pour jouer, Échap pour annuler, clic droit pour inspecter les mots-clés. Prévisualiser les PV et la rupture sans modifier l’état. Le clic sur Fin du tour passe la main. Aucun bouton factice.
- Première passe d’animation modulaire par carte, déplacement, impact, soin, bouclier, particules, retour. Verrouiller les entrées pendant la résolution. Options ×1, ×2, ×3 et mouvements réduits. Chaque effet de jeu s’applique une seule fois indépendamment des animations. Ultime 03 à mettre en scène en deuxième passe.
- Tests automatiques attendus : 40 cartes sans doublon d'identifiant, redistribution de 6 même après plusieurs cycles et 3 K.O., deux actions garanties, coût et report, réaction hors tour unique, ordre stable à graine identique, jauges et K.O., Riposte 340/510, fin des statuts, rupture annulant une seule attaque, victoire/défaite/rejouer. Tester que la prévisualisation ne consomme aucun tirage aléatoire.
- Tester la lecture à 1366 × 768 et 1920 × 1080 et vérifier le redimensionnement 1440p/4K. Consigner ce qui a réellement été testé. Le lot est livré quand on peut terminer deux combats de suite sans recharger la page.
