# VESPERA · Le premier serment · lot 03A

Implémente ce lot sur les sources du jeu, en conservant la version locale la plus avancée. Les fichiers de ce ZIP sont une démonstration autonome et ses composants réutilisables. Extrais dans un dossier temporaire hors de la racine du dépôt. Ne remplace jamais index.html du projet par celui du ZIP. Ne copie pas Duel.html dans le jeu. C’est le banc d’essai existant de la branche jouable. Aucun reset, push, changement de branche ou déploiement automatique.

## Lecture ciblée

1. Vérifie la branche, git status --short, git diff --stat, les consignes du projet, ETAT.md et les points d’entrée de l’interface et de la sauvegarde. Cherche les symboles par mots-clés. Ne lis ni HTML généré, ni base64, ni lockfile, ni tout le dépôt. Réutilise les fonctionnalités locales, y compris les ajouts du lot 02. Ce lot ne demande aucune réécriture du moteur de combat.
2. Si la phase I existe, connecte le portail au lancement et à la reprise de l’expédition, au duel et au retour au sanctuaire. Si seul le duel existe, raccorde-le déjà et mentionne l’expédition comme restant à intégrer. Ne simule pas de campagne. Si la branche courante ne contient qu’un export, localise la branche de sources et travaille dans un worktree séparé sans toucher aux changements en cours.
3. Dans ce ZIP, consulte etat.js pour les règles du prologue, sanctuaire.js pour les interactions, sanctuaire.css pour le rendu. Le manifeste dans public/vespera-hub indique les chemins. Ignore atelier/ et les binaires. Réutilise les images et les sons des packs déjà intégrés si identiques pour éviter les doublons.

## Développement

- Intègre de vrais écrans React/TypeScript dans la navigation actuelle, en adaptant les composants de la démo aux conventions du dépôt. Ne monte pas la démo dans une iframe. Réserve les styles à ce module, remplace les écouteurs globaux par des effets nettoyés et garde la logique du prologue testable hors du DOM. Évite les collisions de noms. Respecte les réglages existants.
- Accueil animé, logo et menu français. Continuer, nouvelle partie avec confirmation, paramètres, crédits. Sanctuaire avec six lieux, journal J et retour Échap. Préserver les ancres des lieux sur le fond 16:9. Affichage PC compact à 1366×768 et 1920×1080, typographie Cormorant Garamond locale, contrastes et focus clavier visibles, profils à mouvements réduits. Musique après geste utilisateur, volumes distincts, pause quand la page est masquée, aucune superposition avec les combats.
- Prologue facultatif. Registre, guide à la taverne, offrande gratuite au marché, gravure à la forge, énigme de l’observatoire, souvenir au portail. 4 guides et 3 souvenirs. Le guide est narratif. Il ne modifie ni les caractéristiques ni l’équipe de combat. Aucune dépense de monnaie du jeu. Portail toujours accessible. Les fonctions de formation, équipements et invocation du lot 03B restent séparées. Conserver toute fonction déjà présente.
- Sauvegarde locale séparée et versionnée vespera.sanctuaire.v1 avec import et export JSON contrôlés. Une nouvelle partie du prologue ne supprime ni campagne ni collection, ni sauvegarde du duel. Ne jamais écraser une sauvegarde invalide sans accord. Si les Archives du jeu existent déjà, conserver le bestiaire et ajouter un onglet aux souvenirs. Ne pas exposer l’atelier de développement dans le jeu.
- Adapter la résolution des assets au chemin Vite et à l’export hors ligne, y compris les MP3, les WebP et la police TTF avec sa licence. Ne jamais inclure les ZIP, la galerie ni le HTML autonome comme dépendances.

## Validation

Lance node test-serment.cjs dans le dossier décompressé. Porte les cas utiles dans la suite native et vérifie les 12 combinaisons, la reprise en cours d’énigme, la sécurité de l’import, le basculement du son et les retours du combat. Lance les tests du dépôt, le typage, le build et l’export hors ligne. Teste le parcours au navigateur si disponible. Corrige les régressions. Actualise ETAT.md et résume les résultats réels, la branche et les éventuels écarts. Ne charge pas les fichiers stables dans le contexte pour ces vérifications.
