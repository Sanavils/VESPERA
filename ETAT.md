# VESPERA · lots 03A, 03B et 03C

Branche locale `correctif-03bc`, issue de `main` au commit `9d5b82d`. L’accueil animé ouvre le Sanctuaire des Cendres. Les accès directs `#duel`, `#expedition`, `#bestiaire` et `#souvenirs` restent disponibles. Le premier serment (lot 03A) est intégralement préservé.

## Lots 03B et 03C intégrés

- **12 Éveillés jouables** : les 4 vétérans (Lilith, Varek, Elowen, Soren) et les 8 nouveaux héros (Kael, Nyx, Garenne, Solenne, Esther, Carmilla, Abel, Morrigan), chacun avec ses stats, rôle de groupe, sous-classe, espèce, rareté, faction, affinité, histoire, 4 poses de combat, 8 modèles de cartes (`A–H`, 10 exemplaires), ultime dédié et passif fonctionnel (`bloodDebt`, `lastTrace`, `rearGuard`, `goldWard`, `vigil`, `tithe`, `drone`, `omen`).
- **Taverne · Formation & Collection** : onglet dédié à côté du guide du serment. Grille 6 cases (avant/arrière), glisser-déposer, clic/clavier, échange, retrait, 3 équipes sauvegardables, filtres (rôle, rareté, espèce, affinité), fiches détaillées avec effets de cartes au survol/focus, aperçu du deck de 40 cartes et des synergies actives/paliers suivants.
- **Synergies** : paliers 2/3/4 par rôle (`ATQ +5/9/12 %`), faction (`barrière +60/100/150`) et affinité (`ultime initial +5/10/15`), appliqués une seule fois à l’initialisation du combat uniquement au groupe concerné.
- **Observatoire · Invocations** : onglet dédié à côté de la voûte des astres. Série inaugurale ×10 gratuite (5★ garanti, 4 rôles garantis, 3 relances, résultat en attente persistant, confirmation définitive sans double validation), bannières ×1/×10 à 1/10 sceaux, garanties 30/80 (`98/2 %` puis `6★` forcé), probabilités et historique des 100 derniers tirages, conversion des doublons (`10/20/40/80` fragments), échange volontaire `100 fragments → 1 sceau` au Marché, animations de révélation par rareté (`mix-blend-mode: screen`), bouton passer, son/mouvements réduits respectés.
- **Correctifs & ressources** : moteur de combat et expédition libérés des dépendances aux 4 héros historiques (formation figée par tentative, offres d’amélioration filtrées sur l’équipe active, anciennes sauvegardes sans `slots` migrées), 4 nouvelles poses de l’`invocateur` des noyés intégrées. `public/vespera-bc/` contient les 155 ressources inédites sans doublons (`legacy/`, `atelier/`, `fonts/` et `scenes/astres.webp` exclus).

## Sauvegardes

- `vespera.collection.v1` : collection, ressources (`seals`, `shards`), garanties (`pity5`, `pity6`), tirage en attente, historique (100), formations (`slots`, 3 `presets`), récompenses réclamées (`claimed`). Détection automatique des profils historiques sans se fier aux seuls réglages audio. Validation stricte à la lecture sans écraser une sauvegarde illisible.
- `vespera.sanctuaire.v1`, `vespera:expedition:2`, `vespera:combat:1`, `vespera:bestiaire:1` et `vespera:audio:1` restent isolées et compatibles.
- Le JSON du Sanctuaire ne contient que le Serment, les souvenirs et les réglages. La collection et les parties restent dans leur stockage local. Les données illisibles sont conservées. En cas de conflit entre onglets, recharger l’onglet signalé avant de poursuivre.

## Correctif 03BC

- Les 12 ultimes ont un portrait, une illustration distincte, des rayons et un son dédié. Kael retire 35 de rupture au Roi, Morrigan retarde tous les ennemis vivants de 2 100 et Nyx sa seule cible de 2 800. Les autres ultimes ne déclenchent pas de rupture ordinaire.
- La confirmation du premier ×10 gratuit donne 5 sceaux une seule fois, y compris aux anciens profils. Les trois relances et les garanties à 30 et 80 restent disponibles. Les doublons sont calculés dans l’ordre réel. Le Marché échange 100 fragments contre 1 sceau.
- Le premier souvenir donne 2 sceaux une seule fois. Les trois récits illustrés restent aux Archives après avoir rejoué le prologue. L’élite à l’étape 7 donne 3 sceaux puis 2. Le Roi à l’étape 10 en donne 8 puis 3. Chaque nouvelle tentative porte un identifiant indépendant de la graine. Le bilan ne comptabilise que les sceaux gagnés en expédition depuis le correctif.
- Les 12 MP3 et 3 WebP de `public/vespera-fix/` sont vérifiés par Vite et inclus dans l’export via `allFiles` de `src/data/pack.ts`.

## Vérifications

Avec Node 24, `npm test` valide 88 tests, dont `tests/correctif.test.ts`. `npm run build` et `npm run offline` produisent le jeu web et `dist/VESPERA.html` (392 ressources des packs). Sous Windows PowerShell, utiliser `npm.cmd` si `npm.ps1` est bloqué.

Chromium et Playwright sur profils jetables, en 1366 × 768 et 1920 × 1080. Scripts Python dans `tests/` à exécuter après l’export.

- `invocations.py`, `rewards.py`, `ultimates.py` vérifient la reprise du tirage, les soldes, les trois récits, les anciennes primes, les conflits, les 12 cinématiques et le son.
- `sanctuary.py`, `navigation.py`, `expedition_browser.py` et `browser.py` couvrent les parcours existants. La phase I complète valide les soldes 5 → 7 → 10 → 18, dont 11 sceaux au bilan.
- Le navigateur Cloud bloque les adresses `file://`. L’export autonome est chargé seul sur une adresse locale puis testé réseau coupé.

Les équipements du lot 03D ne sont pas commencés.
