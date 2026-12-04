/*
 * surf-core.js — Moteur "conditions surf" sans dépendance.
 * Fonctionne dans le navigateur (window.SurfCore) et dans Node 18+ (require).
 *
 *   const data = await SurfCore.getConditions(lat, lon, { days: 7 });
 *
 * Sources : Open-Meteo (gratuit, sans clé) — API météo + API marine.
 * Les marées viennent du niveau de la mer modélisé (sea_level_height_msl, ~8 km) :
 * bonne indication des horaires, mais ne remplace pas un annuaire SHOM.
 */
(function (global) {
  'use strict';

  const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';
  const MARINE_URL = 'https://marine-api.open-meteo.com/v1/marine';

  const WEATHER_HOURLY = [
    'temperature_2m', 'apparent_temperature', 'precipitation', 'precipitation_probability',
    'weather_code', 'cape', 'wind_speed_10m', 'wind_gusts_10m', 'wind_direction_10m',
    'uv_index', 'visibility',
  ];
  const WEATHER_DAILY = [
    'weather_code', 'temperature_2m_max', 'temperature_2m_min', 'sunrise', 'sunset',
    'daylight_duration', 'precipitation_sum', 'precipitation_probability_max',
    'wind_speed_10m_max', 'wind_gusts_10m_max', 'wind_direction_10m_dominant', 'uv_index_max',
  ];
  const MARINE_HOURLY_FULL = [
    'wave_height', 'wave_direction', 'wave_period',
    'swell_wave_height', 'swell_wave_direction', 'swell_wave_period',
    'wind_wave_height',
    'secondary_swell_wave_height', 'secondary_swell_wave_period', 'secondary_swell_wave_direction',
    'sea_level_height_msl', 'sea_surface_temperature',
    'ocean_current_velocity', 'ocean_current_direction',
  ];
  const MARINE_HOURLY_MIN = [
    'wave_height', 'wave_direction', 'wave_period',
    'swell_wave_height', 'swell_wave_direction', 'swell_wave_period',
    'sea_level_height_msl', 'sea_surface_temperature',
  ];

  // ---------------------------------------------------------------- utilitaires
  const rad = Math.PI / 180;
  const num = (v) => (typeof v === 'number' && isFinite(v) ? v : null);
  const round = (v, d = 0) => (v == null ? null : Math.round(v * 10 ** d) / 10 ** d);

  /** "2026-12-03T14:00" (heure locale du spot) <-> millisecondes "pseudo-UTC". */
  const toMs = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), +(s.slice(11, 13) || 0), +(s.slice(14, 16) || 0));
  const fromMs = (ms) => new Date(ms).toISOString().slice(0, 16);

  function angleDiff(a, b) {
    const d = Math.abs(((a - b) % 360) + 360) % 360;
    return d > 180 ? 360 - d : d;
  }

  function circularMean(angles) {
    let x = 0, y = 0, n = 0;
    for (const a of angles) {
      if (a == null) continue;
      x += Math.cos(a * rad); y += Math.sin(a * rad); n++;
    }
    if (!n) return null;
    return (Math.atan2(y, x) / rad + 360) % 360;
  }

  const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
  const compass = (deg) => (deg == null ? '–' : COMPASS[Math.round(deg / 22.5) % 16]);

  async function fetchJson(url, timeoutMs = 15000) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      const res = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
      const body = await res.json().catch(() => ({}));
      if (!res.ok || body.error) throw new Error(body.reason || `HTTP ${res.status}`);
      return body;
    } finally {
      if (t) clearTimeout(t);
    }
  }

  // ---------------------------------------------------------------- météo
  function decodeWeather(code) {
    if (code == null) return { label: 'Inconnu', icon: '❔' };
    if (code === 0) return { label: 'Ciel dégagé', icon: '☀️' };
    if (code === 1) return { label: 'Plutôt dégagé', icon: '🌤️' };
    if (code === 2) return { label: 'Partiellement nuageux', icon: '⛅' };
    if (code === 3) return { label: 'Couvert', icon: '☁️' };
    if (code <= 48) return { label: 'Brouillard', icon: '🌫️' };
    if (code <= 57) return { label: 'Bruine', icon: '🌦️' };
    if (code <= 67) return { label: 'Pluie', icon: '🌧️' };
    if (code <= 77) return { label: 'Neige', icon: '❄️' };
    if (code <= 82) return { label: 'Averses', icon: '🌦️' };
    if (code <= 86) return { label: 'Averses de neige', icon: '🌨️' };
    return { label: 'Orage', icon: '⛈️' };
  }

  // ---------------------------------------------------------------- soleil
  // Calcul astronomique (méthode de suncalc) pour l'aube / le crépuscule civils.
  const J1970 = 2440588, J2000 = 2451545, DAY_MS = 864e5, J0 = 0.0009, OBLIQ = rad * 23.4397;
  const toDays = (date) => date.valueOf() / DAY_MS - 0.5 + J1970 - J2000;
  const fromJulian = (j) => new Date((j + 0.5 - J1970) * DAY_MS);

  function sunEvents(dateUtcNoon, lat, lon) {
    const lw = rad * -lon, phi = rad * lat, d = toDays(dateUtcNoon);
    const n = Math.round(d - J0 - lw / (2 * Math.PI));
    const ds = J0 + lw / (2 * Math.PI) + n;
    const M = rad * (357.5291 + 0.98560028 * ds);
    const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
    const L = M + C + rad * 102.9372 + Math.PI;
    const dec = Math.asin(Math.sin(OBLIQ) * Math.sin(L));
    const jNoon = J2000 + ds + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
    const at = (h) => {
      const cosW = (Math.sin(h * rad) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec));
      if (cosW < -1 || cosW > 1) return null;
      const w = Math.acos(cosW);
      const jSet = J2000 + (J0 + (w + lw) / (2 * Math.PI) + n) + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
      return { rise: fromJulian(jNoon - (jSet - jNoon)), set: fromJulian(jSet) };
    };
    const civil = at(-6);
    return { dawn: civil && civil.rise, dusk: civil && civil.set };
  }

  // ---------------------------------------------------------------- lune
  const SYNODIC = 29.530588853;
  const REF_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);

  function moonInfo(date) {
    const age = ((((date.valueOf() - REF_NEW_MOON) / DAY_MS) % SYNODIC) + SYNODIC) % SYNODIC;
    const illumination = Math.round(((1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2) * 100);
    const phases = [
      [1.0, 'Nouvelle lune', '🌑'], [6.4, 'Premier croissant', '🌒'], [8.4, 'Premier quartier', '🌓'],
      [13.8, 'Gibbeuse croissante', '🌔'], [15.8, 'Pleine lune', '🌕'], [21.1, 'Gibbeuse décroissante', '🌖'],
      [23.1, 'Dernier quartier', '🌗'], [28.5, 'Dernier croissant', '🌘'], [99, 'Nouvelle lune', '🌑'],
    ];
    const [, name, icon] = phases.find(([lim]) => age < lim);
    // Les plus grosses marées arrivent ~1,5 jour après nouvelle et pleine lune.
    const lag = 1.5;
    const dSyzygy = Math.min(
      angleDiff(((age - lag) / SYNODIC) * 360, 0),
      angleDiff(((age - lag) / SYNODIC) * 360, 180)
    ) / 360 * SYNODIC;
    let tideType, tideLabel;
    if (dSyzygy <= 2.5) { tideType = 'vives_eaux'; tideLabel = 'Vives-eaux (grandes marées, courants forts)'; }
    else if (dSyzygy >= 5) { tideType = 'mortes_eaux'; tideLabel = 'Mortes-eaux (petites marées, courants faibles)'; }
    else { tideType = 'moyenne'; tideLabel = 'Marées moyennes'; }
    return { ageDays: round(age, 1), illumination, name, icon, tideType, tideLabel };
  }

  // ---------------------------------------------------------------- marées
  function findTideExtremes(times, levels) {
    const out = [];
    for (let i = 1; i < levels.length - 1; i++) {
      const a = levels[i - 1], b = levels[i], c = levels[i + 1];
      if (a == null || b == null || c == null) continue;
      const isHigh = b >= a && b > c;
      const isLow = b <= a && b < c;
      if (!isHigh && !isLow) continue;
      // interpolation parabolique pour affiner l'heure et la hauteur
      const denom = a - 2 * b + c;
      const off = denom !== 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / denom)) : 0;
      const h = b - 0.25 * (a - c) * off;
      const ms = toMs(times[i]) + off * 3600e3;
      out.push({ time: fromMs(ms), ms, height: round(h, 2), type: isHigh ? 'PM' : 'BM' });
    }
    // supprime les faux extrêmes (bruit) trop rapprochés
    return out.filter((e, i, arr) => !(i > 0 && arr[i - 1].type === e.type && e.ms - arr[i - 1].ms < 4 * 3600e3));
  }

  function tideAt(ms, extremes, level) {
    let prev = null, next = null;
    for (const e of extremes) {
      if (e.ms <= ms) prev = e;
      else { next = e; break; }
    }
    if (!prev || !next) return { height: level, trend: null, label: '–', tideHour: null };
    const rising = next.type === 'PM';
    const minsToNext = (next.ms - ms) / 60e3;
    const minsFromPrev = (ms - prev.ms) / 60e3;
    const frac = (ms - prev.ms) / (next.ms - prev.ms);
    const tideHour = Math.min(6, Math.max(1, Math.ceil(frac * 6)));
    let label;
    if (minsFromPrev <= 30) label = prev.type === 'PM' ? 'Pleine mer (étale)' : 'Basse mer (étale)';
    else if (minsToNext <= 30) label = next.type === 'PM' ? 'Pleine mer (étale)' : 'Basse mer (étale)';
    else if (tideHour === 3 || tideHour === 4) label = rising ? 'Mi-marée montante' : 'Mi-marée descendante';
    else label = `${rising ? 'Montante' : 'Descendante'} — ${tideHour}${tideHour === 1 ? 're' : 'e'} heure`;
    return {
      height: level,
      trend: rising ? 'montante' : 'descendante',
      label,
      tideHour,
      range: round(Math.abs(next.height - prev.height), 2),
      // Gironde/Landes : courants de baïne surtout les 3 premières heures de la montante
      // et les 3 dernières heures de la descendante.
      baineRisk: rising ? tideHour <= 3 : tideHour >= 4,
    };
  }

  // ---------------------------------------------------------------- surf
  function windRelation(windFrom, beachFacing) {
    if (windFrom == null || beachFacing == null) return { type: 'inconnu', label: '–' };
    const d = angleDiff(windFrom, beachFacing);
    if (d <= 50) return { type: 'onshore', label: 'Vent de mer (onshore)' };
    if (d >= 130) return { type: 'offshore', label: 'Vent de terre (offshore)' };
    return { type: 'side', label: 'Vent de travers (side-shore)' };
  }

  function wetsuitFor(sst) {
    if (sst == null) return null;
    if (sst >= 24) return 'Lycra / boardshort';
    if (sst >= 21) return 'Shorty ou 2 mm';
    if (sst >= 18) return 'Combinaison 3/2 mm';
    if (sst >= 15) return 'Combinaison 4/3 mm';
    if (sst >= 12) return 'Combinaison 5/4 mm + chaussons';
    return '5/4 ou 6/5 mm + chaussons, gants, cagoule';
  }

  /** Puissance de houle approximative (kW par mètre de front de vague). */
  const wavePower = (h, t) => (h == null || t == null ? null : round(0.49 * h * h * t, 1));

  function hourScore(h) {
    if (h.wave == null) return null;
    let s;
    const w = h.wave;
    if (w < 0.4) s = 0; else if (w < 0.7) s = 3; else if (w < 1.2) s = 6;
    else if (w < 2.5) s = 8; else if (w < 3.5) s = 6; else s = 3;
    const T = h.swellPeriod != null ? h.swellPeriod : h.wavePeriod;
    if (T != null) { if (T >= 12) s += 2; else if (T >= 9) s += 1; else if (T < 7) s -= 2; }
    const wind = h.wind || 0;
    if (h.windRel.type === 'offshore') s += wind < 25 ? 2 : 0;
    else if (h.windRel.type === 'onshore') s -= wind > 20 ? 3 : wind > 10 ? 1 : 0;
    else if (h.windRel.type === 'side') s -= wind > 30 ? 2 : wind > 18 ? 1 : 0;
    if (wind < 8) s += 1; // mer lisse ("glassy")
    if (h.tide && h.tide.trend === 'montante' && h.tide.tideHour >= 2 && h.tide.tideHour <= 5) s += 0.5;
    // les bonus ne doivent pas transformer des petites vagues en "excellent"
    const cap = w < 0.4 ? 1 : w < 0.7 ? 5 : w < 1.0 ? 7 : 10;
    return Math.max(0, Math.min(cap, Math.round(s)));
  }

  const SCORE_LABELS = [
    [2, 'Plat / mauvais', 'mauvais'], [4, 'Moyen', 'moyen'], [6, 'Correct', 'correct'],
    [8, 'Bon', 'bon'], [10, 'Excellent', 'excellent'],
  ];
  const scoreLabel = (s) => (s == null ? { label: 'Pas de données vagues', key: 'na' } : (([, label, key]) => ({ label, key }))(SCORE_LABELS.find(([m]) => s <= m)));

  function hourAlerts(h) {
    const a = [];
    if (h.code != null && h.code >= 95) a.push({ level: 'danger', text: 'Orage : sortir de l\'eau (risque de foudre)' });
    else if (h.cape != null && h.cape >= 1000 && (h.precipProb || 0) >= 40) a.push({ level: 'warn', text: 'Atmosphère orageuse' });
    if (h.gusts != null && h.gusts >= 70) a.push({ level: 'danger', text: `Rafales ${Math.round(h.gusts)} km/h` });
    else if (h.gusts != null && h.gusts >= 50) a.push({ level: 'warn', text: `Rafales ${Math.round(h.gusts)} km/h` });
    if (h.wave != null && h.wave >= 3.5) a.push({ level: 'danger', text: `Grosse houle ${h.wave} m : experts uniquement` });
    else if (h.wave != null && h.wave >= 2.5) a.push({ level: 'warn', text: `Houle ${h.wave} m : surfeurs confirmés` });
    if (h.visibility != null && h.visibility < 1000) a.push({ level: 'warn', text: 'Brouillard / visibilité réduite' });
    if (h.current != null && h.current >= 1.5) a.push({ level: 'warn', text: `Courant fort au large (${h.current} km/h)` });
    return a;
  }

  // ---------------------------------------------------------------- assemblage
  function buildHours(weather, marine) {
    const W = weather.hourly, M = (marine && marine.hourly) || {};
    const mIdx = new Map((M.time || []).map((t, i) => [t, i]));
    const mv = (key, i) => (i == null || !M[key] ? null : num(M[key][i]));
    return W.time.map((time, i) => {
      const j = mIdx.get(time);
      return {
        time, ms: toMs(time), date: time.slice(0, 10), hour: +time.slice(11, 13),
        temp: num(W.temperature_2m[i]), feels: num(W.apparent_temperature[i]),
        precip: num(W.precipitation[i]), precipProb: num(W.precipitation_probability[i]),
        code: num(W.weather_code[i]), cape: num(W.cape[i]),
        wind: num(W.wind_speed_10m[i]), gusts: num(W.wind_gusts_10m[i]), windDir: num(W.wind_direction_10m[i]),
        uv: num(W.uv_index[i]), visibility: num(W.visibility[i]),
        wave: mv('wave_height', j), waveDir: mv('wave_direction', j), wavePeriod: mv('wave_period', j),
        swell: mv('swell_wave_height', j), swellDir: mv('swell_wave_direction', j), swellPeriod: mv('swell_wave_period', j),
        windWave: mv('wind_wave_height', j),
        swell2: mv('secondary_swell_wave_height', j), swell2Period: mv('secondary_swell_wave_period', j), swell2Dir: mv('secondary_swell_wave_direction', j),
        seaLevel: mv('sea_level_height_msl', j), sst: mv('sea_surface_temperature', j),
        current: mv('ocean_current_velocity', j), currentDir: mv('ocean_current_direction', j),
      };
    });
  }

  function bestWindow(hours) {
    let best = null;
    for (let i = 0; i < hours.length - 1; i++) {
      const a = hours[i], b = hours[i + 1];
      if (a.score == null || b.score == null || a.alerts.some((x) => x.level === 'danger') || b.alerts.some((x) => x.level === 'danger')) continue;
      const s = (a.score + b.score) / 2;
      if (!best || s > best.score) best = { start: a.time.slice(11, 16), end: fromMs(b.ms + 3600e3).slice(11, 16), score: round(s, 1) };
    }
    return best;
  }

  function dayVerdict(daylight, best) {
    const storm = daylight.some((h) => h.code != null && h.code >= 95);
    const maxGust = Math.max(0, ...daylight.map((h) => h.gusts || 0));
    const maxWave = Math.max(0, ...daylight.map((h) => h.wave || 0));
    if (storm) return { key: 'deconseille', label: '⛔ Déconseillé — orage prévu', reason: 'Orage pendant la journée : risque de foudre dans l\'eau.' };
    if (maxGust >= 70) return { key: 'deconseille', label: '⛔ Déconseillé — tempête', reason: `Rafales jusqu'à ${Math.round(maxGust)} km/h.` };
    if (maxWave >= 3.5) return { key: 'experts', label: '⚠️ Experts uniquement', reason: `Houle jusqu'à ${round(maxWave, 1)} m.` };
    if (!best) return { key: 'na', label: 'Pas de données vagues', reason: '' };
    const sl = scoreLabel(Math.round(best.score));
    return { key: sl.key, label: sl.label, reason: `Meilleur créneau ${best.start}–${best.end}` };
  }

  /**
   * Récupère et calcule toutes les conditions pour un point.
   * options : { days: 1..8, facing: orientation de la plage en degrés (d'où viennent les vagues), fetchJson }
   */
  async function getConditions(lat, lon, options = {}) {
    const days = Math.max(1, Math.min(8, options.days || 7));
    const get = options.fetchJson || fetchJson;
    const base = `latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&timezone=auto&past_days=5&forecast_days=${days + 1}`;
    const weatherUrl = `${WEATHER_URL}?${base}&hourly=${WEATHER_HOURLY.join(',')}&daily=${WEATHER_DAILY.join(',')}&wind_speed_unit=kmh`;
    const marineUrl = (vars) => `${MARINE_URL}?${base}&hourly=${vars.join(',')}&cell_selection=sea&length_unit=metric`;

    const weatherP = get(weatherUrl);
    let marine = null, marineError = null;
    try { marine = await get(marineUrl(MARINE_HOURLY_FULL)); } catch (e1) {
      try { marine = await get(marineUrl(MARINE_HOURLY_MIN)); } catch (e2) { marineError = e2.message; }
    }
    const weather = await weatherP;
    const offsetMs = (weather.utc_offset_seconds || 0) * 1000;
    const nowMs = (options.now ? options.now.valueOf() : Date.now()) + offsetMs;

    const hours = buildHours(weather, marine);
    const extremes = findTideExtremes(hours.map((h) => h.time), hours.map((h) => h.seaLevel));
    const levels = hours.map((h) => h.seaLevel).filter((v) => v != null);
    const maxRange = levels.length ? Math.max(...levels) - Math.min(...levels) : 0;
    const tideNegligible = !levels.length || maxRange < 0.6;
    const facing = options.facing != null ? options.facing : circularMean(hours.map((h) => (h.swellDir != null ? h.swellDir : h.waveDir)));

    // jours (hors veille ajoutée pour les marées)
    const todayStr = fromMs(nowMs).slice(0, 10);
    const D = weather.daily;
    const dayList = [];
    for (let i = 0; i < D.time.length; i++) {
      const date = D.time[i];
      if (date < todayStr || dayList.length >= days) continue;
      const sun = sunEvents(new Date(toMs(date) + 12 * 3600e3 - offsetMs), lat, lon);
      const local = (d) => (d ? fromMs(d.valueOf() + offsetMs) : null);
      dayList.push({
        date, code: num(D.weather_code[i]), weather: decodeWeather(num(D.weather_code[i])),
        tMin: num(D.temperature_2m_min[i]), tMax: num(D.temperature_2m_max[i]),
        precipSum: num(D.precipitation_sum[i]), precipProbMax: num(D.precipitation_probability_max[i]),
        windMax: num(D.wind_speed_10m_max[i]), gustMax: num(D.wind_gusts_10m_max[i]), windDirDominant: num(D.wind_direction_10m_dominant[i]),
        uvMax: num(D.uv_index_max[i]), daylightHours: D.daylight_duration[i] != null ? round(D.daylight_duration[i] / 3600, 1) : null,
        sunrise: D.sunrise[i], sunset: D.sunset[i], firstLight: local(sun.dawn), lastLight: local(sun.dusk),
        moon: moonInfo(new Date(toMs(date) + 12 * 3600e3 - offsetMs)),
        tides: tideNegligible ? [] : extremes.filter((e) => e.time.slice(0, 10) === date).map(({ time, height, type }) => ({ time, height, type })),
      });
    }
    const dayByDate = new Map(dayList.map((d) => [d.date, d]));

    for (const h of hours) {
      const day = dayByDate.get(h.date);
      h.weather = decodeWeather(h.code);
      h.isDaylight = !!(day && day.firstLight && day.lastLight && h.ms + 3600e3 > toMs(day.firstLight) && h.ms < toMs(day.lastLight));
      h.windRel = windRelation(h.windDir, facing);
      h.tide = tideNegligible ? null : tideAt(h.ms, extremes, h.seaLevel);
      h.power = wavePower(h.swell != null ? h.swell : h.wave, h.swellPeriod != null ? h.swellPeriod : h.wavePeriod);
      h.score = hourScore(h);
      h.scoreLabel = scoreLabel(h.score);
      h.alerts = hourAlerts(h);
      if (h.tide && h.tide.baineRisk && h.tide.range != null && h.tide.range > 1 && (h.wave || 0) >= 0.8) {
        h.alerts.push({ level: 'info', text: 'Courants de baïne possibles sur les plages de sable' });
      }
    }

    for (const d of dayList) {
      const dayHours = hours.filter((h) => h.date === d.date);
      const daylight = dayHours.filter((h) => h.isDaylight);
      d.waveMax = daylight.length ? Math.max(...daylight.map((h) => h.wave || 0)) : null;
      d.sstMean = round(daylight.map((h) => h.sst).filter((v) => v != null).reduce((s, v, _, a) => s + v / a.length, 0) || null, 1);
      // pour aujourd'hui, on ne garde que les heures encore à venir
      const remaining = d.date === todayStr ? daylight.filter((h) => h.ms >= nowMs - 3600e3) : daylight;
      d.bestWindow = bestWindow(remaining);
      d.verdict = d.date === todayStr && !remaining.length
        ? { key: 'na', label: 'Journée terminée', reason: 'Plus de créneau de jour aujourd\'hui.' }
        : dayVerdict(remaining, d.bestWindow);
      d.alerts = [...new Map(daylight.flatMap((h) => h.alerts).filter((a) => a.level !== 'info').map((a) => [a.text.replace(/\d+(\.\d+)?/g, '#'), a])).values()];
    }

    const visibleHours = hours.filter((h) => dayByDate.has(h.date));

    // historique (5 jours passés + aujourd'hui) : utilisé par le moteur méduses d'Atlas Surf
    const sstByDay = new Map();
    for (const h of hours) if (h.sst != null) { const a = sstByDay.get(h.date) || []; a.push(h.sst); sstByDay.set(h.date, a); }
    const history = {
      sstDaily: [...sstByDay.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, v]) => ({ date, mean: round(v.reduce((x, y) => x + y, 0) / v.length, 2) })),
      windMaxDaily: D.time.map((date, i) => ({ date, max: num(D.wind_speed_10m_max[i]) })),
    };
    const now = hours.reduce((best, h) => (Math.abs(h.ms - nowMs) < Math.abs(best.ms - nowMs) ? h : best), hours[0]);
    const today = dayList[0] || null;

    return {
      location: { lat, lon, timezone: weather.timezone, utcOffsetSeconds: weather.utc_offset_seconds, elevation: weather.elevation },
      beachFacing: facing == null ? null : Math.round(facing),
      beachFacingSource: options.facing != null ? 'fourni' : 'estimé (direction moyenne de la houle)',
      tideNegligible,
      now,
      today,
      days: dayList,
      hours: visibleHours,
      tideExtremes: tideNegligible ? [] : extremes.filter((e) => dayByDate.has(e.time.slice(0, 10))).map(({ time, height, type }) => ({ time, height, type })),
      wetsuit: wetsuitFor(now && now.sst),
      history,
      marineAvailable: !!marine,
      marineError,
      fetchedAt: new Date().toISOString(),
      sources: ['Open-Meteo Forecast API', 'Open-Meteo Marine API'],
    };
  }

  // ---------------------------------------------------------------- recherche de spots (OpenStreetMap)
  const OVERPASS_MIRRORS = [
    'https://overpass.openstreetmap.fr/api/interpreter',
    'https://overpass.private.coffee/api/interpreter',
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  ];
  // même filtre que l'ancienne appli Atlas Surf (écoles, magasins, rivières, lacs… exclus)
  const EXCLUDE_NAME_RE = /hostel|chambres?\s+d['’]?h[ôo]tes?|hotel|magasin|outlet|school|eskola|surfschule|shop|mall|awake park|club de la glisse|escf|surf house|center|mascaret|pororoca|fleuve|rivière|riviere|\briver\b|\blac\b|\blake\b|\blagoon\b|étang|etang|plan d'eau|base de loisirs|piscine|estuaire|^surf spot(\s*-\s*les sablettes)?$/i;

  /**
   * Cherche les spots de surf OpenStreetMap dans une zone.
   * bbox = [sud, ouest, nord, est] ; options : { includeBeaches, onStatus }
   * Renvoie [{ name, lat, lon, kind: 'surf'|'plage', osmType, osmId, tags }]
   */
  async function findSpots(bbox, options = {}) {
    try {
      const json = await overpass(buildSpotQuery(bbox, options), options.onStatus);
      return parseSpots(json);
    } catch (e) {
      // secours : Nominatim (plages nommées), qui fonctionne aussi depuis un fichier
      if (options.onStatus) options.onStatus('Serveurs Overpass indisponibles, recherche des plages via Nominatim…');
      const [s0, w0, n0, e0] = bbox;
      const list = await nominatim(`q=beach&viewbox=${w0.toFixed(4)},${n0.toFixed(4)},${e0.toFixed(4)},${s0.toFixed(4)}&bounded=1&limit=50&extratags=1`);
      return list.filter((p) => p.type === 'beach' && p.name && !EXCLUDE_NAME_RE.test(p.name)).map((p) => ({ name: p.name, lat: round(Number(p.lat), 5), lon: round(Number(p.lon), 5), kind: 'plage', osmType: p.osm_type, osmId: String(p.osm_id), tags: Object.assign({ natural: 'beach', name: p.name }, p.extratags || {}) }));
    }
  }

  function buildSpotQuery(bbox, options) {
    const b = bbox.map((v) => v.toFixed(4)).join(',');
    const excl = '[!"shop"][!"club"][!"office"][!"amenity"][!"leisure"][!"building"][!"tourism"]';
    const parts = [`nwr["sport"="surfing"]${excl}(${b});`];
    if (options.includeBeaches) parts.push(`nwr["natural"="beach"]["name"](${b});`);
    const query = `[out:json][timeout:25];(${parts.join('')});out center tags 400;`;
    return query;
  }

  function parseSpots(json) {
    const out = [];
    for (const el of json.elements || []) {
      const tags = el.tags || {};
      const name = tags['name:fr'] || tags.name;
      const lat = el.lat != null ? el.lat : el.center && el.center.lat;
      const lon = el.lon != null ? el.lon : el.center && el.center.lon;
      if (!name || lat == null || lon == null || EXCLUDE_NAME_RE.test(name)) continue;
      out.push({ name, lat: round(lat, 5), lon: round(lon, 5), kind: tags.sport === 'surfing' ? 'surf' : 'plage', osmType: el.type, osmId: String(el.id), tags });
    }
    // dédoublonnage (même nom à moins de 500 m)
    return out.filter((s, i) => !out.slice(0, i).some((o) => o.name === s.name && Math.abs(o.lat - s.lat) < 0.005 && Math.abs(o.lon - s.lon) < 0.005));
  }

  /** Envoie une requête Overpass (OpenStreetMap) en essayant plusieurs serveurs. Renvoie le JSON. */
  const IS_FILE = typeof location !== 'undefined' && location.protocol === 'file:';
  async function overpass(query, onStatus) {
    // Page ouverte comme fichier : les serveurs Overpass refusent (CORS / 403). On n'essaie même pas,
    // pour ne pas remplir la console d'erreurs ni faire attendre ; les fonctions ont un secours.
    if (IS_FILE) throw new Error('Overpass indisponible quand la page est ouverte comme fichier (fonctionne une fois la page en ligne)');
    const status = onStatus || (() => {});
    const ask = async (url) => {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const t = ctrl ? setTimeout(() => ctrl.abort(), 10000) : null;
      try {
        const res = await fetch(`${url}?data=${encodeURIComponent(query)}`, ctrl ? { signal: ctrl.signal } : undefined);
        const text = await res.text();
        if (!res.ok || !text.trim().startsWith('{')) throw new Error(`${url.split('/')[2]} : réponse ${res.status}`);
        return JSON.parse(text);
      } catch (e) {
        throw new Error(e.name === 'AbortError' ? `${url.split('/')[2]} : trop lent` : e.message);
      } finally { if (t) clearTimeout(t); }
    };
    // 1) les deux miroirs les plus fiables en parallèle, 2) les autres un par un, 3) un dernier essai
    const firstOk = (urls) => new Promise((resolve, reject) => {
      let left = urls.length; const errs = [];
      urls.forEach((u) => ask(u).then(resolve, (e) => { errs.push(e.message); if (--left === 0) reject(new Error(errs.join(' ; '))); }));
    });
    let lastErr = '';
    // ouverte comme fichier, la page est refusée par certains serveurs Overpass : un seul passage pour ne pas faire attendre
    const rounds = typeof location !== 'undefined' && location.protocol === 'file:' ? 1 : 2;
    for (let attempt = 0; attempt < rounds; attempt++) {
      try { status('Recherche dans OpenStreetMap…'); return await firstOk(OVERPASS_MIRRORS.slice(0, 2)); } catch (e) { lastErr = e.message; }
      for (const url of OVERPASS_MIRRORS.slice(2)) {
        status(`Serveur saturé, essai sur ${url.split('/')[2]}…`);
        try { return await ask(url); } catch (e) { lastErr = e.message; }
      }
      if (attempt < rounds - 1) { status('Serveurs OpenStreetMap chargés, nouvel essai…'); await new Promise((r) => setTimeout(r, 3000)); }
    }
    throw new Error(`Serveurs OpenStreetMap indisponibles pour le moment (${lastErr}). Réessaie dans une minute.`);
  }

  /**
   * Orientation réelle de la plage (direction de la mer, en degrés) à partir du trait de côte OpenStreetMap.
   * Dans OSM, les lignes natural=coastline sont dessinées « terre à gauche, mer à droite » :
   * la mer est donc à +90° du sens de la ligne. On fait la moyenne des segments les plus proches.
   */
  async function beachFacing(lat, lon, maxMs = 9000) {
    const q = `[out:json][timeout:10];way(around:1500,${lat.toFixed(5)},${lon.toFixed(5)})["natural"="coastline"];out geom;`;
    const json = await Promise.race([overpass(q), new Promise((_, rej) => setTimeout(() => rej(new Error('délai dépassé')), maxMs))]);
    const kx = Math.cos(lat * rad) * 111320, ky = 110540;
    const segs = [];
    for (const w of json.elements || []) {
      const g = w.geometry || [];
      for (let i = 0; i < g.length - 1; i++) {
        const ax = (g[i].lon - lon) * kx, ay = (g[i].lat - lat) * ky, bx = (g[i + 1].lon - lon) * kx, by = (g[i + 1].lat - lat) * ky;
        const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
        if (!len2) continue;
        const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
        const dist = Math.hypot(ax + t * dx, ay + t * dy);
        const bearing = (Math.atan2(dx, dy) / rad + 360) % 360; // 0 = nord, sens horaire
        segs.push({ dist, len: Math.sqrt(len2), normal: (bearing + 90) % 360 });
      }
    }
    if (!segs.length) return null;
    const dmin = Math.min(...segs.map((x) => x.dist));
    const near = segs.filter((x) => x.dist <= dmin + 300);
    let sx = 0, sy = 0;
    for (const x of near) { sx += Math.sin(x.normal * rad) * x.len; sy += Math.cos(x.normal * rad) * x.len; }
    return { facing: Math.round((Math.atan2(sx, sy) / rad + 360) % 360), distanceM: Math.round(dmin), segments: near.length, source: 'trait de côte OpenStreetMap' };
  }

  // ---------------------------------------------------------------- s'y rendre : parkings + liens GPS
  /** Liens officiels : Google Maps URLs (api=1) et Waze Deep Links. Ouvrent l'appli sur téléphone si elle est installée. */
  const navLinks = (lat, lon) => ({
    google: `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(6)},${lon.toFixed(6)}&travelmode=driving`,
    waze: `https://waze.com/ul?ll=${lat.toFixed(6)}%2C${lon.toFixed(6)}&navigate=yes&utm_source=atlas-surf`,
  });

  function distanceM(lat1, lon1, lat2, lon2) {
    const R = 6371000, dLat = (lat2 - lat1) * rad, dLon = (lon2 - lon1) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  const PARKING_KIND = { surface: 'en plein air', underground: 'souterrain', 'multi-storey': 'à étages', street_side: 'le long de la route', lane: 'sur la chaussée', rooftop: 'sur le toit' };
  const NOT_PUBLIC = ['private', 'no', 'customers', 'police', 'delivery', 'agricultural', 'forestry', 'emergency', 'residents'];

  // Nominatim (moteur de recherche officiel d'OpenStreetMap) : fonctionne aussi quand la page est ouverte comme fichier.
  // Règle d'usage : 1 requête par seconde au maximum → file d'attente.
  let nominatimChain = Promise.resolve();
  function nominatim(params) {
    const run = async () => {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&accept-language=fr&${params}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Nominatim : réponse ${res.status}`);
      return res.json();
    };
    const p = nominatimChain.then(run);
    nominatimChain = p.catch(() => {}).then(() => new Promise((r) => setTimeout(r, 1100)));
    return p;
  }
  const viewbox = (lat, lon, radiusM) => {
    const dLat = radiusM / 111320, dLon = radiusM / (111320 * Math.cos(lat * rad));
    return `${(lon - dLon).toFixed(5)},${(lat + dLat).toFixed(5)},${(lon + dLon).toFixed(5)},${(lat - dLat).toFixed(5)}`;
  };

  function parkingFromTags(t, plat, plon, lat, lon, extra) {
    if (NOT_PUBLIC.includes(t.access)) return null;
    const fee = String(t.fee || '').toLowerCase();
    let price = 'inconnu', priceText = 'Tarif non renseigné';
    if (t['fee:conditional'] || /[@(]/.test(fee)) { price = 'saison'; priceText = `Payant selon la période${t['fee:conditional'] ? ' (' + t['fee:conditional'] + ')' : fee ? ' (' + t.fee + ')' : ''}`; }
    else if (fee === 'no' || fee === 'free') { price = 'gratuit'; priceText = 'Gratuit'; }
    else if (fee === 'yes' || t.charge) { price = 'payant'; priceText = t.charge ? `Payant (${t.charge})` : 'Payant'; }
    const d = distanceM(lat, lon, plat, plon);
    const capacity = t.capacity && !isNaN(Number(t.capacity)) ? Number(t.capacity) : null;
    const kind = PARKING_KIND[t.parking] || null;
    // « vrai parking » : un nom, une capacité, ou un parking aménagé (pas un simple bas-côté anonyme)
    const real = !!(extra.name || capacity || ['surface', 'underground', 'multi-storey', 'rooftop'].includes(t.parking) || !t.parking);
    return {
      name: extra.name || null, road: extra.road || null, lat: plat, lon: plon, distanceM: Math.round(d), walkMin: Math.max(1, Math.round((d * 1.3) / 80)),
      price, priceText, capacity, kind, real, maxstay: t.maxstay || null, hours: t.opening_hours || null, operator: t.operator || null,
      disabled: t['capacity:disabled'] || null, osmType: extra.osmType, osmId: extra.osmId, nav: navLinks(plat, plon),
    };
  }

  async function parkingsNominatim(lat, lon, radiusM) {
    const list = await nominatim(`q=parking&viewbox=${viewbox(lat, lon, radiusM)}&bounded=1&limit=50&extratags=1&addressdetails=1`);
    const out = [];
    for (const p of list) {
      if (p.type !== 'parking' && p.category !== 'amenity') continue;
      if (p.type !== 'parking') continue;
      const a = p.address || {};
      const pk = parkingFromTags(p.extratags || {}, Number(p.lat), Number(p.lon), lat, lon, { name: p.name || null, road: a.road || a.pedestrian || a.suburb || null, osmType: p.osm_type, osmId: String(p.osm_id) });
      if (pk) out.push(pk);
    }
    return out;
  }

  async function parkingsOverpass(lat, lon, radiusM) {
    const q = `[out:json][timeout:15];nwr(around:${radiusM},${lat.toFixed(5)},${lon.toFixed(5)})["amenity"="parking"];out center tags;`;
    const json = await Promise.race([overpass(q), new Promise((_, rej) => setTimeout(() => rej(new Error('délai dépassé')), 15000))]);
    const out = [];
    for (const el of json.elements || []) {
      const t = el.tags || {};
      const plat = el.lat != null ? el.lat : el.center && el.center.lat;
      const plon = el.lon != null ? el.lon : el.center && el.center.lon;
      if (plat == null || plon == null) continue;
      const pk = parkingFromTags(t, plat, plon, lat, lon, { name: t.name || null, road: t['addr:street'] || null, osmType: el.type, osmId: String(el.id) });
      if (pk) out.push(pk);
    }
    return out;
  }

  /**
   * Parkings publics autour d'un point. Source : OpenStreetMap via Nominatim (puis Overpass en secours).
   * Rayon 1,5 km, élargi à 3 km s'il y a moins de 3 vrais parkings. Les vrais parkings d'abord, puis du plus proche au plus loin.
   */
  async function findParkings(lat, lon) {
    let list = [], source = 'OpenStreetMap (Nominatim)', errors = [];
    for (const r of [1500, 3000]) {
      try { list = await parkingsNominatim(lat, lon, r); } catch (e) { errors.push(e.message); }
      if (!list.length) {
        try { list = await parkingsOverpass(lat, lon, r); source = 'OpenStreetMap (Overpass)'; } catch (e) { errors.push(e.message); }
      }
      if (list.filter((x) => x.real).length >= 3) break;
    }
    if (!list.length && errors.length) throw new Error(errors.join(' ; '));
    const seen = new Set();
    list = list.filter((x) => { const k = `${x.osmType}${x.osmId}`; if (seen.has(k)) { return false; } seen.add(k); return true; });
    list.sort((a, b) => (b.real - a.real) || (a.distanceM - b.distanceM));
    return { list, source, google: `https://www.google.com/maps/search/parking/@${lat.toFixed(6)},${lon.toFixed(6)},16z`, waze: `https://waze.com/ul?q=parking&ll=${lat.toFixed(6)}%2C${lon.toFixed(6)}&utm_source=atlas-surf` };
  }

  /** Cherche un lieu (ville, plage, pays) dans le monde — Open-Meteo Geocoding, sans clé. */
  async function geocode(name, language = 'fr') {
    const data = await fetchJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=5&language=${language}&format=json`);
    return (data.results || []).map((r) => ({ name: r.name, country: r.country, region: r.admin1, lat: r.latitude, lon: r.longitude }));
  }

  const SurfCore = {
    IS_FILE, getConditions, findSpots, geocode, overpass, nominatim, beachFacing, findParkings, navLinks, distanceM, decodeWeather, moonInfo, sunEvents, findTideExtremes, tideAt,
    windRelation, wetsuitFor, wavePower, hourScore, scoreLabel, compass, angleDiff, circularMean,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SurfCore;
  else global.SurfCore = SurfCore;
})(typeof window !== 'undefined' ? window : globalThis);
