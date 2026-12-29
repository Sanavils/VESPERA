# VESPERA · lots 03A, 03B et 03C

Branche locale `main`. L’accueil animé ouvre le Sanctuaire des Cendres. Les accès directs `#duel`, `#expedition`, `#bestiaire` et `#souvenirs` restent disponibles. Le premier serment (lot 03A) est intégralement préservé.

## Lots 03B et 03C intégrés

- **12 Éveillés jouables** : les 4 vétérans (Lilith, Varek, Elowen, Soren) et les 8 nouveaux héros (Kael, Nyx, Garenne, Solenne, Esther, Carmilla, Abel, Morrigan), chacun avec ses stats, rôle de groupe, sous-classe, espèce, rareté, faction, affinité, histoire, 4 poses de combat, 8 modèles de cartes (`A–H`, 10 exemplaires), ultime dédié et passif fonctionnel (`bloodDebt`, `lastTrace`, `rearGuard`, `goldWard`, `vigil`, `tithe`, `drone`, `omen`).
- **Taverne · Formation & Collection** : onglet dédié à côté du guide du serment. Grille 6 cases (avant/arrière), glisser-déposer, clic/clavier, échange, retrait, 3 équipes sauvegardables, filtres (rôle, rareté, espèce, affinité), fiches détaillées avec effets de cartes au survol/focus, aperçu du deck de 40 cartes et des synergies actives/paliers suivants.
- **Synergies** : paliers 2/3/4 par rôle (`ATQ +5/9/12 %`), faction (`barrière +60/100/150`) et affinité (`ultime initial +5/10/15`), appliqués une seule fois à l’initialisation du combat uniquement au groupe concerné.
- **Observatoire · Invocations** : onglet dédié à côté de la voûte des astres. Série inaugurale ×10 gratuite (5★ garanti, 4 rôles garantis, 3 relances, résultat en attente persistant, confirmation définitive sans double validation), bannières ×1/×10 à 1/10 sceaux, garanties 30/80 (`98/2 %` puis `6★` forcé), probabilités et historique des 100 derniers tirages, conversion des doublons (`10/20/40/80` fragments), échange volontaire `100 fragments → 1 sceau` au Marché, animations de révélation par rareté (`mix-blend-mode: screen`), bouton passer, son/mouvements réduits respectés.
- **Correctifs & ressources** : moteur de combat et expédition libérés des dépendances aux 4 héros historiques (formation figée par tentative, offres d’amélioration filtrées sur l’équipe active, anciennes sauvegardes sans `slots` migrées), 4 nouvelles poses de l’`invocateur` des noyés intégrées. `public/vespera-bc/` contient les 155 ressources inédites sans doublons (`legacy/`, `atelier/`, `fonts/` et `scenes/astres.webp` exclus).

## Sauvegardes

- `vespera.collection.v1` : collection, ressources (`seals`, `shards`), garanties (`pity5`, `pity6`), tirage en attente, historique (100), formations (`slots`, 3 `presets`), récompenses réclamées (`claimed`). Détection automatique des profils historiques sans se fier aux seuls réglages audio. Validation stricte à la lecture sans écraser une sauvegarde illisible.
- `vespera.sanctuaire.v1`, `vespera:expedition:2`, `vespera:combat:1`, `vespera:bestiaire:1` et `vespera:audio:1` restent isolées et compatibles.
- Économie de prototype sans paiement réel : 1 sceau par élite vaincue (étape 7) et 2 par victoire sur le Roi (étape 10), attribués une seule fois par tentative.

## Vérifications

- `node verifier.cjs` (sur l’archive fusionnée) : 201 médias, 495 groupes, 4 000 séries initiales, 100 000 tirages et seuils 30/80 validés.
- `npm test` : 64 tests passants (dont les 495 compositions, les 8 nouveaux passifs, les synergies, les invocations 30/80, les migrations et une victoire complète Phase I avec 4 nouveaux héros).
- `npm run build` (`tsc --noEmit && vite build`) et `npm run offline` : OK (`dist/VESPERA.html`, 30 Mo, 377 ressources embarquées dont 155 de `vespera-bc/`).
- Limite de session : vérification visuelle live dans Chrome/Playwright non exécutée ici (débogage distant Chrome désactivé et Playwright absent de cet environnement Python). À tester manuellement sur PC en 1366 × 768 et 1920 × 1080.

Les équipements du lot 03D ne sont pas commencés.
