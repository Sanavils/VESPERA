# VESPERA · lot 02

La phase I se joue de la Sylve au Roi en dix étapes. L’élite de l’étape 7 est seule dans sa région d’origine. Carte, défis, événements, 20 reliques, rangs I à V, bilan et fragment de Varek sont intégrés. Les phases II et III restent verrouillées. Entrées directes via `#accueil`, `#expedition`, `#duel` et `#bestiaire`. Les sauvegardes du duel v1, de l’expédition v2 et des découvertes sont distinctes.

Les deux manifestes WebP remplacent le pack PNG équivalent. L’export retient 208 médias uniques. Les nouveaux ennemis du pack ont quatre poses. L’Invocateur des noyés conserve une illustration provisoire à pose unique. Le Sablier est légendaire pour conserver quatre raretés. La difficulté reste à ajuster après essais humains.

Avec Node 24, utiliser `npm ci`, puis `npm run dev`. Vérifications par `npm test` (37 tests), `npm run build`, `npm run offline`, `python tests/navigation.py`, `python tests/expedition_browser.py` et `python tests/browser.py`. Chromium vérifie la navigation sous un sous-dossier, les sauvegardes, la phase complète et le duel. L’export `dist/VESPERA.html` fonctionne après coupure réseau. La politique du navigateur Cloud bloque le contrôle direct en `file://`.
