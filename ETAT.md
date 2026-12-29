# VESPERA · lot 03A

Branche locale `main`. L’accueil animé ouvre le Sanctuaire des Cendres. Les accès directs `#duel`, `#expedition` et `#bestiaire` restent disponibles. Dans le sanctuaire, J ouvre le journal et Échap remonte d’un écran. Le Grand portail permet de lancer ou reprendre l’expédition et le duel dès la première visite. La pause de combat permet de revenir au sanctuaire.

Le premier serment est facultatif. Copier le registre aux Archives, choisir un des quatre guides à la Taverne, prendre une offrande gratuite au Marché, la graver à la Forge, aligner les signes à l’Observatoire puis révéler le souvenir au portail. Les trois souvenirs consultables dans les Archives survivent à un nouveau serment. Ni l’équipe ni l’or ne changent.

## Sauvegardes

`vespera.sanctuaire.v1` conserve le serment, les souvenirs et les réglages du sanctuaire. Les paramètres proposent un export JSON et un import contrôlé de 64 000 octets maximum. Une sauvegarde illisible reste intacte en mode temporaire jusqu’à confirmation explicite. Le duel, l’expédition, le bestiaire et les réglages de combat gardent leurs propres clés. Les données locales dépendent du navigateur et de l’adresse du jeu. L’export du sanctuaire ne transfère pas les combats.

## Intégration et vérification

Les écrans React, les règles et la sauvegarde se trouvent dans `src/sanctuary/`. Le manifeste de `public/vespera-hub/` référence huit scènes, deux musiques, cinq bruitages et Cormorant Garamond sous licence SIL OFL. Douze fichiers identiques proviennent des deux packs précédents. L’export regroupe 222 ressources des manifestes sans dépendre de la démonstration.

Avec Node 24, lancer `npm ci` puis `npm run dev`. Les contrôles comprennent `npm test` (51 tests dont 12 combinaisons du serment), `npm run build` et `npm run offline`. Après export, exécuter `python tests/sanctuary.py`, `python tests/navigation.py`, `python tests/browser.py` et `python tests/expedition_browser.py` avec Chromium et Playwright. Le jeu autonome est dans `dist/VESPERA.html`. Le navigateur Cloud bloque les URL `file://`. Les tests chargent ce fichier sur un serveur local puis coupent le réseau pour jouer.

## Lot 02 conservé

La phase I se joue de la Sylve au Roi en dix étapes. L’élite de l’étape 7 est seule dans sa région d’origine. Carte, défis, événements, 20 reliques, rangs I à V, bilan et fragment de Varek sont intégrés. Les phases II et III restent verrouillées. L’Invocateur des noyés conserve une illustration provisoire à pose unique. Le Sablier est légendaire pour conserver quatre raretés. La difficulté reste à ajuster après essais humains.

La formation, les équipements et l’invocation sont réservés au lot 03B.
