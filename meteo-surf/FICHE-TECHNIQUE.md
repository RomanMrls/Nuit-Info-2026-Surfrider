# Fiche technique — Météo Surf (Atlas Surf)

Version du 3 décembre 2026 · outil web gratuit pour une association à but non lucratif.

## 1. En bref

| | |
|---|---|
| **Ce que c'est** | Une carte des spots de surf du monde entier avec, pour chaque spot : météo heure par heure sur 7 jours, vagues et houle, marée montante / descendante, courant, eau et combinaison, soleil, lune, risque méduses, difficulté, surveillance MNS, itinéraire Google Maps / Waze et parkings proches. Plus des cartes animées de prévision (48 h) et d'observation (satellite, radar, foudre). |
| **Pour qui** | Les membres de l'association, de débutant à expert. |
| **Prix** | 0 €. Aucune clé API, aucun compte, aucun abonnement. |
| **Installation** | Aucune : une page web qui s'ouvre d'un double-clic. |
| **Ce qu'il faut** | Un navigateur récent (Chrome, Edge, Firefox, Safari) et internet. Ordinateur, tablette ou téléphone. |
| **Données personnelles** | Aucune collectée. Pas de cookie, pas de compte, pas de statistiques. Seules des coordonnées GPS de spots sont envoyées aux services de données. |
| **État** | Prêt à l'emploi. Testé sur ordinateur (Chrome) avec les vraies données ; affichage mobile testé en simulation, pas encore sur un vrai téléphone. |

## 2. Lancer l'outil

- **Sur un ordinateur** : double-cliquer sur `OUVRIR-METEO-SURF.html` (dossier `atlas-surf-france`) ou sur `meteo-surf/index.html`. Les deux fichiers sont identiques.
- **Ouvrir directement un spot** : ajouter `#nom` à l'adresse, par exemple `index.html#Hossegor`.
- **Mettre en ligne (site de l'association)** : copier le dossier `meteo-surf` tel quel chez n'importe quel hébergeur de pages statiques (hébergement de l'association, GitHub Pages, Netlify, OVH…). Il n'y a pas de serveur, pas de base de données, rien à configurer. Une fois en ligne, trois fonctions reviennent en mieux (voir § 9).
- **Envoyer à quelqu'un** : le fichier `index.html` seul suffit (≈ 450 Ko, tout est dedans).

## 3. Ce que fait l'outil, écran par écran

### En-tête et filtres
- **Recherche** : nom d'un spot ou de n'importe quel lieu (« Ericeira », « Bali »), puis Entrée.
- **Pays / zone** : liste déroulante.
- **🔎 Spots dans cette zone** (+ case « plages ») : cherche de nouveaux spots dans la partie de carte affichée. Les spots trouvés restent enregistrés dans le navigateur.
- **Filtres avec compteurs** : Difficulté (Débutant, Intermédiaire, Confirmé, Expert, Non classé), MNS (Surveillés, Non surveillés, Non renseignés), Méduses (Faible, Modéré, Élevé / Critique).
- **🌊 Actualiser météo & méduses (10)** : charge les conditions des 10 spots affichés et recalcule méduses, difficulté, praticabilité.
- **⬇️ Export CSV**, **💾 Spots ajoutés** (JSON), **💾 Fiches complétées** (fichier `spots-infos.js`).

### Carte
- **Pins** colorés par difficulté ; **anneau** coloré par risque méduses ; légende en bas à gauche.
- **Clic n'importe où sur une côte** : conditions de ce point.
- **Fonds** : Plan, Satellite, OpenStreetMap (bouton en haut à droite).
- **🔮 Prévisions 48 h** (panneau en haut à droite) : nuages, pluie, orages, vent (flèches + km/h), vagues, de maintenant jusqu'à 47 h ; ▶ pour animer, curseur pour choisir l'heure, opacité réglable.
- **🛰️ Observé : satellite & radar** (2 dernières heures) : gros nuages infrarouge, orages forts, foudre, pluie radar, nuages monde entier.

### Fiche d'un spot (panneau de droite)
1. **Verdict maintenant** et **alertes** (orage, rafales, grosse houle, brouillard, courant, baïnes).
2. **🚗 S'y rendre** : itinéraire Google Maps ou Waze en un clic ; 3 parkings proposés (gratuit le plus proche, payant le plus proche, le plus grand) puis tous les autres, avec tarif, distance, temps à pied, places, et un bouton Google Maps / Waze chacun ; parkings affichés sur la carte (carrés « P »).
3. **Badges** : difficulté du spot, MNS, méduses, « Aujourd'hui : niveau X minimum ».
4. **🪼 Méduses & praticabilité** : score /100, saison, eau actuelle, moyenne 5 jours, observations réelles iNaturalist (30 km, histogramme par mois), espèces, boutons pour signaler (iNaturalist, Meduseo, Meduse ACRI).
5. **Maintenant** : météo, température et ressenti, vent + rafales + type (de terre / de mer / travers), vagues, houles, période, puissance, eau + combinaison, marée, courant, soleil, lune, UV.
6. **7 jours** : une carte par jour, ⛔ si orage ou tempête.
7. **Détail d'un jour** : premières lueurs, lever, coucher ; pleines et basses mers + courbe ; tableau 5 h – 22 h avec note /10.
8. **✏️ Fiche du spot** : niveau, fond, meilleure marée, orientation, MNS, période, notes ; source obligatoire. Prime sur les calculs automatiques.
9. **Justification de la difficulté**, **surveillance MNS**, **identifiants** (copier), **Wikipédia et liens externes** (Meduseo, iNaturalist, Surf-Report, WannSurf, Windy, Google Maps, OpenStreetMap), **guide** du surfeur, **Sources et méthode**.

## 4. Lire les couleurs et icônes

| Élément | Signification |
|---|---|
| Pin vert / bleu / orange / rouge / gris | Débutant / Intermédiaire / Confirmé / Expert / Non classé |
| Anneau vert / jaune / orange / rouge | Méduses faible / modéré / élevé / critique |
| Note /10 | 0–2 plat ou mauvais · 3–4 moyen · 5–6 correct · 7–8 bon · 9–10 excellent |
| ⛔ sur un jour | Orage prévu ou rafales ≥ 70 km/h : déconseillé |
| **Prévisions — icônes** | ⚡ orage prévu · 🌧️ pluie forte (≥ 2 mm/h) · 🌦️ averses · ☁️ couvert (≥ 70 %) · ⛅ quelques nuages (30–70 %) · contour orange : atmosphère orageuse (CAPE ≥ 1 500 J/kg) |
| **Prévisions — nuages** | gris clair : peu nuageux · gris moyen : nuageux · gris foncé : couvert |
| **Prévisions — orages** | violet : orage prévu · orange : risque · jaune : léger risque |
| **Observé — infrarouge** | ardoise : nuages · bleu : gros nuages hauts · violet : sommets très froids (nuages d'orage) |
| Carré « P » | Parking |

## 5. Sources des données

| Donnée | Source | Résolution / fréquence | Fiabilité |
|---|---|---|---|
| Météo heure par heure, vent, rafales, orages (CAPE), UV, visibilité, soleil | Open-Meteo Forecast (France : AROME 1,5 km + ARPEGE ; ailleurs ECMWF, GFS, ICON) | horaire, 7 jours | Bonne |
| Vagues, houles, période, eau | Open-Meteo Marine (Météo-France MFWAM 8 km, ECMWF WAM) | horaire, au large | Bonne au large, à adapter selon le spot |
| Marée (niveau de la mer), courant | Open-Meteo Marine (SMOC 8 km) | horaire | Marnage correct, horaires ±30 min (comparé au SHOM à Capbreton) |
| Prévisions 48 h sur la carte | Open-Meteo, grille de 192 points sur la zone affichée | horaire | Bonne, détails lissés |
| Satellite (nuages IR, convection, foudre) | EUMETSAT EUMETView (Meteosat, MTG) | 15 min (foudre 5 min) | Très bonne (Europe, Afrique, Atlantique) |
| Pluie observée | RainViewer | 10 min, 2 h passées | Là où il y a des radars |
| Spots | OpenStreetMap + Wikipédia (fichiers du projet Atlas Surf) | — | Variable selon les contributeurs |
| Orientation de la plage | Trait de côte OpenStreetMap (Overpass) ; sinon estimée par la houle | — | Bonne en ligne ; estimée en mode fichier |
| Méduses (modèle) | Moteur Atlas Surf d'origine (bassin, saison, eau) | — | Indicatif |
| Méduses (observations) | iNaturalist (méduses, cuboméduses, galère portugaise, vélelles, 30 km) | temps réel | Réel mais clairsemé |
| Postes de secours | OpenStreetMap (Overpass, 700 m) | — | Partiel ; seulement en ligne |
| Parkings | Nominatim (OpenStreetMap), Overpass en secours | — | Vrais parkings ; tarifs souvent absents |
| Recherche de lieu | Open-Meteo Geocoding, Nominatim | — | Bonne |
| Lune, aube, crépuscule | Calcul astronomique (méthode suncalc, cycle 29,53 j) | — | Très bonne |

## 6. Méthodes de calcul

- **Note /10 (par heure)** : base selon la hauteur des vagues (< 0,4 m → 0 ; 0,4–0,7 → 3 ; 0,7–1,2 → 6 ; 1,2–2,5 → 8 ; 2,5–3,5 → 6 ; au-delà → 3) ; période ≥ 12 s +2, ≥ 9 s +1, < 7 s −2 ; vent de terre < 25 km/h +2 ; vent de mer −1 à −3 ; vent de travers −1 à −2 ; vent < 8 km/h +1 ; 2e à 5e heure de montante +0,5. Plafond selon la taille des vagues (< 0,4 m : 1 ; < 0,7 m : 5 ; < 1 m : 7).
- **Vent de terre / de mer** : comparaison entre la direction du vent et l'orientation de la plage.
- **Marée** : pleines et basses mers trouvées sur la courbe de niveau (interpolation parabolique) ; heure de marée par la règle des sixièmes ; Méditerranée signalée comme marée négligeable.
- **Alerte baïnes** : 3 premières heures de montante et 3 dernières de descendante (Préfecture de la Gironde).
- **Vives-eaux / mortes-eaux** : phase de la lune (pic ≈ 1,5 jour après nouvelle et pleine lune).
- **Combinaison** : eau ≥ 24 °C lycra ; ≥ 21 shorty/2 mm ; ≥ 18 3/2 ; ≥ 15 4/3 ; ≥ 12 5/4 + chaussons ; en dessous 5/4 ou 6/5 + chaussons, gants, cagoule.
- **Puissance de la houle** : 0,49 × H² × T (kW par mètre).
- **Alertes** : orage (code ≥ 95), atmosphère orageuse (CAPE ≥ 1 000 et pluie probable ≥ 40 %), rafales ≥ 50 / ≥ 70 km/h, houle ≥ 2,5 / ≥ 3,5 m, visibilité < 1 km, courant ≥ 1,5 km/h.
- **Niveau du jour** : vagues < 1 m tous niveaux ; < 1,8 m intermédiaire ; < 3 m confirmé ; au-delà expert. Séparé de la difficulté propre du spot.
- **Difficulté, MNS, méduses, praticabilité** : moteurs d'origine d'Atlas Surf (`src/utils/*.ts`), compilés sans modification (17 tests d'origine OK). Correction méduses par les observations iNaturalist : récentes (≤ 7 j +40, ≤ 14 j +32, ≤ 30 j +20), pic local du mois ; espèce dangereuse vue depuis ≤ 14 jours → au moins « élevé ».

## 7. Fichiers

| Fichier | Rôle |
|---|---|
| `OUVRIR-METEO-SURF.html` (dossier parent) | Raccourci : copie de `meteo-surf/index.html`. |
| `meteo-surf/index.html` | **La page autonome** à utiliser (tout est inclus). Générée, ne pas modifier à la main. |
| `meteo-surf/surf-core.js` | Moteur météo / mer / marées / lune / soleil / note / alertes / parkings. Réutilisable dans le navigateur ou Node 18+. |
| `meteo-surf/surf-rules.js` | Moteurs Atlas Surf compilés (méduses, difficulté, MNS, praticabilité, iNaturalist, Wikipédia, liens). |
| `meteo-surf/spots.js` | Les 137 spots de base. |
| `meteo-surf/spots-infos.js` | Fiches complétées à la main, partagées entre tous (vide au départ). |
| `meteo-surf/source/index-source.html` | **Source** de l'interface (à modifier). |
| `meteo-surf/source/assembler.py` | Régénère `index.html` à partir des sources. |
| `meteo-surf/source/surf-rules-entry.ts` | Source de `surf-rules.js` (copie de `src/surf-rules-entry.ts`). |
| `meteo-surf/source/leaflet/` | Bibliothèque de carte Leaflet 1.9.4. |
| `meteo-surf/LISEZMOI.md` | Démarrage rapide et détails d'utilisation. |

## 8. Maintenance

### Modifier l'interface ou un calcul
1. Modifier `source/index-source.html`, `surf-core.js`, `spots.js` ou `spots-infos.js`. Pour tester, ouvrir directement `source/index-source.html` (il charge les fichiers séparés).
2. Lancer `python assembler.py` dans le dossier `source` (Python 3, rien à installer).
3. Copier `index.html` vers `../OUVRIR-METEO-SURF.html` si ce raccourci est utilisé.

### Modifier les moteurs Atlas Surf (méduses, difficulté, MNS)
Modifier `src/utils/*.ts` dans le projet `atlas-surf-france`, puis depuis ce dossier :

```
npx esbuild src/surf-rules-entry.ts --bundle --format=iife --global-name=SurfRules --outfile=meteo-surf/surf-rules.js --footer:js="if (typeof module !== 'undefined' && module.exports) module.exports = SurfRules;"
```

Puis `python assembler.py`. Les tests d'origine sont les fichiers `src/utils/*.test.ts`.

### Partager les fiches complétées
Les saisies (✏️ Fiche du spot, spots trouvés avec 🔎) sont gardées **dans le navigateur de la personne** seulement. Pour les partager : bouton **💾 Fiches complétées** → remplacer `spots-infos.js` par le fichier obtenu → `python assembler.py` → redistribuer la page. Même chose pour **💾 Spots ajoutés** (à intégrer dans `spots.js`).

### Données gardées dans le navigateur
Clés `localStorage` préfixées `atlas-surf:` : `infos` (fiches), `found` (spots trouvés), `facing` (orientations calculées), `live` (réglages du panneau Observé), `forecast` (réglages du panneau Prévisions). Vider les données du site efface tout cela.

### Réutiliser le moteur dans un autre projet
```js
const SurfCore = require('./meteo-surf/surf-core.js');           // Node 18+
const data = await SurfCore.getConditions(43.671, -1.445, { days: 7, facing: 280 });
```
Renvoie `now`, `hours[]`, `days[]`, `tideExtremes[]`, `wetsuit`, `beachFacing`… (détail dans `LISEZMOI.md`). Dans le navigateur : `<script src="surf-core.js">` puis `SurfCore.getConditions(...)`.

## 9. Mode fichier ou mode en ligne

| Fonction | Double-clic (fichier) | Page en ligne |
|---|---|---|
| Météo, mer, marée, prévisions, satellite, radar | ✅ | ✅ |
| Méduses (modèle + iNaturalist), Wikipédia | ✅ | ✅ |
| Parkings, itinéraires | ✅ | ✅ |
| Orientation de la plage | estimée par la houle | ✅ trait de côte OpenStreetMap |
| Postes de secours à 700 m | ❌ non vérifiés | ✅ |
| 🔎 Recherche de spots | plages nommées (Nominatim) | ✅ spots de surf + plages (Overpass) |

Raison : les serveurs Overpass d'OpenStreetMap refusent les pages ouvertes comme fichier.

## 10. Quotas et licences (usage associatif)

| Service | Conditions | Mention à afficher |
|---|---|---|
| Open-Meteo | Gratuit pour un site **sans publicité ni abonnement payant** ; ≤ 10 000 appels/jour, 5 000/h, 600/min | « Open-Meteo » (CC BY 4.0) — affichée |
| Fonds Esri | Gratuit sans revenus du site, < 1 million de tuiles/mois ; compte développeur ArcGIS gratuit conseillé une fois en ligne | « Powered by Esri » + fournisseurs — affichée |
| OpenStreetMap, Nominatim, Overpass | ODbL ; Nominatim : 1 requête/s max (respecté par la page) | « © contributeurs OpenStreetMap » — affichée |
| EUMETSAT EUMETView | Public, gratuit | EUMETSAT — affichée |
| RainViewer | Gratuit, usage personnel / non commercial | « Weather data by RainViewer » — affichée |
| iNaturalist | Données publiques ; chaque photo a sa licence | iNaturalist + lien vers l'observation — affichés |
| Leaflet | BSD-2 | « Leaflet » — affichée |

Si l'association ajoute de la publicité ou réserve le site aux adhérents payants, il faudra un abonnement Open-Meteo et revoir les conditions Esri et RainViewer.

## 11. Limites connues

- **Marées** : ±30 min environ ; moins fiables dans les baies, estuaires et le bassin d'Arcachon. Pour la sécurité : horaires officiels SHOM (lien dans la page).
- **Vagues** : prévues au large (≈ 8 km) ; l'effet du fond et des abris d'un spot n'est pas modélisé.
- **Baïnes et courants d'arrachement** : non modélisés ; alerte basée sur l'heure de marée seulement.
- **Coefficients de marée** : non officiels (estimés par la lune).
- **Difficulté et MNS** : souvent « non classé / non renseigné » car OpenStreetMap est peu rempli ; d'où la ✏️ Fiche du spot.
- **Méduses** : observations iNaturalist rares sur certaines côtes ; Meduseo n'a pas d'accès public à ses données.
- **Parkings** : tarifs et horaires souvent absents d'OpenStreetMap.
- **« Meilleure marée »** saisie dans la fiche : affichée mais pas encore utilisée dans la note /10.
- **Prévisions 48 h** : grille de 192 points, les détails plus petits que l'écart entre points sont lissés ; il faut zoomer au moins sur une région.
- **Satellite européen** : couvre Europe, Afrique, Atlantique ; ailleurs seulement « Nuages, monde entier » (toutes les 3 h).
- **Fiches saisies** : propres à chaque navigateur tant qu'elles ne sont pas exportées.

## 12. Dépannage

| Problème | Solution |
|---|---|
| Page blanche | Ouvrir `meteo-surf/index.html` ou `OUVRIR-METEO-SURF.html`, pas le `index.html` du projet React à la racine. Vérifier que JavaScript est activé. |
| Carte grise ou vide | Vérifier la connexion internet ; recharger (F5). |
| Cadre rouge « ❌ Erreur » en bas | Faire une capture d'écran et l'envoyer à la personne qui maintient l'outil. |
| « Pas de données vagues » | Point trop loin de la mer ou lac : cliquer plus près du rivage. |
| Prévisions 48 h : « zoome » | Zoomer au moins sur une région. |
| Aucun parking | Zone peu cartographiée : utiliser « Tous les parkings dans Google Maps / Waze ». |
| 🔎 ne trouve rien | Serveurs OpenStreetMap saturés : réessayer une minute plus tard, ou rechercher le lieu par son nom. |
| Message d'erreur d'Open-Meteo (« Daily API request limit exceeded » ou similaire) | Limite gratuite atteinte pour la journée (beaucoup d'animations ou de déplacements de carte) : attendre le lendemain. |

## 13. Tests réalisés (3 décembre 2026)

- Données réelles vérifiées : variables Open-Meteo, marées comparées au SHOM (Capbreton), observations iNaturalist (53 à Biarritz), orientation sur 8 plages, parkings réels (Hossegor 18, Lacanau, La Torche, Biarritz), couches EUMETSAT et RainViewer, prévisions multi-points (120 points en 0,2 s).
- Page testée automatiquement (Chrome) : chargement sans erreur, 138 repères, panneaux Prévisions et Observé, animations, page source et page assemblée identiques.
- 17 tests d'origine des moteurs Atlas Surf : OK.
- Non testé : vrais téléphones (iPhone, Android), Safari.

## 14. Crédits

Moteurs méduses, difficulté et MNS : projet Atlas Surf France d'origine. Données : Open-Meteo, Météo-France, ECMWF, EUMETSAT, RainViewer, OpenStreetMap, Wikipédia, iNaturalist, Esri. Carte : Leaflet.
