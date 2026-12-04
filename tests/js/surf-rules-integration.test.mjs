import { describe, test, expect, vi, afterEach } from 'vitest';
import SurfRules from '../../meteo-surf/surf-rules.js';
import SurfCore from '../../meteo-surf/surf-core.js';
import { pointForecast } from './helpers/fakes.mjs';

const R = SurfRules;
const HOSSEGOR = { id: 'osm:node/1', name: 'La Gravière', countryCode: 'FR', country: 'France', zone: 'Landes', lat: 43.6747, lon: -1.4426, osmType: 'node', osmId: '1', tags: { sport: 'surfing' } };

afterEach(() => vi.unstubAllGlobals());

const conditions = async (opts) => {
  const f = pointForecast(opts);
  return SurfCore.getConditions(HOSSEGOR.lat, HOSSEGOR.lon, { days: 7, fetchJson: async (u) => (u.includes('marine') ? f.marine : f.weather) });
};
const iso = (daysAgo) => new Date(Date.now() - daysAgo * 86400e3).toISOString().slice(0, 10);

describe('métadonnées exportées', () => {
  test('les tables de référence sont exposées', () => {
    expect(R.COUNTRIES.length).toBeGreaterThan(5);
    expect(Object.keys(R.DIFFICULTY_META)).toEqual(expect.arrayContaining(['debutant', 'expert']));
    expect(R.INAT_TAXA.Scyphozoa).toBe(48332);
    expect(Object.keys(R.JELLYFISH_META)).toEqual(expect.arrayContaining(['faible', 'critique']));
    expect(Object.keys(R.LIFEGUARD_META).length).toBeGreaterThan(2);
    expect(Object.keys(R.USABILITY_META).length).toBeGreaterThan(2);
    expect(Math.round(R.haversineMeters({ lat: 43.6747, lng: -1.4426 }, { lat: 43.4832, lng: -1.5586 }) / 1000)).toBe(23);
  });
});

describe('buildMarine et assessSpot', () => {
  test('construit les données marines puis évalue le spot', async () => {
    expect(R.buildMarine(null, HOSSEGOR)).toBeNull();
    const cond = await conditions();
    const marine = R.buildMarine(cond, HOSSEGOR);
    expect(marine.waveHeightMeters).toBeCloseTo(1.4);
    expect(marine.dailyForecast).toHaveLength(3);
    const a = R.assessSpot(HOSSEGOR, marine, null, null);
    expect(a.difficulty.level).toBeTruthy();
    expect(a.today.level).toBe('intermediaire');
    expect(a.usability).toBeTruthy();
    expect(R.assessSpot(HOSSEGOR, null, null, null).today).toBeNull();
  });

  test('les fiches saisies à la main priment sur les estimations', async () => {
    const spot = { ...HOSSEGOR, manual: { niveau: 'expert', surveillance: 'surveille', periode: 'juillet-août', source: 'association' } };
    const a = R.assessSpot(spot, null, { wikipediaExtract: 'Plage surveillée.' }, null);
    expect(a.difficulty.level).toBe('expert');
    expect(a.difficulty.reasons[0]).toMatch(/association/);
    expect(a.lifeguard.status).toBe('surveille');
    expect(a.lifeguard.period).toBe('juillet-août');
  });

  test('todayLevel compare la houle du jour au niveau du spot', () => {
    expect(R.todayLevel(0.6, 'debutant').level).toBe('debutant');
    expect(R.todayLevel(1.5, 'debutant').harderThanUsual).toBe(true);
    expect(R.todayLevel(2.5, 'expert').harderThanUsual).toBe(false);
    expect(R.todayLevel(3.5, 'inconnu').level).toBe('expert');
  });
});

describe('observations de méduses (iNaturalist)', () => {
  const base = () => R.assessJellyfishRisk({ lat: 43.3, lng: 5.3, countryCode: 'FR', osmTags: {}, marine: null });

  test('des observations récentes et dangereuses relèvent le risque', () => {
    const obs = {
      radiusKm: 30, total: 40,
      items: [{ date: iso(2), dangerous: true, name: 'Physalia physalis', common: 'Galère portugaise' }, { date: iso(10), name: 'Aurelia' }],
      byMonth: Array.from({ length: 12 }, (_, m) => (m === new Date().getUTCMonth() ? 30 : 1)),
    };
    const j = R.applyObservations(base(), obs, true);
    expect(['eleve', 'critique']).toContain(j.riskLevel);
    expect(j.confidence).toBe('elevee');
    expect(j.reasons.join(' ')).toMatch(/observation/);
    expect(j.observedFromReviews).toBe(true);
  });

  test('un mois historiquement calme et sans observation baisse le risque', () => {
    const obs = { radiusKm: 30, total: 50, items: [{ date: iso(90), name: 'Aurelia' }], byMonth: Array.from({ length: 12 }, (_, m) => (m === new Date().getUTCMonth() ? 0 : 5)) };
    const j = R.applyObservations(base(), obs, false);
    expect(j.reasons.join(' ')).toMatch(/calme|Aucune observation/);
    const few = R.applyObservations(base(), { radiusKm: 30, total: 0, items: [], byMonth: Array(12).fill(0) }, false);
    expect(few.confidence).toBe('faible');
    expect(few.reasons.join(' ')).toMatch(/Peu d'observations/);
    const danger = R.applyObservations({ ...base(), score: 0 }, { radiusKm: 30, total: 3, items: [{ date: iso(3), dangerous: true, name: 'Pelagia' }], byMonth: Array(12).fill(0) }, false);
    expect(danger.riskLevel).toBe('eleve');
  });

  test('fetchJellyObservations interroge iNaturalist et signale une panne totale', async () => {
    vi.stubGlobal('fetch', vi.fn(async (u) => ({
      ok: true,
      json: async () => (u.includes('histogram')
        ? { results: { month_of_year: { 8: 12 } } }
        : { total_results: 1, results: [{ id: 3, time_observed_at: `${iso(1)}T10:00:00Z`, taxon: { name: 'Physalia physalis' }, photos: [] }] }),
    })));
    const o = await R.fetchJellyObservations(43.3, 5.3);
    expect(o.items[0]).toMatchObject({ name: 'Physalia physalis', dangerous: true });
    expect(o.byMonth[7]).toBe(12);
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false })));
    await expect(R.fetchJellyObservations(43.3, 5.3)).rejects.toThrow('iNaturalist');
  });
});

describe('informations externes', () => {
  test('fetchExternalInfo lit Wikipédia (article indiqué dans OSM) et les postes de secours', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ query: { pages: { 5: { title: 'Hossegor', fullurl: 'https://en.wikipedia.org/wiki/Hossegor', extract: ' Surf town. ' } } } }) })));
    const overpass = vi.fn(async () => ({ elements: [
      { type: 'node', id: 1, lat: 43.675, lon: -1.443, tags: { emergency: 'lifeguard', operator: 'SNSM', 'opening_hours:lifeguard': 'Jul-Aug 11:00-19:00' } },
      { type: 'way', id: 2, center: { lat: 43.672, lon: -1.44 }, tags: { name: 'Poste sud' } },
      { type: 'node', id: 3, tags: {} },
    ] }));
    const x = await R.fetchExternalInfo({ ...HOSSEGOR, tags: { wikipedia: 'en:Hossegor' } }, overpass);
    expect(x.wikipediaExtract).toBe('Surf town.');
    expect(x.nearbyLifeguardPosts.map((p) => p.osmId)).toEqual(['1', '2']);
    expect(x.nearbyLifeguardPosts[0].openingHours).toMatch(/Jul/);
    expect(x.externalLinks.some((l) => l.provider === 'Meduseo')).toBe(true);
  });

  test('fetchExternalInfo tolère Wikipédia et Overpass indisponibles', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('hors ligne'); }));
    const spot = { ...HOSSEGOR, countryCode: 'PT', name: 'Praia da Nazaré', osmId: null };
    const x = await R.fetchExternalInfo(spot, async () => { throw new Error('saturé'); });
    expect(x.wikipediaExtract).toBeNull();
    expect(x.nearbyLifeguardPosts).toEqual([]);
    expect(x.externalLinks.some((l) => l.provider === 'Meduseo')).toBe(false);
    const sansOverpass = await R.fetchExternalInfo(spot, null);
    expect(sansOverpass.nearbyLifeguardPosts).toEqual([]);
  });

  test('fetchWikipediaFranceSpots garde les spots de France métropolitaine', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ query: { pages: {
      1: { pageid: 1, title: 'La Nord (spot de surf)', coordinates: [{ lat: 43.67, lon: -1.44 }], fullurl: 'https://fr.wikipedia.org/wiki/La_Nord', extract: 'Vague puissante.' },
      2: { pageid: 2, title: 'Teahupoo', coordinates: [{ lat: -17.85, lon: -149.26 }] },
      3: { pageid: 3, title: 'Surf School Biarritz', coordinates: [{ lat: 43.48, lon: -1.56 }] },
      4: { pageid: 4, title: 'Sans coordonnées' },
    } } }) })));
    const spots = await R.fetchWikipediaFranceSpots();
    expect(spots.map((s) => s.name)).toEqual(['La Nord']);
    expect(spots[0]).toMatchObject({ id: 'wiki:1', countryCode: 'FR', source: 'wikipedia' });
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('hors ligne'); }));
    expect(await R.fetchWikipediaFranceSpots()).toEqual([]);
  });

  test('findDuplicate reconnaît un spot déjà connu', () => {
    const existing = [HOSSEGOR, { id: 'x', name: 'Les Culs Nus', lat: 43.70, lon: -1.44 }];
    expect(R.findDuplicate(existing, { name: 'Plage de la Gravière', lat: 43.675, lon: -1.443 })).toBe(HOSSEGOR);
    expect(R.findDuplicate(existing, { name: 'Autre', osmType: 'node', osmId: '1', lat: 0, lon: 0 })).toBe(HOSSEGOR);
    expect(R.findDuplicate(existing, { name: 'La Gravière', lat: 44.5, lon: -1.2 })).toBeNull();
  });
});

describe('export CSV', () => {
  test('échappe les virgules et guillemets', () => {
    const spot = {
      name: 'Plage "Centrale", Nord', countryCode: 'FR', coastalZone: 'Landes', lat: 43.6, lng: -1.4, googlePlaceId: null, osmId: '9', osmType: 'node',
      difficulty: { label: 'Débutant', confidence: 'elevee' }, lifeguard: { label: 'Surveillée', operator: 'SNSM', period: 'été' },
      jellyfish: { label: 'Faible', score: 10, sst5DayMeanC: null, waterTempC: 17 }, usability: { label: 'Praticable' },
      googleRating: 4.6, googleUserRatingCount: 120, sources: ['OSM', 'Wikipédia'],
    };
    const csv = R.exportSpotsToCsv([spot, { ...spot, name: 'Simple', osmId: null, jellyfish: { label: 'Faible', score: 5 }, googleRating: null, googleUserRatingCount: null }]);
    const lines = csv.split('\n');
    expect(lines).toHaveLength(3);
    expect(lines[1]).toMatch(/^"Plage ""Centrale"", Nord"/);
    expect(lines[1]).toContain('node/9');
    expect(lines[2]).toMatch(/^Simple,/);
  });
});
