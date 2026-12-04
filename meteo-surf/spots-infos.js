/* Fiches de spots complétées à la main (association).
   Clé = identifiant du spot, affiché dans sa fiche (« Identifiant du spot »), ex. "osm:node/10296424040".
   Champs (tous facultatifs sauf source) :
     niveau         : "debutant" | "intermediaire" | "confirme" | "expert"
     fond           : "Sable" | "Récif / roche" | "Galets" | "Sable et roche"
     meilleureMaree : "Toutes marées" | "Basse mer" | "Mi-marée montante" | "Mi-marée descendante" | "Mi-marée" | "Pleine mer"
     orientation    : direction de la mer vue de la plage, en degrés (270 = ouest)
     surveillance   : "surveille" | "saisonnier" | "non_surveille"
     periode, notes, source, date
   Le plus simple : compléter les fiches dans la page, puis « 💾 Fiches complétées » et remplacer ce fichier. */
window.SPOT_INFOS = {};
