/* surf-rules.js — moteurs Atlas Surf d'origine (src/utils/jellyfish.ts, difficulty.ts, lifeguard.ts, countries.ts) compilés pour le navigateur + couche observations iNaturalist. Ne pas modifier ici : modifier src/surf-rules-entry.ts ou src/utils/*.ts puis recompiler (voir LISEZMOI). */
var SurfRules = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // rules-entry.ts
  var rules_entry_exports = {};
  __export(rules_entry_exports, {
    COUNTRIES: () => COUNTRIES,
    DIFFICULTY_META: () => DIFFICULTY_META,
    INAT_TAXA: () => INAT_TAXA,
    JELLYFISH_META: () => JELLYFISH_META,
    LIFEGUARD_META: () => LIFEGUARD_META,
    USABILITY_META: () => USABILITY_META,
    applyObservations: () => applyObservations,
    assessJellyfishRisk: () => assessJellyfishRisk,
    assessSpot: () => assessSpot,
    assessSpotDifficulty: () => assessSpotDifficulty,
    assessSpotLifeguard: () => assessSpotLifeguard,
    assessSpotUsability: () => assessSpotUsability,
    buildExternalLinks: () => buildExternalLinks,
    buildMarine: () => buildMarine,
    exportSpotsToCsv: () => exportSpotsToCsv,
    fetchExternalInfo: () => fetchExternalInfo,
    fetchJellyObservations: () => fetchJellyObservations,
    fetchWikipediaFranceSpots: () => fetchWikipediaFranceSpots,
    findDuplicate: () => findDuplicate,
    formatCoords: () => formatCoords,
    getJellyfishBioregion: () => getJellyfishBioregion,
    haversineMeters: () => haversineMeters,
    inferCountryAndZone: () => inferCountryAndZone,
    inferFrenchCoastalZone: () => inferFrenchCoastalZone,
    isValidSurfSpotCoordinates: () => isValidSurfSpotCoordinates,
    isWithinMetropolitanFrance: () => isWithinMetropolitanFrance,
    todayLevel: () => todayLevel
  });

  // utils/jellyfish.ts
  var JELLYFISH_META = {
    faible: {
      label: "Risque faible",
      shortLabel: "Faible",
      badgeBg: "bg-emerald-50 border-emerald-200",
      badgeText: "text-emerald-800",
      dotColor: "#22c55e",
      order: 1
    },
    modere: {
      label: "Risque mod\xE9r\xE9",
      shortLabel: "Mod\xE9r\xE9",
      badgeBg: "bg-amber-50 border-amber-200",
      badgeText: "text-amber-800",
      dotColor: "#eab308",
      order: 2
    },
    eleve: {
      label: "Risque \xE9lev\xE9",
      shortLabel: "\xC9lev\xE9",
      badgeBg: "bg-orange-50 border-orange-200",
      badgeText: "text-orange-800",
      dotColor: "#f97316",
      order: 3
    },
    critique: {
      label: "Risque critique",
      shortLabel: "Critique",
      badgeBg: "bg-rose-50 border-rose-200",
      badgeText: "text-rose-800",
      dotColor: "#ef4444",
      order: 4
    },
    inconnu: {
      label: "Non \xE9valu\xE9",
      shortLabel: "Inconnu",
      badgeBg: "bg-slate-100 border-slate-200",
      badgeText: "text-slate-600",
      dotColor: "#94a3b8",
      order: 5
    }
  };
  var USABILITY_META = {
    favorable: {
      label: "Spot utilisable",
      shortLabel: "Utilisable",
      badgeBg: "bg-emerald-50 border-emerald-200",
      badgeText: "text-emerald-800"
    },
    prudence: {
      label: "Prudence requise",
      shortLabel: "Prudence",
      badgeBg: "bg-amber-50 border-amber-200",
      badgeText: "text-amber-800"
    },
    deconseille: {
      label: "D\xE9conseill\xE9",
      shortLabel: "D\xE9conseill\xE9",
      badgeBg: "bg-rose-50 border-rose-200",
      badgeText: "text-rose-800"
    },
    a_evaluer: {
      label: "Conditions \xE0 charger",
      shortLabel: "\xC0 \xE9valuer",
      badgeBg: "bg-slate-100 border-slate-200",
      badgeText: "text-slate-600"
    }
  };
  var SPECIES_CATALOG = {
    pelagia: {
      scientificName: "Pelagia noctiluca",
      commonName: "M\xE9duse p\xE9lagique",
      stingSeverity: "elevee",
      summary: "Tr\xE8s urticante ; cycle holoplanctonique favoris\xE9 par les eaux chaudes (\u2265 19\u201320 \xB0C), la stratification et les vents rabattants."
    },
    physalia: {
      scientificName: "Physalia physalis",
      commonName: "Gal\xE8re portugaise (Physalie)",
      stingSeverity: "extreme",
      summary: "Extr\xEAmement urticante ; flotteur pouss\xE9 vers les plages par les vents soutenus du large (Atlantique, Maroc, Australie)."
    },
    bluebottle: {
      scientificName: "Physalia utriculus",
      commonName: "Bluebottle (Physalie pacifique)",
      stingSeverity: "elevee",
      summary: "Tr\xE8s fr\xE9quente en \xE9t\xE9 austral sur la c\xF4te Est australienne et \xE0 Hawa\xEF par vents onshore."
    },
    chironex: {
      scientificName: "Chironex fleckeri / Cubozoaires",
      commonName: "Cube-m\xE9duse / Box Jellyfish",
      stingSeverity: "extreme",
      summary: "Danger grave en eaux tropicales chaudes d\u2019Australie du Nord et d\u2019Indo-Pacifique durant la saison humide."
    },
    rhizostoma: {
      scientificName: "Rhizostoma octopus",
      commonName: "M\xE9duse chou-fleur",
      stingSeverity: "faible",
      summary: "Peu urticante ; abondante en \xE9t\xE9 et d\xE9but d\u2019automne sur la fa\xE7ade atlantique, la Manche et la M\xE9diterran\xE9e."
    },
    chrysaora: {
      scientificName: "Chrysaora hysoscella / fuscescens",
      commonName: "M\xE9duse rayonn\xE9e / Sea Nettle",
      stingSeverity: "moderee",
      summary: "Moyennement urticante ; prolif\xE8re durant le r\xE9chauffement estival des eaux temp\xE9r\xE9es."
    },
    aurelia: {
      scientificName: "Aurelia aurita",
      commonName: "M\xE9duse lune",
      stingSeverity: "non_urticante",
      summary: "Tr\xE8s peu urticante ; essaims estivaux lorsque l\u2019eau d\xE9passe ~15\u201316 \xB0C et que la mer est calme."
    },
    cyanea: {
      scientificName: "Cyanea lamarckii",
      commonName: "M\xE9duse bleue",
      stingSeverity: "moderee",
      summary: "Mod\xE9r\xE9ment urticante ; pr\xE9sente en Manche, Mer du Nord et \xEEles Britanniques au printemps-\xE9t\xE9."
    },
    velella: {
      scientificName: "Velella velella",
      commonName: "V\xE9lelle",
      stingSeverity: "non_urticante",
      summary: "Non dangereuse ; \xE9chouages massifs pouss\xE9s par les coups de vent printaniers ou automnaux."
    },
    carybdea: {
      scientificName: "Carybdea alata",
      commonName: "Cubom\xE9duse d\u2019Hawa\xEF",
      stingSeverity: "elevee",
      summary: "Piq\xFBres douloureuses ; afflux r\xE9guliers sur Oahu et Maui environ 8 \xE0 10 jours apr\xE8s la pleine lune."
    },
    nomurai: {
      scientificName: "Nemopilema nomurai",
      commonName: "M\xE9duse g\xE9ante de Nomura",
      stingSeverity: "moderee",
      summary: "Pullulations fin d\u2019\xE9t\xE9\u2013automne autour du Japon dans les courants chauds."
    }
  };
  function getJellyfishBioregion(lat, lng, countryCode) {
    const isFrenchOrEastMed = lat >= 35 && lat <= 45.8 && lng > 2.2 && lng <= 36;
    const isSpanishMed = lat >= 35.5 && lat <= 42.5 && (lat < 37.5 && lng >= -5.3 && lng <= 2.2 || lat >= 37.5 && lng >= -1 && lng <= 2.2);
    if (isFrenchOrEastMed || isSpanishMed) {
      return {
        id: "mediterranee",
        basinName: "M\xE9diterran\xE9e",
        warmThresholdC: 19.5,
        peakMonths: [5, 6, 7, 8, 9, 10],
        shoulderMonths: [4, 11],
        seasonPeak: "Mai \u2013 Octobre (Pelagia & chaleur)",
        windDriftSensitive: true,
        speciesKeys: ["pelagia", "rhizostoma", "velella"]
      };
    }
    if (countryCode === "AU" && lat > -26.5) {
      return {
        id: "au_tropical",
        basinName: "Australie Tropicale (Stinger Zone)",
        warmThresholdC: 24.5,
        peakMonths: [11, 12, 1, 2, 3, 4, 5],
        shoulderMonths: [10],
        seasonPeak: "Novembre \u2013 Mai (Saison des cubozoaires)",
        windDriftSensitive: true,
        speciesKeys: ["chironex", "bluebottle"]
      };
    }
    if (countryCode === "AU") {
      return {
        id: "au_temperate",
        basinName: "Australie Temp\xE9r\xE9e (NSW / VIC / WA)",
        warmThresholdC: 20,
        peakMonths: [12, 1, 2, 3],
        shoulderMonths: [11, 4],
        seasonPeak: "D\xE9cembre \u2013 Mars (\xC9t\xE9 austral & Bluebottles)",
        windDriftSensitive: true,
        speciesKeys: ["bluebottle", "chrysaora"]
      };
    }
    if (countryCode === "ID" || Math.abs(lat) < 16 && lng > 75 && lng < 145) {
      return {
        id: "indo_pacific",
        basinName: "Indo-Pacifique Tropical",
        warmThresholdC: 26.5,
        peakMonths: [11, 12, 1, 2, 3, 4],
        shoulderMonths: [5, 6, 9, 10],
        seasonPeak: "Saison humide & eaux chaudes (> 27 \xB0C)",
        windDriftSensitive: true,
        speciesKeys: ["chironex", "bluebottle", "pelagia"]
      };
    }
    if (countryCode === "US" && lat < 25 && lng < -150) {
      return {
        id: "hawaii",
        basinName: "Pacifique Central (Hawa\xEF)",
        warmThresholdC: 24.5,
        peakMonths: [6, 7, 8, 9, 10],
        shoulderMonths: [4, 5, 11, 12],
        seasonPeak: "Toute l\u2019ann\xE9e (cycles lunaires + aliz\xE9s)",
        windDriftSensitive: true,
        speciesKeys: ["bluebottle", "carybdea"]
      };
    }
    if (lat >= 48.2 && lat <= 61 && lng >= -12 && lng <= 10) {
      return {
        id: "manche_nord",
        basinName: "Manche, Mer du Nord & \xCEles Britanniques",
        warmThresholdC: 15.5,
        peakMonths: [6, 7, 8, 9],
        shoulderMonths: [5, 10],
        seasonPeak: "Juin \u2013 Septembre",
        windDriftSensitive: false,
        speciesKeys: ["aurelia", "cyanea", "rhizostoma", "chrysaora"]
      };
    }
    if (["FR", "ES", "PT"].includes(countryCode) || lat >= 35 && lat < 48.2 && lng >= -12 && lng <= 0) {
      return {
        id: "atlantique_ne",
        basinName: "Golfe de Gascogne & Atlantique Ib\xE9rique",
        warmThresholdC: 18,
        peakMonths: [6, 7, 8, 9],
        shoulderMonths: [5, 10],
        seasonPeak: "\xC9t\xE9 (m\xE9duses) & coups de vent Ouest (Physalie)",
        windDriftSensitive: true,
        speciesKeys: ["physalia", "rhizostoma", "chrysaora", "velella"]
      };
    }
    if (countryCode === "MA" || lat >= 26 && lat < 36 && lng >= -20 && lng < -5) {
      return {
        id: "maroc_canaries",
        basinName: "Atlantique Maroc & Canaries",
        warmThresholdC: 19,
        peakMonths: [6, 7, 8, 9, 10],
        shoulderMonths: [4, 5, 11],
        seasonPeak: "Juin \u2013 Octobre (+ d\xE9rives Physalia)",
        windDriftSensitive: true,
        speciesKeys: ["pelagia", "physalia", "velella"]
      };
    }
    if (countryCode === "JP") {
      return {
        id: "japan",
        basinName: "Pacifique Nord-Ouest (Japon)",
        warmThresholdC: 21,
        peakMonths: [7, 8, 9, 10],
        shoulderMonths: [6, 11],
        seasonPeak: "Juillet \u2013 Octobre (fin d\u2019\xE9t\xE9)",
        windDriftSensitive: true,
        speciesKeys: ["nomurai", "chrysaora", "aurelia"]
      };
    }
    if (["US", "PE", "CL", "CR"].includes(countryCode)) {
      const isTropicalAmericas = Math.abs(lat) < 20;
      return {
        id: isTropicalAmericas ? "pacifique_tropical" : "pacifique_tempere",
        basinName: isTropicalAmericas ? "Pacifique Tropical (Am\xE9rique Centrale)" : "Pacifique Est (Californie / P\xE9rou)",
        warmThresholdC: isTropicalAmericas ? 25 : 17,
        peakMonths: isTropicalAmericas ? [5, 6, 7, 8, 9, 10] : [7, 8, 9, 10],
        shoulderMonths: isTropicalAmericas ? [4, 11] : [6, 11],
        seasonPeak: isTropicalAmericas ? "Mai \u2013 Octobre (saison humide & houles Sud)" : "Juillet \u2013 Octobre (rel\xE2chement de l\u2019upwelling)",
        windDriftSensitive: true,
        speciesKeys: isTropicalAmericas ? ["physalia", "chrysaora"] : ["chrysaora", "velella", "pelagia"]
      };
    }
    return {
      id: "southern_atlantic",
      basinName: countryCode === "ZA" ? "Afrique du Sud (Atlantique & Indien)" : countryCode === "BR" ? "Atlantique Sud (Br\xE9sil)" : "Oc\xE9an Temp\xE9r\xE9 / Subtropical",
      warmThresholdC: countryCode === "BR" ? 23 : 17.5,
      peakMonths: lat < 0 ? [12, 1, 2, 3, 4] : [6, 7, 8, 9],
      shoulderMonths: lat < 0 ? [11, 5] : [5, 10],
      seasonPeak: lat < 0 ? "D\xE9cembre \u2013 Avril (\xC9t\xE9 austral)" : "Juin \u2013 Septembre",
      windDriftSensitive: true,
      speciesKeys: ["physalia", "chrysaora", "pelagia"]
    };
  }
  function getRegionalJellyfishThresholdC(lat, lng, countryCode) {
    return getJellyfishBioregion(lat, lng, countryCode).warmThresholdC;
  }
  var NEGATED_JELLYFISH_RE = /(aucune?\s+méduse|pas\s+de\s+méduses?|sans\s+méduses?|no\s+jellyfish|jellyfish[\s-]?free)/i;
  var POSITIVE_JELLYFISH_RE = /(méduse|méduses|meduse|meduses|jellyfish|bluebottle|blue\s*bottles|stinger|stingers|box\s*jelly|physali[ae]|galère\s+portugaise|pelagia|chrysaora|piqûre\s+de\s+méduse|stung\s+by)/i;
  function assessJellyfishRisk(input) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l;
    const bioregion = getJellyfishBioregion(input.lat, input.lng, input.countryCode);
    const month = (_a = input.month) != null ? _a : (/* @__PURE__ */ new Date()).getUTCMonth() + 1;
    const species = bioregion.speciesKeys.map((k) => SPECIES_CATALOG[k]).filter((s) => Boolean(s));
    const reasons = [];
    let score = 0;
    let observedFromReviews = false;
    const textEntries = [
      (_c = (_b = input.osmTags) == null ? void 0 : _b.note) != null ? _c : "",
      (_e = (_d = input.osmTags) == null ? void 0 : _d.description) != null ? _e : "",
      (_f = input.wikipediaExtract) != null ? _f : "",
      (_g = input.googleEditorialSummary) != null ? _g : "",
      ...((_h = input.googleReviews) != null ? _h : []).map((r) => r.text)
    ].filter(Boolean);
    const combinedText = textEntries.join(" ");
    const hasNegatedMention = NEGATED_JELLYFISH_RE.test(combinedText);
    const hasPositiveMention = POSITIVE_JELLYFISH_RE.test(combinedText) && !hasNegatedMention;
    if (hasPositiveMention) {
      observedFromReviews = true;
      score += 36;
      reasons.push(
        "Signalement ou mention explicite de m\xE9duses / physalies dans les avis Google ou sources v\xE9rifi\xE9es"
      );
    } else if (hasNegatedMention) {
      observedFromReviews = true;
      score -= 15;
      reasons.push(
        "Absence de m\xE9duses explicitement mentionn\xE9e dans les avis r\xE9cents"
      );
    }
    const isPeakSeason = bioregion.peakMonths.includes(month);
    const isShoulderSeason = bioregion.shoulderMonths.includes(month);
    if (isPeakSeason) {
      score += 22;
      reasons.push(
        `P\xE9riode de prolif\xE9ration saisonni\xE8re (${bioregion.basinName} : ${bioregion.seasonPeak})`
      );
    } else if (isShoulderSeason) {
      score += 12;
      reasons.push(
        `Saison interm\xE9diaire (${bioregion.basinName} : ${bioregion.seasonPeak})`
      );
    } else {
      score += 4;
      reasons.push(
        `Hors pic saisonnier principal (${bioregion.basinName} \u2014 ${bioregion.seasonPeak})`
      );
    }
    const marine = input.marine;
    const hasLiveOceanData = Boolean(
      marine && (marine.seaSurfaceTempC !== null || marine.sst5DayMeanC !== null || marine.windSpeedKmh !== null)
    );
    if (hasLiveOceanData && marine) {
      const sstRef = (_i = marine.sst5DayMeanC) != null ? _i : marine.seaSurfaceTempC;
      if (sstRef !== null) {
        const deltaFromThreshold = sstRef - bioregion.warmThresholdC;
        if (deltaFromThreshold >= 2.5) {
          score += 28;
          reasons.push(
            `Eau tr\xE8s chaude sur 5 jours (${sstRef.toFixed(1)} \xB0C vs seuil biologique ${bioregion.warmThresholdC} \xB0C) \u2014 m\xE9tabolisme et reproduction favoris\xE9s`
          );
        } else if (deltaFromThreshold >= 0) {
          score += 18;
          reasons.push(
            `Temp\xE9rature moyenne 5 jours au-dessus du seuil de prolif\xE9ration (${sstRef.toFixed(1)} \xB0C \u2265 ${bioregion.warmThresholdC} \xB0C)`
          );
        } else if (deltaFromThreshold >= -2) {
          score += 8;
          reasons.push(
            `Temp\xE9rature de surface mod\xE9r\xE9e (${sstRef.toFixed(1)} \xB0C, proche du seuil ${bioregion.warmThresholdC} \xB0C)`
          );
        } else {
          reasons.push(
            `Eau fra\xEEche sur 5 jours (${sstRef.toFixed(1)} \xB0C < ${bioregion.warmThresholdC} \xB0C), limitant la prolif\xE9ration planctonique`
          );
        }
      }
      if (marine.consecutiveWarmDays !== null && marine.consecutiveWarmDays >= 3) {
        score += 10;
        reasons.push(
          `S\xE9quence persistante de ${marine.consecutiveWarmDays} jours cons\xE9cutifs au-dessus du seuil thermique (stratification favorable)`
        );
      }
      if (marine.sstTrend5DayC !== null && marine.sstTrend5DayC >= 0.7) {
        score += 8;
        reasons.push(
          `R\xE9chauffement rapide de l\u2019eau sur 5 jours (+${marine.sstTrend5DayC.toFixed(1)} \xB0C)`
        );
      }
      if (bioregion.windDriftSensitive && marine.onshoreWindDays !== null && marine.onshoreWindDays >= 3) {
        score += 12;
        reasons.push(
          `Vents rabattants/soutenus sur ${marine.onshoreWindDays} jours favorisant la d\xE9rive c\xF4ti\xE8re (Physalia / Pelagia)`
        );
      } else if (bioregion.windDriftSensitive && marine.windSpeedKmh !== null && marine.windSpeedKmh >= 24) {
        score += 8;
        reasons.push(
          `Vent soutenu (${marine.windSpeedKmh.toFixed(0)} km/h) pouvant pousser des organismes flottants vers le rivage`
        );
      }
      if (marine.waveHeightMeters !== null && marine.waveHeightMeters >= 2.5) {
        score -= 8;
        reasons.push(
          `Forte houle (${marine.waveHeightMeters.toFixed(1)} m) tendant \xE0 disperser les essaims fragiles en surface`
        );
      }
    } else {
      reasons.push(
        "Temp\xE9rature de l\u2019eau multi-jours (SST) non encore charg\xE9e \u2014 estimation bas\xE9e sur le bassin marin, la saison et les avis."
      );
    }
    const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
    let riskLevel;
    if (!hasLiveOceanData && !observedFromReviews) {
      riskLevel = isPeakSeason ? "modere" : "faible";
    } else if (clampedScore >= 72) {
      riskLevel = "critique";
    } else if (clampedScore >= 48) {
      riskLevel = "eleve";
    } else if (clampedScore >= 24) {
      riskLevel = "modere";
    } else {
      riskLevel = "faible";
    }
    const confidence = hasLiveOceanData && observedFromReviews ? "elevee" : hasLiveOceanData || observedFromReviews ? "moyenne" : "faible";
    const meta = JELLYFISH_META[riskLevel];
    return {
      riskLevel,
      label: meta.label,
      shortLabel: meta.shortLabel,
      score: clampedScore,
      confidence,
      basinName: bioregion.basinName,
      seasonPeak: bioregion.seasonPeak,
      waterTempC: (_j = marine == null ? void 0 : marine.seaSurfaceTempC) != null ? _j : null,
      sst5DayMeanC: (_k = marine == null ? void 0 : marine.sst5DayMeanC) != null ? _k : null,
      warmStreakDays: (_l = marine == null ? void 0 : marine.consecutiveWarmDays) != null ? _l : null,
      dominantSpecies: species,
      observedFromReviews,
      hasLiveOceanData,
      reasons
    };
  }
  function assessSpotUsability(input) {
    var _a;
    const { difficulty, lifeguard, jellyfish, marine } = input;
    const reasons = [];
    if (!marine || marine.waveHeightMeters === null) {
      if (jellyfish.riskLevel === "critique" || jellyfish.riskLevel === "eleve") {
        reasons.push(
          `Risque m\xE9duses ${jellyfish.shortLabel.toLowerCase()} signal\xE9 (${jellyfish.basinName}).`
        );
        return {
          status: "prudence",
          ...USABILITY_META.prudence,
          reasons
        };
      }
      reasons.push(
        "Houle, vent et SST en direct non encore charg\xE9s \u2014 cliquez sur \xAB Actualiser m\xE9t\xE9o & m\xE9duses \xBB ou ouvrez la fiche."
      );
      return {
        status: "a_evaluer",
        ...USABILITY_META.a_evaluer,
        reasons
      };
    }
    const h = marine.waveHeightMeters;
    const wind = (_a = marine.windSpeedKmh) != null ? _a : 0;
    if (jellyfish.riskLevel === "critique") {
      reasons.push(
        "Risque m\xE9duses critique (temp\xE9rature / d\xE9rive / signalements)."
      );
      return { status: "deconseille", ...USABILITY_META.deconseille, reasons };
    }
    if (h >= 4 && difficulty.level !== "expert") {
      reasons.push(
        `Houle tr\xE8s puissante (${h.toFixed(1)} m) d\xE9passant le profil ${difficulty.label}.`
      );
      return { status: "deconseille", ...USABILITY_META.deconseille, reasons };
    }
    let prudence = false;
    if (h < 0.35) {
      prudence = true;
      reasons.push(`Vagues tr\xE8s faibles (${h.toFixed(1)} m) \u2014 mer quasi plate.`);
    } else {
      reasons.push(`Houle surfable observ\xE9e (${h.toFixed(1)} m).`);
    }
    if (wind >= 38) {
      prudence = true;
      reasons.push(`Vent fort (${wind.toFixed(0)} km/h) d\xE9gradant le plan d\u2019eau.`);
    }
    if (jellyfish.riskLevel === "eleve" || jellyfish.riskLevel === "modere") {
      prudence = true;
      reasons.push(
        `Risque m\xE9duses ${jellyfish.shortLabel.toLowerCase()} (${jellyfish.score}/100) \u2014 combinaison int\xE9grale recommand\xE9e.`
      );
    } else {
      reasons.push("Risque m\xE9duses faible selon les conditions actuelles.");
    }
    if (lifeguard.status === "non_surveille") {
      reasons.push("Plage d\xE9clar\xE9e non surveill\xE9e (MNS absent).");
    }
    const status = prudence ? "prudence" : "favorable";
    return {
      status,
      ...USABILITY_META[status],
      reasons
    };
  }

  // utils/lifeguard.ts
  var LIFEGUARD_META = {
    surveille: {
      label: "Surveill\xE9 (MNS)",
      shortLabel: "Surveill\xE9",
      badgeBg: "bg-teal-50 border-teal-200",
      badgeText: "text-teal-800"
    },
    saisonnier: {
      label: "Surveillance saisonni\xE8re",
      shortLabel: "Saisonnier",
      badgeBg: "bg-cyan-50 border-cyan-200",
      badgeText: "text-cyan-800"
    },
    non_surveille: {
      label: "Non surveill\xE9",
      shortLabel: "Non surveill\xE9",
      badgeBg: "bg-rose-50 border-rose-200",
      badgeText: "text-rose-800"
    },
    non_renseigne: {
      label: "Non renseign\xE9",
      shortLabel: "Non renseign\xE9",
      badgeBg: "bg-slate-100 border-slate-200",
      badgeText: "text-slate-600"
    }
  };
  function buildLifeguard(status, operator, period, evidence) {
    const meta = LIFEGUARD_META[status];
    return {
      status,
      label: meta.label,
      shortLabel: meta.shortLabel,
      operator,
      period,
      evidence
    };
  }
  function assessSpotLifeguard(input) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n;
    const tags = (_a = input.osmTags) != null ? _a : {};
    const evidence = [];
    const lifeguardTag = ((_b = tags.lifeguard) != null ? _b : "").trim().toLowerCase();
    const supervisedTag = ((_c = tags.supervised) != null ? _c : "").trim();
    const supervisedLower = supervisedTag.toLowerCase();
    const seasonalSup = ((_d = tags["seasonal:supervised"]) != null ? _d : "").trim();
    const lifeguardHours = (tags["opening_hours:lifeguard"] || tags["lifeguard:period"] || (supervisedTag && !["yes", "no", "interval", "seasonal"].includes(supervisedLower) ? supervisedTag : "") || tags.opening_hours || seasonalSup || "").trim();
    const operatorRaw = ((_e = tags.operator) != null ? _e : "").trim();
    const isRescueOperator = /\b(mns|crs|snsm|secours|sauvetage|ma[îi]tre|mairie)\b/i.test(
      operatorRaw
    );
    const operator = operatorRaw && isRescueOperator ? operatorRaw : null;
    if (supervisedLower === "no" || lifeguardTag === "no") {
      evidence.push(
        `Tag OpenStreetMap explicite (${supervisedLower === "no" ? "supervised=no" : "lifeguard=no"})`
      );
      return buildLifeguard("non_surveille", null, null, evidence);
    }
    const hasPositiveOsm = lifeguardTag === "yes" || lifeguardTag === "seasonal" || lifeguardTag === "tower" || supervisedLower === "yes" || supervisedLower === "interval" || supervisedLower === "seasonal" || Boolean(supervisedTag) && supervisedLower !== "no" || tags.emergency === "lifeguard_tower" || tags.emergency === "lifeguard";
    if (hasPositiveOsm) {
      if (tags.lifeguard) {
        evidence.push(`Tag OpenStreetMap lifeguard=${tags.lifeguard}`);
      }
      if (tags.supervised) {
        evidence.push(`Tag OpenStreetMap supervised=${tags.supervised}`);
      }
      if (tags.emergency) {
        evidence.push(`\xC9quipement OSM : ${tags.emergency}`);
      }
      if (operator) {
        evidence.push(`Op\xE9rateur d\xE9clar\xE9 OSM : ${operator}`);
      }
      if (lifeguardHours) {
        evidence.push(`P\xE9riode / horaires v\xE9rifi\xE9s : ${lifeguardHours}`);
      }
      const looksSeasonal = lifeguardTag === "seasonal" || supervisedLower === "seasonal" || supervisedLower === "interval" || Boolean(seasonalSup) || Boolean(lifeguardHours) || /en saison|en été|juillet|ao[ûu]t|jun|jul|aug|sep|summer/i.test(
        `${(_f = tags.description) != null ? _f : ""} ${(_g = tags.note) != null ? _g : ""}`
      );
      return buildLifeguard(
        looksSeasonal ? "saisonnier" : "surveille",
        operator,
        lifeguardHours || null,
        evidence
      );
    }
    const posts = (_h = input.nearbyLifeguardPosts) != null ? _h : [];
    if (posts.length > 0) {
      const closest = [...posts].sort(
        (a, b) => a.distanceMeters - b.distanceMeters
      )[0];
      evidence.push(
        `Poste de secours OpenStreetMap d\xE9tect\xE9 \xE0 ${Math.round(
          closest.distanceMeters
        )} m (${closest.name}, ${closest.osmType}/${closest.osmId})`
      );
      if (closest.operator) {
        evidence.push(`Op\xE9rateur du poste de secours : ${closest.operator}`);
      }
      if (closest.openingHours) {
        evidence.push(`Horaires du poste : ${closest.openingHours}`);
      }
      return buildLifeguard(
        closest.openingHours ? "saisonnier" : "surveille",
        (_i = closest.operator) != null ? _i : operator,
        (_j = closest.openingHours) != null ? _j : null,
        evidence
      );
    }
    const textCorpus = [
      (_k = tags.description) != null ? _k : "",
      (_l = tags.note) != null ? _l : "",
      (_m = input.wikipediaExtract) != null ? _m : "",
      ...((_n = input.googleReviews) != null ? _n : []).map((r) => r.text)
    ].join(" ").trim();
    if (textCorpus) {
      if (/non[\s-]?surveillée?s?|sans surveillance|aucun poste de secours|baignade non surveillée/i.test(
        textCorpus
      )) {
        evidence.push(
          "Mention v\xE9rifi\xE9e de plage non surveill\xE9e dans les sources textuelles"
        );
        return buildLifeguard("non_surveille", null, null, evidence);
      }
      if (/plage surveillée|baignade surveillée|poste de secours|ma[îi]tres?[\s-]?nageurs?|sauveteurs?|\bmns\b|\bcrs\b|\bsnsm\b/i.test(
        textCorpus
      )) {
        const seasonalText = /en été|en saison|estivale|juillet|ao[ûu]t|juin à septembre/i.test(
          textCorpus
        );
        evidence.push(
          "Mention v\xE9rifi\xE9e de surveillance ou de poste de secours (OSM / Wikip\xE9dia / avis Google)"
        );
        return buildLifeguard(
          seasonalText ? "saisonnier" : "surveille",
          /\bmns\b/i.test(textCorpus) ? "MNS" : operator,
          seasonalText ? "Saison estivale (selon description)" : null,
          evidence
        );
      }
    }
    return buildLifeguard("non_renseigne", null, null, [
      "Aucune donn\xE9e v\xE9rifi\xE9e de surveillance MNS trouv\xE9e dans les tags OpenStreetMap, Wikip\xE9dia ou avis Google charg\xE9s."
    ]);
  }

  // utils/difficulty.ts
  var DIFFICULTY_META = {
    debutant: {
      label: "D\xE9butant",
      shortLabel: "D\xE9butant",
      pinColor: "#059669",
      pinBorder: "#065F46",
      badgeBg: "bg-emerald-50 border-emerald-200",
      badgeText: "text-emerald-800",
      order: 1
    },
    intermediaire: {
      label: "Interm\xE9diaire",
      shortLabel: "Interm\xE9diaire",
      pinColor: "#0284C7",
      pinBorder: "#075985",
      badgeBg: "bg-sky-50 border-sky-200",
      badgeText: "text-sky-800",
      order: 2
    },
    confirme: {
      label: "Confirm\xE9",
      shortLabel: "Confirm\xE9",
      pinColor: "#D97706",
      pinBorder: "#92400E",
      badgeBg: "bg-amber-50 border-amber-200",
      badgeText: "text-amber-800",
      order: 3
    },
    expert: {
      label: "Expert",
      shortLabel: "Expert",
      pinColor: "#DC2626",
      pinBorder: "#991B1B",
      badgeBg: "bg-rose-50 border-rose-200",
      badgeText: "text-rose-800",
      order: 4
    },
    non_classe: {
      label: "Non class\xE9",
      shortLabel: "Non class\xE9",
      pinColor: "#475569",
      pinBorder: "#1E293B",
      badgeBg: "bg-slate-100 border-slate-200",
      badgeText: "text-slate-700",
      order: 5
    }
  };
  function assessSpotDifficulty(input) {
    var _a, _b, _c, _d;
    const tags = (_a = input.osmTags) != null ? _a : {};
    const reasons = [];
    const explicitOsm = (tags["surfing:difficulty"] || tags.difficulty || "").toLowerCase().trim();
    if (explicitOsm) {
      if (/(beginner|easy|green|vert|debutant|débutant)/.test(explicitOsm)) {
        reasons.push(`Tag OpenStreetMap explicite (${explicitOsm})`);
        return buildAssessment("debutant", "elevee", reasons);
      }
      if (/(intermediate|medium|blue|bleu|interm)/.test(explicitOsm)) {
        reasons.push(`Tag OpenStreetMap explicite (${explicitOsm})`);
        return buildAssessment("intermediaire", "elevee", reasons);
      }
      if (/(advanced|hard|red|rouge|confirm)/.test(explicitOsm)) {
        reasons.push(`Tag OpenStreetMap explicite (${explicitOsm})`);
        return buildAssessment("confirme", "elevee", reasons);
      }
      if (/(expert|black|noir|pro|extreme)/.test(explicitOsm)) {
        reasons.push(`Tag OpenStreetMap explicite (${explicitOsm})`);
        return buildAssessment("expert", "elevee", reasons);
      }
    }
    const osmNote = [tags.note, tags.description, tags.wave, tags.whitewater].filter(Boolean).join(" ");
    const reviewsText = ((_b = input.googleReviews) != null ? _b : []).map((r) => r.text).join(" ");
    const corpus = [
      input.name,
      osmNote,
      (_c = input.wikipediaExtract) != null ? _c : "",
      (_d = input.googleEditorialSummary) != null ? _d : "",
      reviewsText
    ].join(" ").toLowerCase();
    let score = 0;
    let signalCount = 0;
    let hasExplicitTextSignal = false;
    if (/(belharra|gros[\s-]?temps|vague géante|big wave|tow-in|haut-fond)/.test(corpus)) {
      score += 4;
      signalCount += 1;
      hasExplicitTextSignal = true;
      reasons.push("Mention v\xE9rifi\xE9e de vague de gros / haut-fond profond");
    } else if (/(expert|très expérimenté|vagues dangereuses|baïnes dangereuses|très puissante)/.test(corpus)) {
      score += 3.5;
      signalCount += 1;
      hasExplicitTextSignal = true;
      reasons.push("Signaux textuels v\xE9rifi\xE9s de vagues puissantes ou courants soutenus");
    }
    if (/(level\s*:\s*vert|débutant|debutant|pour débuter|initiation|vagues douces|petites vagues|idéal pour apprendre|longboard|école de surf|ecole de surf|abrité|spot de repli)/.test(corpus)) {
      score += 1.1;
      signalCount += 1;
      hasExplicitTextSignal = true;
      reasons.push("Mention v\xE9rifi\xE9e adapt\xE9e \xE0 l\u2019initiation, longboard ou spot de repli");
    }
    if (/(intermédiaire|intermediaire|tous niveaux|tout niveau|polyvalent|beaux rouleaux|rouleaux|beach break|bancs de sable)/.test(corpus)) {
      score += 2;
      signalCount += 1;
      hasExplicitTextSignal = true;
      reasons.push("Mention v\xE9rifi\xE9e de vagues r\xE9guli\xE8res adapt\xE9es au niveau interm\xE9diaire");
    }
    if (/(shorebreak|tubulaire|tubes|vagues creuses|vague rapide|compétition|championship|confirmé|confirme|grosse houle|fortes vagues|baïnes|courants|rochers|reef)/.test(corpus)) {
      score += 2.9;
      signalCount += 1;
      hasExplicitTextSignal = true;
      reasons.push("Caract\xE9ristiques techniques document\xE9es (courants, rochers, shorebreak ou houle soutenue)");
    }
    if (!hasExplicitTextSignal && /(spot de surf|plage de surf|surfeurs|\bsurf\b)/.test(corpus)) {
      score += 2;
      signalCount += 1;
      reasons.push("Activit\xE9 surf mentionn\xE9e dans les sources v\xE9rifi\xE9es (niveau interm\xE9diaire par d\xE9faut faute d\u2019indice contraire)");
    }
    if (tags.surface) {
      const surface = tags.surface.toLowerCase();
      if (/(rock|stone|reef|pebbl|shingle|gravel)/.test(surface)) {
        score += 3;
        signalCount += 1;
        reasons.push(`Nature du fond OSM : ${tags.surface} (roche/galets)`);
      } else if (surface === "sand") {
        score += 1.6;
        signalCount += 1;
        reasons.push("Nature du fond OSM : sable (beach break)");
      }
    }
    if (tags.tidal === "yes") {
      score += 2;
      signalCount += 1;
      reasons.push("Zone soumise aux mar\xE9es (tag OSM tidal=yes)");
    }
    if (tags.whitewater === "playspot" || /mascaret/i.test(input.name)) {
      score += 2;
      signalCount += 1;
      reasons.push("Spot fluvial / mascaret document\xE9");
    }
    if (input.marine && input.marine.waveHeightMeters !== null) {
      const h = input.marine.waveHeightMeters;
      if (h >= 2.8) {
        score += 3.5;
        signalCount += 1;
        reasons.push(`Houle observ\xE9e Open-Meteo \xE9lev\xE9e (${h.toFixed(1)} m)`);
      } else if (h >= 1.6) {
        score += 2.5;
        signalCount += 1;
        reasons.push(`Houle observ\xE9e Open-Meteo soutenue (${h.toFixed(1)} m)`);
      } else if (h >= 0.7) {
        score += 1.5;
        signalCount += 1;
        reasons.push(`Houle observ\xE9e Open-Meteo mod\xE9r\xE9e (${h.toFixed(1)} m)`);
      } else {
        score += 1;
        signalCount += 1;
        reasons.push(`Houle observ\xE9e Open-Meteo calme (${h.toFixed(1)} m)`);
      }
    }
    if (signalCount === 0) {
      return buildAssessment("non_classe", "faible", [
        "Aucune donn\xE9e v\xE9rifi\xE9e de difficult\xE9, fond ou avis encore charg\xE9e \u2014 cliquez sur Google Places ou Wikip\xE9dia pour enrichir."
      ]);
    }
    const avg = score / signalCount;
    const confidence = signalCount >= 3 ? "elevee" : signalCount === 2 ? "moyenne" : "faible";
    if (avg < 1.55) {
      return buildAssessment("debutant", confidence, reasons);
    }
    if (avg < 2.35) {
      return buildAssessment("intermediaire", confidence, reasons);
    }
    if (avg < 3.25) {
      return buildAssessment("confirme", confidence, reasons);
    }
    return buildAssessment("expert", confidence, reasons);
  }
  function buildAssessment(level, confidence, reasons) {
    const meta = DIFFICULTY_META[level];
    return {
      level,
      label: meta.label,
      shortLabel: meta.shortLabel,
      confidence,
      reasons
    };
  }
  function haversineMeters(a, b) {
    const R = 6371e3;
    const toRad = (d) => d * Math.PI / 180;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const lat1 = toRad(a.lat);
    const lat2 = toRad(b.lat);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function formatCoords(lat, lng) {
    const latHem = lat >= 0 ? "N" : "S";
    const lngHem = lng >= 0 ? "E" : "O";
    return `${Math.abs(lat).toFixed(5)}\xB0 ${latHem}, ${Math.abs(lng).toFixed(5)}\xB0 ${lngHem}`;
  }
  function exportSpotsToCsv(spots) {
    const header = [
      "Nom",
      "Pays",
      "Zone",
      "Latitude",
      "Longitude",
      "Google_Place_ID",
      "OSM_ID",
      "Difficulte_Moyenne",
      "Confiance",
      "Surveillance_MNS",
      "Operateur_MNS",
      "Horaires_Surveillance",
      "Risque_Meduses",
      "Score_Meduses",
      "Temp_Eau_C",
      "Praticabilite",
      "Note_Google",
      "Nb_Avis_Google",
      "Sources"
    ].join(",");
    const escapeCsv = (val) => {
      const str = val === null || val === void 0 ? "" : String(val);
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };
    const rows = spots.map(
      (s) => {
        var _a, _b, _c, _d;
        return [
          escapeCsv(s.name),
          escapeCsv(s.countryCode),
          escapeCsv(s.coastalZone),
          s.lat.toFixed(6),
          s.lng.toFixed(6),
          escapeCsv(s.googlePlaceId),
          escapeCsv(s.osmId ? `${s.osmType}/${s.osmId}` : null),
          escapeCsv(s.difficulty.label),
          escapeCsv(s.difficulty.confidence),
          escapeCsv(s.lifeguard.label),
          escapeCsv(s.lifeguard.operator),
          escapeCsv(s.lifeguard.period),
          escapeCsv(s.jellyfish.label),
          s.jellyfish.score,
          (_b = (_a = s.jellyfish.sst5DayMeanC) != null ? _a : s.jellyfish.waterTempC) != null ? _b : "",
          escapeCsv(s.usability.label),
          (_c = s.googleRating) != null ? _c : "",
          (_d = s.googleUserRatingCount) != null ? _d : "",
          escapeCsv(s.sources.join(" | "))
        ].join(",");
      }
    );
    return [header, ...rows].join("\n");
  }

  // utils/countries.ts
  var COUNTRIES = [
    {
      code: "WORLD",
      name: "Monde entier",
      nativeName: "Global Surf Atlas",
      language: "fr",
      regionCode: "fr",
      center: { lat: 24, lng: -12 },
      defaultZoom: 2,
      status: "active"
    },
    {
      code: "FR",
      name: "France",
      nativeName: "France m\xE9tropolitaine",
      language: "fr",
      regionCode: "fr",
      center: { lat: 46.4, lng: -1.6 },
      defaultZoom: 6,
      bbox: [41.3, -5.3, 51.2, 9.7],
      status: "active"
    },
    {
      code: "PT",
      name: "Portugal",
      nativeName: "Portugal",
      language: "pt",
      regionCode: "pt",
      center: { lat: 39.4, lng: -9.1 },
      defaultZoom: 7,
      bbox: [36.9, -9.6, 42.2, -6.1],
      status: "active"
    },
    {
      code: "ES",
      name: "Espagne",
      nativeName: "Espa\xF1a & Canarias",
      language: "es",
      regionCode: "es",
      center: { lat: 41.2, lng: -5.5 },
      defaultZoom: 6,
      bbox: [27.5, -18.5, 43.9, 4.5],
      status: "active"
    },
    {
      code: "MA",
      name: "Maroc",
      nativeName: "Maroc",
      language: "fr",
      regionCode: "ma",
      center: { lat: 31.2, lng: -9.5 },
      defaultZoom: 6,
      bbox: [27.5, -13.5, 36, -1],
      status: "active"
    },
    {
      code: "ID",
      name: "Indon\xE9sie",
      nativeName: "Indonesia",
      language: "en",
      regionCode: "id",
      center: { lat: -8.65, lng: 115.2 },
      defaultZoom: 7,
      bbox: [-11.2, 94.5, 6.2, 141],
      status: "active"
    },
    {
      code: "AU",
      name: "Australie",
      nativeName: "Australia",
      language: "en",
      regionCode: "au",
      center: { lat: -30, lng: 145 },
      defaultZoom: 4,
      bbox: [-44, 112.5, -10, 154],
      status: "active"
    },
    {
      code: "US",
      name: "\xC9tats-Unis",
      nativeName: "California & Hawaii",
      language: "en",
      regionCode: "us",
      center: { lat: 28, lng: -138 },
      defaultZoom: 4,
      bbox: [18.5, -161, 49, -66],
      status: "active"
    },
    {
      code: "CR",
      name: "Costa Rica",
      nativeName: "Costa Rica",
      language: "es",
      regionCode: "cr",
      center: { lat: 9.8, lng: -85.2 },
      defaultZoom: 8,
      bbox: [8, -86.2, 11.3, -82.5],
      status: "active"
    },
    {
      code: "ZA",
      name: "Afrique du Sud",
      nativeName: "South Africa",
      language: "en",
      regionCode: "za",
      center: { lat: -33.5, lng: 21.5 },
      defaultZoom: 6,
      bbox: [-35, 16, -26.5, 33],
      status: "active"
    },
    {
      code: "BR",
      name: "Br\xE9sil",
      nativeName: "Brasil",
      language: "pt",
      regionCode: "br",
      center: { lat: -24.5, lng: -45.5 },
      defaultZoom: 6,
      bbox: [-34, -53.5, -2, -34],
      status: "active"
    },
    {
      code: "PE",
      name: "P\xE9rou",
      nativeName: "Per\xFA",
      language: "es",
      regionCode: "pe",
      center: { lat: -9, lng: -79 },
      defaultZoom: 6,
      bbox: [-18.5, -81.5, -3.3, -70],
      status: "active"
    },
    {
      code: "JP",
      name: "Japon",
      nativeName: "Japan",
      language: "en",
      regionCode: "jp",
      center: { lat: 34, lng: 136.5 },
      defaultZoom: 6,
      bbox: [24, 122.5, 45.8, 146],
      status: "active"
    },
    {
      code: "GB",
      name: "Royaume-Uni",
      nativeName: "UK (Cornwall & Wales)",
      language: "en",
      regionCode: "gb",
      center: { lat: 51, lng: -4.5 },
      defaultZoom: 6,
      bbox: [49.8, -6.5, 59, 2],
      status: "active"
    },
    {
      code: "IE",
      name: "Irlande",
      nativeName: "Ireland",
      language: "en",
      regionCode: "ie",
      center: { lat: 53.5, lng: -9 },
      defaultZoom: 7,
      bbox: [51.3, -10.8, 55.5, -5.8],
      status: "active"
    }
  ];
  function isOnFrenchSeaCoast(lat, lng) {
    if (lat >= 43.3 && lat < 43.55 && lng > -1.48 && lng < 2.5) return false;
    if (lat >= 43.55 && lat < 44.55) {
      const maxCoastLng = -1.43 + (lat - 43.55) * 0.22;
      if (lng > maxCoastLng && lng < 2.5) return false;
    }
    if (lat >= 44.55 && lat < 45.55) {
      const maxCoastLng = -1.22 + (lat - 44.55) * 0.11;
      if (lng > maxCoastLng && lng < 2.5) return false;
    }
    if (lat >= 45.55 && lat < 47.05 && lng > -1 && lng < 2.5) return false;
    if (lat >= 47.05 && lat < 47.4 && lng > -2.12 && lng < 2.5) return false;
    if (lat >= 47.4 && lat < 48.6 && lng > -1.9 && lng < 2.5) return false;
    if (lat >= 48.6 && lat < 49.25 && lng > -1.45 && lng < 2.5) return false;
    if (lat >= 49.25 && lat < 49.75 && lng > 0.28 && lng < 2.5) return false;
    if (lat >= 49.75 && lat < 50.05 && lng > 1.5 && lng < 2.6) return false;
    if (lat >= 50.05 && lng > 2.55) return false;
    if (lng >= 2 && lat > 43.78 && lat < 50.1) return false;
    if (lng >= 3.1 && lng < 6.6 && lat > 43.58) return false;
    return true;
  }
  function hasInlandWaterwayTags(tags = {}) {
    if (tags.waterway || tags.whitewater) return true;
    if (tags.water && ["river", "lake", "pond", "reservoir", "canal", "oxbow", "basin"].includes(
      tags.water.toLowerCase()
    )) {
      return true;
    }
    if (tags.natural === "river" || tags.leisure === "swimming_pool" || tags.leisure === "water_park") {
      return true;
    }
    return false;
  }
  function isWithinMetropolitanFrance(lat, lng, tags = {}) {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
    if (tags["addr:country"] && tags["addr:country"] !== "FR") return false;
    if (hasInlandWaterwayTags(tags)) return false;
    if (lat < 41.3 || lat > 51.15 || lng < -5.2 || lng > 9.65) return false;
    if (lat > 50 && lng < 0.8) return false;
    if (lat > 50.85 && lng > 2.55) return false;
    if (lng > 6.5 && lat > 43.85) return false;
    if (lng > 7.52 && lat > 43.75 && lat < 44.5) return false;
    if (lng < -1.785 && lat < 44) return false;
    if (lat < 43.35 && lng < 2.9) return false;
    return isOnFrenchSeaCoast(lat, lng);
  }
  function isValidSurfSpotCoordinates(countryCode, lat, lng, tags = {}) {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
    if (lat < -65 || lat > 72 || lng < -180 || lng > 180) return false;
    if (hasInlandWaterwayTags(tags)) return false;
    if (countryCode === "FR") {
      return isWithinMetropolitanFrance(lat, lng, tags);
    }
    if (countryCode === "WORLD" && lat >= 41.3 && lat <= 51.15 && lng >= -5.2 && lng <= 9.65 && !isOnFrenchSeaCoast(lat, lng)) {
      return false;
    }
    const countryCfg = COUNTRIES.find((c) => c.code === countryCode);
    if (countryCfg == null ? void 0 : countryCfg.bbox) {
      const [minLat, minLng, maxLat, maxLng] = countryCfg.bbox;
      if (lat < minLat || lat > maxLat || lng < minLng || lng > maxLng) {
        return false;
      }
    }
    return true;
  }
  function inferFrenchCoastalZone(lat, lng) {
    if (lng > 2.5) {
      if (lng > 8.3 && lat < 43.1) return "Corse";
      return "M\xE9diterran\xE9e";
    }
    if (lat < 43.55 && lng < -1.45) return "C\xF4te Basque";
    if (lat >= 43.55 && lat < 44.5 && lng < -1) return "Landes";
    if (lat >= 44.5 && lat < 45.65 && lng < -0.2) return "Gironde";
    if (lat >= 45.65 && lat < 47.05 && lng < -0.8) return "Charentes & Vend\xE9e";
    if (lat >= 47.05 && lat < 48.9 && lng < -1.6) return "Bretagne";
    if (lat >= 48.55 && lng >= -2.1) return "Normandie & Manche";
    return "Littoral France";
  }
  function inferCountryAndZone(lat, lng, fallbackCountryCode = "WORLD") {
    if (isWithinMetropolitanFrance(lat, lng)) {
      return { countryCode: "FR", coastalZone: inferFrenchCoastalZone(lat, lng) };
    }
    if (lat >= 36.9 && lat <= 42.2 && lng >= -9.6 && lng <= -6.1) {
      return { countryCode: "PT", coastalZone: "Littoral Portugal" };
    }
    if (lat >= 27.5 && lat <= 29.5 && lng >= -18.5 && lng <= -13.3 || lat >= 36 && lat <= 43.9 && lng >= -9.3 && lng <= 4.5) {
      return { countryCode: "ES", coastalZone: lat < 30 ? "\xCEles Canaries" : "Littoral Espagne" };
    }
    if (lat >= 27.5 && lat <= 36 && lng >= -13.5 && lng <= -1) {
      return { countryCode: "MA", coastalZone: "C\xF4te Atlantique Maroc" };
    }
    if (lat >= -11.2 && lat <= 6.2 && lng >= 94.5 && lng <= 141) {
      return { countryCode: "ID", coastalZone: lng >= 114 && lng <= 116 ? "Bali / Lombok" : "Archipel Indon\xE9sie" };
    }
    if (lat >= -44 && lat <= -10 && lng >= 112.5 && lng <= 154) {
      return { countryCode: "AU", coastalZone: lng > 140 ? "C\xF4te Est / Sud Australie" : "Western Australia" };
    }
    if (lat >= 18.5 && lat <= 23 && lng >= -161 && lng <= -154) {
      return { countryCode: "US", coastalZone: "Hawa\xEF" };
    }
    if (lat >= 24 && lat <= 49 && lng >= -126 && lng <= -66) {
      return { countryCode: "US", coastalZone: lng < -114 ? "Californie / Pacifique" : "C\xF4te Est US" };
    }
    if (lat >= 8 && lat <= 11.3 && lng >= -86.2 && lng <= -82.5) {
      return { countryCode: "CR", coastalZone: "Pacifique Costa Rica" };
    }
    if (lat >= -35 && lat <= -26.5 && lng >= 16 && lng <= 33) {
      return { countryCode: "ZA", coastalZone: "Littoral Afrique du Sud" };
    }
    if (lat >= -34 && lat <= -2 && lng >= -53.5 && lng <= -34) {
      return { countryCode: "BR", coastalZone: "Littoral Br\xE9sil" };
    }
    if (lat >= -18.5 && lat <= -3.3 && lng >= -81.5 && lng <= -70) {
      return { countryCode: "PE", coastalZone: "C\xF4te Pacifique P\xE9rou" };
    }
    if (lat >= 24 && lat <= 45.8 && lng >= 122.5 && lng <= 146) {
      return { countryCode: "JP", coastalZone: "Littoral Japon" };
    }
    if (lat >= 51.3 && lat <= 55.5 && lng >= -10.8 && lng <= -5.8) {
      return { countryCode: "IE", coastalZone: "Wild Atlantic Way (Irlande)" };
    }
    if (lat >= 49.8 && lat <= 59 && lng >= -6.5 && lng <= 2) {
      return { countryCode: "GB", coastalZone: "C\xF4te Britannique" };
    }
    const normalizedCode = fallbackCountryCode === "WORLD" ? "INTL" : fallbackCountryCode;
    return { countryCode: normalizedCode, coastalZone: "Littoral Oc\xE9anique" };
  }

  // rules-entry.ts
  function buildMarine(cond, spot) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o;
    if (!cond) return null;
    const now = cond.now || {};
    const today = cond.today ? cond.today.date : String(now.time || "").slice(0, 10);
    const sstDaily = (_b = (_a = cond.history) == null ? void 0 : _a.sstDaily) != null ? _b : [];
    const pastSst = sstDaily.filter((d) => d.date <= today).slice(-6).map((d) => d.mean);
    const sst5DayMeanC = pastSst.length ? Number((pastSst.reduce((a, b) => a + b, 0) / pastSst.length).toFixed(2)) : (_c = now.sst) != null ? _c : null;
    const sstTrend5DayC = pastSst.length >= 2 ? Number((pastSst[pastSst.length - 1] - pastSst[0]).toFixed(2)) : null;
    const threshold = getRegionalJellyfishThresholdC(spot.lat, spot.lon, spot.countryCode);
    let consecutiveWarmDays = 0;
    for (let i = pastSst.length - 1; i >= 0; i--) {
      if (pastSst[i] >= threshold) consecutiveWarmDays++;
      else break;
    }
    const windDaily = (_e = (_d = cond.history) == null ? void 0 : _d.windMaxDaily) != null ? _e : [];
    const onshoreWindDays = windDaily.filter((d) => {
      var _a2;
      return d.date <= today && ((_a2 = d.max) != null ? _a2 : 0) >= 18;
    }).length;
    return {
      waveHeightMeters: (_f = now.wave) != null ? _f : null,
      wavePeriodSeconds: (_g = now.wavePeriod) != null ? _g : null,
      waveDirectionDeg: (_h = now.waveDir) != null ? _h : null,
      swellHeightMeters: (_i = now.swell) != null ? _i : null,
      seaSurfaceTempC: (_j = now.sst) != null ? _j : null,
      sst5DayMeanC,
      sstTrend5DayC,
      consecutiveWarmDays,
      airTempC: (_k = now.temp) != null ? _k : null,
      apparentTempC: (_l = now.feels) != null ? _l : null,
      weatherCode: (_m = now.code) != null ? _m : null,
      windSpeedKmh: (_n = now.wind) != null ? _n : null,
      windDirectionDeg: (_o = now.windDir) != null ? _o : null,
      onshoreWindDays,
      dailyForecast: (cond.days || []).slice(0, 3).map((d) => ({
        date: d.date,
        weatherCode: d.code,
        tempAirMinC: d.tMin,
        tempAirMaxC: d.tMax,
        windSpeedMaxKmh: d.windMax,
        windDirectionDominantDeg: d.windDirDominant,
        waveHeightMaxMeters: d.waveMax,
        sstMeanC: d.sstMean
      })),
      fetchedAt: cond.fetchedAt,
      source: "Open-Meteo Marine & Weather API"
    };
  }
  function assessSpot(spot, marine, external, observations) {
    var _a, _b, _c;
    const wikipediaExtract = (_b = (_a = external == null ? void 0 : external.wikipediaExtract) != null ? _a : spot.wikipediaExtract) != null ? _b : null;
    let difficulty = assessSpotDifficulty({ name: spot.name, osmTags: spot.tags, wikipediaExtract });
    let lifeguard = assessSpotLifeguard({ osmTags: spot.tags, wikipediaExtract, nearbyLifeguardPosts: (_c = external == null ? void 0 : external.nearbyLifeguardPosts) != null ? _c : [] });
    const manual = spot.manual || null;
    if (manual && manual.niveau && DIFFICULTY_META[manual.niveau]) {
      const meta = DIFFICULTY_META[manual.niveau];
      difficulty = { level: manual.niveau, label: meta.label, shortLabel: meta.shortLabel, confidence: "elevee", reasons: [`Niveau saisi \xE0 la main${manual.source ? ` (source : ${manual.source})` : ""}`, ...difficulty.reasons.map((r) => `Indice automatique ignor\xE9 : ${r}`)] };
    }
    if (manual && manual.surveillance && LIFEGUARD_META[manual.surveillance]) {
      const meta = LIFEGUARD_META[manual.surveillance];
      lifeguard = { status: manual.surveillance, label: meta.label, shortLabel: meta.shortLabel, operator: lifeguard.operator, period: manual.periode || lifeguard.period, evidence: [`Surveillance saisie \xE0 la main${manual.source ? ` (source : ${manual.source})` : ""}`, ...lifeguard.evidence] };
    }
    let jellyfish = assessJellyfishRisk({ lat: spot.lat, lng: spot.lon, countryCode: spot.countryCode, osmTags: spot.tags, wikipediaExtract, marine: marine != null ? marine : null });
    if (observations) jellyfish = applyObservations(jellyfish, observations, !!marine);
    const usability = assessSpotUsability({ difficulty, lifeguard, jellyfish, marine: marine != null ? marine : null });
    const today = marine && marine.waveHeightMeters != null ? todayLevel(marine.waveHeightMeters, difficulty.level) : null;
    return { difficulty, lifeguard, jellyfish, usability, today };
  }
  var LEVEL_ORDER = ["debutant", "intermediaire", "confirme", "expert"];
  function todayLevel(waveHeight, spotLevel) {
    const need = waveHeight < 1 ? "debutant" : waveHeight < 1.8 ? "intermediaire" : waveHeight < 3 ? "confirme" : "expert";
    const label = DIFFICULTY_META[need].label;
    const spotIdx = LEVEL_ORDER.indexOf(spotLevel);
    const needIdx = LEVEL_ORDER.indexOf(need);
    const harder = spotIdx >= 0 && needIdx > spotIdx;
    return {
      level: need,
      label,
      text: need === "debutant" ? `Houle ${waveHeight.toFixed(1)} m : accessible \xE0 tous les niveaux aujourd'hui` : `Houle ${waveHeight.toFixed(1)} m : niveau ${label.toLowerCase()} minimum aujourd'hui`,
      harderThanUsual: harder
    };
  }
  var INAT_TAXA = { Scyphozoa: 48332, Cubozoa: 68095, Siphonophorae: 152823, Velella: 59699 };
  var DANGEROUS_RE = /physalia|cubozoa|chironex|carybdea|pelagia/i;
  async function fetchJellyObservations(lat, lon, radiusKm = 30) {
    var _a, _b;
    const taxa = Object.values(INAT_TAXA).join(",");
    const base = `https://api.inaturalist.org/v1/observations?lat=${lat.toFixed(4)}&lng=${lon.toFixed(4)}&radius=${radiusKm}&taxon_id=${taxa}&verifiable=true`;
    const [latest, hist] = await Promise.all([
      getJson(`${base}&order_by=observed_on&order=desc&per_page=12&locale=fr`, 12e3),
      getJson(`https://api.inaturalist.org/v1/observations/histogram?lat=${lat.toFixed(4)}&lng=${lon.toFixed(4)}&radius=${radiusKm}&taxon_id=${taxa}&verifiable=true&interval=month_of_year&date_field=observed`, 12e3)
    ]);
    if (!latest && !hist) throw new Error("iNaturalist injoignable");
    const items = ((_a = latest == null ? void 0 : latest.results) != null ? _a : []).map((o) => {
      var _a2, _b2, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o;
      return {
        date: o.observed_on || (o.time_observed_at || "").slice(0, 10),
        name: (_b2 = (_a2 = o.taxon) == null ? void 0 : _a2.name) != null ? _b2 : "?",
        common: (_d = (_c = o.taxon) == null ? void 0 : _c.preferred_common_name) != null ? _d : null,
        place: (_e = o.place_guess) != null ? _e : null,
        url: (_f = o.uri) != null ? _f : `https://www.inaturalist.org/observations/${o.id}`,
        photo: (_i = (_h = (_g = o.photos) == null ? void 0 : _g[0]) == null ? void 0 : _h.url) != null ? _i : null,
        quality: o.quality_grade,
        dangerous: DANGEROUS_RE.test(`${(_k = (_j = o.taxon) == null ? void 0 : _j.name) != null ? _k : ""} ${(_m = (_l = o.taxon) == null ? void 0 : _l.ancestry) != null ? _m : ""}`) || /physali|cubo|box jell|pelagia/i.test((_o = (_n = o.taxon) == null ? void 0 : _n.preferred_common_name) != null ? _o : "")
      };
    });
    const byMonth = Array.from({ length: 12 }, (_, i) => {
      var _a2, _b2, _c;
      return Number((_c = (_b2 = (_a2 = hist == null ? void 0 : hist.results) == null ? void 0 : _a2.month_of_year) == null ? void 0 : _b2[String(i + 1)]) != null ? _c : 0);
    });
    return { radiusKm, total: (_b = latest == null ? void 0 : latest.total_results) != null ? _b : byMonth.reduce((a, b) => a + b, 0), items, byMonth, mapUrl: `https://www.inaturalist.org/observations?lat=${lat.toFixed(4)}&lng=${lon.toFixed(4)}&radius=${radiusKm}&taxon_id=${taxa}&subview=map` };
  }
  function applyObservations(j, obs, hasLiveOceanData, now = /* @__PURE__ */ new Date()) {
    const reasons = [...j.reasons];
    let score = j.score;
    const ageDays = (d) => (now.getTime() - Date.parse(d + "T12:00:00Z")) / 864e5;
    const recent = obs.items.filter((o) => o.date && ageDays(o.date) <= 30);
    const dangerRecent = recent.filter((o) => o.dangerous && ageDays(o.date) <= 14);
    if (recent.length) {
      const newest = Math.min(...recent.map((o) => ageDays(o.date)));
      const add = (newest <= 7 ? 40 : newest <= 14 ? 32 : 20) + Math.min(10, 2 * (recent.length - 1));
      score += add;
      reasons.unshift(`${recent.length} observation(s) r\xE9elle(s) de m\xE9duses \xE0 moins de ${obs.radiusKm} km ces 30 derniers jours (iNaturalist), la plus r\xE9cente il y a ${Math.round(newest)} jour(s)`);
    } else if (obs.total > 0) {
      reasons.push(`Aucune observation de m\xE9duse signal\xE9e \xE0 moins de ${obs.radiusKm} km ces 30 derniers jours (iNaturalist ; l'absence de signalement ne prouve pas l'absence)`);
    }
    const total = obs.byMonth.reduce((a, b) => a + b, 0);
    const m = now.getUTCMonth();
    if (total >= 10) {
      const ratio = obs.byMonth[m] / (total / 12);
      if (ratio >= 2) {
        score += 10;
        reasons.push(`Mois de pic observ\xE9 localement : ${obs.byMonth[m]} des ${total} observations historiques ont eu lieu ce mois-ci`);
      } else if (ratio <= 0.3) {
        score -= 8;
        reasons.push(`Mois historiquement calme ici : ${obs.byMonth[m]} observation(s) sur ${total} ce mois-ci`);
      }
    } else {
      reasons.push(`Peu d'observations historiques dans cette zone (${total}) : saisonnalit\xE9 locale non mesurable`);
    }
    score = Math.max(0, Math.min(100, Math.round(score)));
    let level = score >= 72 ? "critique" : score >= 48 ? "eleve" : score >= 24 ? "modere" : "faible";
    if (dangerRecent.length && (level === "faible" || level === "modere")) {
      level = "eleve";
      reasons.unshift(`Esp\xE8ce dangereuse observ\xE9e il y a moins de 14 jours (${dangerRecent[0].common || dangerRecent[0].name}) : risque relev\xE9 au moins \xE0 \xAB \xE9lev\xE9 \xBB`);
    }
    const meta = JELLYFISH_META[level];
    const confidence = (recent.length || total >= 10) && hasLiveOceanData ? "elevee" : recent.length || total >= 10 || hasLiveOceanData ? "moyenne" : "faible";
    return { ...j, riskLevel: level, label: meta.label, shortLabel: meta.shortLabel, score, confidence, reasons, observedFromReviews: j.observedFromReviews || recent.length > 0, observations: obs };
  }
  function buildExternalLinks(spot) {
    const { name, lat, lon: lng, countryCode, osmType, osmId } = spot;
    const links = [
      ...countryCode === "FR" ? [{ label: "Carte temps r\xE9el des m\xE9duses en France (Meduseo)", url: "https://meduseo.com/fr/", provider: "Meduseo" }] : [],
      { label: "Observations m\xE9duses & cnidaires g\xE9olocalis\xE9es (iNaturalist)", url: `https://www.inaturalist.org/observations?lat=${lat.toFixed(4)}&lng=${lng.toFixed(4)}&radius=25&taxon_id=47534&subview=map`, provider: "iNaturalist" },
      { label: "Rechercher sur Surf-Report", url: `https://www.google.com/search?q=${encodeURIComponent(`site:surf-report.com "${name}"`)}`, provider: "Surf-Report" },
      { label: "Rechercher sur WannSurf", url: `https://www.google.com/search?q=${encodeURIComponent(`site:wannasurf.com "${name}"`)}`, provider: "WannSurf" },
      { label: "Pr\xE9visions houle & vent Windy", url: `https://www.windy.com/${lat.toFixed(4)}/${lng.toFixed(4)}/waves?${lat.toFixed(4)},${lng.toFixed(4)},12`, provider: "Windy" },
      { label: "Fiche Google Maps", url: `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lng.toFixed(6)}`, provider: "Google Maps" }
    ];
    if (osmType && osmId) links.push({ label: `Voir sur OpenStreetMap (${osmType}/${osmId})`, url: `https://www.openstreetmap.org/${osmType}/${osmId}`, provider: "OpenStreetMap" });
    else links.push({ label: "Explorer la carte OpenStreetMap", url: `https://www.openstreetmap.org/?mlat=${lat.toFixed(5)}&mlon=${lng.toFixed(5)}#map=15/${lat.toFixed(5)}/${lng.toFixed(5)}`, provider: "OpenStreetMap" });
    return links;
  }
  async function getJson(url, ms = 6e3) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), ms);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) return null;
      return await res.json();
    } finally {
      clearTimeout(t);
    }
  }
  async function fetchExternalInfo(spot, overpass) {
    var _a, _b, _c, _d, _e, _f, _g, _h;
    const lang = spot.countryCode === "FR" ? "fr" : "en";
    let wikipediaTitle = null, wikipediaUrl = null, wikipediaExtract = null;
    try {
      let target = String(spot.wikipediaTitle || ((_a = spot.tags) == null ? void 0 : _a.wikipedia) || "").trim();
      let wikiLang = lang;
      const m = target.match(/^(\w{2,3}):(.*)$/);
      if (m) {
        wikiLang = m[1];
        target = m[2];
      }
      if (!target) {
        const s = await getJson(`https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(`${spot.name} surf`)}&srlimit=3&format=json&origin=*`);
        const first = (_c = (_b = s == null ? void 0 : s.query) == null ? void 0 : _b.search) == null ? void 0 : _c[0];
        const normalized = spot.name.toLowerCase().replace(/^(plage|playa|praia)\s+(de|du|des|la|da|do)\s+/i, "").trim();
        if (first && (first.title.toLowerCase().includes(normalized.slice(0, 5)) || /surf/i.test(first.snippet))) target = first.title;
      }
      if (target) {
        const j = await getJson(`https://${wikiLang}.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(target)}&prop=extracts|info&exintro=1&explaintext=1&inprop=url&redirects=1&format=json&origin=*`);
        const page = Object.values((_e = (_d = j == null ? void 0 : j.query) == null ? void 0 : _d.pages) != null ? _e : {})[0];
        if (page && page.missing === void 0 && page.extract) {
          wikipediaTitle = (_f = page.title) != null ? _f : target;
          wikipediaUrl = (_g = page.fullurl) != null ? _g : null;
          wikipediaExtract = String(page.extract).trim();
        }
      }
    } catch {
    }
    let nearbyLifeguardPosts = [];
    if (overpass) {
      try {
        const p = `${spot.lat.toFixed(5)},${spot.lon.toFixed(5)}`;
        const json = await overpass(`[out:json][timeout:10];(nwr(around:700,${p})["emergency"="lifeguard"];nwr(around:700,${p})["lifeguard"="tower"];);out center tags;`);
        nearbyLifeguardPosts = ((_h = json == null ? void 0 : json.elements) != null ? _h : []).map((el) => {
          var _a2, _b2, _c2, _d2, _e2, _f2, _g2, _h2, _i, _j, _k;
          const pLat = (_b2 = el.lat) != null ? _b2 : (_a2 = el.center) == null ? void 0 : _a2.lat, pLng = (_d2 = el.lon) != null ? _d2 : (_c2 = el.center) == null ? void 0 : _c2.lon;
          if (typeof pLat !== "number" || typeof pLng !== "number") return null;
          return {
            osmType: el.type,
            osmId: String(el.id),
            name: ((_e2 = el.tags) == null ? void 0 : _e2.name) || "Poste de secours",
            distanceMeters: Math.round(haversineMeters({ lat: spot.lat, lng: spot.lon }, { lat: pLat, lng: pLng })),
            operator: (_g2 = (_f2 = el.tags) == null ? void 0 : _f2.operator) != null ? _g2 : null,
            openingHours: (_k = (_j = (_h2 = el.tags) == null ? void 0 : _h2["opening_hours:lifeguard"]) != null ? _j : (_i = el.tags) == null ? void 0 : _i.opening_hours) != null ? _k : null
          };
        }).filter(Boolean).sort((a, b) => a.distanceMeters - b.distanceMeters).slice(0, 3);
      } catch {
      }
    }
    return { wikipediaTitle, wikipediaUrl, wikipediaExtract, nearbyLifeguardPosts, externalLinks: buildExternalLinks(spot) };
  }
  var EXCLUDE_NAME_RE = /hostel|chambres?\s+d['’]?h[ôo]tes?|hotel|magasin|outlet|school|eskola|surfschule|shop|mall|awake park|club de la glisse|escf|surf house|center|mascaret|pororoca|fleuve|rivière|riviere|\briver\b|\blac\b|\blake\b|\blagoon\b|étang|etang|plan d'eau|base de loisirs|piscine|estuaire|^surf spot(\s*-\s*les sablettes)?$/i;
  async function fetchWikipediaFranceSpots() {
    var _a, _b, _c, _d;
    try {
      const data = await getJson("https://fr.wikipedia.org/w/api.php?action=query&generator=categorymembers&gcmtitle=Cat%C3%A9gorie:Spot_de_surf_en_France&gcmlimit=50&prop=coordinates|extracts|info&exintro=1&explaintext=1&inprop=url&format=json&origin=*", 8e3);
      const pages = Object.values((_b = (_a = data == null ? void 0 : data.query) == null ? void 0 : _a.pages) != null ? _b : {});
      const spots = [];
      for (const p of pages) {
        const c = (_c = p.coordinates) == null ? void 0 : _c[0];
        if (!c || !isWithinMetropolitanFrance(c.lat, c.lon)) continue;
        const name = String(p.title).replace(/\(spot de surf\)/i, " ").replace(/\s+/g, " ").trim();
        if (EXCLUDE_NAME_RE.test(name)) continue;
        spots.push({
          id: `wiki:${p.pageid}`,
          name,
          countryCode: "FR",
          zone: inferFrenchCoastalZone(c.lat, c.lon),
          lat: Number(c.lat.toFixed(6)),
          lon: Number(c.lon.toFixed(6)),
          osmType: null,
          osmId: null,
          tags: {},
          wikipediaTitle: p.title,
          wikipediaUrl: (_d = p.fullurl) != null ? _d : null,
          wikipediaExtract: p.extract ? String(p.extract).trim() : null,
          main: true,
          source: "wikipedia"
        });
      }
      return spots;
    } catch {
      return [];
    }
  }
  function normalizeSpotName(name) {
    return name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\b(plage|plages|spot|de|du|des|la|le|les|zone|surf|break|point|d)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
  }
  function findDuplicate(existing, cand) {
    return existing.find((item) => {
      if (cand.osmId && item.osmId === cand.osmId && item.osmType === cand.osmType) return true;
      if (haversineMeters({ lat: item.lat, lng: item.lon }, { lat: cand.lat, lng: cand.lon }) <= 900) {
        const n1 = normalizeSpotName(item.name), n2 = normalizeSpotName(cand.name);
        if (n1 && n2 && (n1.includes(n2) || n2.includes(n1))) return true;
      }
      return false;
    }) || null;
  }
  return __toCommonJS(rules_entry_exports);
})();
if (typeof module !== 'undefined' && module.exports) module.exports = SurfRules;
