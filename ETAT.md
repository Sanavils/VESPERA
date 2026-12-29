# VESPERA · combat, deuxième passe

## État de la livraison

Le moteur, les 40 cartes, les raccourcis et les sauvegardes du lot 1 sont inchangés. La scène React joue la préparation, l’action, l’impact et le retour. Les quatre ultimes ont une séquence dédiée inspirée de la référence 03. Les effets Canvas, la caméra, le mode mouvements réduits et les réglages sonores sont indépendants du calcul des tours.

**Intégration du pack à terminer.** Le transfert de Vespera-Assets-01.zip dépasse le plafond de 32 Mio. Le répertoire public/vespera, le manifeste et LIRE-MOI.md n’étaient pas présents dans le dépôt. Les visuels du lot 1 restent actifs avec trois bruitages synthétiques de secours, sans musique. Le logo, les icônes, les 20 poses, les portraits, les 32 illustrations, les trois décors et les quatre pistes du pack original restent à vérifier et à intégrer. La capture docs/combat.png montre ce rendu provisoire.

## Reprise

1. Récupérer le pack en plusieurs parties ou via un lien direct. Lire LIRE-MOI.md et vérifier la structure réelle de public/vespera/manifest.json, les chemins et les ancrages dans src/data/pack.ts et src/data/art.ts. Le combat cible le Bastion. Les ambiances forêt et marais sont prêtes pour les scènes suivantes.
2. Avec Node 24, lancer `npm ci`, puis `npm run dev`. `npm run offline` produit dist/VESPERA.html. Si le manifeste est absent, Pause → Intégrer le pack permet de tenter de créer un HTML autonome local à partir du ZIP dans un navigateur récent. Ce lecteur a été validé sur un pack de contrôle uniquement.
3. Vérifier les poses, la synchronisation, les volumes et la lisibilité avec les vrais médias puis refaire la capture. La progression reste hors périmètre.

## Vérifications

Les 17 tests de `npm test`, `npm run build`, `npm run offline` et `python tests/browser.py` passent. Chromium a vérifié la scène à 1366 × 768, 1920 × 1080, 2560 × 1440 et 3840 × 2160, le clavier, le glisser-déposer, les préférences audio et une victoire suivie d’une défaite sans rechargement. Les quatre cinématiques ont été déclenchées avec des jauges préparées pour le test. Le test d’import a utilisé des images de contrôle et des MP3 silencieux. Le HTML est servi en mémoire dans Chromium, qui bloque le protocole file:// dans cet environnement.
