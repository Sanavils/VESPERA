# VESPERA · lots 03A à 03E

Le correctif 03BC (`8ee1878`) a été repris depuis la branche locale sur la base de `9d5b82d`, sans réappliquer le patch. L’accueil animé ouvre le Sanctuaire des Cendres. Les accès directs `#duel`, `#expedition`, `#bestiaire` et `#souvenirs` restent disponibles. Le premier serment (lot 03A) est intégralement préservé.

## Lot 03E · Éveil des héros

- La Chapelle des Noms (`#chapelle`) est accessible depuis le Sanctuaire et la Taverne. Le prologue conserve ses six étapes. Les douze Éveillés disposent chacun de trois pages, d’un emblème et d’une signature de niveau 15. L’interface montre la progression, les seuils et la voie active. Les 19 WebP et 3 sons de `public/vespera-eveil/` sont inclus dans le jeu autonome.
- Chaque victoire validée accorde 10, 20 ou 30 XP à chacun des quatre participants, même K.O. Le bilan conserve les gains réels plafonnés à 400 XP par personnage. Les seuils de 60, 180 et 400 XP débloquent les niveaux 5, 10 et 15. La voie Aube ou Nuit est individuelle, facultative et gratuite.
- L’instantané `Run.ascension` fige les niveaux et les voies jusqu’à la fin de la tentative. Les bonus s’appliquent après la Forge, une seule fois par combat. Les parties 03D conservent leurs statistiques initiales. Aucun gain rétroactif. Duel, raretés, probabilités, rangs de cartes et règles de la Forge inchangés. La phase II reste fermée.
- La carte se recentre sur la première étape lors d’un nouveau départ avec graine personnalisée. Les jauges permanentes ont des styles séparés de celle de l’expédition.

## Lot 03D · Forge et équipements

- Le Sanctuaire ouvre la gravure du Serment lorsque l’offrande est prête. L’onglet Équipements et la fiche de la Taverne donnent accès à la Forge. Les douze Éveillés possédés peuvent porter une arme, une armure et un talisman. L’inventaire contient douze plans et quatre emblèmes décoratifs, avec filtres, comparaison, transfert confirmé, étincelles et son d’enclume.
- Les quatre panoplies Brasier du roi, Rempart de givre, Lys des absents et Œil de l’éclipse cumulent leurs bonus à deux et trois pièces. Les bonus de l’équipe sont figés au départ, validés à la reprise et appliqués après les synergies et reliques au début de chaque combat. Le Lys agit sur les soins des cartes du lanceur. Aucun bonus rétroactif sur les anciennes tentatives ni sur le duel.
- `vespera.forge.v1` enregistre les braises, les rangs I à V, les porteurs et les 256 derniers paiements. Chaque profil valide commence avec 120 braises. Les victoires rapportent 10, 20 ou 40 braises selon la rencontre, soit 110 pour une phase I entièrement victorieuse. L’identifiant de tentative et l’étape sont enregistrés avant le paiement. Les anciens identifiants de sceaux restent reconnus.
- Les données illisibles sont conservées et les actions concernées sont bloquées en cas de conflit. L’export du Serment exclut aussi la Forge. Les taux d’invocation sont inchangés. La phase II reste verrouillée.

## Lots 03B et 03C intégrés

- **12 Éveillés jouables** : les 4 vétérans (Lilith, Varek, Elowen, Soren) et les 8 nouveaux héros (Kael, Nyx, Garenne, Solenne, Esther, Carmilla, Abel, Morrigan), chacun avec ses stats, rôle de groupe, sous-classe, espèce, rareté, faction, affinité, histoire, 4 poses de combat, 8 modèles de cartes (`A–H`, 10 exemplaires), ultime dédié et passif fonctionnel (`bloodDebt`, `lastTrace`, `rearGuard`, `goldWard`, `vigil`, `tithe`, `drone`, `omen`).
- **Taverne · Formation & Collection** : onglet dédié à côté du guide du serment. Grille 6 cases (avant/arrière), glisser-déposer, clic/clavier, échange, retrait, 3 équipes sauvegardables, filtres (rôle, rareté, espèce, affinité), fiches détaillées avec effets de cartes au survol/focus, aperçu du deck de 40 cartes et des synergies actives/paliers suivants.
- **Synergies** : paliers 2/3/4 par rôle (`ATQ +5/9/12 %`), faction (`barrière +60/100/150`) et affinité (`ultime initial +5/10/15`), appliqués une seule fois à l’initialisation du combat uniquement au groupe concerné.
- **Observatoire · Invocations** : onglet dédié à côté de la voûte des astres. Série inaugurale ×10 gratuite (5★ garanti, 4 rôles garantis, 3 relances, résultat en attente persistant, confirmation définitive sans double validation), bannières ×1/×10 à 1/10 sceaux, garanties 30/80 (`98/2 %` puis `6★` forcé), probabilités et historique des 100 derniers tirages, conversion des doublons (`10/20/40/80` fragments), échange volontaire `100 fragments → 1 sceau` au Marché, animations de révélation par rareté (`mix-blend-mode: screen`), bouton passer, son/mouvements réduits respectés.
- **Correctifs & ressources** : moteur de combat et expédition libérés des dépendances aux 4 héros historiques (formation figée par tentative, offres d’amélioration filtrées sur l’équipe active, anciennes sauvegardes sans `slots` migrées), 4 nouvelles poses de l’`invocateur` des noyés intégrées. `public/vespera-bc/` contient les 155 ressources inédites sans doublons (`legacy/`, `atelier/`, `fonts/` et `scenes/astres.webp` exclus).

## Sauvegardes

- `vespera.eveil.v1` conserve XP, voies et 256 clés de victoire. Une entrée absente pour un héros vaut zéro XP. La tentative mémorise le reçu `pendingXp` avant tout paiement et conserve les montants gagnés dans `xpWon`. Les données invalides restent intactes, les écritures concurrentes sont bloquées. L’éveil est exclu de l’export limité au Serment.

- `vespera.collection.v1` : collection, ressources (`seals`, `shards`), garanties (`pity5`, `pity6`), tirage en attente, historique (100), formations (`slots`, 3 `presets`), récompenses réclamées (`claimed`). Détection automatique des profils historiques sans se fier aux seuls réglages audio. Validation stricte à la lecture sans écraser une sauvegarde illisible.
- `vespera.sanctuaire.v1`, `vespera:expedition:2`, `vespera:combat:1`, `vespera:bestiaire:1` et `vespera:audio:1` restent isolées et compatibles.
- Le JSON du Sanctuaire ne contient que le Serment, les souvenirs et les réglages. La collection et les parties restent dans leur stockage local. Les données illisibles sont conservées. En cas de conflit entre onglets, recharger l’onglet signalé avant de poursuivre.

## Correctif 03BC

- Les 12 ultimes ont un portrait, une illustration distincte, des rayons et un son dédié. Kael retire 35 de rupture au Roi, Morrigan retarde tous les ennemis vivants de 2 100 et Nyx sa seule cible de 2 800. Les autres ultimes ne déclenchent pas de rupture ordinaire.
- La confirmation du premier ×10 gratuit donne 5 sceaux une seule fois, y compris aux anciens profils. Les trois relances et les garanties à 30 et 80 restent disponibles. Les doublons sont calculés dans l’ordre réel. Le Marché échange 100 fragments contre 1 sceau.
- Le premier souvenir donne 2 sceaux une seule fois. Les trois récits illustrés restent aux Archives après avoir rejoué le prologue. L’élite à l’étape 7 donne 3 sceaux puis 2. Le Roi à l’étape 10 en donne 8 puis 3. Chaque nouvelle tentative porte un identifiant indépendant de la graine. Le bilan ne comptabilise que les sceaux gagnés en expédition depuis le correctif.
- Les 12 MP3 et 3 WebP de `public/vespera-fix/` sont vérifiés par Vite et inclus dans l’export via `allFiles` de `src/data/pack.ts`.

## Vérifications

Avec Node 24, `npm test` valide 123 tests, dont `tests/ascension.test.ts`, `tests/signatures.test.ts`, `tests/correctif.test.ts`, `tests/forge.test.ts` et `tests/gear-combat.test.ts`. `npm run build` et `npm run offline` produisent le jeu web et `dist/VESPERA.html` (430 ressources dont les 22 médias de l’éveil). Sous Windows PowerShell, utiliser `npm.cmd` si `npm.ps1` est bloqué.

Chromium et Playwright sur profils jetables, en 1366 × 768 et 1920 × 1080. Scripts Python dans `tests/` à exécuter après l’export.

- `ascension_browser.py` vérifie les passages 4 → 5, 9 → 10 et 14 → 15, le plafond, une victoire avec K.O., le changement de voie, la lecture au clavier, les sons et les bonus figés dans les deux distributions. Les tests de paiement contrôlent la reprise après interruption de l’écriture de l’éveil et après le versement des trois récompenses.
- `forge_browser.py` couvre les deux versions, les deux résolutions, le clavier, les doubles clics, les transferts, le raccourci de la Taverne et les bonus en combat. `rewards.py` simule une tentative obsolète et une interruption entre le paiement et la sauvegarde de l’étape.
- `invocations.py`, `rewards.py`, `ultimates.py` vérifient la reprise du tirage, les soldes, les trois récits, les anciennes primes, les conflits, les 12 cinématiques et le son.
- `sanctuary.py`, `navigation.py`, `expedition_browser.py` et `browser.py` couvrent les parcours existants. La phase I complète valide les soldes 5 → 7 → 10 → 18, dont 11 sceaux, 110 braises et 100 XP par héros au bilan.
- Le navigateur Cloud bloque les adresses `file://`. L’export autonome est chargé seul sur une adresse locale puis testé réseau coupé.
