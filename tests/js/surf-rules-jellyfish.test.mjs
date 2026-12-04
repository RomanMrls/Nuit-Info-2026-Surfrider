import { test } from 'vitest';
import assert from 'node:assert/strict';
import SurfRules from '../../meteo-surf/surf-rules.js';

const { assessJellyfishRisk, assessSpotDifficulty, assessSpotLifeguard, assessSpotUsability, getJellyfishBioregion, inferCountryAndZone, isValidSurfSpotCoordinates } = SurfRules;

function makeMarine(overrides = {}) {
  return {
    waveHeightMeters: 1.2,
    wavePeriodSeconds: 10,
    waveDirectionDeg: 280,
    swellHeightMeters: 1,
    seaSurfaceTempC: 19,
    sst5DayMeanC: 19,
    sstTrend5DayC: 0.2,
    consecutiveWarmDays: 0,
    airTempC: 22,
    apparentTempC: 22,
    weatherCode: 1,
    windSpeedKmh: 12,
    windDirectionDeg: 270,
    onshoreWindDays: 1,
    dailyForecast: [],
    fetchedAt: "2026-07-15T12:00:00Z",
    source: "Open-Meteo Marine & Weather API",
    ...overrides
  };
}
test("getJellyfishBioregion identifies Mediterranean, Bay of Biscay, Indo-Pacific, and Tropical Australia", () => {
  const med = getJellyfishBioregion(43.527, 3.93, "FR");
  assert.equal(med.id, "mediterranee");
  const biscay = getJellyfishBioregion(43.66, -1.44, "FR");
  assert.equal(biscay.id, "atlantique_ne");
  const bali = getJellyfishBioregion(-8.81, 115.08, "ID");
  assert.equal(bali.id, "indo_pacific");
  const auTrop = getJellyfishBioregion(-16.5, 145.5, "AU");
  assert.equal(auTrop.id, "au_tropical");
  assert.ok(auTrop.peakMonths.includes(1));
});
test("assessJellyfishRisk elevates risk with multi-day warm SST, consecutive warm days, warming trend, and onshore winds", () => {
  const winterCool = assessJellyfishRisk({
    lat: 43.66,
    lng: -1.44,
    countryCode: "FR",
    month: 1,
    marine: makeMarine({
      seaSurfaceTempC: 12.1,
      sst5DayMeanC: 12.2,
      sstTrend5DayC: -0.2,
      consecutiveWarmDays: 0,
      windSpeedKmh: 10,
      onshoreWindDays: 0
    })
  });
  assert.equal(winterCool.riskLevel, "faible");
  assert.ok(winterCool.score < 24);
  const summerBloom = assessJellyfishRisk({
    lat: 43.66,
    lng: -1.44,
    countryCode: "FR",
    month: 8,
    marine: makeMarine({
      seaSurfaceTempC: 22.8,
      sst5DayMeanC: 22.1,
      sstTrend5DayC: 1.1,
      consecutiveWarmDays: 5,
      windSpeedKmh: 26,
      onshoreWindDays: 4,
      waveHeightMeters: 0.9
    })
  });
  assert.equal(summerBloom.riskLevel, "critique");
  assert.ok(summerBloom.score >= 72);
  assert.equal(summerBloom.warmStreakDays, 5);
});
test("assessJellyfishRisk detects real Google review mentions and negations", () => {
  const positive = assessJellyfishRisk({
    lat: -33.89,
    lng: 151.27,
    countryCode: "AU",
    month: 1,
    googleReviews: [
      { text: "Great waves today but lots of bluebottles on the beach!" }
    ],
    marine: makeMarine({
      seaSurfaceTempC: 22.5,
      sst5DayMeanC: 22,
      onshoreWindDays: 3
    })
  });
  assert.equal(positive.observedFromReviews, true);
  assert.ok(
    positive.riskLevel === "eleve" || positive.riskLevel === "critique"
  );
  const negated = assessJellyfishRisk({
    lat: 43.66,
    lng: -1.44,
    countryCode: "FR",
    month: 5,
    googleReviews: [
      { text: "Eau claire, aucune m\xE9duse signal\xE9e cette semaine." }
    ],
    marine: makeMarine({
      seaSurfaceTempC: 15.2,
      sst5DayMeanC: 15
    })
  });
  assert.equal(negated.observedFromReviews, true);
  assert.equal(negated.riskLevel, "faible");
});
test("assessSpotUsability returns accurate usability verdicts across marine and jellyfish scenarios", () => {
  const diff = assessSpotDifficulty({
    name: "Hossegor La Gravi\xE8re",
    osmTags: { surface: "sand" }
  });
  const lg = assessSpotLifeguard({ osmTags: { supervised: "yes" } });
  const notLoaded = assessJellyfishRisk({
    lat: 43.66,
    lng: -1.44,
    countryCode: "FR",
    month: 4
  });
  const evalPending = assessSpotUsability({
    difficulty: diff,
    lifeguard: lg,
    jellyfish: notLoaded,
    marine: null
  });
  assert.equal(evalPending.status, "a_evaluer");
  const safeJelly = assessJellyfishRisk({
    lat: 43.66,
    lng: -1.44,
    countryCode: "FR",
    month: 4,
    marine: makeMarine({ seaSurfaceTempC: 14, sst5DayMeanC: 14 })
  });
  const favorable = assessSpotUsability({
    difficulty: diff,
    lifeguard: lg,
    jellyfish: safeJelly,
    marine: makeMarine({ waveHeightMeters: 1.3, windSpeedKmh: 12 })
  });
  assert.equal(favorable.status, "favorable");
  const critJelly = assessJellyfishRisk({
    lat: 43.52,
    lng: 5.5,
    countryCode: "FR",
    month: 8,
    googleReviews: [{ text: "Nombreuses m\xE9duses Pelagia aujourd hui" }],
    marine: makeMarine({
      seaSurfaceTempC: 24.5,
      sst5DayMeanC: 24,
      consecutiveWarmDays: 5
    })
  });
  const deconseille = assessSpotUsability({
    difficulty: diff,
    lifeguard: lg,
    jellyfish: critJelly,
    marine: makeMarine({ waveHeightMeters: 1 })
  });
  assert.equal(deconseille.status, "deconseille");
});
test("worldwide coordinate validation and country inference work globally while keeping France river exclusion", () => {
  assert.equal(isValidSurfSpotCoordinates("ID", -8.815, 115.088), true);
  assert.equal(isValidSurfSpotCoordinates("PT", 39.604, -9.085), true);
  assert.equal(isValidSurfSpotCoordinates("WORLD", -8.815, 115.088), true);
  assert.equal(isValidSurfSpotCoordinates("WORLD", 44.9234, -0.3189), false);
  const inferredPt = inferCountryAndZone(39.604, -9.085, "WORLD");
  assert.equal(inferredPt.countryCode, "PT");
  const inferredId = inferCountryAndZone(-8.815, 115.088, "WORLD");
  assert.equal(inferredId.countryCode, "ID");
});
