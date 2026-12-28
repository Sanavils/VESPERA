# Vespera • Consignes de travail

Projet personnel de Hassen, jeu web PC solo en français. Préserver les fichiers et conventions du dépôt existant. Ce dossier contient les spécifications et les références visuelles. Si les sources ne sont pas encore créées, démarrer à la racine du projet. Si elles existent déjà, commencer par les examiner.

## Première mission
Lire uniquement COMBAT.md et consulter references/01-combat.png et references/02-survol-riposte.png au départ. Livrer un combat jouable du début jusqu’à la victoire ou la défaite avec les quatre personnages, leurs 40 cartes, les réactions et le boss. Ne pas s’arrêter à un plan. Procéder par incréments testables. Pas de compte, de serveur, de boutique, de contenu payant ni de nouvelle dépendance lourde sans besoin concret. Utiliser uniquement des ressources originales ou fournies pour ce projet.

## Méthode économe
- Un lot à la fois. Ne consulter VISION.md que pour la progression ou une règle de campagne. Ne charger que les références de la tâche en cours. Les chiffres et libellés des images sont indicatifs. Les règles écrites priment.
- Préférer TypeScript strict, React et Vite pour l'interface, Phaser 3 pour la scène si pertinent, sans dupliquer l’état du combat. Faire évoluer la pile existante si elle convient. Moteur déterministe indépendant du rendu, effets communs paramétrés par des données, sauvegarde locale versionnée. Pas de code dupliqué par carte.
- Les PNG sont des maquettes aplaties. Construire de vraies zones interactives indépendantes. Ne pas placer une capture plein écran derrière des boutons transparents. Si les éléments séparés manquent, utiliser des visuels provisoires originaux identifiables, signaler lesquels et prévoir leur remplacement via un manifeste.
- Après chaque lot, vérifier les tests concernés, le typage et la compilation. Tester dans un navigateur si disponible. Résumer brièvement les changements, les vérifications, les limites et la prochaine étape. Documenter l'avancement en quelques lignes dans ETAT.md.
- Ne pas republier cette documentation dans les réponses. Ne pas déployer ni lancer de service payant.
