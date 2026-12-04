import { describe, test, expect, vi, afterEach } from 'vitest';
import SurfCore from '../../meteo-surf/surf-core.js';

const {
  getConditions, findSpots, geocode, beachFacing, findParkings, navLinks, distanceM, decodeWeather,
  moonInfo, sunEvents, findTideExtremes, tideAt, windRelation, wetsuitFor, wavePower, hourScore,
  scoreLabel, compass, angleDiff, circularMean,
} = SurfCore;

// ------------------------------------------------------------------ jeux de données Open-Meteo synthétiques
const pad = (n) => String(n).padStart(2, '0');
const isoDay = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

/** Fabrique une réponse météo + marine horaire sur `nbDays` jours à partir de `start` (UTC). */
function fakeOpenMeteo(start, nbDays, opts = {}) {
  const times = [];
  const days = [];
  for (let d = 0; d < nbDays; d++) {
    const day = new Date(start.getTime() + d * 86400e3);
    days.push(isoDay(day));
    for (let h = 0; h < 24; h++) times.push(`${isoDay(day)}T${pad(h)}:00`);
  }
  const n = times.length;
  const arr = (f) => Array.from({ length: n }, (_, i) => f(i));
  const wave = opts.wave ?? 1.5;
  const weather = {
    timezone: 'Europe/Paris', utc_offset_seconds: 3600, elevation: 2,
    hourly: {
      time: times,
      temperature_2m: arr(() => 15), apparent_temperature: arr(() => 13),
      precipitation: arr(() => 0), precipitation_probability: arr(() => opts.precipProb ?? 10),
      weather_code: arr(() => opts.code ?? 1), cape: arr(() => opts.cape ?? 0),
      wind_speed_10m: arr(() => opts.wind ?? 6), wind_gusts_10m: arr(() => opts.gusts ?? 15),
      wind_direction_10m: arr(() => opts.windDir ?? 90), uv_index: arr(() => 2), visibility: arr(() => opts.visibility ?? 20000),
    },
    daily: {
      time: days,
      weather_code: days.map(() => opts.code ?? 1), temperature_2m_max: days.map(() => 18), temperature_2m_min: days.map(() => 10),
      sunrise: days.map((d) => `${d}T08:00`), sunset: days.map((d) => `${d}T18:00`), daylight_duration: days.map(() => 36000),
      precipitation_sum: days.map(() => 0), precipitation_probability_max: days.map(() => 10),
      wind_speed_10m_max: days.map(() => 12), wind_gusts_10m_max: days.map(() => 20),
      wind_direction_10m_dominant: days.map(() => 90), uv_index_max: days.map(() => 3),
    },
  };
  const marine = {
    hourly: {
      time: times,
      wave_height: arr(() => wave), wave_direction: arr(() => 280), wave_period: arr(() => 10),
      swell_wave_height: arr(() => wave), swell_wave_direction: arr(() => 285), swell_wave_period: arr(() => opts.period ?? 12),
      wind_wave_height: arr(() => 0.2),
      secondary_swell_wave_height: arr(() => 0.4), secondary_swell_wave_period: arr(() => 7), secondary_swell_wave_direction: arr(() => 300),
      // marée semi-diurne de 2 m de marnage (période 12 h 25)
      sea_level_height_msl: arr((i) => (opts.tide === false ? 0.1 : Math.round(1000 * Math.sin((i / 12.42) * 2 * Math.PI)) / 1000)),
      sea_surface_temperature: arr(() => opts.sst ?? 16),
      ocean_current_velocity: arr(() => opts.current ?? 0.5), ocean_current_direction: arr(() => 180),
    },
  };
  return { weather, marine };
}

function fakeFetchJson(data, { marineFails = 0 } = {}) {
  let marineCalls = 0;
  return vi.fn(async (url) => {
    if (url.includes('marine-api')) {
      marineCalls++;
      if (marineCalls <= marineFails) throw new Error('marine indisponible');
      return data.marine;
    }
    return data.weather;
  });
}

const START = new Date(Date.UTC(2026, 11, 1));
const NOW = new Date(Date.UTC(2026, 11, 2, 9, 0));

afterEach(() => {
  vi.unstubAllGlobals();
});

// ------------------------------------------------------------------ fonctions pures
describe('utilitaires d’angles et de distances', () => {
  test('angleDiff et circularMean gèrent le passage par le nord', () => {
    expect(angleDiff(350, 10)).toBe(20);
    expect(angleDiff(90, 270)).toBe(180);
    expect(Math.round(circularMean([350, 10]))).toBe(0);
    expect(circularMean([])).toBeNull();
    expect(circularMean([null, undefined])).toBeNull();
  });

  test('compass convertit des degrés en points cardinaux', () => {
    expect(compass(0)).toBe('N');
    expect(compass(90)).toBe('E');
    expect(compass(225)).toBe('SO');
    expect(compass(null)).toBe('–');
  });

  test('distanceM calcule la distance Hossegor–Biarritz (~25 km)', () => {
    const d = distanceM(43.6647, -1.4459, 43.4832, -1.5586);
    expect(d).toBeGreaterThan(20000);
    expect(d).toBeLessThan(25000);
    expect(distanceM(45, -1, 45, -1)).toBe(0);
  });

  test('navLinks produit des liens Google Maps et Waze', () => {
    const l = navLinks(43.5, -1.5);
    expect(l.google).toContain('destination=43.500000,-1.500000');
    expect(l.waze).toContain('ll=43.500000%2C-1.500000');
  });
});

describe('météo, astronomie et marées', () => {
  test('decodeWeather couvre les principaux codes WMO', () => {
    expect(decodeWeather(0).label).toMatch(/dégagé/i);
    expect(decodeWeather(61).label).toBeTruthy();
    expect(decodeWeather(95).label).toMatch(/orage/i);
    expect(decodeWeather(null)).toBeTruthy();
    expect(decodeWeather(1234)).toBeTruthy();
  });

  test('sunEvents donne une aube avant le crépuscule', () => {
    const s = sunEvents(new Date(Date.UTC(2026, 5, 21, 12)), 43.66, -1.44);
    expect(s.dawn).toBeInstanceOf(Date);
    expect(s.dusk.getTime()).toBeGreaterThan(s.dawn.getTime());
  });

  test('moonInfo distingue vives-eaux et mortes-eaux', () => {
    const types = new Set();
    for (let d = 0; d < 30; d++) types.add(moonInfo(new Date(Date.UTC(2026, 0, 1 + d))).tideType);
    expect(types).toContain('vives_eaux');
    expect(types).toContain('mortes_eaux');
    const m = moonInfo(new Date(Date.UTC(2026, 0, 1)));
    expect(m.illumination).toBeGreaterThanOrEqual(0);
    expect(m.illumination).toBeLessThanOrEqual(100);
    expect(m.name).toBeTruthy();
  });

  test('findTideExtremes repère pleines et basses mers puis tideAt décrit la marée', () => {
    const times = [];
    const levels = [];
    for (let i = 0; i < 48; i++) {
      times.push(`2026-12-02T${pad(i % 24)}:00`.replace('02T', i < 24 ? '02T' : '03T'));
      levels.push(Math.sin((i / 12.42) * 2 * Math.PI));
    }
    const ex = findTideExtremes(times, levels);
    expect(ex.length).toBeGreaterThanOrEqual(3);
    expect(ex.some((e) => e.type === 'PM')).toBe(true);
    expect(ex.some((e) => e.type === 'BM')).toBe(true);
    const between = (ex[0].ms + ex[1].ms) / 2;
    const t = tideAt(between, ex, 0);
    expect(['montante', 'descendante']).toContain(t.trend);
    expect(t.label).toMatch(/Mi-marée/);
    expect(tideAt(ex[0].ms + 10 * 60e3, ex, 1).label).toMatch(/étale/);
    expect(tideAt(ex[1].ms - 10 * 60e3, ex, 1).label).toMatch(/étale/);
    expect(tideAt(ex[0].ms + 70 * 60e3, ex, 1).label).toMatch(/heure/);
    expect(tideAt(0, ex, 1)).toEqual({ height: 1, trend: null, label: '–', tideHour: null });
    expect(findTideExtremes(['a', 'b', 'c'], [null, 1, null])).toEqual([]);
  });
});

describe('évaluation des conditions de surf', () => {
  test('windRelation classe le vent par rapport à l’orientation de la plage', () => {
    expect(windRelation(270, 270).type).toBe('onshore');
    expect(windRelation(90, 270).type).toBe('offshore');
    expect(windRelation(0, 270).type).toBe('side');
    expect(windRelation(null, 270).type).toBe('inconnu');
  });

  test('wetsuitFor recommande une combinaison selon la température de l’eau', () => {
    expect(wetsuitFor(25)).toMatch(/Lycra/);
    expect(wetsuitFor(22)).toMatch(/Shorty/);
    expect(wetsuitFor(19)).toMatch(/3\/2/);
    expect(wetsuitFor(16)).toMatch(/4\/3/);
    expect(wetsuitFor(13)).toMatch(/5\/4/);
    expect(wetsuitFor(9)).toMatch(/cagoule/);
    expect(wetsuitFor(null)).toBeNull();
  });

  test('wavePower et scoreLabel', () => {
    expect(wavePower(2, 10)).toBeCloseTo(19.6, 5);
    expect(wavePower(null, 10)).toBeNull();
    expect(scoreLabel(null).key).toBe('na');
    expect(scoreLabel(1).key).toBe('mauvais');
    expect(scoreLabel(9).key).toBe('excellent');
  });

  test('hourScore récompense une houle longue avec vent de terre léger', () => {
    const base = { wave: 1.5, swellPeriod: 13, wind: 5, windRel: { type: 'offshore' }, tide: { trend: 'montante', tideHour: 3 } };
    expect(hourScore(base)).toBe(10);
    expect(hourScore({ ...base, wave: null })).toBeNull();
    expect(hourScore({ ...base, wave: 0.3 })).toBeLessThanOrEqual(1);
    expect(hourScore({ ...base, wave: 0.5, swellPeriod: 6 })).toBeLessThanOrEqual(5);
    expect(hourScore({ ...base, wave: 3, wind: 30, windRel: { type: 'onshore' }, swellPeriod: 8 })).toBeLessThan(6);
    expect(hourScore({ ...base, wave: 4, wind: 35, windRel: { type: 'side' }, swellPeriod: 10 })).toBeLessThan(5);
    expect(hourScore({ ...base, wave: 0.9, wind: 20, windRel: { type: 'side' }, wavePeriod: 9, swellPeriod: null })).toBeGreaterThan(0);
  });
});

// ------------------------------------------------------------------ getConditions (réseau simulé)
describe('getConditions', () => {
  test('assemble jours, heures, marées et verdicts à partir des API Open-Meteo', async () => {
    const data = fakeOpenMeteo(START, 9);
    const fetchJson = fakeFetchJson(data);
    const res = await getConditions(43.66, -1.44, { days: 3, now: NOW, fetchJson });
    expect(fetchJson).toHaveBeenCalledTimes(2);
    expect(res.days).toHaveLength(3);
    expect(res.days[0].date).toBe('2026-12-02');
    expect(res.tideNegligible).toBe(false);
    expect(res.tideExtremes.length).toBeGreaterThan(0);
    expect(res.days[0].tides.length).toBeGreaterThan(0);
    expect(res.hours.length).toBe(3 * 24);
    expect(res.beachFacing).toBeGreaterThan(270);
    expect(res.beachFacingSource).toMatch(/estimé/);
    expect(res.wetsuit).toMatch(/4\/3/);
    expect(res.marineAvailable).toBe(true);
    expect(res.history.sstDaily.length).toBeGreaterThan(0);
    expect(res.days[1].bestWindow).not.toBeNull();
    expect(res.days[1].verdict.key).toBeTruthy();
    expect(res.now.score).not.toBeNull();
  });

  test('utilise l’orientation fournie et signale les alertes (orage, rafales, grosse houle, brouillard, courant)', async () => {
    const data = fakeOpenMeteo(START, 9, { code: 95, gusts: 80, wave: 4, visibility: 500, current: 2, tide: false });
    const res = await getConditions(43.66, -1.44, { days: 2, now: NOW, facing: 270, fetchJson: fakeFetchJson(data) });
    expect(res.beachFacing).toBe(270);
    expect(res.beachFacingSource).toBe('fourni');
    expect(res.tideNegligible).toBe(true);
    expect(res.tideExtremes).toEqual([]);
    const texts = res.days[1].alerts.map((a) => a.text).join(' | ');
    expect(texts).toMatch(/Orage/);
    expect(texts).toMatch(/Rafales/);
    expect(texts).toMatch(/Grosse houle/);
    expect(res.days[1].verdict.key).toBe('deconseille');
  });

  test('verdicts tempête, experts, confirmés et flat', async () => {
    const tempete = await getConditions(43.66, -1.44, { days: 2, now: NOW, fetchJson: fakeFetchJson(fakeOpenMeteo(START, 9, { gusts: 75 })) });
    expect(tempete.days[1].verdict.label).toMatch(/tempête/);
    const experts = await getConditions(43.66, -1.44, { days: 2, now: NOW, fetchJson: fakeFetchJson(fakeOpenMeteo(START, 9, { wave: 3.8 })) });
    expect(experts.days[1].verdict.key).toBe('experts');
    const gros = await getConditions(43.66, -1.44, { days: 2, now: NOW, fetchJson: fakeFetchJson(fakeOpenMeteo(START, 9, { wave: 2.8, gusts: 55, cape: 1500, precipProb: 60 })) });
    expect(gros.days[1].verdict.key).toBeTruthy();
    const flat = await getConditions(43.66, -1.44, { days: 2, now: NOW, fetchJson: fakeFetchJson(fakeOpenMeteo(START, 9, { wave: 0.2, period: 5, sst: 25 })) });
    expect(flat.days[1].verdict.key).toBeTruthy();
    expect(flat.wetsuit).toMatch(/Lycra/);
  });

  test('se rabat sur le jeu de variables marines minimal puis fonctionne sans données marines', async () => {
    const data = fakeOpenMeteo(START, 9);
    const partial = await getConditions(43.66, -1.44, { days: 1, now: NOW, fetchJson: fakeFetchJson(data, { marineFails: 1 }) });
    expect(partial.marineAvailable).toBe(true);
    const none = await getConditions(43.66, -1.44, { days: 1, now: NOW, fetchJson: fakeFetchJson(data, { marineFails: 2 }) });
    expect(none.marineAvailable).toBe(false);
    expect(none.marineError).toBe('marine indisponible');
    expect(none.days[0].verdict.key).toBe('na');
  });

  test('utilise fetch par défaut et remonte les erreurs HTTP', async () => {
    const data = fakeOpenMeteo(START, 9);
    vi.stubGlobal('fetch', vi.fn(async (url) => ({ ok: true, status: 200, json: async () => (url.includes('marine') ? data.marine : data.weather) })));
    const res = await getConditions(43.66, -1.44, { days: 1, now: NOW });
    expect(res.days).toHaveLength(1);
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 500, json: async () => ({ error: true, reason: 'panne' }) })));
    await expect(getConditions(43.66, -1.44, { days: 1, now: NOW })).rejects.toThrow('panne');
  });
});

// ------------------------------------------------------------------ OpenStreetMap / géocodage (réseau simulé)
const okText = (obj) => ({ ok: true, status: 200, text: async () => JSON.stringify(obj), json: async () => obj });

describe('recherches OpenStreetMap', () => {
  test('findSpots filtre les écoles et dédoublonne les spots', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => okText({
      elements: [
        { type: 'node', id: 1, lat: 43.66, lon: -1.44, tags: { name: 'La Gravière', sport: 'surfing' } },
        { type: 'node', id: 2, lat: 43.6601, lon: -1.4401, tags: { name: 'La Gravière', sport: 'surfing' } },
        { type: 'way', id: 3, center: { lat: 43.5, lon: -1.5 }, tags: { 'name:fr': 'Plage des Basques', natural: 'beach' } },
        { type: 'node', id: 4, lat: 43.4, lon: -1.6, tags: { name: 'Surf School Anglet', sport: 'surfing' } },
        { type: 'node', id: 5, tags: { name: 'Sans coordonnées' } },
      ],
    })));
    const spots = await findSpots([43, -2, 44, -1], { includeBeaches: true });
    expect(spots.map((s) => s.name)).toEqual(['La Gravière', 'Plage des Basques']);
    expect(spots[0].kind).toBe('surf');
    expect(spots[1].kind).toBe('plage');
  });

  test('beachFacing estime l’orientation de la mer à partir du trait de côte', async () => {
    // côte orientée nord-sud, terre à gauche (est) quand on descend vers le sud → mer à l'ouest
    vi.stubGlobal('fetch', vi.fn(async () => okText({
      elements: [{ geometry: [{ lat: 43.70, lon: -1.45 }, { lat: 43.66, lon: -1.45 }, { lat: 43.62, lon: -1.45 }] }],
    })));
    const r = await beachFacing(43.66, -1.44);
    expect(r.facing).toBe(270);
    expect(r.source).toMatch(/OpenStreetMap/);
    vi.stubGlobal('fetch', vi.fn(async () => okText({ elements: [] })));
    expect(await beachFacing(43.66, -1.44)).toBeNull();
  });

  test('findParkings classe les parkings publics par pertinence puis distance', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      if (url.includes('nominatim')) {
        return okText([
          { type: 'parking', category: 'amenity', name: 'Parking de la plage', lat: '43.661', lon: '-1.441', osm_type: 'way', osm_id: 10, address: { road: 'Avenue du Front de Mer' }, extratags: { fee: 'no', capacity: '120', parking: 'surface' } },
          { type: 'parking', category: 'amenity', lat: '43.662', lon: '-1.442', osm_type: 'node', osm_id: 11, extratags: { fee: 'yes', charge: '2 €/h', parking: 'street_side' } },
          { type: 'parking', category: 'amenity', lat: '43.663', lon: '-1.443', osm_type: 'node', osm_id: 12, extratags: { access: 'private' } },
          { type: 'parking', category: 'amenity', name: 'Parking saison', lat: '43.664', lon: '-1.444', osm_type: 'node', osm_id: 13, extratags: { fee: 'yes @ (Jul-Aug)' } },
          { type: 'parking', category: 'amenity', name: 'Parking centre', lat: '43.665', lon: '-1.445', osm_type: 'node', osm_id: 14, extratags: { 'fee:conditional': 'yes @ (summer)' } },
          { type: 'house', category: 'building', lat: '43.66', lon: '-1.44', osm_type: 'node', osm_id: 15 },
        ]);
      }
      return okText({ elements: [] });
    }));
    const res = await findParkings(43.66, -1.44);
    expect(res.source).toMatch(/Nominatim/);
    expect(res.list.map((p) => p.osmId)).not.toContain('12');
    expect(res.list[0].real).toBe(true);
    const prices = res.list.map((p) => p.price);
    expect(prices).toEqual(expect.arrayContaining(['gratuit', 'payant', 'saison']));
    expect(res.google).toContain('parking');
    expect(res.waze).toContain('parking');
  }, 20000);

  test('findParkings se rabat sur Overpass quand Nominatim ne renvoie rien', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      if (url.includes('nominatim')) return okText([]);
      return okText({ elements: [
        { type: 'node', id: 21, lat: 43.661, lon: -1.441, tags: { amenity: 'parking', name: 'P1' } },
        { type: 'way', id: 22, center: { lat: 43.662, lon: -1.442 }, tags: { amenity: 'parking', capacity: '40' } },
        { type: 'way', id: 23, center: { lat: 43.663, lon: -1.443 }, tags: { amenity: 'parking', parking: 'underground' } },
        { type: 'node', id: 24, tags: { amenity: 'parking' } },
      ] });
    }));
    const res = await findParkings(43.66, -1.44);
    expect(res.source).toMatch(/Overpass/);
    expect(res.list).toHaveLength(3);
  }, 20000);

  test('geocode renvoie les lieux trouvés par Open-Meteo', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ results: [{ name: 'Hossegor', country: 'France', admin1: 'Nouvelle-Aquitaine', latitude: 43.66, longitude: -1.44 }] }) })));
    expect(await geocode('Hossegor')).toEqual([{ name: 'Hossegor', country: 'France', region: 'Nouvelle-Aquitaine', lat: 43.66, lon: -1.44 }]);
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => ({}) })));
    expect(await geocode('Nulle part')).toEqual([]);
  });

  test('findSpots se rabat sur Nominatim quand tous les serveurs Overpass échouent', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      if (url.includes('nominatim')) {
        return okText([
          { type: 'beach', name: 'Plage du Penon', lat: '43.7', lon: '-1.44', osm_type: 'way', osm_id: 31, extratags: { surface: 'sand' } },
          { type: 'beach', name: 'Lac de Hossegor', lat: '43.67', lon: '-1.43', osm_type: 'way', osm_id: 32 },
          { type: 'parking', name: 'Parking', lat: '43.7', lon: '-1.44', osm_type: 'node', osm_id: 33 },
        ]);
      }
      return { ok: false, status: 504, text: async () => 'Gateway timeout' };
    }));
    const statuses = [];
    const spots = await findSpots([43.6, -1.5, 43.8, -1.4], { onStatus: (s) => statuses.push(s) });
    expect(spots).toHaveLength(1);
    expect(spots[0]).toMatchObject({ name: 'Plage du Penon', kind: 'plage', osmId: '31' });
    expect(statuses.some((s) => /Nominatim/.test(s))).toBe(true);
  }, 20000);
});
