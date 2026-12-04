// Doublures partagées par les tests de l'appli Swellr : réseau simulé et faux Leaflet.
import { vi } from 'vitest';

const pad = (n) => String(n).padStart(2, '0');
const isoDay = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

/** Prévisions Open-Meteo (un point) centrées sur aujourd'hui : 5 jours passés + 9 jours à venir. */
export function pointForecast({ wave = 1.4, gusts = 18, code = 1 } = {}) {
  const start = new Date(Date.now() - 5 * 86400e3);
  const times = [];
  const days = [];
  for (let d = 0; d < 14; d++) {
    const day = new Date(start.getTime() + d * 86400e3);
    days.push(isoDay(day));
    for (let h = 0; h < 24; h++) times.push(`${isoDay(day)}T${pad(h)}:00`);
  }
  const arr = (f) => times.map((_, i) => f(i));
  return {
    weather: {
      timezone: 'Europe/Paris', utc_offset_seconds: 3600, elevation: 3,
      hourly: {
        time: times, temperature_2m: arr(() => 16), apparent_temperature: arr(() => 14), precipitation: arr(() => 0),
        precipitation_probability: arr(() => 5), weather_code: arr((i) => (i % 24 === 15 ? 3 : code)), cape: arr(() => 0),
        wind_speed_10m: arr(() => 7), wind_gusts_10m: arr(() => gusts), wind_direction_10m: arr(() => 100), uv_index: arr(() => 2), visibility: arr(() => 20000),
      },
      daily: {
        time: days, weather_code: days.map(() => code), temperature_2m_max: days.map(() => 19), temperature_2m_min: days.map(() => 11),
        sunrise: days.map((d) => `${d}T08:00`), sunset: days.map((d) => `${d}T18:00`), daylight_duration: days.map(() => 36000),
        precipitation_sum: days.map(() => 0), precipitation_probability_max: days.map(() => 5), wind_speed_10m_max: days.map(() => 12),
        wind_gusts_10m_max: days.map(() => 20), wind_direction_10m_dominant: days.map(() => 100), uv_index_max: days.map(() => 3),
      },
    },
    marine: {
      hourly: {
        time: times, wave_height: arr(() => wave), wave_direction: arr(() => 285), wave_period: arr(() => 11),
        swell_wave_height: arr(() => wave), swell_wave_direction: arr(() => 290), swell_wave_period: arr(() => 13), wind_wave_height: arr(() => 0.2),
        secondary_swell_wave_height: arr(() => 0.3), secondary_swell_wave_period: arr(() => 7), secondary_swell_wave_direction: arr(() => 300),
        sea_level_height_msl: arr((i) => Math.round(1000 * Math.sin((i / 12.42) * 2 * Math.PI)) / 1000),
        sea_surface_temperature: arr(() => 15.5), ocean_current_velocity: arr(() => 0.4), ocean_current_direction: arr(() => 180),
      },
    },
  };
}

/** Grille de prévisions 48 h (requête multi-points de l'animation météo). */
function gridForecast(url, marine) {
  const lats = /latitude=([^&]+)/.exec(url)[1].split(',');
  const lons = /longitude=([^&]+)/.exec(url)[1].split(',');
  const time = Array.from({ length: 48 }, (_, h) => {
    const d = new Date(Date.now() + h * 3600e3);
    return `${isoDay(d)}T${pad(d.getUTCHours())}:00`;
  });
  return lats.map((lat, i) => ({
    latitude: +lat, longitude: +lons[i],
    hourly: marine
      ? { time, wave_height: time.map((_, h) => (i + h) % 7 === 0 ? null : 0.3 + ((i + h) % 6)), wave_direction: time.map(() => 280) }
      : {
        time,
        cloud_cover: time.map((_, h) => (i * 7 + h * 13) % 100),
        precipitation: time.map((_, h) => ((i + h) % 9) * 1.4),
        weather_code: time.map((_, h) => [0, 3, 61, 80, 95, 51][(i + h) % 6]),
        cape: time.map((_, h) => ((i + h) % 4) * 600),
        wind_speed_10m: time.map((_, h) => ((i + h) % 8) * 9),
        wind_direction_10m: time.map(() => 250),
      },
  }));
}

const json = (body, ok = true) => ({ ok, status: ok ? 200 : 503, json: async () => body, text: async () => JSON.stringify(body), blob: async () => new Blob(['x']) });

/** fetch simulé : répond comme les services utilisés par Swellr. `opts` permet de provoquer des pannes. */
export function fakeNetwork(opts = {}) {
  const forecast = pointForecast(opts.forecast);
  return vi.fn(async (input) => {
    const url = String(input);
    if (url.startsWith('data:')) return json({});
    if (url.includes('api.open-meteo.com/v1/forecast')) {
      if (opts.weatherDown) return json({ error: true, reason: 'quota' }, false);
      return json(url.includes('latitude=') && /latitude=[^&]*,/.test(url) ? gridForecast(url, false) : forecast.weather);
    }
    if (url.includes('marine-api.open-meteo.com')) return json(/latitude=[^&]*,/.test(url) ? gridForecast(url, true) : forecast.marine);
    if (url.includes('geocoding-api')) return json({ results: opts.noPlace ? [] : [{ name: 'Lacanau', country: 'France', admin1: 'Gironde', latitude: 45.0, longitude: -1.2 }] });
    if (url.includes('rainviewer')) {
      if (opts.rainDown) throw new Error('hors ligne');
      return json({ host: 'https://tilecache.rainviewer.com', radar: { past: [{ path: '/v2/radar/1' }] } });
    }
    if (url.includes('inaturalist.org/v1/observations/histogram')) return json({ results: { month_of_year: { 1: 0, 7: 12, 8: 30 } } });
    if (url.includes('inaturalist.org/v1/observations')) {
      return json({ results: [{ id: 7, observed_on: new Date().toISOString().slice(0, 10), taxon: { name: 'Pelagia noctiluca', preferred_common_name: 'Pélagie' }, place_guess: 'Hossegor', uri: 'https://www.inaturalist.org/observations/7', photos: [{ url: 'https://static.inaturalist.org/x.jpg' }], geojson: { coordinates: [-1.44, 43.66] } }] });
    }
    if (url.includes('wikipedia.org')) {
      if (url.includes('list=search')) return json({ query: { search: [{ title: 'Hossegor', snippet: 'station de surf' }] } });
      return json({ query: { pages: { 1: { title: 'Hossegor', fullurl: 'https://fr.wikipedia.org/wiki/Hossegor', extract: 'Station balnéaire réputée pour le surf.' } } } });
    }
    if (url.includes('nominatim')) {
      return json([{ type: 'parking', category: 'amenity', name: 'Parking de la Gravière', lat: '43.67', lon: '-1.44', osm_type: 'way', osm_id: 1, extratags: { fee: 'no', capacity: '200' } }]);
    }
    if (url.includes('overpass') || url.includes('/interpreter')) {
      return json({ elements: [{ type: 'node', id: 9, lat: 43.661, lon: -1.441, tags: { emergency: 'lifeguard', name: 'Poste central', operator: 'SNSM' } }] });
    }
    if (url.includes('actualites.json')) return json([]);
    return json({}, false);
  });
}

/** Faux Leaflet : assez fidèle pour que l'appli dessine sa carte sans navigateur. */
export function fakeLeaflet() {
  const handlers = {};
  let zoom = 7;
  let center = { lat: 44.6, lng: -1.6 };
  const bounds = () => {
    const b = {
      pad: () => b,
      contains: () => true,
      getSouthWest: () => ({ lat: center.lat - 1, lng: center.lng - 1 }),
      getNorthEast: () => ({ lat: center.lat + 1, lng: center.lng + 1 }),
    };
    return b;
  };
  const layer = () => {
    const l = {
      addTo: () => l, on: () => l, bindTooltip: () => l, clearLayers: () => l, setLatLng: () => l, setOpacity: () => l,
    };
    return l;
  };
  const map = {
    handlers,
    setView: (c, z) => { center = { lat: c[0], lng: c[1] }; zoom = z; return map; },
    flyTo: (c, z) => map.setView(c, z),
    on: (evt, fn) => { handlers[evt] = fn; return map; },
    getCenter: () => center,
    getZoom: () => zoom,
    getBounds: bounds,
    hasLayer: () => true,
    removeLayer: () => map,
    invalidateSize: () => map,
    unproject: () => ({ lat: center.lat, lng: center.lng }),
    setZoom: (z) => { zoom = z; },
  };
  const point = (x, y) => ({ x, y, scaleBy: () => point(x, y), add: () => point(x, y) });
  const L = {
    map: () => map,
    tileLayer: layer, layerGroup: layer, marker: layer, imageOverlay: layer,
    divIcon: (o) => o,
    point,
    latLngBounds: bounds,
    Util: { wrapNum: (v) => v },
    CRS: { EPSG3857: { project: (ll) => point(ll.lng * 1000, ll.lat * 1000), unproject: (p) => ({ lat: p.y / 1000, lng: p.x / 1000 }) } },
    GridLayer: {
      extend(proto) {
        return function SatLayer() {
          const l = layer();
          Object.assign(l, proto, {
            _map: map, _wrapCoords: (c) => ({ ...c, scaleBy: () => point(0, 0) }), getTileSize: () => point(256, 256),
          });
          return l;
        };
      },
    },
  };
  return { L, map };
}

/** Canvas minimal (jsdom n'implémente pas le dessin). */
export function stubCanvas() {
  const ctx = {
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4).fill(210) }),
    putImageData: () => {}, drawImage: () => {},
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ctx);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(() => 'data:image/png;base64,AAAA');
}

/** Image qui « se charge » dès qu'on lui donne une source (ou échoue si la source contient « casse »). */
export class FakeImage {
  constructor() { this.width = 2000; this.height = 1500; }
  set src(v) { this._src = v; setTimeout(() => (String(v).includes('casse') ? this.onerror && this.onerror() : this.onload && this.onload())); }
  get src() { return this._src; }
}
