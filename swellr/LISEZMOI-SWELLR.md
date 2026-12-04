# Swellr — l'appli web

Surfer. Progresser. Protéger.

> Tout le détail (écrans, calculs, données, Firebase, sources, modification, mise en ligne, dépannage) : **`EXPLICATIONS-SWELLR.md`**.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `../index.html` (racine du dépôt) | Le site : accueil, connexion, téléchargement, contact, mentions légales. Les boutons « Se connecter » et « Ouvrir l'appli web » mènent à `swellr/app.html`. |
| `app.html` + `app.css` + `app.js` | L'application : carte, fiche des spots, questionnaire, profil, réglages, actus. |
| `swellr-db.js` | Les données des utilisateurs (compte, points, photos, discussion, questionnaires). Firebase si possible, sinon le navigateur. |
| `firebase-config.js` | La configuration Firebase. **Aucune clé dans Git** : le fichier versionné vaut `null` (mode local) ; sur swellr.me, le serveur (`Caddyfile` à la racine) le fabrique à partir des variables Railway `FIREBASE_*`. |
| `firestore.rules` | Les règles de sécurité, déjà publiées dans Firebase (copie de sauvegarde). |
| `logo.png`, `photo.jpg` | Les images. |

L'appli utilise les moteurs de **Météo Surf** déjà présents dans `../meteo-surf/` (spots, météo, mer, marées, méduses, difficulté, surveillance, parkings). Elle ne les modifie pas : une amélioration de Météo Surf profite directement à Swellr.

## Lancer l'appli

- **Double-clic sur `LANCER-SWELLR.bat`** (dans `atlas-surf-france`) : lance un petit serveur et ouvre `http://localhost:8000/swellr/app.html`. Il faut Python ou Node.js installé. C'est nécessaire pour la connexion Google.
- Un double-clic sur `app.html` marche aussi, mais en **mode local** : les comptes restent dans le navigateur, sans Google (Firebase refuse les pages ouvertes comme fichier).
- Ne pas l'ouvrir dans l'aperçu de fichiers : il bloque JavaScript.

## Firebase (déjà configuré)

- Projet : **Swellr** (`swellr-49900`), compte raphael.ribeaucoup@gmail.com, formule gratuite Spark, Google Analytics désactivé.
- Base **Cloud Firestore** à Paris (`europe-west9`), règles de sécurité publiées.
- Connexion **Google** activée (Authentication).
- **Clés** : dans Railway > service du site > *Variables*, renseigner `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_MESSAGING_SENDER_ID`, `FIREBASE_APP_ID` (valeurs de la console Firebase > Paramètres du projet > Vos applications). Sans ces variables, le site marche en mode local.
- **Mise en ligne** (Railway ou autre) : ajouter le domaine du site dans Firebase > Authentication > Paramètres > *Domaines autorisés*, sinon la connexion Google sera refusée. `localhost` est autorisé d'office.

### Où sont les données

| Chemin Firestore | Contenu | Qui peut lire |
|---|---|---|
| `users/{uid}` | profil : prénom, points, niveau, réglages | l'utilisateur seul |
| `users/{uid}/sessions` | historique des questionnaires envoyés (spot, date, points, sans les réponses) | l'utilisateur seul |
| `users/{uid}/photos` | ses photos (pour son profil) | l'utilisateur seul |
| `spots/{spot}` | note moyenne (somme et nombre de notes) | tout le monde |
| `spots/{spot}/photos` | photos de la communauté, avec date | tout le monde |
| `spots/{spot}/messages` | discussion publique du spot | tout le monde |
| `reports` | questionnaires pour Surfrider, **sans identifiant d'utilisateur** | personne depuis l'appli ; Surfrider les consulte dans la console Firebase (Firestore > Données > reports) |

Les photos sont réduites (1000 px, JPEG) et rangées directement dans Firestore : pas besoin de Firebase Storage, qui demande la formule payante.

## Ce que fait l'appli

- **Carte** au lancement : recherche en haut (spots ou n'importe quel lieu), météo du lieu en haut à gauche, **nuages en direct** (satellite) affichés d'office, bouton ▶ en haut à droite : prévisions 48 h animées sur la carte (nuages, pluie, orages, vent, vagues), reprises de Météo Surf. Bouton couches : plan / satellite, nuages et pluie en direct.
- Seuls les spots **proches, adaptés au niveau et avec de bonnes conditions** sont mis en avant (orange = le meilleur, bleu = adapté). En zoomant, tous les autres spots apparaissent en petit.
- **Fiche d'un spot** : itinéraire Google Maps / Waze en premier, puis photo (dernière photo publiée, sinon vue satellite), nom, note, conseillé ou non (et pourquoi), maintenant (météo, vagues, vent, eau + combinaison, marée, note /10), alertes, 7 jours, heure par heure, marées, méduses (modèle + observations iNaturalist), difficulté, surveillance MNS, itinéraire Google Maps / Waze, parkings, Wikipédia, liens externes, lien vers Météo Surf.
- **Questionnaire** : accessible quand on veut depuis la fiche d'un spot, 3 questions tirées au hasard parmi 10. +20 points. Une photo publiée : +10 points.
- **Niveaux** : Débutant (0 pt), Intermédiaire (600), Confirmé (1 600), Expert (3 000).
- **Profil** façon Instagram : niveau, progression, photos, questionnaires. **Réglages** : profil, localisation, don à Surfrider, infos RGPD, export des données, déconnexion, suppression du profil.
- **Actus** : la plage conseillée aujourd'hui selon le niveau, puis les actualités de Surfrider.
- Lien direct vers un spot : `app.html#Hossegor`.

## Modifier

- Les questions : tableau `QUESTIONS` dans `app.js`.
- Les seuils de niveau : tableau `LEVELS` dans `app.js`.
- Les couleurs : variables en haut de `app.css` (bleu `#0273be`, orange `#f07143`, bleu clair `#9dceee`).
