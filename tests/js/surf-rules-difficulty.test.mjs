import { test } from 'vitest';
import assert from 'node:assert/strict';
import SurfRules from '../../meteo-surf/surf-rules.js';

const { assessSpotDifficulty, assessSpotLifeguard, exportSpotsToCsv, formatCoords, inferFrenchCoastalZone, isWithinMetropolitanFrance } = SurfRules;

test("assessSpotDifficulty respects explicit OSM surfing:difficulty tags", () => {
  const res = assessSpotDifficulty({
    name: "Plage Test",
    osmTags: { "surfing:difficulty": "beginner" }
  });
  assert.equal(res.level, "debutant");
  assert.equal(res.confidence, "elevee");
});
test("assessSpotDifficulty parses verified OSM note for La Nord", () => {
  const res = assessSpotDifficulty({
    name: "La nord",
    osmTags: {
      note: "level : vert good time : bon \xE0 mi-mar\xE9e, bon pour d\xE9buter"
    }
  });
  assert.equal(res.level, "debutant");
  assert.ok(res.reasons.length >= 1);
});
test("assessSpotDifficulty classifies Belharra big wave as expert", () => {
  const res = assessSpotDifficulty({
    name: "Belharra-Perdun",
    wikipediaExtract: "Belharra est un haut-fond r\xE9put\xE9 pour sa vague g\xE9ante de gros temps."
  });
  assert.equal(res.level, "expert");
});
test("assessSpotDifficulty returns non_classe when no verified signals exist", () => {
  const res = assessSpotDifficulty({
    name: "Plage Inconnue",
    osmTags: {}
  });
  assert.equal(res.level, "non_classe");
  assert.equal(res.confidence, "faible");
});
test("isWithinMetropolitanFrance accepts French ocean/sea surf spots and rejects foreign coords, inland rivers, and lakes", () => {
  assert.equal(isWithinMetropolitanFrance(43.48, -1.56), true);
  assert.equal(isWithinMetropolitanFrance(44.449, -1.257), true);
  assert.equal(isWithinMetropolitanFrance(44.798, -1.24), true);
  assert.equal(isWithinMetropolitanFrance(47.83, -4.35), true);
  assert.equal(isWithinMetropolitanFrance(49.707, 0.202), true);
  assert.equal(isWithinMetropolitanFrance(43.527, 3.93), true);
  assert.equal(isWithinMetropolitanFrance(42.6, 8.85), true);
  assert.equal(isWithinMetropolitanFrance(43.488, -3.825), false);
  assert.equal(isWithinMetropolitanFrance(50.8, -0.53), false);
  assert.equal(isWithinMetropolitanFrance(47.35, 8.34), false);
  assert.equal(isWithinMetropolitanFrance(44.9234, -0.3189), false);
  assert.equal(isWithinMetropolitanFrance(44.84, -0.57), false);
  assert.equal(isWithinMetropolitanFrance(47.21, -1.55), false);
  assert.equal(isWithinMetropolitanFrance(49.44, 1.09), false);
  assert.equal(isWithinMetropolitanFrance(43.95, 4.8), false);
  assert.equal(isWithinMetropolitanFrance(44.5, -1.14), false);
  assert.equal(isWithinMetropolitanFrance(44.97, -1.14), false);
  assert.equal(
    isWithinMetropolitanFrance(43.48, -1.56, { waterway: "river" }),
    false
  );
  assert.equal(
    isWithinMetropolitanFrance(43.48, -1.56, { water: "lake" }),
    false
  );
});
test("inferFrenchCoastalZone assigns accurate French surf coastlines", () => {
  assert.equal(inferFrenchCoastalZone(43.48, -1.56), "C\xF4te Basque");
  assert.equal(inferFrenchCoastalZone(43.66, -1.44), "Landes");
  assert.equal(inferFrenchCoastalZone(45, -1.2), "Gironde");
  assert.equal(inferFrenchCoastalZone(48.04, -4.7), "Bretagne");
});
test("formatCoords and exportSpotsToCsv produce clean output", () => {
  assert.equal(formatCoords(48.046403, -4.706963), "48.04640\xB0 N, 4.70696\xB0 O");
  const csv = exportSpotsToCsv([]);
  assert.ok(csv.startsWith("Nom,Pays,Zone,Latitude,Longitude"));
  assert.ok(csv.includes("Surveillance_MNS"));
});
test("assessSpotDifficulty evaluates Google review signals for beginner and advanced spots", () => {
  const beginner = assessSpotDifficulty({
    name: "Plage de Hendaye",
    googleReviews: [
      {
        text: "Super spot de repli tr\xE8s abrit\xE9, vagues douces id\xE9al pour apprendre le surf en famille."
      }
    ]
  });
  assert.equal(beginner.level, "debutant");
  const advanced = assessSpotDifficulty({
    name: "Plage des Cavaliers",
    googleReviews: [
      {
        text: "Vagues creuses et shorebreak puissant avec de fortes ba\xEFnes, r\xE9serv\xE9 aux surfeurs confirm\xE9s."
      }
    ]
  });
  assert.equal(advanced.level, "confirme");
});
test("assessSpotLifeguard classifies verified OSM MNS, seasonal, unsupervised, and nearby rescue posts", () => {
  const graviere = assessSpotLifeguard({
    osmTags: {
      supervised: "yes",
      operator: "MNS",
      opening_hours: "Jul-Aug Mo-Su 11:00-19:00",
      "seasonal:supervised": "summer"
    }
  });
  assert.equal(graviere.status, "saisonnier");
  assert.equal(graviere.operator, "MNS");
  assert.equal(graviere.period, "Jul-Aug Mo-Su 11:00-19:00");
  const grenettes = assessSpotLifeguard({
    osmTags: { supervised: "no" }
  });
  assert.equal(grenettes.status, "non_surveille");
  const nearbyPost = assessSpotLifeguard({
    osmTags: {},
    nearbyLifeguardPosts: [
      {
        osmType: "node",
        osmId: "12345",
        name: "Poste de secours Grande Plage",
        distanceMeters: 180,
        operator: "CRS / MNS",
        openingHours: "Jul-Aug 11:00-19:00"
      }
    ]
  });
  assert.equal(nearbyPost.status, "saisonnier");
  assert.equal(nearbyPost.operator, "CRS / MNS");
  const unknown = assessSpotLifeguard({ osmTags: {} });
  assert.equal(unknown.status, "non_renseigne");
});
