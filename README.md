# VESPERA

Jeu de cartes solo en pixel art dark fantasy, en français. Depuis le Sanctuaire des Cendres, rassemblez quatre Éveillés parmi douze, équipez-les à la Forge et partez affronter le Roi sans visage. La phase I compte dix étapes et chaque équipe joue avec un paquet de 40 cartes.

![Combat contre le Roi sans visage](docs/combat.png)

## Récupérer la mise à jour 03E

**Jeu hors ligne** — [Télécharger VESPERA.html](https://github.com/Sanavils/VESPERA/raw/refs/heads/jouable/VESPERA.html) depuis la branche [jouable](https://github.com/Sanavils/VESPERA/tree/jouable). Faites une copie de l’ancien fichier avant de le remplacer au même emplacement, puis ouvrez le nouveau dans le même navigateur et le même profil. Les sauvegardes sont stockées dans le navigateur. Leur accès depuis un fichier local varie selon le navigateur et le chemin. Changer d’adresse ou passer de Vite au fichier local peut ouvrir un profil différent.

L’export du Serment contient le prologue, les souvenirs et les réglages. Il laisse la collection, les équipements, les braises, les niveaux des héros, leurs voies et les parties dans leur stockage local. Conservez les données du navigateur.

**Sources** — Dans votre copie Git, vérifiez vos modifications avec `git status`, passez sur `main` avec `git switch main`, puis exécutez `git pull --ff-only origin main`. La branche `jouable` a son propre historique et contient uniquement le fichier autonome.

## Lancer le jeu depuis les sources

Avec Node.js 24 et npm, depuis la racine du dépôt, exécutez les commandes suivantes puis ouvrez l’adresse locale affichée par Vite.

```sh
npm ci
npm run dev
```

Sous Windows PowerShell, utilisez `npm.cmd ci` et `npm.cmd run dev` si l’exécution de `npm.ps1` est bloquée.

Pour fabriquer votre propre version hors ligne, lancez `npm run offline` puis ouvrez `dist/VESPERA.html` dans un navigateur PC. Le fichier contient le jeu, ses polices et ses illustrations.

## La Chapelle des Noms

Ouvrez **Chapelle des Noms** sur la carte du Sanctuaire ou **Éveil** sur la fiche d’un héros à la Taverne. Sélectionnez son portrait pour consulter son niveau, ses bonus et ses chroniques. Échap referme une page ou ramène au lieu précédent.

À la validation d’une victoire, chacun des quatre héros engagés reçoit 10 XP pour un combat ou un défi, 20 pour l’élite et 30 pour le Roi. Les héros K.O. en bénéficient aussi. Les réservistes, le duel, les récits, les trésors et les défaites ne rapportent aucune XP de héros. Les gains sont conservés en cas de défaite ultérieure. Quatre phases I entièrement victorieuses avec la même équipe suffisent pour atteindre le plafond de 400 XP.

| Niveau | XP cumulée | Déblocage permanent |
| --- | ---: | --- |
| 5 | 60 | +3 de vitesse et première chronique |
| 10 | 180 | Deuxième chronique et choix entre Aube (+60 de barrière) et Nuit (+10 d’ultime) |
| 15 | 400 | Troisième chronique et amélioration du passif propre à chaque Éveillé |

Chaque niveau gagné ajoute 3 de barrière initiale. La voie est facultative et peut être changée gratuitement. Ces bonus se cumulent avec la Forge au prochain départ. Une expédition déjà commencée garde ses bonus de départ, même après rechargement. Les améliorations temporaires des cartes restent liées à la tentative.

## La Forge

Ouvrez **Forge → Équipements** dans le Sanctuaire ou utilisez le raccourci de la fiche d’un Éveillé possédé à la Taverne. L’onglet **Serment** conserve la quête de gravure. Sélectionnez un porteur et un plan, puis choisissez **Forger** et **Équiper**. Une arme, une armure et un talisman de la même famille activent les deux paliers de panoplie. Un transfert est gratuit et remet en réserve la pièce qu’il remplace.

Chaque profil reçoit 120 braises une seule fois. La fabrication coûte 30 braises, les rangs II à V coûtent 15, 20, 25 puis 30. Une victoire en combat ou en défi rapporte 10 braises, une victoire sur l’élite 20 et une victoire sur le Roi 40. Les braises restent acquises après une défaite.

Les bonus sont fixés au départ de chaque expédition. Une tentative commencée avant la mise à jour se poursuit sans équipement. Le duel d’entraînement garde ses règles.

## Commandes

| Action | Commande |
| --- | --- |
| Sélectionner une carte | Clic ou touches 1 à 6 |
| Jouer la carte | Clic sur une cible éclairée ou glisser-déposer |
| Confirmer une cible unique | Entrée |
| Inspecter une carte | Clic droit |
| Sélectionner l’ultime | U |
| Annuler la sélection | Échap |
| Voir les statistiques | Clic sur le personnage |
| Afficher le journal | Clic sur le numéro du tour |

La progression reste dans le navigateur. Le premier duel utilise la graine 825. Le menu Pause et le bilan permettent de rejouer avec la même graine ou une nouvelle.

## Organisation

- `src/engine/` contient le moteur TypeScript déterministe, indépendant du rendu.
- `src/data/` regroupe personnages, cartes, intentions et manifeste graphique.
- `src/ui/` et `src/main.tsx` gèrent la scène React, les animations, les commandes et la sauvegarde.
- `src/ascension/` contient les règles de progression, le registre permanent, les chroniques et la Chapelle.
- `src/forge/` regroupe le catalogue, les règles, le stockage et l’interface des équipements.
- `public/vespera-*/` contient les ressources, dont les 16 illustrations de la Forge et les 22 médias de l’éveil. Les maquettes dans `references/` restent hors du jeu.
- [Règles de combat](COMBAT.md) · [Avancement et limites](ETAT.md) · [Consignes de travail](AGENTS.md)

## Vérification

| Commande | Contrôle |
| --- | --- |
| `npm test` | Moteur, expédition, profils, invocations et équipements |
| `npm run build` | Typage strict et compilation Vite |
| `npm run offline` | Compilation puis génération du HTML autonome |
| `python tests/browser.py` | Résolutions PC et parties complètes, après la génération du HTML. Requiert Playwright Python et Chromium. |
| `python tests/ascension_browser.py` | Chapelle, paliers, voies, sons et reprise des deux versions |
| `python tests/forge_browser.py` | Forge, transfert, sauvegarde et combat dans les deux versions |
| `python tests/rewards.py` | Reprise après interruption et contrôle des doubles paiements |
| `python tests/expedition_browser.py` | Progression complète de la phase I et bilan |
