# Swellr — tout ce qu'il faut savoir

*Surfer. Progresser. Protéger.*

Ce document explique Swellr en entier : à quoi sert l'appli, comment la lancer, chaque écran, chaque calcul, où vont les données, comment Firebase est configuré, d'où viennent les informations, et comment modifier ou mettre en ligne. Il est écrit pour quelqu'un qui reprend le projet sans avoir suivi sa création.

---

## Sommaire

1. [En une minute](#1-en-une-minute)
2. [Lancer Swellr](#2-lancer-swellr)
3. [Organisation des fichiers](#3-organisation-des-fichiers)
4. [Le site (index.html)](#4-le-site-indexhtml)
5. [L'appli, écran par écran](#5-lappli-écran-par-écran)
6. [Les calculs et les règles](#6-les-calculs-et-les-règles)
7. [Les données des utilisateurs](#7-les-données-des-utilisateurs)
8. [Firebase : ce qui a été configuré](#8-firebase--ce-qui-a-été-configuré)
9. [Les règles de sécurité expliquées](#9-les-règles-de-sécurité-expliquées)
10. [Vie privée et RGPD](#10-vie-privée-et-rgpd)
11. [D'où viennent les informations](#11-doù-viennent-les-informations)
12. [Charte graphique](#12-charte-graphique)
13. [Modifier l'appli](#13-modifier-lappli)
14. [Mettre en ligne](#14-mettre-en-ligne)
15. [Problèmes fréquents](#15-problèmes-fréquents)
16. [Limites connues et idées pour la suite](#16-limites-connues-et-idées-pour-la-suite)

---

## 1. En une minute

Swellr est une appli web de surf pour Surfrider Foundation Europe :

- **Surfer** : une carte des spots de surf avec la météo, les vagues, le vent, la marée et la température de l'eau, et une recommandation des plages qui conviennent au niveau de chacun aujourd'hui.
- **Progresser** : un niveau (Débutant, Intermédiaire, Confirmé, Expert) qui monte avec des points gagnés en participant.
- **Protéger** : un questionnaire de 30 secondes par spot (pollution, déchets, méduses, gêne après la baignade…) dont les réponses partent **anonymement** à Surfrider.

Elle fonctionne dans un navigateur (ordinateur ou téléphone), sans rien installer. Les comptes passent par Google et sont stockés dans **Firebase** (base de données de Google). La météo et toutes les informations sur les spots viennent du moteur **Météo Surf**, déjà présent dans le projet.

---

## 2. Lancer Swellr

### La bonne méthode : `LANCER-SWELLR.bat`

Dans le dossier `atlas-surf-france`, double-cliquer sur **`LANCER-SWELLR.bat`**. Il :

1. démarre un petit serveur web sur l'ordinateur (avec Python, ou avec Node.js si Python n'est pas installé) ;
2. ouvre `http://localhost:8000/swellr/app.html` dans le navigateur.

Une fenêtre noire « Serveur Swellr » reste ouverte : c'est le serveur. **La fermer arrête l'appli.**

Pourquoi un serveur ? La connexion Google (Firebase) refuse les pages ouvertes comme un simple fichier. Avec le serveur, l'adresse commence par `http://localhost`, que Firebase accepte.

Pages utiles une fois le serveur lancé :

| Adresse | Contenu |
|---|---|
| `http://localhost:8000/swellr/` | le site (accueil, téléchargement, contact, mentions légales) |
| `http://localhost:8000/swellr/app.html` | l'appli |
| `http://localhost:8000/swellr/app.html#Hossegor` | l'appli, directement sur un spot (n'importe quel nom de spot) |
| `http://localhost:8000/swellr/index.html#mentions` | le site, directement sur les mentions légales (aussi `#telecharger`, `#contact`, `#connexion`) |
| `http://localhost:8000/OUVRIR-METEO-SURF.html` | l'outil complet Météo Surf |

### Les autres façons de l'ouvrir

- **Double-clic sur `app.html`** : ça marche, mais en **mode local** (voir §7) : pas de connexion Google, le compte reste dans ce navigateur. Utile pour une démo sans internet… sauf que la météo, elle, a besoin d'internet.
- **L'aperçu de fichiers** (dans Claude, l'Explorateur Windows, etc.) **ne marche pas** : il bloque le JavaScript, donc les boutons et la carte ne font rien.

### Ce qu'il faut sur l'ordinateur

- Un navigateur récent : Chrome, Edge ou Firefox.
- Internet (carte, météo, Firebase).
- Python 3 ou Node.js pour `LANCER-SWELLR.bat`.

---

## 3. Organisation des fichiers

```
atlas-surf-france/
├── LANCER-SWELLR.bat          ← lance le serveur et ouvre l'appli
├── OUVRIR-METEO-SURF.html     ← l'outil Météo Surf complet (inchangé)
├── meteo-surf/                ← le moteur météo/spots (inchangé, utilisé par Swellr)
│   ├── spots.js               ← les 137 spots
│   ├── spots-infos.js         ← fiches de spots complétées à la main
│   ├── surf-core.js           ← météo, mer, marées, soleil, lune, note /10, parkings, recherche
│   ├── surf-rules.js          ← méduses, difficulté, surveillance (MNS), Wikipédia, liens
│   └── source/leaflet/        ← la bibliothèque de carte Leaflet
└── swellr/                    ← SWELLR
    ├── index.html             ← le site vitrine
    ├── app.html               ← la page de l'appli
    ├── app.css                ← le style de l'appli
    ├── app.js                 ← tout le fonctionnement de l'appli
    ├── swellr-db.js           ← les données des utilisateurs (Firebase ou navigateur)
    ├── firebase-config.js     ← l'identité du projet Firebase
    ├── firestore.rules        ← copie des règles de sécurité Firebase
    ├── logo.png, photo.jpg    ← images
    ├── LISEZMOI-SWELLR.md     ← résumé court
    └── EXPLICATIONS-SWELLR.md ← ce document
```

**Important** : Swellr lit les fichiers de `meteo-surf/` sans les modifier. Il faut donc garder les deux dossiers côte à côte. Une amélioration faite dans Météo Surf (nouveaux spots, meilleur calcul) profite directement à Swellr.

Ordre de chargement dans `app.html` : Leaflet → spots → fiches → moteur météo → règles → config Firebase → données → appli. Les liens portent un numéro de version (`app.js?v=...`) pour que le navigateur recharge bien la dernière version après une modification.

---

## 4. Le site (`index.html`)

Une seule page, autonome (images incluses), qui fonctionne **même sans JavaScript** : la navigation entre les écrans utilise des boutons radio cachés en CSS. C'est ce qui permet de l'afficher dans un aperçu de fichiers.

Écrans :

- **Accueil** : présentation, téléphone qui montre la carte, fiche de spot exemple, signalements de la communauté, partie « Soutenez l'association » (bouton « Faire un don » vers `donate.surfrider.eu`, « Devenir bénévole » vers `surfrider.eu`), bandeau de téléchargement.
- **Connexion** : renvoie vers l'appli.
- **Télécharger** : boutons App Store / Google Play (liens vers les stores en général, à remplacer quand l'appli y sera), QR code (illustration, à remplacer), 3 étapes, rappel du don.
- **Contact** : adresse raphael.ribeaucoup@gmail.com.
- **Mentions légales** : éditeur (Raphaël Ribeaucoup), hébergeur (Railway Corporation), association soutenue, données personnelles, propriété intellectuelle. **À compléter** : la durée de conservation des données et l'autorisation d'utiliser le logo Surfrider (surlignées en orange).

Les boutons « Se connecter », « Continuer avec Google » et « Ouvrir l'appli web » mènent à `app.html`.

---

## 5. L'appli, écran par écran

### 5.1 Connexion

- Titre « Swellr », un seul bouton **Continuer avec Google**. Il sert à la fois à s'inscrire et à se connecter : le compte est créé à la première connexion.
- Si la fenêtre Google est bloquée par le navigateur, l'appli passe automatiquement par une redirection vers Google.
- En **mode local**, le bouton est remplacé par un champ « prénom ou pseudo » + « Continuer » (voir §7).
- Lien « conditions d'utilisation » → mentions légales du site.

### 5.2 Choix du niveau (première connexion)

Quatre choix, qui fixent les points de départ :

| Niveau | Description affichée | Points de départ |
|---|---|---|
| Débutant | Je tiens debout dans la mousse | 0 |
| Intermédiaire | Je prends des vagues vertes | 600 |
| Confirmé | Je surfe des vagues creuses | 1 600 |
| Expert | Grosses vagues, récifs, aucune limite, Big Z prime | 3 000 |

Le navigateur demande ensuite la position (une fois). Refuser ne bloque rien.

### 5.3 Barre du bas

Trois onglets : **Actus**, **Carte** (ouvert au lancement), **Profil**. Les Réglages s'ouvrent depuis le Profil.

### 5.4 Carte

- **En haut au centre** : la recherche. Vide, elle propose les spots conseillés. En tapant, elle filtre les 137 spots par nom, zone ou pays ; « Entrée » ou « Chercher … sur la carte » trouve n'importe quel lieu du monde (ville, plage, région) et y déplace la carte.
- **En haut à gauche** : la météo du lieu où l'on est (pictogramme + température + zone). Un clic ouvre les prévisions.
- **En haut à droite, bouton lecture (▶)** : les **prévisions sur 48 h dessinées sur la carte**, animées heure par heure : nuages, pluie, orages, vent (avec flèches et vitesse), vagues. On allume/éteint chaque couche, on met en pause, on choisit une heure avec le curseur. La météo en haut à gauche suit l'heure affichée. Le panneau se recharge quand on déplace la carte.
- **Sous le bouton lecture** : « me localiser » et **couches** :
  - fond **Plan** ou **Satellite** ;
  - **Nuages en direct** (activé par défaut) : la vraie couverture nuageuse vue par le satellite Meteosat, mise à jour toutes les 15 min. Gris : nuages ; bleu : gros nuages hauts ; violet : sommets d'orage. Le ciel clair est transparent.
  - **Pluie en direct** : radar de pluie (dernière image).
  - Quand le panneau de prévisions est ouvert, les nuages en direct sont masqués pour ne pas mélanger passé et futur.
- **Les spots** :
  - **orange** (avec halo) : le meilleur pour toi aujourd'hui ;
  - **bleu** : adapté à ton niveau, parmi les plus proches ; le chiffre dans la pastille est la hauteur des vagues en mètres ;
  - **petits ronds blancs** : tous les autres spots, visibles seulement en zoomant (à partir du niveau de zoom 9).
- **En bas** : « Conseillés pour toi » avec les 2 ou 3 meilleurs spots du moment.

### 5.5 Fiche d'un spot

S'ouvre en cliquant un spot (en bas de l'écran sur téléphone, en panneau à gauche sur ordinateur). Dans l'ordre :

1. **Nom**, zone, **note** des surfeurs Swellr (étoiles), **badges** : « Le meilleur pour toi » / « Conseillé pour toi » / « Pas conseillé aujourd'hui », niveau du spot, distance.
2. **S'y rendre** (en premier) : boutons **Google Maps** et **Waze** qui ouvrent l'itinéraire. En dessous, « Parkings à côté » (à déplier) : jusqu'à 4 parkings avec tarif, places, temps à pied, et leur propre itinéraire.
3. **Photo** : la dernière photo publiée par la communauté, sinon une vue satellite de la plage.
4. **Maintenant** : 6 cases — météo, vagues (hauteur, période), vent (vitesse, de terre / de mer / de travers), eau (température, combinaison conseillée), marée (montante/descendante, heure de marée), **note /10**. En dessous, jusqu'à 3 alertes (pourquoi le spot n'est pas conseillé, orage, rafales, grosse houle, méduses, baïnes…).
5. **7 jours** : une case par jour (pictogramme, vagues max, vent max, trait de couleur = qualité du jour). Un clic sur un jour affiche son verdict, son meilleur créneau, ses pleines et basses mers, et « Heure par heure » (à déplier, de 6 h à 21 h : vagues, vent, marée, note).
6. **Questionnaire** : bouton orange, accessible **à tout moment** (voir §6.5).
7. **Photos** : « Publier » (appareil photo sur téléphone, fichier sur ordinateur) + les photos de la communauté avec auteur et date. Un clic agrandit ; sur ses propres photos, « Partager sur Instagram » ouvre le partage du téléphone (ou télécharge l'image sur ordinateur).
8. **Discussion** : messages publics des surfeurs sur ce spot (300 caractères max), le plus récent en haut.
9. **Plus d'infos sur le spot** (à déplier) : niveau et sécurité (difficulté et ses raisons, surveillance MNS), méduses (risque, score, observations récentes, lien pour en signaler), mer et soleil (houle, puissance, rafales, UV, lever/coucher), extrait Wikipédia, liens (Meduseo, iNaturalist, Surf-Report, WannSurf, Windy, OpenStreetMap, Météo Surf).

### 5.6 Actus

- **Conseillé pour toi aujourd'hui** : le meilleur spot (photo, vagues, période, vent, distance, meilleur créneau, note) avec un bouton « Voir », et deux alternatives.
- **Actualités Surfrider** : trois articles (liens vers surfrider.fr), « Tout voir ».
- **Soutenir Surfrider** : lien vers le don.

### 5.7 Profil

Inspiré d'Instagram, en plus simple :

- photo (celle du compte Google) ou initiales, **points**, nombre de **photos**, nombre de **questionnaires** ;
- **niveau** avec barre de progression et points restants avant le niveau suivant ;
- « Modifier le profil » (prénom, niveau) ;
- onglets **Mes photos** et **Mes questionnaires** (spot et date ; un clic rouvre le spot) ;
- bouton menu (trois traits) → Réglages.

### 5.8 Réglages

- Modifier le profil
- Localisation (interrupteur)
- **Faire un don à Surfrider**
- **Infos RGPD** (ce que Swellr garde et pourquoi)
- Exporter mes données (fichier `swellr-mes-donnees.json`)
- **Se déconnecter**
- **Supprimer mon profil** (avec confirmation ; définitif)

---

## 6. Les calculs et les règles

### 6.1 Conditions d'un spot

Calculées par `surf-core.js` (Météo Surf) à partir d'Open-Meteo, mises en cache 30 min :

- **Note /10 d'une heure** : vagues (moins de 0,4 m : 0 ; 0,7 : 3 ; 1,2 : 6 ; jusqu'à 2,5 m : 8 ; au-delà, ça redescend), + période (12 s et plus : +2 ; 9 s : +1 ; moins de 7 s : −2), + vent (de terre et moins de 25 km/h : +2 ; de mer : jusqu'à −3 ; mer lisse sous 8 km/h : +1), + marée montante en milieu de cycle (+0,5). Plafonnée selon la taille des vagues (petites vagues jamais « excellentes »).
- **Libellés** : 0-2 plat/mauvais, 3-4 moyen, 5-6 correct, 7-8 bon, 9-10 excellent.
- **Verdict du jour** : « Déconseillé » si orage ou rafales ≥ 70 km/h, « Experts uniquement » si houle ≥ 3,5 m, sinon le libellé du meilleur créneau de 2 h de la journée.
- **Vent de terre / de mer** : comparaison de la direction du vent avec l'orientation de la plage (calculée sur le trait de côte OpenStreetMap quand c'est possible, sinon estimée par la houle).
- **Marée** : déduite du niveau de la mer modélisé ; pleines et basses mers à ±30 min près.
- **Combinaison** : selon la température de l'eau (24° et plus : lycra… sous 12° : 5/4 ou 6/5 + chaussons, gants, cagoule).

### 6.2 Niveau d'un spot et du jour

Par `surf-rules.js` (Météo Surf) :

- **Difficulté du spot** (Débutant → Expert, ou « Non classé ») : d'après les informations OpenStreetMap, Wikipédia et les fiches complétées à la main (`spots-infos.js`, prioritaires).
- **Niveau du jour** selon la houle : moins de 1 m tous niveaux, 1 à 1,8 m intermédiaire, 1,8 à 3 m confirmé, au-delà expert.

### 6.3 « Conseillé pour toi »

Un spot est **conseillé** si **toutes** ces conditions sont vraies :

1. le niveau du spot n'est pas au-dessus du tien (les spots « non classés » sont acceptés) ;
2. le niveau du jour (taille de la houle) n'est pas au-dessus du tien ;
3. le verdict du jour n'est pas « Déconseillé » ni « Experts uniquement » (sauf si tu es Expert) ;
4. la meilleure note du jour est d'au moins 4/10.

Un risque de méduses élevé ne bloque pas, mais s'affiche dans les raisons.

### 6.4 « Le meilleur pour toi » et les spots affichés

1. On prend ta position (GPS si autorisé, sinon la dernière connue, sinon Hossegor).
2. On classe tous les spots par distance et on garde les **8 plus proches** adaptés à ton niveau, dans un rayon de 250 km (s'il y en a moins de 4, les 8 plus proches tout court).
3. On charge leurs conditions (3 à la fois).
4. Chaque spot reçoit un score : **10** s'il est conseillé + **sa meilleure note du jour** − **1 point par 25 km**.
5. Les 3 meilleurs **conseillés** deviennent les recommandations ; le premier est « le meilleur pour toi » (orange).

### 6.5 Questionnaire « 30 secondes pour l'océan »

- Accessible à tout moment depuis la fiche d'un spot.
- À chaque ouverture, **3 questions tirées au hasard** parmi 10 :

| Question | Réponses |
|---|---|
| Pollution visible ? | Aucune, Plastique, Mousse, Odeur, Eau trouble, Méduses (plusieurs choix) |
| Des déchets sur la plage ? | Aucun, Quelques-uns, Beaucoup |
| Du monde à l'eau ? | Personne, Un peu, Beaucoup |
| Difficulté ressentie | 1 (très facile) à 5 (très dur) |
| Les vagues annoncées étaient justes ? | Oui, Plus petites, Plus grosses |
| Une gêne après ta session ? | Non, Oreilles, Ventre, Peau, Yeux (plusieurs choix) |
| Ta note pour ce spot | 1 à 5 étoiles (alimente la note du spot) |
| L'eau était… | Claire, Un peu trouble, Très trouble |
| Des méduses ? | Aucune, Quelques-unes, Beaucoup |
| Un danger à signaler ? | Rien, Courant fort, Baïne, Rochers, Planches dangereuses (plusieurs choix) |

- Il faut répondre à au moins une question. « Aucune », « Non » et « Rien » désélectionnent les autres choix.
- L'envoi crée un **rapport anonyme** pour Surfrider (spot, zone, pays, date, réponses — jamais le nom ni l'identifiant).

### 6.6 Points et niveaux

| Action | Points |
|---|---|
| Envoyer un questionnaire | +20 |
| Publier une photo | +10 |

Seuils : Intermédiaire à 600, Confirmé à 1 600, Expert à 3 000. Un message s'affiche quand on change de niveau, et les recommandations sont recalculées. Changer de niveau à la main (Modifier le profil) remet les points au début du niveau choisi.

### 6.7 Photos

Réduites dans le navigateur à 1 000 pixels maximum, en JPEG qualité 72 % (environ 100 à 200 Ko), puis enregistrées directement dans la base (pas de Firebase Storage, qui demande la formule payante).

---

## 7. Les données des utilisateurs

Tout passe par `swellr-db.js`, qui a deux « moteurs » avec exactement les mêmes fonctions :

| Mode | Quand | Où sont les données |
|---|---|---|
| **Firebase** | `firebase-config.js` est rempli **et** la page est servie en `http(s)` (avec `LANCER-SWELLR.bat` ou en ligne) | dans la base Firestore du projet `swellr-49900`, accessibles depuis n'importe quel appareil |
| **Local** | sinon (fichier ouvert en double-clic, pas de configuration, Firebase injoignable) | dans le navigateur (`localStorage`), uniquement sur cet ordinateur et ce navigateur |

En mode local, le compte est retrouvé par son prénom. Rien n'est partagé entre appareils.

### Organisation dans Firestore

| Chemin | Contenu | Qui peut lire / écrire |
|---|---|---|
| `users/{uid}` | profil : prénom, points, réglages (localisation), nombre de questionnaires, date de création | l'utilisateur seul |
| `users/{uid}/sessions/{id}` | historique des questionnaires envoyés : spot, date, points (**sans les réponses**) | l'utilisateur seul |
| `users/{uid}/photos/{id}` | copie de ses photos pour son profil | l'utilisateur seul |
| `spots/{spot}` | note du spot : somme et nombre de notes | lecture : tout le monde ; écriture : ajout d'une note seulement |
| `spots/{spot}/photos/{id}` | photos publiques : auteur (prénom), image, date | lecture : tout le monde ; création : à son nom ; suppression : par l'auteur |
| `spots/{spot}/messages/{id}` | discussion publique : auteur, texte, date | lecture : tout le monde ; création : à son nom ; suppression : par l'auteur |
| `reports/{id}` | questionnaires pour Surfrider, **anonymes** | personne depuis l'appli ; consultables dans la console Firebase |

`{uid}` est l'identifiant Google donné par Firebase. `{spot}` est l'identifiant du spot dont les caractères spéciaux sont remplacés par `_` (exemple : `osm:node/123` devient `osm_node_123`).

### Consulter les questionnaires (pour Surfrider)

console.firebase.google.com → projet **Swellr** → **Firestore Database** → **Données** → collection **reports**. Chaque document contient : `spotId`, `spotName`, `zone`, `country`, `date`, `answers` (les réponses), `app`, `createdAt`. Pour une analyse, on peut les exporter (Google Cloud → Firestore → Import/Export, ou un petit script).

---

## 8. Firebase : ce qui a été configuré

Fait le 4 décembre 2026, avec le compte **raphael.ribeaucoup@gmail.com** :

| Élément | Réglage |
|---|---|
| Projet | **Swellr**, identifiant `swellr-49900` |
| Formule | Spark (gratuite) |
| Google Analytics | **désactivé** (pas de suivi des utilisateurs) |
| Cloud Firestore | édition Standard, base `(default)`, **Paris (`europe-west9`)** — l'emplacement ne peut plus être changé |
| Règles de sécurité | publiées (voir §9 ; copie dans `firestore.rules`) |
| Authentication | fournisseur **Google** activé, e-mail d'assistance raphael.ribeaucoup@gmail.com |
| Appli web | « Swellr Web », configuration copiée dans `firebase-config.js` |
| Domaines autorisés | `localhost` et `swellr-49900.firebaseapp.com` (par défaut) |

Les valeurs de `firebase-config.js` (dont `apiKey`) **ne sont pas secrètes** : elles identifient le projet et sont visibles par tout navigateur qui ouvre l'appli. La sécurité repose sur les règles Firestore.

**Limites de la formule gratuite** (ordre de grandeur, à vérifier sur la page des tarifs Firebase) : 1 Go stocké, 50 000 lectures et 20 000 écritures par jour. Les photos étant dans la base, c'est elles qui consommeront l'espace en premier (environ 5 000 à 10 000 photos par Go).

---

## 9. Les règles de sécurité expliquées

Le fichier `firestore.rules` (déjà publié) dit, en clair :

- **Il faut être connecté** pour écrire quoi que ce soit.
- **Profil, historique et photos personnelles** (`users/...`) : seule la personne connectée avec cet identifiant peut les lire et les modifier.
- **Note d'un spot** : tout le monde peut la lire ; une personne connectée peut seulement modifier les champs `ratingSum` et `ratingCount`.
- **Photos et messages d'un spot** : tout le monde peut les lire ; on ne peut publier qu'à son propre nom (le champ `uid` doit être le sien) ; une photo doit faire moins de 900 000 caractères, un message 300 maximum ; seul l'auteur peut supprimer.
- **Questionnaires** (`reports`) : on peut en envoyer **seulement s'ils ne contiennent pas d'identifiant** ; personne ne peut les lire, les modifier ou les supprimer depuis l'appli.

Pour les modifier : console Firebase → Firestore → **Règles** → coller le contenu → **Publier**.

---

## 10. Vie privée et RGPD

Ce que fait Swellr :

- **Position** : demandée pour trouver les spots proches ; elle n'est **pas envoyée** dans la base (elle reste dans le navigateur). Aucun suivi GPS. On peut refuser et choisir sa plage à la main.
- **Compte Google** : Swellr reçoit le nom, l'adresse e-mail et la photo du compte, utilisés uniquement pour le compte (l'e-mail n'est pas stocké dans Firestore ; il reste dans Firebase Authentication).
- **Public** : les photos et messages publiés sur un spot, avec le prénom.
- **Privé** : profil, niveau, points, historique.
- **Anonyme** : les questionnaires (aucun nom, aucun identifiant).
- **Droits** : export (Réglages → Exporter mes données) et suppression (Réglages → Supprimer mon profil : efface profil, historique, photos et messages ; les questionnaires anonymes restent). Contact : raphael.ribeaucoup@gmail.com.
- **Pas de publicité, pas de Google Analytics.**

Données hébergées par Google (Firebase) dans l'Union européenne (Paris). Le site, lui, est prévu chez Railway (États-Unis).

À faire avant une vraie mise en ligne : fixer et écrire la **durée de conservation** des données, et compléter les mentions légales.

---

## 11. D'où viennent les informations

| Information | Source | Conditions |
|---|---|---|
| Météo, vent, rafales, UV, lever/coucher | Open-Meteo (API météo) | gratuit sans clé pour un usage non commercial, sans pub ; 10 000 appels/jour ; citer Open-Meteo (CC BY 4.0) |
| Vagues, houle, température de l'eau, marée, courant | Open-Meteo (API marine) | idem |
| Prévisions 48 h sur la carte | Open-Meteo, grille de 192 points (16 × 12) sur la zone affichée | chaque chargement compte dans les 10 000 appels/jour |
| Nuages en direct | EUMETSAT (satellite Meteosat, infrarouge), toutes les 15 min | public, gratuit, sans clé ; mention affichée |
| Pluie en direct | RainViewer (radar) | gratuit pour une association ; mention « Weather data by RainViewer » obligatoire (affichée) |
| Spots | OpenStreetMap (ODbL) + Wikipédia (CC BY-SA), fichiers de Météo Surf | citer « © contributeurs OpenStreetMap » |
| Fonds de carte (plan, satellite, photo de plage) | Esri | gratuit avec compte développeur ArcGIS, sans revenus, < 1 million de tuiles/mois ; « Powered by Esri » affiché |
| Méduses observées | iNaturalist (30 km autour du spot) | citer iNaturalist |
| Parkings | Nominatim / OpenStreetMap | |
| Recherche de lieux | Open-Meteo Geocoding | |
| Itinéraires | liens officiels Google Maps et Waze | |
| Actualités | articles surfrider.fr (liens) | |

Le détail des formules et des sources de Météo Surf est dans `meteo-surf/LISEZMOI.md` et `meteo-surf/FICHE-TECHNIQUE.md`.

---

## 12. Charte graphique

- **Règle 60 / 30 / 10** : 60 % bleu, 30 % blanc, 10 % orange.
- Couleurs :

| Rôle | Couleur |
|---|---|
| Bleu principal (fonds, boutons, spots adaptés) | `#0273be` |
| Bleu foncé | `#015a96` |
| Bleu clair (détails, légendes) | `#9dceee` |
| Bleu très pâle (cases, fonds de cartes) | `#e8f4fc` |
| Blanc | `#ffffff` |
| Orange (actions : questionnaire, don, « le meilleur pour toi ») | `#f07143` |
| Texte | `#0b2a42` |
| Texte secondaire | `#5b7488` |

- Police : **Nunito** (Google Fonts), graisses 600 à 900.
- Coins arrondis, ombres légères, **aucun emoji** : tous les pictogrammes (météo compris) sont dessinés en SVG dans `app.js` (objet `IC` et fonction `wIcon`).
- Inspiration : Waze pour la carte et la simplicité, Instagram pour le profil.
- Devise : « Surfer · Progresser · Protéger », en petit.

---

## 13. Modifier l'appli

Après chaque modification, **changer le numéro `?v=...`** dans `app.html` (les 4 liens) pour que les navigateurs rechargent le code. Ou recharger avec Ctrl+F5.

| Pour changer… | Où |
|---|---|
| Les questions du questionnaire | `app.js`, tableau `QUESTIONS` (type `one` = un choix, `multi` = plusieurs, `scale` = 1 à 5, `stars` = étoiles ; `none` = la réponse qui désélectionne les autres) |
| Le nombre de questions tirées | `app.js`, fonction `pickQuestions` (`slice(0, 3)`) |
| Les points | `app.js`, `QUIZ_POINTS` et `PHOTO_POINTS` |
| Les niveaux, seuils et descriptions | `app.js`, tableau `LEVELS` |
| La recommandation | `app.js`, fonctions `verdictFor`, `rank`, `computeRecos` |
| Le nombre de spots mis en avant / le rayon | `app.js`, `computeRecos` (`slice(0, 8)`, `250000` m) |
| Le zoom à partir duquel tous les spots apparaissent | `app.js`, `drawOthers` (`map.getZoom() < 9`) |
| Les couches de prévisions et leurs couleurs | `app.js`, objets `FC` et `COLORS` |
| La sensibilité des nuages en direct | `app.js`, `SatClouds` (seuil `v > 72`) |
| Les actualités | `app.js`, tableau `NEWS` |
| Les couleurs | `app.css`, variables en haut du fichier |
| Les textes du site | `index.html` |
| Les spots, la météo, les méduses, la difficulté | dossier `meteo-surf/` (voir son LISEZMOI) |
| La base de données | `firebase-config.js` (mettre `null` pour revenir au mode local) |

Pour déboguer : dans le navigateur, F12 → Console. L'objet `Swellr` donne accès à l'état (`Swellr.state`), aux spots (`Swellr.spots`), et `Swellr.openSpot(Swellr.spots[0])` ouvre une fiche.

---

## 14. Mettre en ligne

Swellr est un site **statique** : il suffit d'héberger les dossiers `swellr/` et `meteo-surf/` côte à côte (plus `OUVRIR-METEO-SURF.html` si on veut le lien vers l'outil complet). Aucun serveur applicatif n'est nécessaire.

Étapes (Railway ou n'importe quel hébergeur statique : Firebase Hosting, Netlify, GitHub Pages…) :

1. Publier le dossier `atlas-surf-france` (ou seulement `swellr/`, `meteo-surf/` et `OUVRIR-METEO-SURF.html`).
2. **Firebase → Authentication → Paramètres → Domaines autorisés → Ajouter un domaine** : y mettre l'adresse du site (exemple : `swellr.up.railway.app`). **Sans ça, la connexion Google est refusée.**
3. Mettre à jour les mentions légales (hébergeur, adresse) si besoin.
4. Une fois en ligne, Météo Surf retrouve aussi ses fonctions qui ne marchent pas depuis un fichier (orientation exacte des plages, postes de secours).

---

## 15. Problèmes fréquents

| Problème | Cause probable | Solution |
|---|---|---|
| Les boutons ne font rien, la carte est vide | page ouverte dans un aperçu de fichiers | ouvrir avec `LANCER-SWELLR.bat` dans Chrome, Edge ou Firefox |
| Une ancienne version s'affiche | le navigateur a gardé l'ancien code | Ctrl+F5, ou changer le `?v=` dans `app.html` |
| Pas de bouton Google, mais « prénom ou pseudo » | mode local : page ouverte en double-clic, ou Firebase injoignable | passer par `LANCER-SWELLR.bat` |
| « Connexion Google impossible » | domaine non autorisé (site en ligne) ou fenêtre bloquée | ajouter le domaine dans Firebase (§14) ; autoriser les fenêtres pour le site |
| Pas de nuages en direct | ciel dégagé, couche désactivée, ou satellite injoignable | bouton couches → « Nuages » ; les nuages bas et chauds se voient moins bien en infrarouge |
| Prévisions « indisponibles » | carte trop dézoomée (zoom < 5) ou limite Open-Meteo atteinte | zoomer sur une région ; attendre |
| « Conditions indisponibles » sur un spot | pas d'internet ou Open-Meteo indisponible | réessayer plus tard |
| La position n'est pas trouvée | localisation refusée | Réglages → Localisation, et autoriser dans le navigateur ; sinon chercher sa plage |
| `LANCER-SWELLR.bat` se ferme tout de suite | ni Python ni Node.js installés | installer Python (python.org, cocher « Add to PATH ») |
| « Stockage du navigateur plein » (mode local) | trop de photos gardées dans le navigateur | passer en mode Firebase |

---

## 16. Limites connues et idées pour la suite

Limites actuelles :

- Les **stores** (App Store, Google Play) et le **QR code** du site sont des illustrations : l'appli est une appli web.
- Pas de **notifications** (il faudrait Firebase Cloud Messaging).
- Les **photos** sont stockées dans Firestore : simple et gratuit, mais limité à environ 1 Mo par photo et à l'espace gratuit.
- Pas de **modération** des photos et messages (seul l'auteur peut supprimer les siens) : à prévoir avant une ouverture au public (signalement, suppression par un administrateur).
- Le questionnaire peut être envoyé plusieurs fois par la même personne (les points aussi) : on pourrait limiter à un par spot et par jour.
- Les **marées** sont à ±30 min près ; les courants de baïne ne sont pas modélisés (alerte selon l'heure de marée seulement).
- Les **méduses** sont une estimation (modèle + observations), pas une surveillance officielle.
- Les **actualités** Surfrider sont écrites en dur (3 articles) : à relier au flux du site de Surfrider.
- Le logo officiel Google Maps n'est pas utilisé (marque de Google) : le bouton a un pictogramme d'itinéraire.

Idées :

- tableau de bord pour Surfrider (graphiques des questionnaires par spot, par mois) ;
- limite d'un questionnaire par spot et par jour, badges ;
- spots favoris et alertes « ça rentre » ;
- signalement d'une photo ou d'un message ;
- appli installable sur l'écran d'accueil (PWA) ;
- publication sur les stores via une enveloppe (Capacitor) si besoin.
