# VESPERA · combat du Bastion déchu

## Lot graphique et sonore

Le pack 01 est intégré dans `public/vespera/`. Le manifeste pilote les ancrages des 20 poses, les cinq portraits du combat, les 32 illustrations des 40 cartes physiques par propriétaire et emplacement, le logo, trois icônes et les quatre MP3. Les ultimes utilisent le portrait du héros. Le moteur, les identifiants, les sauvegardes et les règles du premier lot restent inchangés.

Le combat alterne repos, préparation, action, garde et retour. Les effets procéduraux, impacts, particules, mouvements de caméra et quatre cinématiques sont indépendants du calcul des tours. La musique démarre à la première interaction. Les volumes, le mode muet et les mouvements réduits sont mémorisés localement. Les animations combinent quatre poses dessinées par acteur. La piste de 48 secondes est répétée telle quelle, sans garantie de raccord inaudible.

## Reprise

Avec Node 24, lancer `npm ci` puis `npm run dev`. Le Roi sans visage apparaît au Bastion. En développement, ajouter `?scene=sylve` ou `?scene=marais` pour contrôler les deux autres ambiances. Le chargement initial en ligne se limite notamment à un décor, cinq portraits et six illustrations de main. Le fichier autonome `dist/VESPERA.html` embarque le manifeste, les polices et 68 médias, dont les trois environnements. La progression reste le prochain lot.

## Vérifications

- `npm test` couvre le moteur, les correspondances des cartes et les dimensions des poses. Les 19 tests passent.
- `npm run build` et `npm run offline` passent. La capture `docs/combat.png` montre le rendu 1920 × 1080.
- `python tests/browser.py` contrôle dans Chromium le HTML autonome à 1366 × 768, 1920 × 1080, 2560 × 1440 et 3840 × 2160, le survol, le clavier, le glisser-déposer, les réglages, la reprise, la victoire et la défaite. Seul le HTML est servi localement, toute requête externe est bloquée. L’audio est vérifié après coupure du réseau. L’ouverture directe en file:// reste à vérifier sur PC.
- Contrôles complémentaires dans Chromium sur la version Vite, avec décodage de 64 PNG, vérification des trois ambiances et déclenchement des quatre ultimes avec jauges préparées.
