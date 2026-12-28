# VESPERA

Jeu de cartes solo en pixel art dark fantasy. Le prototype **v0.1.0** commence directement devant le Roi sans visage. Varek, Lilith, Soren et Elowen se partagent un paquet de 40 cartes. Anticipez les intentions du Roi et brisez sa garde avant le Décret.

![Combat contre le Roi sans visage](docs/combat.png)

## Lancer le jeu

Avec Node.js 24 et npm, depuis la racine du dépôt, exécutez les commandes suivantes puis ouvrez l’adresse locale affichée par Vite.

```sh
npm ci
npm run dev
```

Pour jouer hors ligne, lancez `npm run offline` puis ouvrez `dist/VESPERA.html` dans un navigateur PC. Le fichier contient le jeu, ses polices et ses illustrations.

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

La progression reste dans le navigateur. La première partie utilise la graine 825. Le menu Pause et le bilan permettent de rejouer avec la même graine ou une nouvelle.

## Organisation

- `src/engine/` contient le moteur TypeScript déterministe, indépendant du rendu.
- `src/data/` regroupe personnages, cartes, intentions et manifeste graphique.
- `src/ui/` et `src/main.tsx` gèrent la scène React, les animations, les commandes et la sauvegarde.
- `public/art/` contient les ressources du combat. Les maquettes dans `references/` restent hors du jeu.
- [Règles de combat](COMBAT.md) · [Avancement et limites](ETAT.md) · [Consignes de travail](AGENTS.md)

## Vérification

| Commande | Contrôle |
| --- | --- |
| `npm test` | Tests du moteur de combat |
| `npm run build` | Typage strict et compilation Vite |
| `npm run offline` | Compilation puis génération du HTML autonome |
| `python tests/browser.py` | Résolutions PC et parties complètes, après la génération du HTML. Requiert Playwright Python et Chromium. |
