# Decision Log - MyFlix (Thème Rose Bonbon)

Ce document répertorie l'ensemble des décisions d'architecture, de design et de sécurité prises au cours du développement du projet **MyFlix**.

---

## 📋 Registre des Décisions

### DEC-001 : Initialisation du projet MyFlix
* **Date** : 2026-08-05
* **Décideur** : NOVA-LEAD
* **Statut** : Validée
* **Description** : Lancement du projet de hub de streaming vidéo personnel MyFlix.
* **Justification** : Demande de l'utilisateur final.

### DEC-002 : Architecture 100% Client-Side
* **Date** : 2026-08-05
* **Décideur** : NOVA-ARCH / NOVA-LEAD
* **Statut** : Validée
* **Description** : Application sans serveur ni base de données externe. Les données sont persistées localement via `localStorage` au format JSON.
* **Justification** : Garantit une confidentialité totale (RGPD par design), évite les coûts d'infrastructure et simplifie le déploiement local.

### DEC-003 : Absence de monétisation et de paiement
* **Date** : 2026-08-05
* **Décideur** : NOVA-LEAD
* **Statut** : Validée
* **Description** : Aucun module de paiement, d'abonnement ou de publicité n'est intégré.
* **Justification** : Application à usage strictement privé et gratuit.

### DEC-004 : Thème Graphique "Rose Bonbon / Charlotte aux Fraises"
* **Date** : 2026-08-05
* **Décideur** : NOVA-UX / NOVA-LEAD
* **Statut** : Validée
* **Description** : Remplacement du thème sombre Netflix traditionnel par une palette "rose bonbon", crème et chocolat.
* **Justification** : Demande esthétique de l'utilisateur final pour correspondre à l'univers de Charlotte aux Fraises.
* **Contrainte Accessibilité** : Texte principal en couleur chocolat/framboise très foncée (`#4A0E17`) pour conserver un contraste conforme aux exigences WCAG AA sur fond clair.

### DEC-005 : Jeu de données de démonstration initial
* **Date** : 2026-08-05
* **Décideur** : NOVA-PM / NOVA-LEAD
* **Statut** : Validée
* **Description** : Préconfiguration de 3 vidéos libres de droits (Big Buck Bunny, Sintel, Tears of Steel) injectées dans le stockage local lors du premier chargement.
* **Justification** : Permet à l'application d'être directement fonctionnelle au premier démarrage plutôt que d'afficher un écran vide.

### DEC-006 : Choix Technologiques
* **Date** : 2026-08-05
* **Décideur** : NOVA-ARCH / NOVA-LEAD
* **Statut** : Validée
* **Description** : Utilisation exclusive de HTML5 sémantique, Vanilla CSS (Variables/Tokens, flexbox, grid, animations), et Vanilla JS (ES6+).
* **Justification** : Rapidité d'exécution, absence de dépendances lourdes (npm, bundlers) à maintenir et sécurité accrue.

### DEC-007 : Protection contre les failles XSS
* **Date** : 2026-08-05
* **Décideur** : NOVA-SEC / NOVA-LEAD
* **Statut** : Validée
* **Description** : Utilisation systématique de la propriété JavaScript `.textContent` (plutôt que `innerHTML`) lors de l'affichage des titres, descriptions et catégories saisis par l'utilisateur.
* **Justification** : Empêche toute tentative d'injection de scripts malveillants via les formulaires de l'application.

### DEC-008 : Sécurisation et optimisation du Lecteur Vidéo
* **Date** : 2026-08-05
* **Décideur** : NOVA-SEC / NOVA-ARCH
* **Statut** : Validée
* **Description** : 
  1. Utilisation d'un attribut de `sandbox` strict sur les iframes des lecteurs vidéo tiers.
  2. Destruction dynamique des éléments de lecture dans le DOM à la fermeture de la modale.
* **Justification** : Évite l'exécution de scripts indésirables par les hébergeurs tiers et coupe immédiatement le flux réseau (et le son) lors de la fermeture.

### DEC-009 : Intégration du Logo Officiel
* **Date** : 2026-08-05
* **Décideur** : NOVA-UX / NOVA-LEAD
* **Statut** : Validée
* **Description** : Génération via IA et intégration dans l'en-tête d'une icône représentant une fraise-média rose bonbon avec un bouton de lecture central.
* **Justification** : Amélioration esthétique haut de gamme (premium) de l'identité visuelle de l'application.

### DEC-010 : Simplification textuelle du Logo
* **Date** : 2026-08-05
* **Décideur** : NOVA-LEAD
* **Statut** : Validée
* **Description** : Retrait du texte secondaire "Charlotte" à côté du logo dans l'en-tête pour ne garder que "MyFlix".
* **Justification** : Demande de simplification de la part de l'utilisateur.

### DEC-011 : Rectification de l'inclinaison de la police du Logo
* **Date** : 2026-08-05
* **Décideur** : NOVA-UX / NOVA-LEAD
* **Statut** : Validée
* **Description** : Remplacement de la police cursive/italique *Playfair Display* par la police sans-serif géométrique *Outfit* droite et extra-grasse (`font-weight: 800`).
* **Justification** : L'utilisateur trouvait la police d'origine trop inclinée.

### DEC-012 : Panneau des Sources et Dépôt Magique (Drag & Drop)
* **Date** : 2026-08-05
* **Décideur** : NOVA-ARCH / NOVA-LEAD
* **Statut** : Validée
* **Description** : 
  1. Création d'un volet coulissant "Mes Sources" intégrant des raccourcis vers les sites *Voir-Anime* et *FS16 Films*.
  2. Zone de dépôt Drag & Drop détectant les URLs de films et ouvrant automatiquement le formulaire prérempli.
  3. Algorithme d'analyse d'URL nettoyant le chemin d'accès pour deviner le titre du film (ex: `le-robot-sauvage` -> `Le Robot Sauvage`) et sélectionnant automatiquement la catégorie (Dessins animés pour anime, Films pour FS16).
* **Justification** : Contourne de manière élégante et ergonomique les restrictions de sécurité CORS du navigateur tout en automatisant la saisie.

### DEC-013 : Stabilisation de l'écouteur de Collage Rapide
* **Date** : 2026-08-05
* **Décideur** : NOVA-QA / NOVA-LEAD
* **Statut** : Validée
* **Description** : Remplacement de l'événement `input` sur le champ de saisie rapide par les événements `paste` et `keydown` (touche Entrée).
* **Justification** : Empêche le déclenchement immédiat du traitement dès que l'utilisateur commence à saisir la première lettre du lien au clavier.

### DEC-014 : Notation par Fraises (Fraise-score 🍓)
* **Date** : 2026-08-07
* **Décideur** : NOVA-UX / NOVA-LEAD
* **Statut** : Validée
* **Description** : Intégration d'un système de notation à base de fraises (1 à 5 🍓) pour refléter le thème Charlotte aux Fraises, affiché sur les cartes et le lecteur.
* **Justification** : Offre une personnalisation de contenu ludique et thématique sans impact RGPD.

### DEC-015 : Catégories dynamiques personnalisées
* **Date** : 2026-08-07
* **Décideur** : NOVA-ARCH / NOVA-LEAD
* **Statut** : Validée
* **Description** : Possibilité d'ajouter des catégories à la volée depuis le formulaire d'ajout/modification. Sauvegarde persistante dans le stockage local.
* **Justification** : Évite les limitations dues aux catégories fixes en dur dans le code HTML.

### DEC-016 : Historique "Continuer la lecture"
* **Date** : 2026-08-07
* **Décideur** : NOVA-ARCH / NOVA-UX
* **Statut** : Validée
* **Description** : Affichage d'une ligne d'historique en haut de page montrant les 3 dernières vidéos lues.
* **Justification** : Raccourci d'usage pratique couramment utilisé sur les plateformes de VOD modernes.

### DEC-017 : Options de Tri (Récents, Alphabétique, Note)
* **Date** : 2026-08-07
* **Décideur** : NOVA-PM / NOVA-ARCH
* **Statut** : Validée
* **Description** : Barre de tri interactive sous forme de boutons en haut du catalogue.
* **Justification** : Simplifie l'organisation du catalogue au fur et à mesure qu'il s'agrandit.

### DEC-018 : Métadonnées Open Graph pour le Partage Social
* **Date** : 2026-08-07
* **Décideur** : NOVA-UX / NOVA-ARCH
* **Statut** : Validée
* **Description** : Ajout des tags Open Graph (WhatsApp/Facebook) et Twitter Cards avec pointage de la miniature (`og:image`) vers le fichier logo `myflix_logo.png`.
* **Justification** : Permet la génération automatique d'une carte de prévisualisation (rich card) avec miniature lors du partage du lien sur WhatsApp.

### DEC-019 : Sécurisation de la bannière Hero
* **Date** : 2026-08-07
* **Décideur** : NOVA-SEC / NOVA-LEAD
* **Statut** : Validée
* **Description** : Utilisation systématique de la fonction de nettoyage d'URL (`sanitizeUrl`) sur l'adresse de miniature de la vidéo à la Une.
* **Justification** : Évite d'injecter des données non filtrées dans l'attribut CSS `backgroundImage`.

### DEC-020 : Migration de la persistance vers Supabase
* **Date** : 2026-08-08
* **Décideur** : NOVA-ARCH / NOVA-LEAD
* **Statut** : Validée
* **Description** : Transition d'une logique 100 % hors-ligne (localStorage) vers une base de données relationnelle centralisée avec Supabase (tables `videos` et `categories`), tout en gardant une compatibilité locale transparente (mode dégradé) si les clés ne sont pas configurées.
* **Justification** : Permet la centralisation et la sauvegarde permanente du catalogue de vidéos.

### DEC-021 : Règle de nommage défensive (Bases de données partagées)
* **Date** : 2026-08-08
* **Décideur** : NOVA-ARCH / NOVA-LEAD
* **Statut** : Validée
* **Description** : Engagement de préfixer ou d'isoler (via schémas Postgres) les futures tables partagées pour éviter les collisions de noms sur les projets Supabase partagés.
* **Justification** : Préserve l'intégrité des bases de données mutualisées.

### DEC-022 : Bouton de vidage de l'historique "Continuer la lecture"
* **Date** : 2026-08-08
* **Décideur** : NOVA-UX / NOVA-LEAD
* **Statut** : Validée
* **Description** : Ajout d'un bouton discret "Vider" à côté de la ligne d'historique locale, nettoyant la clé `myflix_history` en local storage après confirmation utilisateur.
* **Justification** : Donne le contrôle à l'utilisateur sur son historique de lecture.

### DEC-023 : Injection sécurisée des secrets d'environnement au Build (Vercel)
* **Date** : 2026-08-08
* **Décideur** : NOVA-ARCH / NOVA-DEVOPS
* **Statut** : Validée
* **Description** : Création d'un script d'assemblage (`build.js`) s'exécutant sur Vercel lors de la compilation pour remplacer des placeholders dans le fichier `index.html` avec les clés Supabase stockées dans l'environnement de production de Vercel.
* **Justification** : Permet le fonctionnement sécurisé d'une application statique sans versionner de clés sensibles dans Git.

### DEC-024 : Adaptation de l'import JSON pour le modèle relationnel SQL
* **Date** : 2026-08-08
* **Décideur** : NOVA-ARCH / NOVA-BE
* **Statut** : Validée
* **Description** : Réécriture asynchrone d'importation de catalogue JSON. La fonction nettoie la base de données, ré-insère les catégories pour obtenir leurs clés étrangères uniques (IDs), puis insère en masse les vidéos correspondantes.
* **Justification** : Maintient l'intégrité des contraintes de clés étrangères (FK) de PostgreSQL.

### DEC-025 : Alignement et stabilisation de la cible de production Vercel
* **Date** : 2026-08-08
* **Décideur** : NOVA-LEAD
* **Statut** : Validée
* **Description** : Choix de stabiliser le projet sur la cible de déploiement active `myflix-pink` du groupe `novaskilltechs-projects`.
* **Justification** : Consolidation du cycle de livraison continue.

### DEC-026 : Intégration d'une Miniature Open Graph dédiée
* **Date** : 2026-08-10
* **Décideur** : NOVA-UX / NOVA-LEAD
* **Statut** : Validée
* **Description** : Création et intégration de l'image `og_card.jpg` pour les métadonnées de partage social Open Graph et Twitter Cards.
* **Justification** : Remplace le logo générique par un visuel premium décrivant la fonction familiale et anti-publicitaire de MyFlix.


