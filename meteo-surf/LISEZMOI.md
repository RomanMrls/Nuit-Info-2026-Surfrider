# Météo Surf — Monde

> **Dans le dépôt Git** : la page autonome `index.html` est un fichier *généré* et n'est pas versionnée. Pour l'obtenir, lancer `python assembler.py` dans `meteo-surf/source`. Sur le site en ligne, l'outil est servi par `source/index-source.html` (Leaflet est rangé dans `source/vendor/leaflet/`).


> Pour transmettre l'outil : voir **`FICHE-TECHNIQUE.md`** (fonctionnement, sources, maintenance, licences, limites, dépannage).

## Lancer

**En ligne : https://swellr.me/meteo-surf/source/index-source.html.** Hors ligne : double-clique sur `index.html` (généré par `source/assembler.py`). C'est tout : pas d'installation, pas de clé API, pas de Google, pas de serveur.
Il faut juste une connexion internet (carte + données météo).

Astuce : `index.html#Hossegor` ouvre directement un spot.

## Trouver des spots partout

- **Barre de recherche** : tape un spot connu **ou n'importe quel lieu** (« Bali », « Ericeira », « Taghazout »), puis Entrée. La carte s'y déplace et cherche les spots autour.
- **🔎 Spots dans cette zone** : cherche en direct dans OpenStreetMap les spots de surf (orange) et, avec « + plages » (coché par défaut), les plages (jaune) de la partie de carte affichée. Même filtre que l'ancienne appli (écoles, magasins, surf camps, rivières, lacs exclus).
- **Clic n'importe où** sur une côte : conditions de ce point précis.
- Fond de carte au choix en haut à droite : Plan, Satellite, OpenStreetMap (aucune clé).

## Tes moteurs Atlas Surf (repris de l'ancienne appli)

Les calculs de l'ancienne appli sont **compilés tels quels** depuis tes fichiers (`src/utils/jellyfish.ts`, `difficulty.ts`, `lifeguard.ts`, `countries.ts`) dans `surf-rules.js`. Les 17 tests d'origine (`*.test.ts`) passent.

- **Filtres** (barre sous l'en-tête, avec compteurs) : Difficulté (Débutant, Intermédiaire, Confirmé, Expert, Non classé), MNS (Surveillés, Non surveillés, Non renseignés), Méduses (Faible, Modéré, Élevé / Critique).
- **Pins** colorés par difficulté, anneau coloré selon le risque méduses (légende en bas à gauche).
- **🌊 Actualiser météo & méduses** : charge la houle, le vent et l'eau sur 5 jours pour 10 spots affichés et recalcule méduses, difficulté et praticabilité.
- **⬇️ Export CSV** : même format que l'ancienne appli.
- **Fiche d'un spot** : Risque méduses & Praticabilité (score /100, bassin écologique, pic saisonnier, eau actuelle, moyenne 5 jours, jours chauds, espèces et gravité), Justification de la difficulté, Surveillance MNS (tags + postes de secours à moins de 700 m), Identifiants & position exacte (copier), Wikipédia, liens externes (Meduseo, iNaturalist, Surf-Report, WannSurf, Windy, Google Maps, OpenStreetMap).
- **Spots** : les mêmes fichiers que l'ancienne appli (`server/data/*.json`) + la catégorie Wikipédia « Spot de surf en France » chargée en direct.

Non repris : Google Places (Place ID, avis Google, scan des zones), car il faut une clé Google payante.

## S'y rendre (Google Maps / Waze + parkings)

Dans la fiche d'un spot, bloc « 🚗 S'y rendre » :
- **Itinéraire Google Maps** et **Itinéraire Waze** vers le spot, en un clic (liens officiels ; sur téléphone, l'appli s'ouvre si elle est installée).
- **Parkings autour du spot** : 3 propositions rapides (gratuit le plus proche, payant le plus proche, le plus grand), puis les autres parkings, chacun avec ses boutons Google Maps et Waze, son tarif, sa distance, son temps à pied, son nombre de places et son gestionnaire quand ils sont connus. Ils s'affichent aussi sur la carte (carrés « P »), qui se cadre dessus.
- **Tous les parkings dans Google Maps / Waze** : ouvre la recherche « parking » autour du spot directement dans Google Maps ou Waze (leurs propres données, avec avis et tarifs).
- Source de la liste : **Nominatim**, le moteur de recherche officiel d'OpenStreetMap (rayon 1,5 km, élargi à 3 km si besoin), puis Overpass en secours. Parkings privés et réservés aux clients exclus ; les simples bas-côtés sans nom sont rangés à part.

Pourquoi Nominatim : quand la page est ouverte comme **fichier** (double-clic), les serveurs Overpass refusent la connexion ou sont saturés. Nominatim, Open-Meteo, iNaturalist et Wikipédia répondent, eux. Une fois la page mise en ligne sur le site de l'association, Overpass refonctionne aussi (orientation des plages par le trait de côte, postes de secours, recherche 🔎 des spots de surf). En attendant, la recherche 🔎 passe par Nominatim (plages nommées) et l'orientation est estimée par la houle si le trait de côte n'est pas joignable.

## Améliorations faites après le rapport qualité

1. **Difficulté du spot séparée des conditions du jour** : la difficulté ne dépend plus de la houle du jour. Un badge « Aujourd'hui : … minimum » s'affiche à part (moins de 1 m tous niveaux, 1 à 1,8 m intermédiaire, 1,8 à 3 m confirmé, au-delà expert).
2. **Fiche du spot à compléter** (niveau, fond, meilleure marée, orientation, surveillance MNS, notes, source obligatoire) directement dans la page. Elle passe avant les calculs automatiques. Gardée dans le navigateur ; bouton « 💾 Fiches complétées » pour produire le fichier `spots-infos.js` à remettre dans ce dossier et partager avec l'association.
   **Orientation de la plage calculée automatiquement** sur le trait de côte OpenStreetMap (plus de devinette par la houle) : le vent de terre / de mer et la note /10 sont donc fiables.
3. **Observations réelles de méduses** : iNaturalist, à moins de 30 km (méduses, cuboméduses, galère portugaise, vélelles). Les observations récentes et le nombre d'observations par mois corrigent le score de ton modèle ; une espèce dangereuse vue depuis moins de 14 jours met le risque au moins à « élevé ».
4. **Marées** : mention « à ±30 min près » + lien vers les horaires officiels du SHOM.
5. **Spots trouvés avec 🔎 gardés** dans le navigateur d'une visite à l'autre ; bouton « 💾 Spots ajoutés » pour les exporter (JSON) et les ajouter à la base du projet.
6. **Licences** : mentions Esri, Open-Meteo (CC BY 4.0), OpenStreetMap et iNaturalist affichées sur la carte.

**Modifier un calcul** : `surf-rules.js` est la version compilée des moteurs Atlas Surf d'origine (`src/utils/*.ts`, hors de ce dépôt) ; on peut aussi le modifier directement. Recompilation depuis le projet d'origine :

```
npx esbuild src/surf-rules-entry.ts --bundle --format=iife --global-name=SurfRules --outfile=meteo-surf/surf-rules.js --footer:js="if (typeof module !== 'undefined' && module.exports) module.exports = SurfRules;"
```

La page autonome `index.html` contient une copie de tous les fichiers : après une modification, lance `python assembler.py` dans `meteo-surf/source` pour la régénérer. Pour tester sans régénérer, ouvre `source/index-source.html` (il charge les fichiers séparés).

## Ce qui est affiché

Partout dans le monde : 137 spots (France + Portugal, Espagne, Maroc, Irlande, Royaume-Uni, États-Unis, Costa Rica, Pérou, Brésil, Afrique du Sud, Indonésie, Australie, Japon), filtrables par pays et par zone, et **n'importe quel point cliqué sur la carte**. Pour chacun :

- **Maintenant** : météo, température et ressenti, vent + rafales + type (terre / mer / travers), vagues, houle primaire et secondaire, période, puissance, température de l'eau + combinaison conseillée, marée (montante / descendante, heure de marée, prochaines pleine et basse mer), courant au large, soleil, lune, UV.
- **7 jours** : une carte par jour avec un code couleur ; ⛔ signale les jours à éviter (orage, tempête).
- **Détail d'un jour** : premières lueurs, lever, coucher, nuit ; horaires de pleine et basse mer + courbe de marée ; tableau heure par heure de 5 h à 22 h (ciel, température, vent, vagues, marée, note /10).
- **Guide rapide** dans la page : meilleure marée pour surfer, rôle de la lune, courants de baïne, vent.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | L'interface, **autonome** : elle contient déjà la carte, les spots et le moteur (une copie). Elle marche seule, même copiée ailleurs. |
| `surf-core.js` | **Le moteur, réutilisable** : récupère les données et calcule tout (marées, lune, soleil, note, alertes). Aucune dépendance. |
| `spots.js` | Les 137 spots (`id, name, countryCode, country, zone, lat, lon, osmType, osmId, tags, wikipedia*, climate`), pour le projet plus grand. |
| `spots-infos.js` | Les fiches complétées à la main (vide au départ). |
| `surf-rules.js` | Tes moteurs méduses / difficulté / MNS / praticabilité compilés + Wikipédia, postes de secours, liens externes, stats SST 5 jours. Source : `src/surf-rules-entry.ts`. |

## Réutiliser le moteur dans le projet plus grand

Navigateur :

```html
<script src="surf-core.js"></script>
<script>
  SurfCore.getConditions(43.671, -1.445, { days: 7 }).then((data) => console.log(data));
</script>
```

Node 18+ (par exemple dans `server.ts` d'Atlas Surf) :

```js
const SurfCore = require('./meteo-surf/surf-core.js');
const data = await SurfCore.getConditions(43.671, -1.445, { days: 7, facing: 280 });
```

Ce que renvoie `getConditions` :

- `now` : l'heure en cours (mêmes champs que `hours`).
- `days[]` : `date, weather, tMin, tMax, windMax, gustMax, waveMax, sunrise, sunset, firstLight, lastLight, moon, tides[], bestWindow, verdict, alerts`.
- `hours[]` : `time, temp, feels, code, wind, gusts, windDir, windRel, wave, wavePeriod, swell, swellPeriod, swellDir, swell2…, seaLevel, tide{trend,label,tideHour,baineRisk}, sst, current, currentDir, score, alerts, isDaylight`.
- `tideExtremes[]`, `tideNegligible` (Méditerranée), `beachFacing`, `wetsuit`.

Option `facing` : direction (en degrés) d'où arrivent les vagues face à la plage. Sans elle, elle est estimée avec la direction moyenne de la houle. Elle sert à savoir si le vent vient de la terre ou de la mer.

## Sources et spécifications

| Donnée | Source | Détail |
|---|---|---|
| Météo heure par heure, lever/coucher du soleil | [Open-Meteo Forecast API](https://open-meteo.com/en/docs) | Meilleur modèle choisi automatiquement selon la zone ; 7 jours ; température, ressenti, pluie, code météo, CAPE, vent, rafales, UV, visibilité |
| Vagues, houles, eau, marée, courant | [Open-Meteo Marine API](https://open-meteo.com/en/docs/marine-weather-api) | `wave_*`, `swell_wave_*`, `secondary_swell_*`, `wind_wave_height`, `sea_surface_temperature`, `sea_level_height_msl` (marée), `ocean_current_*` ; marée/courant à ~8 km ; 8 jours max |
| Spots | OpenStreetMap (ODbL), Wikipédia (CC BY-SA) | Issus des fichiers `server/data/*_osm_wiki_base.json` du projet |
| Carte | Leaflet 1.9.4 (BSD-2), fonds Esri (plan, satellite) et OpenStreetMap | Leaflet est inclus dans la page ; aucune clé |
| Recherche de spots | [Overpass API](https://wiki.openstreetmap.org/wiki/Overpass_API) (OpenStreetMap en direct) | `sport=surfing` + `natural=beach` nommées ; miroirs : overpass.openstreetmap.fr, private.coffee, overpass-api.de, kumi.systems |
| Recherche de lieu | [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) | Villes et lieux du monde entier, sans clé |
| Aube / crépuscule civils | Calcul astronomique (méthode suncalc) | Soleil à −6° |
| Lune, vives-eaux / mortes-eaux | Calcul (cycle de 29,53 j, référence 6/01/2000) | Pic des grandes marées ~1,5 j après nouvelle/pleine lune |
| Pleines / basses mers, heure de marée | Calcul sur la courbe `sea_level_height_msl` | Interpolation parabolique, règle des sixièmes |
| Alerte baïnes | [Préfecture de la Gironde](https://gironde.gouv.fr/contenu/telechargement/43607/298717/file/6ba%c3%afnes+affiche+2017.pdf) | 3 premières h de montante, 3 dernières h de descendante |

Le détail des formules (note /10, alertes, combinaison, puissance) est dans la page : section « Sources et méthode ».

## Licences pour l'association

- **Open-Meteo** : gratuit pour un site d'association **sans publicité ni abonnement**, jusqu'à 10 000 appels par jour, 5 000 par heure, 600 par minute ; données CC BY 4.0 (citer Open-Meteo). Avec de la pub ou une adhésion payante pour accéder au site : abonnement nécessaire.
- **Fonds de carte Esri** : gratuits si l'association a un compte développeur ArcGIS gratuit, ne tire pas de revenus du site (pub, abonnements), reste sous 1 million de tuiles par mois et affiche « Powered by Esri » + les fournisseurs (fait).
- **OpenStreetMap** (spots, trait de côte, fond de carte) : ODbL, citer « © contributeurs OpenStreetMap » (fait).
- **iNaturalist** : observations publiques, citer iNaturalist ; chaque photo a sa propre licence (lien vers l'observation affiché).

## 🔮 Prévisions 48 h sur la carte

Panneau en haut à droite de la carte. Prévisions heure par heure pour maintenant + les 47 heures suivantes (le reste de la journée et le lendemain), sur la zone affichée :
- **Nuages** (gris clair : peu nuageux, gris moyen : nuageux, gris foncé : couvert), **icônes** par zone : ⚡ orage, 🌧️ pluie forte, 🌦️ averses, ☁️ couvert, ⛅ quelques nuages (contour orange : atmosphère orageuse), **Pluie** (mm/h), **Orages** (violet : orage prévu ; orange / jaune : atmosphère orageuse, énergie CAPE), **Vent** (couleurs + flèches avec la vitesse en km/h), **Vagues** (hauteur, en mer).
- ▶ anime les heures à venir ; le curseur permet d'aller à une heure précise.
- Source : Open-Meteo (AROME 1,5 km en France, modèles mondiaux ailleurs ; vagues : modèles de vagues Météo-France / ECMWF). La page interroge une grille de 192 points couvrant la zone affichée et dessine la carte elle-même ; elle se met à jour quand on déplace la carte. Il faut zoomer au moins sur une région.
- Limite : une grille de 192 points sur la zone affichée, donc les détails plus petits que l'écart entre deux points (quelques km quand on est zoomé sur une côte, des dizaines de km sur un pays) sont lissés. Chaque chargement compte dans la limite gratuite d'Open-Meteo (10 000 appels par jour, par appareil).

## 🛰️ Observé : satellite & radar (2 h passées)

Panneau en haut à droite de la carte, sous les prévisions. Couches à cocher, animation des 2 dernières heures (▶ ou curseur), réglage d'opacité :
- **Gros nuages (infrarouge)** : satellite Meteosat, toutes les 15 min (Europe, Afrique, Atlantique). Ciel clair transparent ; nuages en gris ardoise, gros nuages hauts en bleu, sommets très froids (nuages d'orage) en violet.
- **Orages forts** : produit « Convection » de Meteosat, en jaune vif, 15 min.
- **Foudre** : éclairs détectés par le satellite MTG, toutes les 5 min (Europe, Afrique).
- **Pluie (radar)** : RainViewer, 2 dernières heures, uniquement là où il existe des radars ; détail limité.
- **Nuages, monde entier** : une image toutes les 3 h.
Sources : EUMETSAT EUMETView (public, gratuit, sans clé) et RainViewer (gratuit pour un usage associatif, mention « Weather data by RainViewer » obligatoire, affichée). Le produit « orages qui se développent vite » d'EUMETSAT n'est pas utilisé : il a environ 3 h de retard.

## Signaler des méduses

Dans la fiche, bloc méduses : boutons **iNaturalist** (compte gratuit, photo + lieu ; l'observation remonte ensuite automatiquement dans la page), **Meduseo** (signalement participatif ouvert à tous, mais pas d'accès public à leurs données : non relu par la page) et **Meduse (ACRI)** (sciences participatives).

## Page ouverte comme fichier (double-clic) : ce qui change

Les serveurs Overpass d'OpenStreetMap refusent les pages ouvertes comme fichier (erreur CORS / 403). La page ne les appelle donc plus dans ce cas :
- orientation de la plage : estimée par la houle (au lieu du trait de côte) ;
- postes de secours à proximité : non vérifiés ;
- recherche 🔎 : plages nommées via Nominatim (pas les objets « spot de surf »).
Tout cela revient automatiquement quand la page est mise en ligne (site de l'association). Parkings, météo, mer, méduses, Wikipédia : fonctionnent dans les deux cas.

## Limites à connaître

- Les serveurs publics OpenStreetMap (Overpass) sont parfois saturés : la page essaie plusieurs serveurs, sinon réessaie une minute plus tard.
- Données : Open-Meteo (gratuit, sans clé, usage non commercial). Pour un usage commercial, il faut un abonnement Open-Meteo.
- **Marées** : calculées à partir du niveau de la mer modélisé (~8 km). Comparé aux horaires officiels de Capbreton du 2 décembre 2026, le modèle donne le bon marnage mais avec environ 30 minutes d'avance. Moins fiable dans les baies, estuaires et le bassin d'Arcachon. Pour la sécurité ou la navigation, utilise l'annuaire du SHOM.
- **Vives-eaux / mortes-eaux** : estimées à partir de la phase de la lune (pas de coefficient officiel).
- **Courants** : seul le courant au large est modélisé. Les courants de baïne / d'arrachement ne le sont pas ; l'alerte se base sur l'heure de marée (3 premières heures de la montante, 3 dernières de la descendante).
- La note /10 est une aide générale : chaque spot a ses propres conditions idéales.

L'ancienne application React (dossier parent, `npm run dev`) n'est pas modifiée.
