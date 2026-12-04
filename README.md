# Swellr — Surfer, progresser, protéger

Projet de l'équipe **« Ca marchait en local »** pour la Nuit de l'Info 2026 (sujet Surfrider Foundation).

👉 **https://swellr.me** — rien à installer : le site, l'appli et l'outil Météo Surf fonctionnent directement dans le navigateur. Le bouton « Télécharger pour PC » installe Swellr comme une application (ordinateur, Android, iPhone).

## Ce que fait Swellr

- **Carte des spots** de France et du monde, avec les spots conseillés selon ton niveau et les conditions du jour.
- **Fiche de chaque spot** : météo, vagues, vent, eau, marée et note surf heure par heure, méduses, surveillance, itinéraire et parkings.
- **Prévisions animées sur 48 h** (nuages, pluie, orages, vent, vagues) et nuages satellite en direct.
- **Contributions pour Surfrider** : questionnaires anonymes sur l'état des plages, photos, discussion par spot. Chaque contribution fait monter ton rang (de « Goutte » à « Légende de l'océan »).

## Organisation

| Dossier / fichier | Rôle |
|---|---|
| `DOSSIER-DESCRIPTION.md` | le dossier de description : dépendances, fonctionnalités page par page, RGPD, sécurité, qualité |
| `index.html` | le site (accueil, téléchargement, contact, mentions légales) |
| `swellr/` | l'appli web (voir `swellr/LISEZMOI-SWELLR.md`) |
| `meteo-surf/` | les moteurs météo, mer, marées, méduses et la base de spots (voir `meteo-surf/LISEZMOI.md`) |
| `js/install.js`, `manifest.webmanifest` | installation de l'appli depuis le site |
| `Caddyfile` | serveur web de Railway ; sert la configuration Firebase à partir des variables du service |
| `tests/` | tests Vitest (JavaScript) et pytest (Python) |

## Qualité

- `npm test` : tests JavaScript avec Vitest (couverture : `npm test -- --coverage`).
- `python -m pytest --cov=.` : tests Python.
- Chaque pull request passe par le workflow « Poka-yoke » (tests + Quality Gate SonarCloud) ; chaque push sur `main` passe par l'usine qualité du défi Toyota.

## Mise en ligne

Hébergé sur Railway, mis à jour à chaque fusion dans `main`. La configuration Firebase n'est pas versionnée : elle vient des variables `FIREBASE_*` du service Railway.
