# Swellr — Dossier de description

4 décembre 2026 · Équipe « Ca marchait en local »

## 1. Présentation

Swellr est une application web gratuite pour les surfeurs, conçue pour Surfrider Foundation : trouver le bon spot, lire les conditions et contribuer à la protection de l'océan. Elle s'utilise directement sur [swellr.me](https://swellr.me), sans installation ni serveur à lancer.

- **Équipe** : « Ca marchait en local », Nuit de l'Info 2026.
- **Sujet** : Surfrider Foundation (Surfer · Progresser · Protéger), avec le défi qualité Toyota.
- **Dépôt** : [github.com/RomanMrls/Nuit-Info-2026-Surfrider](https://github.com/RomanMrls/Nuit-Info-2026-Surfrider).

Le projet compte trois parties :

| Partie | Adresse | Rôle |
| --- | --- | --- |
| Site vitrine | [swellr.me](https://swellr.me) | Accueil, association, téléchargement, contact, mentions légales |
| Appli Swellr | [swellr.me/swellr/app.html](https://swellr.me/swellr/app.html) | Carte, fiches des spots, Actus, Profil, Réglages |
| Outil Météo Surf | [swellr.me/meteo-surf/source/index-source.html](https://swellr.me/meteo-surf/source/index-source.html) | Outil expert : prévisions détaillées, filtres, export, moteurs de calcul réutilisés par l'appli |

## 2. Technologies et dépendances

L'appli est écrite en HTML, CSS et JavaScript sans framework ni étape de compilation : chaque page s'ouvre telle quelle dans le navigateur. Une seule bibliothèque est embarquée (Leaflet) ; tout le reste vient de services gratuits sans clé d'API, sauf Firebase.

### Bibliothèques chargées par le navigateur

| Dépendance | Version | Sert à | Où |
| --- | --- | --- | --- |
| [Leaflet](https://leafletjs.com) | 1.9.4 (copie locale dans `meteo-surf/source/vendor/`) | Carte interactive, pins, couches | Carte, fiche, Météo Surf |
| [Firebase](https://firebase.google.com) Auth + Firestore | 10.12.2 (chargé depuis gstatic.com) | Connexion Google, comptes, photos, discussion, questionnaires | Toute l'appli |
| Police [Nunito](https://fonts.google.com/specimen/Nunito) | Google Fonts | Typographie | Site et appli |

### Services de données (API gratuites, sans clé)

| Service | Données | Utilisé pour |
| --- | --- | --- |
| [Open-Meteo](https://open-meteo.com) Forecast | Météo heure par heure, vent, rafales, UV, orages | Tuiles « Maintenant », prévisions 48 h, note /10 |
| Open-Meteo Marine | Vagues, houle, période, température de l'eau, courant | Vagues, combinaison conseillée, marée |
| Open-Meteo Geocoding et [Nominatim](https://nominatim.openstreetmap.org) | Recherche de lieux | Barre de recherche |
| [Overpass / OpenStreetMap](https://overpass-api.de) | Spots, plages, parkings, postes de secours | Spots autour, parkings, surveillance MNS |
| [iNaturalist](https://www.inaturalist.org) | Observations réelles de méduses (30 km) | Risque méduses |
| [Wikipédia](https://fr.wikipedia.org) | Fiches et liste des spots de surf en France | Base de spots, liens de la fiche |
| [Esri World Imagery / Street Map](https://www.esri.com) | Fonds de carte plan et satellite | Carte, vue satellite du spot |
| [EUMETSAT](https://view.eumetsat.int) | Nuages satellite en direct | Couche « nuages » |
| [RainViewer](https://www.rainviewer.com) | Radar de pluie | Couche « pluie » |
| Google Maps, Waze | Itinéraires (liens) | Bouton « S'y rendre » |
| [Surfrider](https://www.surfrider.fr/actualites/) | Articles (liste intégrée à l'appli) | Page Actus |

### Outils de développement et de qualité

| Outil | Version | Rôle |
| --- | --- | --- |
| [Vitest](https://vitest.dev) | 5.1.2 | Tests JavaScript |
| @vitest/coverage-v8 | 5.1.2 | Mesure de couverture |
| jsdom | 31.0.1 | Navigateur simulé pour tester l'appli entière |
| pytest + pytest-cov | 9.2.0 / 7.1.0 | Tests Python de l'assembleur de Météo Surf |
| GitHub Actions | — | Workflow « Poka-yoke » sur chaque PR, usine qualité Toyota sur `main` |
| [SonarCloud](https://sonarcloud.io) | — | Quality Gate (fiabilité, sécurité, couverture, duplication) |
| [Railway](https://railway.com) + Caddy | — | Hébergement de swellr.me, injection de la configuration Firebase |

Les dépendances npm sont figées par `package-lock.json` et installées avec `npm ci --ignore-scripts` ; les dépendances Python de la CI sont figées avec leur empreinte (hash).

## 3. Site d'accueil (swellr.me)

Le site est une seule page HTML (`index.html`) découpée en vues ; il présente l'appli avec de vraies captures d'écran et mène vers elle.

| Page | Contenu | Techniques utilisées |
| --- | --- | --- |
| Accueil | Accroche, boutons « Ouvrir l'appli web », « Télécharger pour PC », iPhone, Android ; visite guidée (trouver son spot, lire les conditions, être prévenu, protéger l'océan) ; communauté | Captures réelles en WebP (552 × 1152 px, environ 50 Ko chacune), chargement différé des images |
| L'association | Présentation de Surfrider Foundation et lien de don | Lien vers donate.surfrider.eu |
| Télécharger | Installation sur ordinateur, iPhone, Android ; QR code à scanner | Application web installable (PWA) : `manifest.webmanifest`, icônes 192 et 512 px, `js/install.js` |
| Contact | Moyens de joindre l'équipe | — |
| Mentions légales | Éditeur, hébergeur, conditions d'utilisation | — |

**Installation « comme une appli »** : sur Chrome et Edge, le bouton déclenche l'invite d'installation du navigateur (`beforeinstallprompt`) ; sur iPhone, le site affiche la marche à suivre (Partager → Sur l'écran d'accueil). L'appli s'ouvre alors dans sa propre fenêtre, sans passer par un store.

## 4. Connexion et consentement

Personne n'entre dans l'appli sans avoir accepté la politique de confidentialité : les boutons de connexion restent grisés tant que la case RGPD n'est pas cochée.

1. **Case RGPD obligatoire** : « J'ai lu et j'accepte la politique de confidentialité (RGPD) et les conditions d'utilisation ». Le lien ouvre la politique complète dans l'appli.
2. **Connexion Google** (Firebase Authentication) sur swellr.me : un seul bouton pour se connecter ou créer son compte, aucun mot de passe à retenir.
3. **Mode local** quand Firebase n'est pas configuré (copie ouverte en double-clic) : on saisit un prénom, et tout reste dans le navigateur.
4. **Choix du niveau en surf** à la première connexion (Débutant, Intermédiaire, Confirmé, Expert). Il sert uniquement à conseiller des plages adaptées et reste privé.
5. **Comptes existants** : un compte créé avant l'ajout du consentement doit l'accepter une fois avant d'entrer. La date d'acceptation est enregistrée dans le profil (`rgpdAt`).

**Lien direct** : `swellr.me/swellr/app.html#Hossegor` ouvre directement la fiche du spot après connexion.

## 5. Page Carte

La carte est l'écran d'arrivée : elle met en avant les spots proches, adaptés au niveau et avec de bonnes conditions aujourd'hui.

| Élément | Ce qu'il fait | Données / technique |
| --- | --- | --- |
| Pastille météo (en haut à gauche) | Température et ciel du lieu affiché | Open-Meteo |
| Barre de recherche | Un spot par son nom ou n'importe quel lieu (« Ericeira », « Bali ») | Base de spots + Open-Meteo Geocoding / Nominatim |
| Pins des spots | Hauteur des vagues sur chaque pin ; orange = le meilleur pour toi, bleu = adapté ; les autres apparaissent en zoomant | Leaflet, moteurs de Météo Surf |
| « Conseillés pour toi » | Les 3 meilleurs spots avec vagues et distance ; panneau refermable (choix mémorisé) | Position, niveau, conditions du jour |
| Bouton localisation | Recentre sur ta position (si tu l'as autorisée) | API de géolocalisation du navigateur |
| Bouton couches | Plan ou satellite, nuages en direct, pluie en direct | Esri, EUMETSAT, RainViewer |
| Bouton ▶ Prévisions 48 h | Animation heure par heure sur la carte : nuages gris doux, pluie bleue, orages jaunes, vent, vagues | Open-Meteo, couches dessinées par l'appli |

Sur grand écran, la fiche d'un spot s'ouvre en panneau à gauche de la carte ; sur téléphone, elle monte depuis le bas.

## 6. Fiche d'un spot

Un clic sur un spot ouvre sa fiche : tout ce qu'il faut pour décider d'y aller, puis pour y contribuer.

| Bloc | Contenu | Données / technique |
| --- | --- | --- |
| En-tête | Nom, région, note moyenne de la communauté (étoiles), étiquettes « Le meilleur pour toi », difficulté, distance | Firestore (`spots/{spot}`), position |
| S'y rendre | Boutons Google Maps et Waze avec la distance | Liens officiels, l'appli s'ouvre sur téléphone |
| Image | Dernière photo publiée, sinon vue satellite du spot | Esri World Imagery |
| Maintenant | 6 tuiles : météo, vagues (hauteur + période), vent (+ rafales), eau (+ combinaison conseillée), marée (montante / descendante), note surf /10. Une tuile touchée déplie le détail de la journée | Open-Meteo Forecast et Marine, moteurs Météo Surf |
| Heure par heure | Bandeau des heures avec vagues, période et direction ; meilleur créneau du jour | Open-Meteo |
| Questionnaire | « 30 secondes pour l'océan » : 3 questions, +20 points (section 7) | Firestore `reports` |
| Photos | Bouton Publier ; photo réduite à 1000 px en JPEG avant envoi, +10 points ; partage vers Instagram | Canvas du navigateur, Firestore, API de partage Web |
| Discussion | Messages publics de 300 caractères au plus ; un clic sur un nom ouvre son profil public | Firestore `spots/{spot}/messages` |
| Sécurité et infos | Risque méduses, difficulté justifiée, surveillance MNS, parkings proches, Wikipédia, liens externes, lien vers Météo Surf | iNaturalist, Overpass, Wikipédia |

## 7. Questionnaire pour Surfrider

Chaque surfeur peut donner en 30 secondes l'état d'un spot ; Surfrider reçoit les réponses de façon anonyme et le surfeur gagne 20 points.

- **3 questions tirées au hasard** parmi 10 (tirage par `crypto.getRandomValues`) : pollution visible, déchets sur la plage, monde à l'eau, difficulté ressentie, justesse des prévisions, gêne après la session, note du spot, clarté de l'eau, méduses, danger à signaler.
- **Formats** : choix unique, choix multiple (avec réponse « aucun » exclusive), échelle de 1 à 5, étoiles.
- **Anonymat** : la réponse envoyée dans `reports` contient le spot, la date et les réponses, **jamais le nom ni l'identifiant**. Les règles Firestore refusent tout envoi qui en contiendrait un, et personne ne peut lire `reports` depuis l'appli : Surfrider les consulte dans la console Firebase.
- **Note du spot** : la question « Ta note pour ce spot » met à jour la moyenne affichée dans la fiche.
- **Historique personnel** : le profil garde le spot, la date et les points gagnés, sans les réponses.

## 8. Page Actus

Actus répond à « où surfer aujourd'hui ? » puis relaie l'actualité de Surfrider.

- **Météo du moment** en haut, avec une ambiance animée : reflets de lumière par beau temps, voile gris par temps couvert, gouttes bleues s'il pleut, éclairs jaunes en cas d'orage. Les animations sont coupées si le système demande moins de mouvement (`prefers-reduced-motion`).
- **« Conseillé pour toi aujourd'hui »** : le meilleur spot selon ta position et ton niveau, sa vue satellite, vagues, période, vent, meilleur créneau et note /10, plus deux alternatives. Le bouton « Voir » ouvre sa fiche.
- **Actualités Surfrider** : grandes cartes avec image 16/9, catégorie en étiquette bleu clair, titre et date ; lien « Tout voir » vers surfrider.fr. Sur ordinateur, les cartes passent sur deux colonnes.
- **Soutenir Surfrider** : carte de don vers donate.surfrider.eu.

La page défile normalement sur téléphone et sur ordinateur ; les effets météo restent fixes derrière le contenu.

## 9. Page Profil, rangs et objectifs

Le profil montre ce que l'on apporte à la communauté : un rang de contributeur public, gagné avec des points. Le niveau en surf, lui, reste privé.

**En-tête** : avatar (bordure aux couleurs du rang), points, photos, questionnaires, bouton « Modifier le profil », menu vers les Réglages. **Onglets** : Mes photos, Questionnaires, Objectifs.

### Points et rangs

Un questionnaire rapporte 20 points, une photo 10 points, et chaque objectif atteint ajoute un bonus. La bannière de rang devient plus marquée à chaque palier, et le rang s'affiche aussi à côté du nom dans les discussions.

| Rang | À partir de |
| --- | --- |
| Goutte | 0 point |
| Vaguelette | 60 points |
| Rouleau | 200 points |
| Déferlante | 500 points |
| Tempête | 1 200 points |
| Légende de l'océan | 3 000 points |

### Objectifs

Chaque objectif affiche sa progression (par exemple « 4 / 10 ») et donne son bonus une seule fois.

| Objectif | Condition | Bonus |
| --- | --- | --- |
| Premier avis | Envoyer un premier questionnaire | +10 |
| Sentinelle de la côte | Donner son avis sur 10 spots différents | +100 |
| Premier cliché | Publier une photo | +10 |
| Reporter des vagues | Publier 5 photos | +50 |
| Voix du line-up | Écrire 10 messages | +40 |
| Explorateur | Consulter 20 fiches de spots différentes | +30 |
| Gardien de l'océan | Envoyer 30 questionnaires | +300 |

### Profils publics

Un clic sur un nom dans une discussion, ou sur « Voir le profil de … » sous une photo, ouvre le profil public de ce surfeur : prénom, rang, points, nombre de photos, questionnaires et messages, objectifs atteints et ses dernières photos. Il ne montre jamais le niveau en surf ni la position. Il est stocké à part (`profiles/{uid}`) et mis à jour à chaque contribution.

## 10. Réglages

Les Réglages donnent à chacun la main sur son compte et ses données, sans avoir à écrire à l'équipe.

| Réglage | Effet |
| --- | --- |
| Modifier le profil | Prénom et niveau en surf |
| Localisation | Activer ou couper l'usage de la position ; coupée, l'appli n'y accède plus |
| Faire un don | Ouvre donate.surfrider.eu |
| Mes données (RGPD) | Affiche la politique de confidentialité complète |
| Exporter mes données | Télécharge un fichier JSON : profil, profil public, historique, liste des photos (droit à la portabilité) |
| Se déconnecter | Ferme la session |
| Supprimer mon compte | Efface tout, après confirmation (détail ci-dessous) |

**Ce que la suppression efface**, dans cet ordre :

1. Chaque photo publiée sur les spots (`spots/…/photos`).
2. Chaque message publié dans les discussions (`spots/…/messages`).
3. Le profil public et sa copie des photos (`profiles/{uid}`).
4. L'historique, les photos et l'index des messages du compte, puis le profil privé (`users/{uid}`).
5. Le compte de connexion Firebase lui-même.

Seules restent les notes données aux spots, qui ne contiennent ni nom ni identifiant, et les questionnaires déjà anonymes. Un test automatique vérifie qu'après suppression, plus aucune trace de l'identifiant ne reste.

## 11. Outil Météo Surf

Météo Surf est l'outil expert du projet et le moteur de l'appli : Swellr réutilise ses fichiers de calcul sans les modifier, donc toute amélioration profite aux deux.

| Fichier | Rôle |
| --- | --- |
| `spots.js`, `spots-infos.js` | Base des spots et fiches complétées à la main (niveau, fond, meilleure marée, orientation) |
| `surf-core.js` | Météo, mer, marées, soleil et lune, note /10, alertes, parkings |
| `surf-rules.js` | Risque méduses (score /100), difficulté du spot, surveillance MNS, liens externes |
| `source/index-source.html` + `assembler.py` | Page de l'outil ; l'assembleur Python en fait une page unique qui fonctionne hors ligne |

**Fonctions de l'outil** : recherche de spots partout dans le monde, filtres avec compteurs (difficulté, MNS, méduses), météo heure par heure sur 7 jours, prévisions animées 48 h, satellite, radar et foudre observés, fiche complète du spot, export CSV. Aucune clé d'API, aucun compte, aucune donnée personnelle collectée.

## 12. Protection des données (RGPD) et sécurité

Swellr collecte le minimum, dit pourquoi, héberge en France et laisse chacun exporter ou effacer ses données en un clic.

### Données traitées

| Donnée | Pourquoi | Base légale | Qui la voit |
| --- | --- | --- | --- |
| Compte (prénom ou nom Google, identifiant) | Se connecter, afficher ses contributions | Exécution du service | L'utilisateur ; le prénom est public sur ses contributions |
| Position | Trouver les spots proches ; lue à l'ouverture, jamais suivie ni enregistrée sur le serveur | Consentement, retirable dans Réglages | Personne d'autre |
| Niveau en surf | Conseiller des plages adaptées | Exécution du service | L'utilisateur seul |
| Photos, messages, profil public | Partager avec la communauté | Exécution du service (publication volontaire) | Tout le monde |
| Questionnaires | État des plages pour Surfrider | Intérêt légitime de l'association ; anonymes | Surfrider, dans la console Firebase |

### Mesures RGPD

- **Consentement explicite** avant toute utilisation (case à cocher), redemandé aux comptes créés avant, date enregistrée.
- **Politique de confidentialité complète** dans l'appli : responsable et contact, données et finalités, bases légales, destinataires, durée de conservation, droits, recours à la CNIL.
- **Minimisation** : questionnaires sans identifiant, niveau privé, position jamais stockée côté serveur, profil public limité au prénom, au rang et aux compteurs.
- **Droits exercés dans l'appli** : accès et portabilité (export JSON), rectification (modifier le profil), effacement complet (supprimer mon compte), retrait du consentement à la position.
- **Hébergement en France** : Cloud Firestore à Paris (`europe-west9`).
- **Aucune publicité, aucune revente, aucun traceur** ; le navigateur ne garde que des préférences (stockage local).
- **Durée de conservation** : tant que le compte existe ; la suppression efface tout immédiatement.

### Sécurité

- **Règles Firestore** (`swellr/firestore.rules`) : le profil privé n'est lisible et modifiable que par son propriétaire ; on ne publie une photo ou un message qu'à son propre nom et on ne supprime que les siens ; photo limitée à 900 Ko, message à 300 caractères ; la note d'un spot n'accepte que la somme et le nombre de notes ; les questionnaires refusent tout identifiant et ne sont lisibles par personne depuis l'appli.
- **Aucune clé dans Git** : la configuration Firebase est fabriquée au démarrage par le serveur Caddy à partir des variables `FIREBASE_*` de Railway.
- **En-têtes de sécurité** servis par Caddy : Content-Security-Policy, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-XSS-Protection`, en-tête `Server` retiré.
- **Protection contre l'injection** : tout texte venant d'un utilisateur (noms, messages, légendes) est échappé avant affichage ; les liens externes s'ouvrent avec `rel="noopener"`.
- **Chaîne d'outils vérifiée** : dépendances figées, `npm ci --ignore-scripts`, empreintes des paquets Python, analyse de sécurité SonarCloud (note A).

## 13. Qualité, tests et mise en ligne

Aucun changement n'arrive sur swellr.me sans passer par les tests, le Quality Gate SonarCloud et une relecture : c'est le principe du détrompeur (poka-yoke) du défi Toyota.

### Tests

| Suite | Contenu |
| --- | --- |
| `swellr-app.test.mjs` | Parcours complet de l'appli dans un navigateur simulé (jsdom) : connexion et RGPD, carte, recherche, fiche, discussion, photo, questionnaire, objectifs, profils publics, Actus, réglages, export, suppression sans trace |
| `swellr-db.test.mjs` | Les deux moteurs de données (local et Firebase simulé) : comptes, photos, messages, profils publics, suppression complète |
| `surf-core`, `surf-rules-*` | Calculs météo, marées, note /10, difficulté, méduses |
| `install.test.mjs` | Installation de l'appli depuis le site |
| `test_assembler.py` (pytest) | Assemblage de la page autonome Météo Surf |

69 tests JavaScript et 3 tests Python passent. Le réseau, la carte et les images sont simulés, donc les tests ne dépendent d'aucun service extérieur.

### Chaîne qualité

1. Chaque modification part d'une branche et d'une pull request : `main` est protégée.
2. Le workflow « Poka-yoke » lance les tests avec couverture puis l'analyse SonarCloud.
3. Le Quality Gate exige : fiabilité, sécurité et maintenabilité notées A, au moins 80 % de couverture du nouveau code, au plus 3 % de duplication, 100 % des points sensibles revus.
4. Une approbation d'un autre membre de l'équipe est obligatoire avant la fusion.
5. Sur `main`, l'usine qualité du défi Toyota est appelée telle quelle, sans modification ni exclusion SonarCloud.
6. Railway redéploie swellr.me automatiquement après chaque fusion.

La dernière pull request (#7) atteint 100 % de couverture du nouveau code, avec toutes les notes à A et 0 % de duplication.

### Hébergement

swellr.me est hébergé sur Railway (fournisseur « staticfile » de Railpack) derrière un serveur Caddy configuré par le `Caddyfile` du dépôt. Il n'y a ni serveur applicatif ni base à maintenir en dehors de Firebase.
