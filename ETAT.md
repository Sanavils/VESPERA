# VESPERA · combat 0.1

Le lot 1 est jouable du premier tour au bilan. Graine initiale 825, sauvegarde locale versionnée et relance au choix. Interface React et CSS, moteur TypeScript indépendant dans `src/engine`, données et manifeste dans `src/data`. Seules les références 01 et 02 ont été consultées. Aucune valeur de campagne.

## Lancer et vérifier

- Ouvrir `VESPERA.html` dans un navigateur PC. Pour développer avec Node 24, lancer `npm ci` puis `npm run dev`. La commande `npm run offline` vérifie le typage, compile et génère `dist/VESPERA.html`.
- Clic ou 1 à 6, puis clic sur la cible. Glisser-déposer possible. Entrée valide une cible unique. U sélectionne l’ultime. Échap annule. Clic droit pour inspecter.
- Les 17 tests de `npm test` passent. Chromium a enchaîné une victoire en 11 tours puis une défaite en 14 tours sans rechargement. Pioche, reprise, clavier, clic droit et glisser-déposer vérifiés. Captures à 1366 × 768 et 1920 × 1080, redimensionnement à 2560 × 1440 et 3840 × 2160. Test reproductible avec Chromium et Playwright Python via `python tests/browser.py` après compilation. Le navigateur Cloud bloque file://, le HTML a donc été testé via une réponse HTTP locale sans autre requête.

## Choix et suite

- Les ultimes et la contre-attaque ne sont pas des cartes et ne retirent pas de rupture. Le poison, absent des attaques de ce lot, vaut provisoirement 30 par charge. Bourrasque ne peut pas propager de brûlure à un second ennemi dans ce duel.
- Les portraits proviennent de 01. Le décor, les cinq sprites et les 16 illustrations partagées sont provisoires. Ressources définitives manquantes dans l’archive de travail du lot 1 : décor sans interface, portraits haute définition, animations dessinées des cinq combattants, couronne fissurée, illustrations individuelles des 32 modèles et des quatre ultimes, effets animés dédiés. Ressources remplaçables dans `public/art` et `src/data/art.ts`.
- Prochain essai humain à privilégier : fréquence d’annulation du Décret, intérêt des barrières et lecture des réactions. La mise en scène spécifique des ultimes reste en deuxième passe.
