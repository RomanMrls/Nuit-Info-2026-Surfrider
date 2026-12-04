/*
 * Swellr — application web.
 * Données météo / mer / méduses / difficulté : moteurs de Météo Surf (../meteo-surf/surf-core.js et surf-rules.js).
 * Données utilisateur (compte, sessions, photos, discussion, questionnaires) : swellr-db.js (local ou Firebase).
 */
(function () {
  'use strict';
  const S = window.SurfCore, R = window.SurfRules;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const r1 = (v) => (v == null ? '–' : (Math.round(v * 10) / 10).toLocaleString('fr-FR'));
  const r0 = (v) => (v == null ? '–' : Math.round(v));
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem('swellr-app:' + k)); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('swellr-app:' + k, JSON.stringify(v)); } catch (e) { /* plein */ } },
  };

  // ------------------------------------------------------------------ niveaux et points
  const LEVELS = [
    { key: 'debutant', label: 'Débutant', min: 0, color: '#9dceee', desc: 'Je tiens debout dans la mousse' },
    { key: 'intermediaire', label: 'Intermédiaire', min: 600, color: '#0273be', desc: 'Je prends des vagues vertes' },
    { key: 'confirme', label: 'Confirmé', min: 1600, color: '#015a96', desc: 'Je surfe des vagues creuses' },
    { key: 'expert', label: 'Expert', min: 3000, color: '#0b2a42', desc: 'Grosses vagues, récifs, aucune limite, Big Z prime' },
  ];
  // ancien système (niveau déduit des points) : sert seulement de valeur par défaut pour les profils existants
  const levelIdx = (points) => { let i = 0; LEVELS.forEach((l, j) => { if (points >= l.min) i = j; }); return i; };
  // niveau en surf : privé, choisi par l'utilisateur, sert uniquement à proposer des plages adaptées
  const surfIdx = () => { const p = state.profile || {}; const i = LEVELS.findIndex((l) => l.key === p.surfLevel); return i >= 0 ? i : levelIdx(p.points || 0); };
  // rang de contribution : public, gagné avec les questionnaires et les photos (bannière de plus en plus marquée)
  const RANKS = [
    { min: 0, label: 'Goutte' },
    { min: 60, label: 'Vaguelette' },
    { min: 200, label: 'Rouleau' },
    { min: 500, label: 'Déferlante' },
    { min: 1200, label: 'Tempête' },
    { min: 3000, label: "Légende de l'océan" },
  ];
  const rankIdx = (points) => { let i = 0; RANKS.forEach((r, j) => { if ((points || 0) >= r.min) i = j; }); return i; };
  const rankTag = (points) => { const i = rankIdx(points); return `<span class="rk t${i}">${esc(RANKS[i].label)}</span>`; };
  // objectifs : des points bonus quand on contribue régulièrement
  const GOALS = [
    { id: 'avis-1', label: 'Premier avis', desc: 'Envoie ton premier questionnaire', stat: 'reports', target: 1, pts: 10 },
    { id: 'avis-10', label: 'Sentinelle de la côte', desc: 'Donne ton avis sur 10 spots différents', stat: 'spotsReviewed', target: 10, pts: 100 },
    { id: 'photo-1', label: 'Premier cliché', desc: 'Publie une photo sur un spot', stat: 'photos', target: 1, pts: 10 },
    { id: 'photo-5', label: 'Reporter des vagues', desc: 'Publie 5 photos', stat: 'photos', target: 5, pts: 50 },
    { id: 'msg-10', label: 'Voix du line-up', desc: 'Écris 10 messages dans les discussions', stat: 'messages', target: 10, pts: 40 },
    { id: 'spots-20', label: 'Explorateur', desc: 'Consulte 20 fiches de spots', stat: 'spotsViewed', target: 20, pts: 30 },
    { id: 'avis-30', label: "Gardien de l'océan", desc: 'Envoie 30 questionnaires', stat: 'reports', target: 30, pts: 300 },
  ];
  const count = (list) => (list ? list.length : 0);
  const goalStat = (p, stat) => ({
    reports: p.reportsCount || 0,
    spotsReviewed: count(p.spotsReviewed),
    photos: p.photosCount || 0,
    messages: p.messagesCount || 0,
    spotsViewed: count(p.spotsViewed),
  })[stat];
  const spotLevelIdx = (spot) => { const k = spot.assess && spot.assess.difficulty && spot.assess.difficulty.level; const i = LEVELS.findIndex((l) => l.key === k); return i; };

  // ------------------------------------------------------------------ état
  const state = {
    user: null, profile: null, sessions: [], userPhotos: [],
    pos: null, posSource: null, recos: [], candidates: [],
    current: null, tab: 'carte', satellite: false,
  };
  const spots = (window.SURF_SPOTS || []).map((s) => Object.assign({}, s));
  const fileInfos = window.SPOT_INFOS || {};
  spots.forEach((s) => { s.manual = fileInfos[s.id] || fileInfos[s.name] || null; s.assess = R.assessSpot(s); });
  const byId = new Map(spots.map((s) => [s.id, s]));

  // ------------------------------------------------------------------ petites aides d'interface
  let toastT;
  function toast(msg, ms = 2600) { const t = $('toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), ms); }
  let statusT;
  function status(msg, ms) { const t = $('status'); if (!msg) { t.classList.add('hidden'); return; } t.textContent = msg; t.classList.remove('hidden'); clearTimeout(statusT); if (ms) statusT = setTimeout(() => t.classList.add('hidden'), ms); }
  const starSvg = (c, size = 14) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${c}"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.2 1.3-6.6L2.5 9.3l6.6-.8z"/></svg>`;
  const stars = (avg, size) => `<span class="stars">${[0, 1, 2, 3, 4].map((i) => starSvg(i < Math.round(avg) ? '#f07143' : '#d6e3ee', size)).join('')}</span>`;
  const initials = (n) => String(n || '?').trim().split(/\s+/).map((x) => x[0]).join('').slice(0, 2).toUpperCase();
  const dayName = (d, long) => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', long ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'short' }).replace('.', '');
  const ago = (ms) => { const m = Math.round((Date.now() - ms) / 60000); if (m < 1) { return "à l'instant"; } if (m < 60) { return `il y a ${m} min`; } const h = Math.round(m / 60); if (h < 24) { return `il y a ${h} h`; } return new Date(ms).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); };
  const dmy = (ms) => new Date(ms).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
  const km = (m) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0).replace('.', ',')} km`);
  const distTo = (s) => (state.pos ? S.distanceM(state.pos.lat, state.pos.lon, s.lat, s.lon) : null);
  // ------------------------------------------------------------------ icônes (dessinées, sans emoji)
  const IC = {
    pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    nav: '<path d="M3 11l18-8-8 18-2-8z"/>',
    wave: '<path d="M2 15c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-3 5 0"/><path d="M2 9c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-3 5 0"/>',
    wind: '<path d="M3 8h11a3 3 0 1 0-3-3"/><path d="M3 12h16a3 3 0 1 1-3 3"/><path d="M3 16h7"/>',
    drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
    up: '<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>',
    down: '<path d="M12 5v14"/><path d="M6 13l6 6 6-6"/>',
    star: '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.2 1.3-6.6L2.5 9.3l6.6-.8z"/>',
    alert: '<path d="M12 3L2 20h20L12 3z"/><path d="M12 10v4"/><path d="M12 17.5v.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.5v.01"/>',
    quiz: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M8.5 11l2 2 4-4"/><path d="M8.5 16.5h7"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    shield: '<path d="M12 22c4.5-2 8-5.5 8-11V5l-8-3-8 3v6c0 5.5 3.5 9 8 11z"/>',
    dl: '<path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/>',
    out: '<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4"/><path d="M6 12h10"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>',
    loc: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    car: '<path d="M5 16V11l2-5h10l2 5v5"/><path d="M3 16h18v3H3z"/><circle cx="7.5" cy="13.5" r=".8"/><circle cx="16.5" cy="13.5" r=".8"/>',
    park: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M10 16V8h3a2.5 2.5 0 0 1 0 5h-3"/>',
    chev: '<path d="M9 6l6 6-6 6"/>',
    jelly: '<path d="M5 12a7 7 0 0 1 14 0z"/><path d="M8 12v6M12 12v8M16 12v6"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  };
  const ico = (name, color = '#0b2a42', size = 20, sw = 2.2) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[name]}</svg>`;
  // pictogrammes météo selon le code WMO d'Open-Meteo
  const CLOUD = 'M7 19h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 12.2 3.4 3.4 0 0 0 7 19z';
  function wIcon(code, size = 24) {
    const sun = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#f07143"/><g stroke="#f07143" stroke-width="1.8" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const t = (a * Math.PI) / 180, r1 = r + 2, r2 = r + 4; return `<path d="M${(cx + r1 * Math.cos(t)).toFixed(1)} ${(cy + r1 * Math.sin(t)).toFixed(1)}L${(cx + r2 * Math.cos(t)).toFixed(1)} ${(cy + r2 * Math.sin(t)).toFixed(1)}"/>`; }).join('')}</g>`;
    const cloud = (fill = '#fff') => `<path d="${CLOUD}" fill="${fill}" stroke="#5b7488" stroke-width="1.6" stroke-linejoin="round"/>`;
    let g;
    if (code == null) g = cloud('#eef3f7');
    else if (code === 0) g = sun(12, 12, 4.5);
    else if (code <= 2) g = sun(9, 8, 3.5) + cloud();
    else if (code === 3) g = cloud('#e6eef5');
    else if (code <= 48) g = '<g stroke="#5b7488" stroke-width="2" stroke-linecap="round"><path d="M4 9h16M3 13h18M5 17h14"/></g>';
    else if (code <= 67 || (code >= 80 && code <= 82)) g = cloud('#e6eef5') + '<g stroke="#0273be" stroke-width="2" stroke-linecap="round"><path d="M9 20.5l-1 2M13 20.5l-1 2M17 20.5l-1 2"/></g>';
    else if (code <= 77 || code <= 86) g = cloud('#eef3f7') + '<g fill="#9dceee"><circle cx="9" cy="21.5" r="1.2"/><circle cx="13" cy="22" r="1.2"/><circle cx="17" cy="21.5" r="1.2"/></g>';
    else g = cloud('#d6e3ee') + '<path d="M13 15l-3 5h3l-1.5 4 4.5-6h-3l1.5-3z" fill="#f07143"/>';
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 25" aria-hidden="true">${g}</svg>`;
  }
  function modal(html, onMount) {
    const root = $('modal-root');
    root.innerHTML = `<div class="veil" id="veil"><div class="modal" role="dialog">${html}</div></div>`;
    const close = () => { root.innerHTML = ''; };
    $('veil').addEventListener('click', (e) => { if (e.target.id === 'veil') close(); });
    if (onMount) onMount(root, close);
    return close;
  }

  // ------------------------------------------------------------------ conditions (cache 30 min)
  const condCache = new Map();
  const facingCache = store.get('facing', {});
  async function loadConditions(spot, opts = {}) {
    if (opts.facing && spot.facing === undefined) {
      const k = spot.id;
      if (facingCache[k]) spot.facing = facingCache[k];
      else if (!S.IS_FILE) {
        try { const r = await S.beachFacing(spot.lat, spot.lon); spot.facing = r ? r.facing : null; if (r) { facingCache[k] = r.facing; store.set('facing', facingCache); } } catch (e) { spot.facing = null; }
      } else spot.facing = null;
    }
    if (!opts.facing && spot.facing === undefined && facingCache[spot.id] != null) spot.facing = facingCache[spot.id];
    const fc = spot.facing == null ? 'auto' : spot.facing;
    const key = `${spot.lat.toFixed(3)},${spot.lon.toFixed(3)},${fc}`;
    if (spot.conditions && spot.condKey === key) return spot.conditions;
    let hit = condCache.get(key);
    if (!hit || Date.now() - hit.at > 30 * 60e3) {
      hit = { at: Date.now(), data: await S.getConditions(spot.lat, spot.lon, { days: 7, facing: spot.facing == null ? undefined : spot.facing }) };
      condCache.set(key, hit);
    }
    spot.conditions = hit.data; spot.condKey = key;
    spot.marine = R.buildMarine(hit.data, spot);
    spot.assess = R.assessSpot(spot, spot.marine, spot.external, spot.observations);
    return hit.data;
  }
  async function pool(items, n, fn) { const q = items.slice(); const run = async () => { while (q.length) { const it = q.shift(); try { await fn(it); } catch (e) { it.condError = e.message; } } }; await Promise.all(Array.from({ length: n }, run)); }

  // ------------------------------------------------------------------ recommandation (proches + adaptés + bonnes conditions)
  function bestScoreToday(spot) {
    const c = spot.conditions; if (!c || !c.today) return null;
    const bw = c.today.bestWindow; return bw ? bw.score : (c.now && c.now.score);
  }
  function verdictFor(spot) {
    const userIdx = surfIdx();
    const sIdx = spotLevelIdx(spot);
    const c = spot.conditions;
    const reasons = [];
    let ok = true;
    if (sIdx > userIdx) { ok = false; reasons.push(`Spot de niveau ${LEVELS[sIdx].label.toLowerCase()}`); }
    const a = spot.assess || {};
    if (a.today) { const t = LEVELS.findIndex((l) => l.key === a.today.level); if (t > userIdx) { ok = false; reasons.push(a.today.text); } }
    if (c && c.today && c.today.verdict && (c.today.verdict.key === 'deconseille' || c.today.verdict.key === 'experts') && userIdx < 3) { ok = false; reasons.push(c.today.verdict.label.replace(/^\W+/, '')); }
    if (a.jellyfish && (a.jellyfish.riskLevel === 'eleve' || a.jellyfish.riskLevel === 'critique')) reasons.push(`Méduses : ${a.jellyfish.shortLabel.toLowerCase()}`);
    const sc = bestScoreToday(spot);
    if (sc != null && sc < 4) { ok = false; reasons.push('Conditions faibles aujourd\'hui'); }
    return { ok: ok && (c ? true : sIdx <= userIdx), loaded: !!c, score: sc, reasons };
  }
  function rank(spot) {
    const v = verdictFor(spot); const d = distTo(spot) || 0;
    return (v.ok ? 10 : 0) + (v.score != null ? v.score : 4) - d / 25000;
  }
  async function computeRecos() {
    if (!state.pos) return;
    const userIdx = surfIdx();
    const sorted = spots.map((s) => ({ s, d: distTo(s) })).sort((a, b) => a.d - b.d);
    let fit = sorted.filter((x) => x.d < 250000 && (spotLevelIdx(x.s) <= userIdx));
    if (fit.length < 4) fit = sorted.slice(0, 8);
    state.candidates = fit.slice(0, 8).map((x) => x.s);
    drawMarkers();
    $('sugg-state').textContent = 'calcul…';
    renderSugg();
    await pool(state.candidates, 3, async (s) => { await loadConditions(s); drawMarkers(); });
    state.recos = state.candidates.slice().sort((a, b) => rank(b) - rank(a)).filter((s) => verdictFor(s).ok).slice(0, 3);
    if (!state.recos.length) state.recos = state.candidates.slice().sort((a, b) => rank(b) - rank(a)).slice(0, 2);
    $('sugg-state').textContent = '';
    drawMarkers(); renderSugg();
    if (state.tab === 'actus') renderActus();
  }

  // ------------------------------------------------------------------ carte
  let map, layerPlan, layerSat, gMain, gOthers, meMarker;
  function initMap() {
    const last = store.get('view', null);
    map = L.map('map', { zoomControl: false, worldCopyJump: true, attributionControl: true }).setView(last ? [last.lat, last.lon] : [44.6, -1.6], last ? last.z : 7);
    const attr = 'Powered by <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a> · Météo <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a> · Spots © OpenStreetMap';
    layerPlan = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: attr }).addTo(map);
    layerSat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: attr });
    gOthers = L.layerGroup().addTo(map);
    gMain = L.layerGroup().addTo(map);
    map.on('zoomend', () => drawMarkers());
    map.on('moveend', () => { const c = map.getCenter(); store.set('view', { lat: c.lat, lon: c.lng, z: map.getZoom() }); drawOthers(); onMapMoveForecast(); });
    map.on('click', () => { closeSearch(); });
    initLayers();
    $('btn-locate').onclick = () => locate(true);
  }
  function pinIcon(spot, kind) {
    const c = spot.conditions && spot.conditions.now;
    const txt = kind === 'other' ? '' : (c && c.wave != null ? r1(c.wave) : '');
    const size = kind === 'best' ? 36 : kind === 'ok' ? 30 : 14;
    const showLab = kind === 'best' || (kind === 'ok' && map && map.getZoom() >= 11);
    const lab = showLab ? `<span class="pin-lab">${esc(spot.name)}</span>` : '';
    return L.divIcon({ className: '', iconSize: [size, size], iconAnchor: [size / 2, size / 2], html: `<div style="position:relative"><div class="pin ${kind}${kind === 'best' ? ' halo' : ''}" style="width:${size}px;height:${size}px">${txt}</div>${lab}</div>` });
  }
  function drawMarkers() {
    if (!map) return;
    gMain.clearLayers();
    const best = new Set(state.recos.map((s) => s.id));
    state.candidates.forEach((s) => {
      const kind = best.has(s.id) ? 'best' : 'ok';
      L.marker([s.lat, s.lon], { icon: pinIcon(s, kind), zIndexOffset: kind === 'best' ? 1000 : 500, title: s.name }).bindTooltip(esc(s.name), { direction: 'top', offset: [0, -14] }).on('click', () => openSpot(s)).addTo(gMain);
    });
    drawOthers();
  }
  function drawOthers() {
    if (!map) return;
    gOthers.clearLayers();
    // en zoomant on voit tous les spots, en petit ; seuls les plus proches et intéressants restent mis en avant
    if (map.getZoom() < 9) return;
    const main = new Set(state.candidates.map((s) => s.id));
    const b = map.getBounds().pad(0.2);
    spots.filter((s) => !main.has(s.id) && b.contains([s.lat, s.lon])).forEach((s) => {
      L.marker([s.lat, s.lon], { icon: pinIcon(s, 'other'), title: s.name }).bindTooltip(esc(s.name), { direction: 'top', offset: [0, -6] }).on('click', () => openSpot(s)).addTo(gOthers);
    });
  }
  function setPos(lat, lon, source) {
    state.pos = { lat, lon }; state.posSource = source;
    store.set('pos', state.pos);
    if (meMarker) meMarker.setLatLng([lat, lon]);
    else meMarker = L.marker([lat, lon], { icon: L.divIcon({ className: '', html: '<div class="me-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), zIndexOffset: 2000 }).addTo(map);
  }
  function locate(fly) {
    if (!state.profile || !state.profile.geo || !navigator.geolocation) {
      if (fly) toast('Localisation désactivée : active-la dans Profil › Réglages.');
      return Promise.resolve(false);
    }
    status('Recherche de ta position…');
    return new Promise((ok) => {
      navigator.geolocation.getCurrentPosition((p) => {
        status(null);
        setPos(p.coords.latitude, p.coords.longitude, 'gps');
        if (fly) map.flyTo([p.coords.latitude, p.coords.longitude], 10, { duration: 0.8 });
        ok(true);
      }, () => { status('Position refusée : tu peux chercher ta plage en haut.', 3500); ok(false); }, { enableHighAccuracy: false, timeout: 9000, maximumAge: 10 * 60e3 });
    });
  }
  async function startMap() {
    const saved = store.get('pos', null);
    let got = false;
    if (state.profile.geo) got = await locate(false);
    if (!got) {
      if (saved) setPos(saved.lat, saved.lon, 'mémorisée');
      else setPos(43.66, -1.44, 'par défaut');
    }
    if (!store.get('view', null) || got) map.setView([state.pos.lat, state.pos.lon], 9);
    loadWeatherChip();
    computeRecos();
  }

  // ------------------------------------------------------------------ météo en haut à gauche
  let here = null;
  async function loadWeatherChip() {
    if (!state.pos) return;
    const near = spots.map((s) => ({ s, d: distTo(s) })).sort((a, b) => a.d - b.d)[0];
    $('w-place').textContent = near && near.d < 40000 ? (near.s.zone || near.s.name) : 'Autour de toi';
    try {
      here = await S.getConditions(state.pos.lat, state.pos.lon, { days: 2 });
      const n = here.now;
      $('w-ico').innerHTML = wIcon(n.code, 26); $('w-temp').textContent = `${r0(n.temp)}°`;
      $('wchip').title = `${n.weather.label}, ressenti ${r0(n.feels)}°, vent ${r0(n.wind)} km/h`;
    } catch (e) { $('w-ico').innerHTML = ico('alert', '#5b7488', 22); $('w-temp').textContent = '--°'; $('w-place').textContent = 'Météo indisponible'; }
  }

  // ------------------------------------------------------------------ prévisions 48 h sur la carte (repris de Météo Surf)
  // nuages, pluie, orages, vent, vagues : grille Open-Meteo de 16 x 12 points sur la zone affichée, animée heure par heure
  const FC = {
    clouds: { title: 'Nuages', legend: [['#94a3b8', 'gris']] },
    rain: { title: 'Pluie', legend: [['#3b82f6', 'bleu']] },
    storms: { title: 'Orages', legend: [['#facc15', 'éclairs']] },
    wind: { title: 'Vent', legend: [['#a7f3d0', 'faible'], ['#fbbf24', 'fort']] },
    waves: { title: 'Vagues', legend: [['#bfdbfe', 'petites'], ['#0ea5e9', 'grosses']] },
  };
  const fcState = Object.assign({ on: { clouds: true, rain: true, storms: true, wind: false, waves: false } }, store.get('fc', {}));
  let fcData = null, fcHour = 0, fcTimer = null, fcLoading = false, fcOpen = false, fcMoveT = null;
  const fcOverlays = {}; let fcMarks = null;
  const NX = 16, NY = 12, FC_HOURS = 48;
  // Couleurs douces et transparentes : nuages gris, pluie bleue, orages jaunes. Les 3 sont fusionnés en une
  // seule couche « ciel » (l'orage passe devant la pluie, qui passe devant les nuages), puis lissés.
  const SKY = {
    storm: (v) => (v >= 1 ? [250, 204, 21, 0.6] : v >= 0.5 ? [250, 204, 21, 0.32] : null),
    rain: (v) => (v < 0.1 ? null : [37, 99, 235, Math.min(0.55, 0.16 + v / 10)]),
    cloud: (v) => (v < 30 ? null : [100, 116, 139, Math.min(0.42, ((v - 30) / 70) * 0.42)]),
  };
  const COLORS = {
    wind: (v) => (v < 15 ? null : v < 30 ? [52, 211, 153, 0.18] : v < 45 ? [251, 191, 36, 0.28] : [239, 68, 68, 0.34]),
    waves: (v) => (v == null ? null : [14, 165, 233, Math.min(0.42, 0.08 + v / 10)]),
  };
  const gridOf = (fn) => { const g = []; for (let i = 0; i < NX * NY; i++) { g.push(fn(i)); } return g; };
  function cellColor(key, i, h) {
    const W = fcData.w, M = fcData.marine;
    if (key === 'sky') {
      const H = W[i].hourly, code = H.weather_code[h] || 0, cape = H.cape[h] || 0;
      const storm = code >= 95 ? 2 : cape >= 1500 ? 1 : cape >= 800 ? 0.5 : 0;
      return (fcState.on.storms && SKY.storm(storm)) || (fcState.on.rain && SKY.rain(H.precipitation[h] || 0)) || (fcState.on.clouds && SKY.cloud(H.cloud_cover[h] || 0)) || null;
    }
    if (key === 'wind') return COLORS.wind(W[i].hourly.wind_speed_10m[h]);
    return M && M[i] && M[i].hourly ? COLORS.waves(M[i].hourly.wave_height[h]) : null;
  }
  function drawOverlay(key, h) {
    if (key === 'waves' && !fcData.marine) return null;
    // 1 pixel par point de grille, puis agrandi avec lissage et flou : des zones douces au lieu de blocs
    const small = document.createElement('canvas'); small.width = NX; small.height = NY;
    const sctx = small.getContext('2d'), img = sctx.createImageData(NX, NY), p = img.data;
    let any = false;
    gridOf((i) => cellColor(key, i, h)).forEach((col, i) => {
      if (!col) return;
      any = true; p[i * 4] = col[0]; p[i * 4 + 1] = col[1]; p[i * 4 + 2] = col[2]; p[i * 4 + 3] = Math.round(col[3] * 255);
    });
    if (!any) return null;
    sctx.putImageData(img, 0, 0);
    const CW = 320, CH = Math.round((320 * (NY - 1)) / (NX - 1));
    const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.filter = 'blur(10px)';
    ctx.drawImage(small, -CW / (2 * (NX - 1)), -CH / (2 * (NY - 1)), CW + CW / (NX - 1), CH + CH / (NY - 1));
    return cv.toDataURL();
  }
  function fcStatus(t) { $('fc-status').textContent = t || ''; }
  async function loadForecast(force) {
    if (!map || !fcOpen) return;
    if (!Object.values(fcState.on).some(Boolean)) { clearForecast(); return; }
    if (map.getZoom() < 5) { clearForecast(); fcStatus('Zoome sur une région pour voir les prévisions.'); return; }
    if (!force && fcData && fcData.bounds.contains(map.getBounds()) && Math.abs(fcData.zoom - map.getZoom()) < 2 && Date.now() - fcData.at < 30 * 60e3 && (!fcState.on.waves || fcData.marine)) { renderForecast(); return; }
    if (fcLoading) { return; } fcLoading = true;
    fcStatus('Chargement des prévisions…');
    try {
      const b = map.getBounds().pad(0.1);
      const p0 = L.CRS.EPSG3857.project(b.getSouthWest()), p1 = L.CRS.EPSG3857.project(b.getNorthEast());
      const lats = [], lons = [];
      for (let iy = 0; iy < NY; iy++) for (let ix = 0; ix < NX; ix++) {
        const ll = L.CRS.EPSG3857.unproject(L.point(p0.x + ((p1.x - p0.x) * ix) / (NX - 1), p1.y - ((p1.y - p0.y) * iy) / (NY - 1)));
        lats.push(ll.lat.toFixed(3)); lons.push(L.Util.wrapNum(ll.lng, [-180, 180], true).toFixed(3));
      }
      const q = `latitude=${lats.join(',')}&longitude=${lons.join(',')}&forecast_hours=${FC_HOURS}&timezone=auto`;
      const w = await (await fetch(`https://api.open-meteo.com/v1/forecast?${q}&hourly=cloud_cover,precipitation,weather_code,cape,wind_speed_10m,wind_direction_10m&wind_speed_unit=kmh`)).json();
      if (!Array.isArray(w)) throw new Error(w && w.reason ? w.reason : 'réponse inattendue');
      let m = null;
      if (fcState.on.waves) { try { m = await (await fetch(`https://marine-api.open-meteo.com/v1/marine?${q}&hourly=wave_height,wave_direction&cell_selection=sea`)).json(); } catch (e) { m = null; } }
      fcData = { at: Date.now(), zoom: map.getZoom(), bounds: L.latLngBounds(L.CRS.EPSG3857.unproject(p0), L.CRS.EPSG3857.unproject(p1)), times: w[0].hourly.time, w, marine: Array.isArray(m) ? m : null };
      fcHour = Math.min(fcHour, fcData.times.length - 1);
      $('fc-time').max = fcData.times.length - 1;
      fcStatus('');
      renderForecast();
    } catch (e) { fcStatus('Prévisions indisponibles pour le moment.'); }
    finally { fcLoading = false; }
  }
  function clearForecast() { Object.keys(fcOverlays).forEach((k) => { map.removeLayer(fcOverlays[k]); delete fcOverlays[k]; }); if (fcMarks) fcMarks.clearLayers(); }
  const FC_ICON = {
    storm: '<path d="M13 3l-5 9h4l-2 9 7-11h-4l2-7z" fill="#facc15" stroke="#a16207" stroke-width="1.2" stroke-linejoin="round"/>',
    rain: `<path d="${CLOUD}" transform="translate(0 -3)" fill="#fff" stroke="#3b82f6" stroke-width="1.8"/><path d="M9 19l-1 3M13 19l-1 3M17 19l-1 3" stroke="#3b82f6" stroke-width="2" stroke-linecap="round"/>`,
    cloud: `<path d="${CLOUD}" transform="translate(0 -2)" fill="#fff" stroke="#64748b" stroke-width="1.8"/>`,
  };
  function renderForecast() {
    if (!fcData || !map) return;
    const h = fcHour;
    if (!fcMarks) fcMarks = L.layerGroup().addTo(map);
    const skyOn = fcState.on.clouds || fcState.on.rain || fcState.on.storms;
    for (const key of ['sky', 'wind', 'waves']) {
      if (fcOverlays[key]) { map.removeLayer(fcOverlays[key]); delete fcOverlays[key]; }
      if (key === 'sky' ? !skyOn : !fcState.on[key]) continue;
      const url = drawOverlay(key, h);
      if (url) fcOverlays[key] = L.imageOverlay(url, fcData.bounds, { opacity: 1, zIndex: 420, className: 'fc-layer', attribution: 'Prévisions : Open-Meteo' }).addTo(map);
    }
    fcMarks.clearLayers();
    if (fcState.on.clouds || fcState.on.rain || fcState.on.storms) {
      for (let iy = 1; iy < NY; iy += 4) for (let ix = 1; ix < NX; ix += 4) {
        const i = iy * NX + ix, H = fcData.w[i].hourly;
        const code = H.weather_code[h] || 0, pr = H.precipitation[h] || 0, cc = H.cloud_cover[h] || 0;
        let k = null, tip = '';
        if (code >= 95 && fcState.on.storms) { k = 'storm'; tip = 'Orage prévu'; }
        else if ((pr >= 0.2 || (code >= 51 && code <= 67) || code >= 80) && fcState.on.rain) { k = 'rain'; tip = `Pluie ${pr.toFixed(1)} mm/h`; }
        else if (cc >= 85 && fcState.on.clouds) { k = 'cloud'; tip = `Couvert (${Math.round(cc)} %)`; }
        if (!k) continue;
        L.marker([fcData.w[i].latitude, fcData.w[i].longitude], { icon: L.divIcon({ className: '', html: `<div class="fc-ico"><svg width="18" height="18" viewBox="0 0 24 24">${FC_ICON[k]}</svg></div>`, iconSize: [28, 28], iconAnchor: [14, 14] }) }).bindTooltip(tip, { direction: 'top' }).addTo(fcMarks);
      }
    }
    if (fcState.on.wind) {
      for (let iy = 1; iy < NY; iy += 2) for (let ix = 1; ix < NX; ix += 2) {
        const i = iy * NX + ix, H = fcData.w[i].hourly, sp = H.wind_speed_10m[h], dir = H.wind_direction_10m[h];
        if (sp == null) continue;
        L.marker([fcData.w[i].latitude, fcData.w[i].longitude], { interactive: false, icon: L.divIcon({ className: '', html: `<div class="fc-arrow"><svg width="12" height="12" viewBox="0 0 24 24" style="transform:rotate(${Math.round(dir)}deg)"><path d="M12 3v18M6 15l6 6 6-6" fill="none" stroke="#0b2a42" stroke-width="3" stroke-linecap="round"/></svg>${Math.round(sp)}</div>`, iconSize: [40, 20], iconAnchor: [20, 10] }) }).addTo(fcMarks);
      }
    }
    const t = fcData.times[h];
    const d = new Date(t + ':00');
    $('fc-label').innerHTML = `<b>${esc(d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' }))} · ${t.slice(11, 13)} h</b> ${h === 0 ? 'maintenant' : `dans ${h} h`}`;
    $('fc-time').value = h;
    // la météo en haut à gauche suit l'heure affichée
    if (here && here.hours) { const hh = here.hours.find((x) => x.time === t); if (hh) { $('w-ico').innerHTML = wIcon(hh.code, 26); $('w-temp').textContent = `${r0(hh.temp)}°`; } }
  }
  function fcPlay() {
    if (fcTimer) { stopFc(); return; }
    if (!fcData) return;
    $('fc-play').innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>';
    if (fcHour >= fcData.times.length - 1) fcHour = 0;
    fcTimer = setInterval(() => { fcHour++; if (fcHour >= fcData.times.length) { fcHour = 0; } renderForecast(); }, 700);
  }
  function stopFc() { clearInterval(fcTimer); fcTimer = null; $('fc-play').innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7z"/></svg>'; }
  function renderFcChips() {
    $('fc-chips').innerHTML = Object.entries(FC).map(([k, c]) => `<button class="fchip${fcState.on[k] ? ' on' : ''}" data-k="${k}"><i style="background:${c.legend[c.legend.length - 1][0]}"></i>${c.title}</button>`).join('');
    $('fc-legend').innerHTML = Object.entries(FC).filter(([k]) => fcState.on[k]).map(([, c]) => `<span>${c.legend.map(([col]) => `<i style="background:${col}"></i>`).join('')}${c.title}</span>`).join('');
    $('fc-chips').querySelectorAll('.fchip').forEach((b) => (b.onclick = () => { fcState.on[b.dataset.k] = !fcState.on[b.dataset.k]; store.set('fc', { on: fcState.on }); renderFcChips(); if (b.dataset.k === 'waves' && fcState.on.waves && fcData && !fcData.marine) loadForecast(true); else if (fcData) renderForecast(); else loadForecast(); }));
  }
  function openForecast(open) {
    fcOpen = open;
    $('fc').classList.toggle('hidden', !open);
    $('btn-play').classList.toggle('on', open);
    if (liveCloudLayer) liveCloudLayer.setOpacity(open ? 0 : 0.9);
    if (open) { renderFcChips(); loadForecast().then(() => { if (fcData && !fcTimer) fcPlay(); }); }
    else { stopFc(); clearForecast(); if (here) { $('w-ico').innerHTML = wIcon(here.now.code, 26); $('w-temp').textContent = `${r0(here.now.temp)}°`; } }
  }
  $('btn-play').onclick = () => openForecast(!fcOpen);
  $('wchip').onclick = () => openForecast(!fcOpen);
  $('fc-close').onclick = () => openForecast(false);
  $('fc-play').onclick = fcPlay;
  $('fc-time').addEventListener('input', (e) => { stopFc(); fcHour = +e.target.value; renderForecast(); });
  function onMapMoveForecast() { if (!fcOpen) { return; } clearTimeout(fcMoveT); fcMoveT = setTimeout(() => loadForecast(), 700); }

  // ------------------------------------------------------------------ nuages et pluie EN DIRECT (repris de Météo Surf)
  // Nuages : satellite Meteosat infrarouge (EUMETSAT, gratuit, sans clé, toutes les 15 min). Le ciel clair devient
  // transparent, les nuages sont gris, les gros nuages hauts en bleu, les sommets d'orage en violet.
  // Pluie : radar RainViewer (gratuit, mention obligatoire affichée), dernière image disponible.
  const EUM = 'https://view.eumetsat.int/geoserver';
  const liveState = Object.assign({ base: 'plan', clouds: true, rain: false }, store.get('live', {}));
  const SatClouds = L.GridLayer.extend({
    createTile(coords, done) {
      const tile = document.createElement('canvas'); tile.width = tile.height = 256;
      const m = this._map, c = this._wrapCoords(coords), ts = this.getTileSize();
      const nw = m.unproject(c.scaleBy(ts), c.z), se = m.unproject(c.scaleBy(ts).add(ts), c.z);
      const a = L.CRS.EPSG3857.project(nw), b = L.CRS.EPSG3857.project(se);
      const img = new Image(); img.crossOrigin = 'anonymous';
      img.onload = () => {
        const ctx = tile.getContext('2d'); ctx.drawImage(img, 0, 0);
        try {
          const d = ctx.getImageData(0, 0, 256, 256), p = d.data;
          for (let k = 0; k < p.length; k += 4) {
            const v = (p[k] + p[k + 1] + p[k + 2]) / 3;
            let A = 0, R = 120, G = 130, B = 145;
            if (v > 80) { A = Math.min(0.5, 0.12 + (v - 80) / 260); if (v >= 205) { R = 250; G = 204; B = 21; A = 0.6; } }
            p[k] = R; p[k + 1] = G; p[k + 2] = B; p[k + 3] = Math.round(A * 255);
          }
          ctx.putImageData(d, 0, 0);
        } catch (e) { /* pixels illisibles : image brute */ }
        done(null, tile);
      };
      img.onerror = () => done(null, tile);
      img.src = `${EUM}/wms?service=WMS&request=GetMap&version=1.3.0&layers=msg_fes:ir108&styles=&format=image/png&transparent=true&crs=EPSG:3857&bbox=${a.x},${b.y},${b.x},${a.y}&width=256&height=256`;
      return tile;
    },
  });
  let liveCloudLayer = null, liveRainLayer = null;
  function setBase(k) {
    liveState.base = k; store.set('live', liveState);
    if (k === 'sat') { if (map.hasLayer(layerPlan)) { map.removeLayer(layerPlan); } layerSat.addTo(map); }
    else { if (map.hasLayer(layerSat)) { map.removeLayer(layerSat); } layerPlan.addTo(map); }
  }
  function setLiveClouds(on) {
    liveState.clouds = on; store.set('live', liveState);
    if (liveCloudLayer) { map.removeLayer(liveCloudLayer); liveCloudLayer = null; }
    if (on) liveCloudLayer = new SatClouds({ opacity: 0.9, className: 'fc-layer', zIndex: 400, maxZoom: 19, attribution: 'Nuages © <a href="https://view.eumetsat.int" target="_blank" rel="noopener">EUMETSAT</a>' }).addTo(map);
  }
  async function setLiveRain(on) {
    liveState.rain = on; store.set('live', liveState);
    if (liveRainLayer) { map.removeLayer(liveRainLayer); liveRainLayer = null; }
    if (!on) return;
    try {
      const j = await (await fetch('https://api.rainviewer.com/public/weather-maps.json')).json();
      const f = j.radar && j.radar.past && j.radar.past[j.radar.past.length - 1];
      if (f && liveState.rain) liveRainLayer = L.tileLayer(`${j.host}${f.path}/256/{z}/{x}/{y}/2/1_1.png`, { opacity: 0.8, maxNativeZoom: 7, maxZoom: 19, zIndex: 410, attribution: '<a href="https://www.rainviewer.com" target="_blank" rel="noopener">Weather data by RainViewer</a>' }).addTo(map);
    } catch (e) { toast('Radar de pluie indisponible pour le moment'); }
  }
  function renderLayersMenu() {
    const sw = (on) => `<i class="switch ${on ? 'on' : ''}"></i>`;
    $('layers').innerHTML = `<div class="ly-h">Fond de carte</div>
      <div class="seg"><button data-base="plan" class="${liveState.base !== 'sat' ? 'on' : ''}">Plan</button><button data-base="sat" class="${liveState.base === 'sat' ? 'on' : ''}">Satellite</button></div>
      <div class="ly-h">En direct</div>
      <button class="ly-row" data-live="clouds"><span><b>Nuages</b><small>satellite, mis à jour toutes les 15 min</small></span>${sw(liveState.clouds)}</button>
      <button class="ly-row" data-live="rain"><span><b>Pluie</b><small>radar, dernière image</small></span>${sw(liveState.rain)}</button>
      <div class="ly-note">Prévisions animées sur 48 h : bouton lecture en haut à droite.</div>`;
    $('layers').querySelectorAll('[data-base]').forEach((b) => (b.onclick = () => { setBase(b.dataset.base); renderLayersMenu(); }));
    $('layers').querySelectorAll('[data-live]').forEach((b) => (b.onclick = () => { const k = b.dataset.live; if (k === 'clouds') { setLiveClouds(!liveState.clouds); } else { setLiveRain(!liveState.rain); } renderLayersMenu(); }));
  }
  function initLayers() {
    setBase(liveState.base);
    if (liveState.clouds) setLiveClouds(true);
    if (liveState.rain) setLiveRain(true);
    $('btn-layer').onclick = (e) => { e.stopPropagation(); const el = $('layers'); el.classList.toggle('hidden'); if (!el.classList.contains('hidden')) renderLayersMenu(); };
    document.addEventListener('click', (e) => { if (!e.target.closest('#layers') && !e.target.closest('#btn-layer')) $('layers').classList.add('hidden'); });
  }

  // ------------------------------------------------------------------ suggestions + recherche
  function renderSugg() {
    const row = $('sugg-row');
    const list = state.recos.length ? state.recos : state.candidates.slice(0, 3);
    $('sugg-title').textContent = 'Conseillés pour toi';
    if (!list.length) { row.innerHTML = '<div class="sg skel" style="height:52px"></div><div class="sg skel" style="height:52px"></div>'; return; }
    row.innerHTML = list.map((s, i) => {
      const n = s.conditions && s.conditions.now; const d = distTo(s);
      return `<button class="sg${i === 0 && state.recos.length ? ' best' : ''}" data-id="${esc(s.id)}"><b>${esc(s.name)}</b><small>${n ? r1(n.wave) + ' m · ' : ''}${d != null ? km(d) : ''}</small></button>`;
    }).join('');
    row.querySelectorAll('.sg').forEach((b) => (b.onclick = () => openSpot(byId.get(b.dataset.id))));
  }
  // le panneau « Conseillés pour toi » peut être fermé ; un petit bouton permet de le rouvrir
  function suggShow(on) { $('sugg').classList.toggle('hidden', !on); $('sugg-open').classList.toggle('hidden', on); store.set('suggClosed', !on); }
  $('sugg-close').onclick = () => suggShow(false);
  $('sugg-open').onclick = () => suggShow(true);
  suggShow(!store.get('suggClosed', false));
  const norm = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  function closeSearch() { $('q-res').classList.add('hidden'); }
  function renderSearch() {
    const q = norm($('q').value.trim());
    const box = $('q-res');
    let html = '';
    if (!q) {
      const list = state.recos.length ? state.recos : state.candidates;
      html = `<div class="sr-h">Conseillés pour toi</div>` + list.map((s, i) => srItem(s, i === 0 && state.recos.length)).join('') + (list.length ? '' : '<div class="sr"><small>Calcul en cours…</small></div>');
    } else {
      const hits = spots.filter((s) => norm(`${s.name} ${s.zone || ''} ${s.country || ''}`).includes(q)).sort((a, b) => (distTo(a) || 0) - (distTo(b) || 0)).slice(0, 8);
      html = `<div class="sr-h">Spots</div>` + (hits.length ? hits.map((s) => srItem(s, state.recos.includes(s))).join('') : '<div class="sr"><small>Aucun spot à ce nom</small></div>');
      html += `<button class="sr" id="sr-geo"><i style="background:#9aaebd"></i><span><b>Chercher « ${esc($('q').value.trim())} » sur la carte</b><small>Ville, plage ou région du monde · touche Entrée</small></span></button>`;
    }
    box.innerHTML = html; box.classList.remove('hidden');
    box.querySelectorAll('[data-id]').forEach((b) => (b.onclick = () => { closeSearch(); openSpot(byId.get(b.dataset.id)); }));
    const g = $('sr-geo'); if (g) g.onclick = geoSearch;
  }
  function srItem(s, best) {
    const lv = spotLevelIdx(s); const d = distTo(s);
    return `<button class="sr" data-id="${esc(s.id)}"><i style="background:${lv >= 0 ? LEVELS[lv].color : '#c4cfd8'}"></i><span><b>${esc(s.name)}</b><small>${esc([s.zone, s.assess.difficulty.shortLabel, d != null ? km(d) : null].filter(Boolean).join(' · '))}</small></span>${best ? '<span class="tag">Conseillé</span>' : ''}</button>`;
  }
  async function geoSearch() {
    const q = $('q').value.trim(); if (!q) return;
    closeSearch(); status(`Recherche de « ${q} »…`);
    try {
      const res = await S.geocode(q);
      if (!res.length) { status(`Aucun lieu trouvé pour « ${q} ».`, 3000); return; }
      status(null);
      map.flyTo([res[0].lat, res[0].lon], 10, { duration: 0.8 });
      toast(`${res[0].name}${res[0].region ? ', ' + res[0].region : ''} — zoome pour voir tous les spots`);
    } catch (e) { status('Recherche indisponible (pas de connexion ?)', 3000); }
  }
  $('q').addEventListener('focus', renderSearch);
  $('q').addEventListener('input', renderSearch);
  $('q').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); const first = $('q-res').querySelector('[data-id]'); if (first && $('q').value.trim() && norm(first.textContent).includes(norm($('q').value.trim()))) first.click(); else geoSearch(); } if (e.key === 'Escape') { closeSearch(); $('q').blur(); } });
  document.addEventListener('click', (e) => { if (!e.target.closest('.search')) closeSearch(); });

  // ------------------------------------------------------------------ fiche d'un spot
  async function openSpot(spot) {
    if (!spot) return;
    state.current = spot;
    if (state.tab !== 'carte') switchTab('carte');
    $('sheet').classList.remove('closed'); document.body.classList.add('sheet-open');
    $('sh-name').textContent = spot.name;
    $('sh-sub').textContent = [spot.zone, spot.country].filter(Boolean).join(' · ');
    map.flyTo([spot.lat, spot.lon], Math.max(map.getZoom(), 12), { duration: 0.6, paddingTopLeft: window.innerWidth >= 900 ? [480, 0] : [0, 0] });
    history.replaceState(null, '', '#' + encodeURIComponent(spot.name));
    spot.ui = spot.ui || { metric: null };
    renderSheet(spot);
    // chargements en parallèle : conditions, infos externes (Wikipédia, postes de secours), méduses observées, parkings, communauté
    const jobs = [];
    jobs.push(loadConditions(spot, { facing: true }).catch((e) => { spot.condError = e.message; }).then(() => { if (state.current === spot) renderSheet(spot); }));
    if (!spot.external) jobs.push(R.fetchExternalInfo(spot, S.IS_FILE ? null : S.overpass).then((x) => { spot.external = x; spot.assess = R.assessSpot(spot, spot.marine, spot.external, spot.observations); }).catch(() => { spot.external = { externalLinks: R.buildExternalLinks(spot), nearbyLifeguardPosts: [] }; }).then(() => { if (state.current === spot) renderSheet(spot); }));
    if (!spot.observations && !spot.obsError) jobs.push(R.fetchJellyObservations(spot.lat, spot.lon, 30).then((o) => { spot.observations = o; spot.assess = R.assessSpot(spot, spot.marine, spot.external, spot.observations); }).catch((e) => { spot.obsError = e.message; }).then(() => { if (state.current === spot) renderSheet(spot); }));
    if (!spot.parkings && !spot.parkError) jobs.push(S.findParkings(spot.lat, spot.lon).then((p) => { spot.parkings = p; }).catch((e) => { spot.parkError = e.message; }).then(() => { if (state.current === spot) renderSheet(spot); }));
    jobs.push(loadCommunity(spot).then(() => { if (state.current === spot) renderSheet(spot); }));
    if (state.profile) {
      const seen = addUnique(state.profile.spotsViewed, spot.id); // même liste si la fiche a déjà été vue
      if (seen !== state.profile.spotsViewed) jobs.push(bump({ spotsViewed: seen }).catch(() => {}));
    }
    await Promise.all(jobs);
  }
  function closeSheet() { $('sheet').classList.add('closed'); document.body.classList.remove('sheet-open'); state.current = null; history.replaceState(null, '', location.pathname); }
  $('sheet-close').onclick = closeSheet;
  async function loadCommunity(spot) {
    try {
      const [photos, msgs, rating] = await Promise.all([DB.listPhotos(spot.id, 12), DB.listMessages(spot.id, 20), DB.getRating(spot.id)]);
      spot.community = { photos, msgs, rating };
    } catch (e) { spot.community = { photos: [], msgs: [], rating: { sum: 0, count: 0 }, error: e.message }; }
  }

  // tuiles satellite Esri autour du spot (photo aérienne de la plage)
  function satTiles(lat, lon, z = 16) {
    const n = 2 ** z, x = Math.floor(((lon + 180) / 360) * n);
    const y = Math.floor(((1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2) * n);
    return [x - 1, x, x + 1].map((xx) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${xx}`);
  }
  function heroHtml(spot) {
    const p = spot.community && spot.community.photos && spot.community.photos[0];
    if (p) return `<div class="hero"><div class="hero-ph" style="background-image:url('${p.dataUrl}')"></div><span class="cred">Photo de ${esc(p.userName)} · ${dmy(p.createdAt)}</span></div>`;
    return `<div class="hero">${satTiles(spot.lat, spot.lon).map((u) => `<img src="${u}" alt="" loading="lazy">`).join('')}<span class="cred">Vue satellite · Esri</span></div>`;
  }

  // détail heure par heure (6 h – 21 h) de la journée pour une tuile
  const DETAIL_TITLE = { meteo: 'Météo', vagues: 'Vagues', vent: 'Vent', eau: 'Eau', maree: 'Marée', note: 'Note surf' };
  function dayDetail(spot, metric) {
    const c = spot.conditions; const date = c.today ? c.today.date : c.now.date;
    const hours = c.hours.filter((x) => x.date === date && x.hour >= 6 && x.hour <= 21);
    const cell = (x, body) => `<div class="hc${x.ms === c.now.ms ? ' now' : ''}"><small>${x.hour} h</small>${body}</div>`;
    let body;
    if (metric === 'meteo') body = hours.map((x) => cell(x, `${wIcon(x.code, 22)}<b>${r0(x.temp)}°</b><span>${x.precip ? `${r1(x.precip)} mm` : `${r0(x.precipProb || 0)} %`}</span>`)).join('');
    else if (metric === 'vagues') body = hours.map((x) => cell(x, `<b>${r1(x.wave)} m</b><span>${r0(x.swellPeriod != null ? x.swellPeriod : x.wavePeriod)} s · ${esc(S.compass(x.swellDir != null ? x.swellDir : x.waveDir))}</span>`)).join('');
    else if (metric === 'vent') body = hours.map((x) => cell(x, `<b>${r0(x.wind)}</b><span>km/h ${esc(S.compass(x.windDir))}</span><span>raf. ${r0(x.gusts)}</span>`)).join('');
    else if (metric === 'eau') body = hours.filter((x, i) => i % 3 === 0).map((x) => cell(x, `<b>${r1(x.sst)}°</b>`)).join('');
    else if (metric === 'maree') {
      const ext = (c.tideExtremes || []).filter((t) => t.time.slice(0, 10) === date);
      body = ext.length ? ext.map((t) => `<div class="hc tide-x"><small>${t.type === 'PM' ? 'Pleine mer' : 'Basse mer'}</small><b>${esc(t.time.slice(11, 16))}</b><span>${r1(t.height)} m</span></div>`).join('') : '<div class="empty">Marée faible ou inconnue ici.</div>';
    } else body = hours.map((x) => cell(x, `<b class="sc" style="background:${SC_COL(x.score)}">${x.score == null ? '–' : x.score}</b>`)).join('');
    return `<div class="dday"><div class="dday-h">${esc(DETAIL_TITLE[metric] || '')} · ${esc(dayName(date, true))}</div><div class="hstrip">${body}</div></div>`;
  }
  const SC_COL = (s) => (s == null ? '#c4cfd8' : s >= 8 ? '#1f9d6a' : s >= 6 ? '#7cc4a4' : s >= 4 ? '#e0a100' : '#c4cfd8');
  function renderSheet(spot) {
    const c = spot.conditions, a = spot.assess, n = c && c.now;
    const v = verdictFor(spot); const d = distTo(spot);
    const com = spot.community || { photos: [], msgs: [], rating: { sum: 0, count: 0 } };
    const avg = com.rating.count ? com.rating.sum / com.rating.count : 0;
    const isReco = state.recos.includes(spot);
    const nav = S.navLinks(spot.lat, spot.lon);
    let h = '';

    // 1. note + badges
    h += `<div class="sh-rate">${stars(avg, 15)} <b>${com.rating.count ? r1(avg) : '–'}</b> <span>${com.rating.count ? `${com.rating.count} avis` : 'pas encore noté'}</span></div>`;
    h += '<div class="badges">';
    if (c) h += v.ok ? `<span class="bdg best">${isReco ? 'Le meilleur pour toi' : 'Conseillé pour toi'}</span>` : '<span class="bdg no">Pas conseillé aujourd\'hui</span>';
    else if (spot.condError) h += '<span class="bdg grey">Conditions indisponibles</span>';
    else h += '<span class="bdg grey">Calcul…</span>';
    h += `<span class="bdg">${esc(a.difficulty.shortLabel)}</span>`;
    if (d != null) h += `<span class="bdg">${km(d)}</span>`;
    h += '</div>';

    // 2. s'y rendre : en premier
    h += `<div class="go">
      <a class="gobtn gmaps" href="${nav.google}" target="_blank" rel="noopener"><span class="gm-ico">${ico('nav', '#fff', 18, 2.4)}</span><span><b>Google Maps</b><small>Itinéraire${d != null ? ' · ' + km(d) : ''}</small></span></a>
      <a class="gobtn waze" href="${nav.waze}" target="_blank" rel="noopener"><span class="gm-ico">${ico('car', '#fff', 18, 2.2)}</span><span><b>Waze</b><small>Itinéraire</small></span></a>
    </div>`;
    if (spot.parkings && !spot.parkError) {
      const real = spot.parkings.list.filter((x) => x.real).slice(0, 4);
      if (real.length) h += `<details class="box slim"><summary>${ico('park', '#0273be', 18)}<span>Parkings à côté</span><span class="pill">${real.length}</span></summary><div class="box-in">${real.map((x) => `<div class="pk"><div><b>${esc(x.name || (x.road ? 'Parking ' + x.road : 'Parking'))}</b><small>${esc(x.priceText || '')}${x.capacity ? ' · ' + x.capacity + ' places' : ''} · ${x.walkMin} min à pied</small></div><div class="pk-go"><a class="mini" href="${x.nav.google}" target="_blank" rel="noopener">Maps</a><a class="mini" href="${x.nav.waze}" target="_blank" rel="noopener">Waze</a></div></div>`).join('')}</div></details>`;
    }

    // 3. photo (petite)
    h += heroHtml(spot);

    // 4. maintenant : chaque tuile s'ouvre sur le détail de toute la journée
    if (n) {
      const tide = n.tide;
      const metric = spot.ui.metric || null;
      const T = (key, icon, val, lab, cls = '') => `<button class="tl ${cls}${metric === key ? ' on' : ''}" data-metric="${key}" aria-expanded="${metric === key}">${icon}<b>${val}</b><span>${lab}</span></button>`;
      h += `<div class="sec"><div class="sec-h"><span>Maintenant</span><small>${esc(n.time.slice(11, 16))} · touche une case pour la journée</small></div><div class="tiles">
        ${T('meteo', wIcon(n.code, 24), `${r0(n.temp)}°`, esc(n.weather.label))}
        ${T('vagues', ico('wave', '#0273be'), `${r1(n.wave)} m`, `${r0(n.swellPeriod != null ? n.swellPeriod : n.wavePeriod)} s`)}
        ${T('vent', ico('wind', '#0273be'), `${r0(n.wind)} km/h`, n.gusts != null ? `rafales ${r0(n.gusts)}` : esc(S.compass(n.windDir)))}
        ${T('eau', ico('drop', '#0273be'), `${r0(n.sst)}°`, esc((c.wetsuit || 'eau').replace(/^Combinaison /, '')))}
        ${T('maree', ico(tide && tide.trend === 'descendante' ? 'down' : 'up', '#0273be'), tide && tide.trend ? (tide.trend === 'montante' ? 'Montante' : 'Descendante') : 'Marée', tide && tide.tideHour ? `${tide.tideHour}e heure` : (c.tideNegligible ? 'faible' : '–'))}
        ${T('note', ico('star', '#fff'), n.score != null ? `${n.score}/10` : '–', esc(n.scoreLabel.label), 'score-tile')}
      </div>`;
      if (metric) h += dayDetail(spot, metric);
      const today = c.today;
      if (today && today.verdict) h += `<div class="verdict"><b>Aujourd'hui</b> · ${esc((today.verdict.label || '').replace(/^[^\p{L}]+/u, ''))}${today.bestWindow ? ` · meilleur créneau ${esc(today.bestWindow.start)}–${esc(today.bestWindow.end)}` : ''}</div>`;
      const al = [];
      if (!v.ok && v.reasons.length) al.push({ level: 'warn', text: v.reasons.join(' · ') });
      if (a.today && a.today.harderThanUsual) al.push({ level: 'warn', text: a.today.text });
      (n.alerts || []).forEach((x) => al.push(x));
      if (a.jellyfish && a.jellyfish.riskLevel !== 'faible') al.push({ level: a.jellyfish.riskLevel === 'modere' ? 'info' : 'warn', text: `Méduses : ${a.jellyfish.label.toLowerCase()}` });
      if (n.tide && n.tide.baineRisk && (n.wave || 0) >= 0.8) al.push({ level: 'info', text: 'Courants de baïne possibles à cette heure de marée' });
      const uniq = [...new Map(al.map((x) => [x.text, x])).values()].slice(0, 3);
      if (uniq.length) h += `<div class="alerts">${uniq.map((x) => `<div class="al ${x.level === 'danger' ? 'danger' : x.level === 'warn' ? 'warn' : ''}">${ico(x.level === 'info' ? 'info' : 'alert', x.level === 'danger' ? '#d94b2b' : x.level === 'warn' ? '#b07d00' : '#0273be', 18)}<span>${esc(x.text)}</span></div>`).join('')}</div>`;
      h += '</div>';
    } else if (spot.condError) {
      h += '<div class="sec"><div class="empty">Conditions indisponibles pour le moment. Vérifie ta connexion internet.</div></div>';
    } else {
      h += '<div class="sec"><div class="tiles">' + '<div class="tl skel" style="height:78px"></div>'.repeat(6) + '</div></div>';
    }

    // 6. questionnaire : accessible quand on veut
    h += `<button class="qbtn on" data-act="quiz">${ico('quiz', '#fff', 26)}<span><b>Questionnaire · 30 secondes pour l'océan</b><small>3 questions pour Surfrider · +${QUIZ_POINTS} points</small></span>${ico('chev', '#fff', 18)}</button>`;

    // 7. photos
    h += `<div class="sec"><div class="sec-h"><span>Photos</span><small>${com.photos.length || ''}</small></div><div class="pgrid">`;
    h += `<label class="ph add">${ico('camera', '#0273be', 22)}<span class="add-l">Publier</span><input type="file" accept="image/*" class="hidden" data-photo></label>`;
    h += com.photos.slice(0, 5).map((p) => `<button class="ph" data-photo-id="${esc(p.id)}"><img src="${p.dataUrl}" alt="Photo de ${esc(p.userName)}" loading="lazy"><span>${esc(p.userName)} · ${dmy(p.createdAt)}</span></button>`).join('');
    h += '</div></div>';

    // 8. discussion
    h += `<div class="sec"><div class="sec-h"><span>Discussion</span><small>publique</small></div><div class="msgs">`;
    h += com.msgs.length ? com.msgs.slice(0, 12).map((m) => `<div class="msg"><button class="av t${rankIdx(m.userPoints)}" data-user="${esc(m.uid)}" data-uname="${esc(m.userName)}" aria-label="Voir le profil de ${esc(m.userName)}">${esc(initials(m.userName))}</button><p><button class="uname" data-user="${esc(m.uid)}" data-uname="${esc(m.userName)}">${esc(m.userName)}</button>${rankTag(m.userPoints)}${esc(m.text)} <span>· ${ago(m.createdAt)}</span></p></div>`).join('') : '<div class="empty">Personne n\'a encore écrit ici. Dis comment c\'est à l\'eau !</div>';
    h += `</div><form class="chat-in" data-chat><input maxlength="300" placeholder="Comment c'est à l'eau ?" aria-label="Message"><button class="btn btn-blue" style="padding:10px 16px">Envoyer</button></form></div>`;

    // 9. tout le reste, regroupé
    const j = a.jellyfish, o = spot.observations, ext = spot.external || {};
    const wiki = ext.wikipediaExtract || spot.wikipediaExtract;
    const links = ext.externalLinks || R.buildExternalLinks(spot);
    h += `<details class="box"><summary>${ico('info', '#0273be', 18)}<span>Plus d'infos sur le spot</span></summary><div class="box-in">
      <div class="more-h">Niveau et sécurité</div>
      <p><b>${esc(a.difficulty.label)}</b> · ${esc(a.lifeguard.label)}${a.lifeguard.period ? ` (${esc(a.lifeguard.period)})` : ''}</p>
      <ul>${a.difficulty.reasons.slice(0, 3).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      ${j ? `<div class="more-h">Méduses</div><p><b>${esc(j.label)}</b> (${j.score}/100)${j.waterTempC != null ? ` · eau ${r1(j.waterTempC)}°` : ''}${o ? ` · ${o.total} observation(s) à moins de ${o.radiusKm} km${o.items[0] ? `, la dernière le ${esc(o.items[0].date)}` : ''}` : ''}</p>
      <p><a href="https://www.inaturalist.org/observations/upload" target="_blank" rel="noopener">Signaler des méduses (iNaturalist)</a>${o ? ` · <a href="${o.mapUrl}" target="_blank" rel="noopener">voir la carte</a>` : ''}</p>` : ''}
      ${n ? `<div class="more-h">Mer et soleil</div><p>Houle ${r1(n.swell)} m de ${esc(S.compass(n.swellDir))}${n.power != null ? `, ${r1(n.power)} kW/m` : ''} · rafales ${r0(n.gusts)} km/h · UV ${r0(n.uv)} · lever ${esc((c.today.sunrise || '').slice(11, 16))}, coucher ${esc((c.today.sunset || '').slice(11, 16))}</p><p class="muted">Marées à ±30 min près · horaires officiels : <a href="https://maree.shom.fr" target="_blank" rel="noopener">SHOM</a></p>` : ''}
      ${wiki ? `<div class="more-h">Le spot</div><p>${esc(wiki.slice(0, 400))}${wiki.length > 400 ? '…' : ''}</p>` : ''}
      <div class="more-h">Liens</div>
      <div class="links">${links.filter((l) => !/Google Maps/.test(l.provider)).map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.provider)}</a>`).join('')}<a href="../meteo-surf/source/index-source.html#${encodeURIComponent(spot.name)}" target="_blank" rel="noopener">Météo Surf (tout le détail)</a></div>
    </div></details>`;
    h += '<p class="src">Météo et mer : Open-Meteo · Spots : OpenStreetMap, Wikipédia · Méduses : iNaturalist · Vue satellite : Esri. La note /10 est une aide : vérifie toujours sur place.</p>';

    const body = $('sheet-body'); const top = body.scrollTop;
    body.innerHTML = h; body.scrollTop = top;
    body.querySelectorAll('[data-metric]').forEach((b) => (b.onclick = () => { spot.ui.metric = spot.ui.metric === b.dataset.metric ? null : b.dataset.metric; renderSheet(spot); }));
    const q = body.querySelector('[data-act="quiz"]'); if (q) q.onclick = () => openQuiz(spot);
    body.querySelectorAll('[data-photo]').forEach((inp) => (inp.onchange = (e) => uploadPhoto(spot, e.target.files[0])));
    body.querySelectorAll('[data-photo-id]').forEach((b) => (b.onclick = () => viewPhoto(com.photos.find((p) => p.id === b.dataset.photoId), spot)));
    body.querySelectorAll('[data-user]').forEach((b) => (b.onclick = () => viewUser(b.dataset.user, b.dataset.uname)));
    const form = body.querySelector('[data-chat]');
    form.onsubmit = async (e) => {
      e.preventDefault(); const inp = form.querySelector('input'); const t = inp.value.trim(); if (!t) return;
      inp.disabled = true;
      try { await DB.addMessage(spot.id, t, state.profile.points || 0); inp.value = ''; await bump({ messagesCount: (state.profile.messagesCount || 0) + 1 }); await loadCommunity(spot); renderSheet(spot); }
      catch (err) { toast('Message non envoyé : ' + err.message); }
      inp.disabled = false;
    };
  }
  $('photo-in').onchange = (e) => { if (state.current) { uploadPhoto(state.current, e.target.files[0]); } e.target.value = ''; };

  // ------------------------------------------------------------------ photos
  function resize(file, max = 1000, q = 0.72) {
    return new Promise((ok, ko) => {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url); ok(cv.toDataURL('image/jpeg', q)); };
      img.onerror = () => ko(new Error('Image illisible'));
      img.src = url;
    });
  }
  async function uploadPhoto(spot, file) {
    if (!file) return;
    toast('Publication de la photo…');
    try {
      const dataUrl = await resize(file);
      const p = await DB.addPhoto(spot.id, { dataUrl, spotName: spot.name });
      state.userPhotos.unshift(p);
      await loadCommunity(spot); renderSheet(spot);
      await addPoints(PHOTO_POINTS); toast(`Photo publiée sur la fiche du spot · +${PHOTO_POINTS} points`);
      await bump({ photosCount: (state.profile.photosCount || 0) + 1 });
      viewPhoto(p, spot, true);
    } catch (e) { toast('Photo non publiée : ' + e.message, 4000); }
  }
  async function viewPhoto(p, spot, justPosted) {
    if (!p) return;
    const root = $('modal-root');
    const where = p.spotName || (spot ? spot.name : '');
    const mine = justPosted || p.uid === state.user.uid;
    root.innerHTML = `<div class="lb" id="lb"><img src="${p.dataUrl}" alt=""><p>${esc(p.userName)} · ${esc(where)} · ${new Date(p.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</p><div class="row">${mine ? '<button class="btn btn-orange" id="lb-share">Partager sur Instagram</button>' : `<button class="btn btn-blue" id="lb-user">Voir le profil de ${esc(p.userName)}</button>`}<button class="btn btn-pale" id="lb-close">Fermer</button></div></div>`;
    $('lb-close').onclick = () => (root.innerHTML = '');
    if ($('lb-user')) $('lb-user').onclick = () => viewUser(p.uid, p.userName);
    $('lb').onclick = (e) => { if (e.target.id === 'lb') root.innerHTML = ''; };
    const sh = $('lb-share');
    if (sh) sh.onclick = async () => {
      const blob = await (await fetch(p.dataUrl)).blob();
      const file = new File([blob], `swellr-${(p.spotName || 'spot').replace(/\W+/g, '-')}.jpg`, { type: 'image/jpeg' });
      const text = `${p.spotName || 'Surf'} #Swellr #Surfrider`;
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text }); } catch (e) { /* annulé */ } }
      else { const a = document.createElement('a'); a.href = p.dataUrl; a.download = file.name; a.click(); toast('Photo téléchargée : publie-la depuis Instagram. Sur téléphone, le bouton ouvre directement Instagram.', 5000); }
    };
  }

  // ------------------------------------------------------------------ profil public d'un autre utilisateur
  async function viewUser(uid, fallbackName) {
    if (!uid) return;
    modal(`<div class="grab"></div><div class="empty">Chargement du profil…</div>`, () => {});
    let pub = null, photos = [];
    try { [pub, photos] = await Promise.all([DB.getPublicProfile(uid), DB.listPublicPhotos(uid, 9)]); } catch (e) { pub = null; }
    const p = pub || { name: fallbackName || 'Surfeur', points: 0 };
    const pts = p.points || 0, ri = rankIdx(pts), rk = RANKS[ri];
    const goals = GOALS.filter((g) => (p.goalsDone || []).includes(g.id));
    modal(`<div class="grab"></div>
      <div class="uprof"><div class="avatar t${ri}">${esc(initials(p.name))}</div><div><h2>${esc(p.name)}</h2>${rankTag(pts)}</div></div>
      <div class="rank-banner t${ri}" style="margin-top:14px"><div class="rb-top"><span class="rb-name">${esc(rk.label)}</span><span class="rb-pts">${pts} points</span></div></div>
      <div class="pstats" style="margin:14px 0"><div><b>${p.photosCount || photos.length}</b><span>photos</span></div><div><b>${p.reportsCount || 0}</b><span>questionnaires</span></div><div><b>${p.messagesCount || 0}</b><span>messages</span></div></div>
      ${goals.length ? `<div class="sec-h"><span>Objectifs atteints</span></div><div class="gbadges">${goals.map((g) => `<span class="gbadge">${esc(g.label)}</span>`).join('')}</div>` : ''}
      ${photos.length ? `<div class="sec-h" style="margin-top:12px"><span>Ses photos</span></div><div class="grid3">${photos.map((x) => `<div class="gt"><img src="${x.dataUrl}" alt=""><span><b>${esc(x.spotName || '')}</b>${dmy(x.createdAt)}</span></div>`).join('')}</div>` : ''}
      ${pub ? '' : '<p class="muted" style="font-size:13px">Ce surfeur n\'a pas encore de profil public.</p>'}
      <button class="btn btn-pale btn-block" style="margin-top:16px" id="u-close">Fermer</button>`, (root, close) => { $('u-close').onclick = close; });
  }

  // ------------------------------------------------------------------ questionnaire : quand on veut, 3 questions tirées au hasard
  const QUIZ_POINTS = 20, PHOTO_POINTS = 10;
  const QUESTIONS = [
    { id: 'pollution', label: 'Pollution visible ?', type: 'multi', opts: ['Aucune', 'Plastique', 'Mousse', 'Odeur', 'Eau trouble', 'Méduses'], none: 'Aucune' },
    { id: 'dechets', label: 'Des déchets sur la plage ?', type: 'one', opts: ['Aucun', 'Quelques-uns', 'Beaucoup'] },
    { id: 'monde', label: "Du monde à l'eau ?", type: 'one', opts: ['Personne', 'Un peu', 'Beaucoup'] },
    { id: 'difficulte', label: 'Difficulté ressentie', type: 'scale', ends: ['Très facile', 'Très dur'] },
    { id: 'previsions', label: 'Les vagues annoncées étaient justes ?', type: 'one', opts: ['Oui', 'Plus petites', 'Plus grosses'] },
    { id: 'gene', label: 'Une gêne après ta session ?', type: 'multi', opts: ['Non', 'Oreilles', 'Ventre', 'Peau', 'Yeux'], none: 'Non' },
    { id: 'note', label: 'Ta note pour ce spot', type: 'stars' },
    { id: 'eau', label: "L'eau était…", type: 'one', opts: ['Claire', 'Un peu trouble', 'Très trouble'] },
    { id: 'meduses', label: 'Des méduses ?', type: 'one', opts: ['Aucune', 'Quelques-unes', 'Beaucoup'] },
    { id: 'securite', label: 'Un danger à signaler ?', type: 'multi', opts: ['Rien', 'Courant fort', 'Baïne', 'Rochers', 'Planches dangereuses'], none: 'Rien' },
  ];
  function pickQuestions() { const ids = QUESTIONS.map((q) => q.id); for (let i = ids.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [ids[i], ids[j]] = [ids[j], ids[i]]; } return ids.slice(0, 3); }
  async function addPoints(n) {
    const before = rankIdx(state.profile.points);
    state.profile.points = (state.profile.points || 0) + n;
    await DB.saveProfile({ points: state.profile.points });
    const after = rankIdx(state.profile.points);
    if (after > before) toast(`Nouveau rang de contributeur : ${RANKS[after].label} !`, 4000);
    await syncPublic();
  }
  // met à jour un compteur de contribution, puis débloque les objectifs atteints (points bonus)
  async function bump(patch) {
    Object.assign(state.profile, patch);
    await DB.saveProfile(patch);
    const done = state.profile.goalsDone || [];
    const fresh = GOALS.filter((g) => !done.includes(g.id) && goalStat(state.profile, g.stat) >= g.target);
    if (!fresh.length) { await syncPublic(); return; }
    state.profile.goalsDone = done.concat(fresh.map((g) => g.id));
    await DB.saveProfile({ goalsDone: state.profile.goalsDone });
    toast(`Objectif atteint : ${fresh.map((g) => g.label).join(', ')} · +${fresh.reduce((s, g) => s + g.pts, 0)} points`, 4500);
    await addPoints(fresh.reduce((s, g) => s + g.pts, 0));
  }
  const addUnique = (list, v, max = 300) => {
    const cur = list || [];
    return cur.includes(v) ? cur : [v].concat(cur).slice(0, max);
  };
  // profil public : uniquement le prénom, le rang et les compteurs (jamais le niveau en surf ni la position)
  async function syncPublic() {
    const p = state.profile;
    try {
      await DB.publishProfile({ name: p.name || state.user.name, points: p.points || 0, reportsCount: p.reportsCount || 0, photosCount: p.photosCount || 0, messagesCount: p.messagesCount || 0, goalsDone: p.goalsDone || [], since: p.createdAt || p.rgpdAt || Date.now() });
    } catch (e) { /* profil public indisponible : sans conséquence pour l'appli */ }
  }
  function openQuiz(spot) {
    if (!spot) return;
    const qs = pickQuestions().map((id) => QUESTIONS.find((q) => q.id === id));
    const ans = {};
    const qHtml = (q) => {
      if (q.type === 'scale') return `<div class="qlab">${esc(q.label)}</div><div class="scale" data-q="${q.id}">${[1, 2, 3, 4, 5].map((v) => `<button data-v="${v}">${v}</button>`).join('')}</div><div class="ends"><span>${q.ends[0]}</span><span>${q.ends[1]}</span></div>`;
      if (q.type === 'stars') return `<div class="qlab">${esc(q.label)}</div><div class="starpick" data-q="${q.id}">${[1, 2, 3, 4, 5].map((v) => `<button data-v="${v}" aria-label="${v} étoile${v > 1 ? 's' : ''}">${starSvg('#d6e3ee', 34)}</button>`).join('')}</div>`;
      return `<div class="qlab">${esc(q.label)}${q.type === 'multi' ? ' <span class="muted" style="font-weight:700;font-size:12px">plusieurs choix</span>' : ''}</div><div class="chips" data-q="${q.id}">${q.opts.map((o) => `<button class="chip" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
    };
    modal(`<div class="grab"></div>
      <div class="win"><div><small>30 secondes pour l'océan</small><b>${esc(spot.name)}</b><small>Réponses envoyées à Surfrider, sans ton nom</small></div><div class="pts">+${QUIZ_POINTS}<small>points</small></div></div>
      ${qs.map(qHtml).join('')}
      <button class="btn btn-orange btn-block" style="margin-top:20px" id="q-send">Envoyer à Surfrider</button>
      <button class="skip" id="q-skip">Plus tard</button>`, (root, close) => {
      root.querySelectorAll('[data-q]').forEach((g) => {
        const q = QUESTIONS.find((x) => x.id === g.dataset.q);
        g.querySelectorAll('button').forEach((b) => (b.onclick = () => {
          const v = b.dataset.v;
          if (q.type === 'multi') {
            let cur = ans[q.id] || [];
            if (v === q.none) cur = [v]; else { cur = cur.filter((x) => x !== q.none); cur = cur.includes(v) ? cur.filter((x) => x !== v) : cur.concat(v); }
            ans[q.id] = cur;
            g.querySelectorAll('button').forEach((x) => x.classList.toggle('on', cur.includes(x.dataset.v)));
          } else if (q.type === 'stars') {
            ans[q.id] = +v; g.querySelectorAll('button').forEach((x) => (x.innerHTML = starSvg(+x.dataset.v <= +v ? '#f07143' : '#d6e3ee', 34)));
          } else { ans[q.id] = q.type === 'scale' ? +v : v; g.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.v === v)); }
        }));
      });
      $('q-skip').onclick = close;
      $('q-send').onclick = async () => {
        if (!Object.keys(ans).length) { toast('Réponds à au moins une question'); return; }
        $('q-send').disabled = true;
        try {
          const now = Date.now();
          // anonyme : aucune donnée de compte, seulement le spot, la date et les réponses
          await DB.sendReport({ spotId: spot.id, spotName: spot.name, zone: spot.zone || null, country: spot.countryCode || null, date: new Date(now).toISOString().slice(0, 10), answers: ans, app: 'swellr' });
          if (ans.note) await DB.rateSpot(spot.id, ans.note);
          // historique personnel (sans les réponses)
          await DB.addSession({ type: 'questionnaire', spotId: spot.id, spotName: spot.name, start: now, points: QUIZ_POINTS });
          await addPoints(QUIZ_POINTS);
          await bump({ reportsCount: (state.profile.reportsCount || 0) + 1, spotsReviewed: addUnique(state.profile.spotsReviewed, spot.id) });
          state.sessions = await DB.listSessions();
          close(); toast(`Merci ! Réponses envoyées à Surfrider · +${QUIZ_POINTS} points`);
          await loadCommunity(spot); if (state.current === spot) renderSheet(spot);
        } catch (e) { $('q-send').disabled = false; toast('Envoi impossible : ' + e.message, 4000); }
      };
    });
  }

  // ------------------------------------------------------------------ onglets
  function switchTab(t) {
    state.tab = t;
    document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === (t === 'reglages' ? 'profil' : t)));
    ['carte', 'actus', 'profil', 'reglages'].forEach((k) => $('v-' + k).classList.toggle('hidden', k !== t));
    if (t !== 'carte') { $('sheet').classList.add('closed'); document.body.classList.remove('sheet-open'); }
    else if (state.current) { $('sheet').classList.remove('closed'); document.body.classList.add('sheet-open'); }
    if (t === 'carte' && map) setTimeout(() => map.invalidateSize(), 50);
    if (t === 'actus') renderActus();
    if (t === 'profil') renderProfile();
    if (t === 'reglages') renderSettings();
  }
  document.querySelectorAll('.tab').forEach((b) => (b.onclick = () => switchTab(b.dataset.tab)));

  // ------------------------------------------------------------------ actus
  const NEWS = [
    { tag: 'Pollution plastique', title: 'Papier-carton à usage unique : 5 idées reçues à déconstruire', date: '21 novembre 2026', url: 'https://www.surfrider.fr/actualites/changeons-usage-pas-materiau/' },
    { tag: 'Général', title: "Lois de protection de l'Océan sous pression : Surfrider mobilisé pour la présidentielle 2027", date: '16 novembre 2026', url: 'https://www.surfrider.fr/actualites/lois-de-protection-de-locean-sous-pression-surfrider-mobilise-pour-la-presidentielle-2027/' },
    { tag: 'Pollution plastique', title: 'Bien comprendre le (problème du) plastique', date: '6 novembre 2026', url: 'https://www.surfrider.fr/actualites/bien-comprendre-le-probleme-du-plastique/' },
  ];
  // ambiance de la page Actus selon la météo autour de soi : reflets de lumière, gouttes de pluie ou ciel couvert
  function skyOf(n) {
    if (!n) return 'clair';
    const code = n.code || 0;
    if (code >= 95) return 'orage';
    if ((n.precip || 0) >= 0.1 || (code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'pluie';
    if (code >= 3) return 'couvert';
    return 'clair';
  }
  function renderSkyFx(sky) {
    const fx = $('actus-fx');
    fx.className = `fx fx-${sky}`;
    // gouttes réparties régulièrement (pas d'aléatoire) : position et décalage dérivés de l'indice
    fx.innerHTML = sky === 'pluie' || sky === 'orage'
      ? Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${((i * 53) % 100) / 100}s;animation-duration:${0.7 + ((i * 29) % 40) / 100}s"></i>`).join('')
      : '';
  }
  function renderActus() {
    const best = state.recos[0];
    const sky = skyOf(here && here.now);
    let h = `<div class="page-h"><h1>Actus</h1>${here && here.now ? `<span class="wpill">${wIcon(here.now.code, 22)}<b>${r0(here.now.temp)}°</b><small>${esc(here.now.weather.label)}</small></span>` : ''}</div>`;
    if (!best) h += `<div class="today"><div class="today-h">Conseillé pour toi aujourd'hui</div><div class="skel" style="height:150px;opacity:.4"></div><div class="today-why">Calcul des conditions sur les spots autour de toi…</div></div>`;
    else {
      const n = best.conditions && best.conditions.now, t = best.conditions && best.conditions.today;
      const v = verdictFor(best);
      h += `<div class="today"><div class="today-h">${n ? wIcon(n.code, 22) : ''} Conseillé pour toi aujourd'hui</div>${heroHtml(best)}
        <div class="today-b"><div><b>${esc(best.name)}</b><small>${n ? `${r1(n.wave)} m · ${r0(n.swellPeriod != null ? n.swellPeriod : n.wavePeriod)} s · vent ${r0(n.wind)} km/h` : ''}${distTo(best) != null ? ' · ' + km(distTo(best)) : ''}</small></div><button class="btn btn-orange" data-open="${esc(best.id)}">Voir</button></div>
        <div class="today-why">${t && t.bestWindow ? `Meilleur créneau ${esc(t.bestWindow.start)}–${esc(t.bestWindow.end)} · ` : ''}${v.score != null ? `note ${v.score}/10 · ` : ''}spot ${esc(best.assess.difficulty.shortLabel.toLowerCase())}</div>
        ${state.recos.length > 1 ? `<div class="alts">${state.recos.slice(1, 3).map((s) => { const nn = s.conditions && s.conditions.now; return `<button class="alt" data-open="${esc(s.id)}"><b>${esc(s.name)}</b><small>${nn ? r1(nn.wave) + ' m · ' : ''}${distTo(s) != null ? km(distTo(s)) : ''}</small></button>`; }).join('')}</div>` : ''}
      </div>`;
    }
    h += `<div class="sec-h" style="margin-top:26px;font-size:18px"><span>Actualités Surfrider</span><a href="https://www.surfrider.fr/actualites/" target="_blank" rel="noopener">Tout voir</a></div>`;
    h += NEWS.map((x, i) => `<a class="news" href="${x.url}" target="_blank" rel="noopener"><div class="nimg" style="${i === 0 ? "background-image:url('photo.jpg')" : i === 1 ? 'background-color:#015a96' : 'background-color:#9dceee'}"></div><div><span class="ntag">${esc(x.tag)}</span><b>${esc(x.title)}</b><small>${esc(x.date)}</small></div></a>`).join('');
    h += `<a class="news don" href="https://donate.surfrider.eu/" target="_blank" rel="noopener"><div class="nimg" style="background:#f07143;display:grid;place-items:center">${ico('heart', '#fff', 34)}</div><div><span class="ntag" style="color:#d95c30">Association</span><b>Soutenir Surfrider Foundation</b><small>Faire un don · donate.surfrider.eu</small></div></a>`;
    $('actus-in').innerHTML = h;
    renderSkyFx(sky);
    $('actus-in').querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => openSpot(byId.get(b.dataset.open))));
  }

  // ------------------------------------------------------------------ profil
  let pTab = 'photos';
  async function renderProfile() {
    const p = state.profile; const pts = p.points || 0; const ri = rankIdx(pts); const rk = RANKS[ri]; const nextRk = RANKS[ri + 1];
    const pct = nextRk ? Math.round(((pts - rk.min) / (nextRk.min - rk.min)) * 100) : 100;
    const av = state.user.photoURL ? `<img src="${esc(state.user.photoURL)}" alt="">` : esc(initials(p.name));
    const quizzes = state.sessions.filter((s) => s.type === 'questionnaire' || s.minutes == null);
    let h = `<div class="page-h"><h1>${esc(p.name)}</h1><button class="ibtn" id="to-settings" aria-label="Réglages"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0b2a42" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></div>`;
    h += `<div class="prow"><div class="avatar t${ri}">${av}</div><div class="pstats"><div><b>${pts}</b><span>points</span></div><div><b>${state.userPhotos.length}</b><span>photos</span></div><div><b>${p.reportsCount || 0}</b><span>questionnaires</span></div></div></div>`;
    h += `<div class="rank-banner t${ri}"><div class="rb-top"><span class="rb-name">${esc(rk.label)}</span><span class="rb-pts">${nextRk ? `${nextRk.min - pts} pts avant ${esc(nextRk.label)}` : 'Rang maximum'}</span></div><div class="bar"><i style="width:${pct}%"></i></div><small>Rang de contributeur · +${QUIZ_POINTS} pts par questionnaire, +${PHOTO_POINTS} pts par photo, des bonus avec les objectifs</small></div>`;
    h += `<div class="pbtns"><button class="btn btn-pale" id="p-edit">Modifier le profil</button></div>`;
    const doneGoals = p.goalsDone || [];
    h += `<div class="ptabs"><button data-pt="photos" class="${pTab === 'photos' ? 'on' : ''}">Mes photos</button><button data-pt="quiz" class="${pTab === 'quiz' ? 'on' : ''}">Questionnaires</button><button data-pt="objectifs" class="${pTab === 'objectifs' ? 'on' : ''}">Objectifs <small>${doneGoals.length}/${GOALS.length}</small></button></div>`;
    if (pTab === 'objectifs') {
      h += `<div class="goals">${GOALS.map((g) => {
        const v = Math.min(goalStat(p, g.stat), g.target), ok = doneGoals.includes(g.id);
        return `<div class="goal${ok ? ' ok' : ''}"><div class="goal-h"><b>${esc(g.label)}</b><em>${ok ? 'Atteint' : `+${g.pts} pts`}</em></div><small>${esc(g.desc)}</small><div class="bar"><i style="width:${Math.round((v / g.target) * 100)}%"></i></div><span class="goal-n">${v} / ${g.target}</span></div>`;
      }).join('')}</div>`;
    } else if (pTab === 'photos') {
      h += state.userPhotos.length ? `<div class="grid3">${state.userPhotos.map((x) => `<button class="gt" data-ph="${esc(x.id)}"><img src="${x.dataUrl}" alt=""><span><b>${esc(x.spotName || '')}</b>${dmy(x.createdAt)}</span></button>`).join('')}</div>` : '<div class="empty" style="margin-top:12px">Pas encore de photo. Publie-en depuis la fiche d\'un spot.</div>';
    } else {
      h += quizzes.length ? `<div class="qlist">${quizzes.map((s) => `<button class="qrow" data-spot="${esc(s.spotId)}">${ico('quiz', '#0273be', 20)}<span><b>${esc(s.spotName)}</b><small>${new Date(s.start).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</small></span><em>+${s.points || QUIZ_POINTS}</em></button>`).join('')}</div>` : '<div class="empty" style="margin-top:12px">Pas encore de questionnaire. Ouvre un spot et réponds en 30 secondes.</div>';
    }
    $('profil-in').innerHTML = h;
    $('to-settings').onclick = () => switchTab('reglages');
    $('p-edit').onclick = editProfile;
    $('profil-in').querySelectorAll('[data-pt]').forEach((b) => (b.onclick = () => { pTab = b.dataset.pt; renderProfile(); }));
    $('profil-in').querySelectorAll('[data-spot]').forEach((b) => (b.onclick = () => openSpot(byId.get(b.dataset.spot))));
    $('profil-in').querySelectorAll('[data-ph]').forEach((b) => (b.onclick = () => viewPhoto(state.userPhotos.find((x) => x.id === b.dataset.ph))));
  }
  function editProfile() {
    const p = state.profile; const i = surfIdx();
    modal(`<div class="grab"></div><div class="qtitle" style="margin-top:4px">Modifier le profil</div>
      <label class="field" style="margin-top:14px"><span>Prénom ou pseudo</span><input id="e-name" maxlength="30" value="${esc(p.name)}"></label>
      <label class="field"><span>Ton niveau en surf (privé)</span><select id="e-lvl">${LEVELS.map((l, k) => `<option value="${k}" ${k === i ? 'selected' : ''}>${l.label}</option>`).join('')}</select></label>
      <p class="muted" style="font-size:12.5px;margin-bottom:14px">Jamais affiché : il sert seulement à te proposer des plages adaptées.</p>
      <button class="btn btn-orange btn-block" id="e-save">Enregistrer</button><button class="skip" id="e-cancel">Annuler</button>`, (root, close) => {
      $('e-cancel').onclick = close;
      $('e-save').onclick = async () => {
        const name = $('e-name').value.trim() || p.name; const k = +$('e-lvl').value;
        const patch = { name };
        if (k !== i) patch.surfLevel = LEVELS[k].key;
        Object.assign(state.profile, patch); await DB.saveProfile(patch);
        close(); toast('Profil enregistré'); renderProfile();
        if (k !== i) computeRecos();
      };
    });
  }

  // ------------------------------------------------------------------ RGPD : politique de confidentialité et consentement
  const CONTACT = 'raphael.ribeaucoup@gmail.com';
  function rgpdHtml() {
    return `<div class="qtitle" style="margin-top:4px">Politique de confidentialité</div>
      <div class="box-in rgpd-doc">
      <p><b>Responsable du traitement :</b> l'équipe Swellr (projet Nuit de l'Info 2026 pour Surfrider Foundation). Contact : <a href="mailto:${CONTACT}">${CONTACT}</a>.</p>
      <p><b>Données collectées et pourquoi :</b></p>
      <ul>
        <li><b>Compte</b> (prénom ou nom Google, identifiant) : te connecter et afficher tes contributions. Base légale : exécution du service.</li>
        <li><b>Position</b> : une seule position, lue à l'ouverture, pour trouver les spots proches. Jamais de suivi. Base légale : ton consentement, que tu peux retirer dans Réglages.</li>
        <li><b>Niveau en surf</b> : uniquement pour te proposer des plages adaptées. Privé, jamais affiché.</li>
        <li><b>Contributions</b> : photos, messages et profil public (prénom, rang, compteurs) sont <b>visibles par tous</b>. Les questionnaires envoyés à Surfrider sont <b>anonymes</b> : ni nom ni identifiant.</li>
      </ul>
      <p><b>Destinataires et hébergement :</b> Google Firebase (base de données à Paris, connexion Google) ; Surfrider Foundation pour les questionnaires anonymes. Aucune revente, aucune publicité, aucun traceur publicitaire. Le navigateur garde seulement tes préférences (stockage local).</p>
      <p><b>Durée de conservation :</b> tant que ton compte existe. La suppression du compte efface immédiatement ton profil, tes points, ton historique, tes photos et tes messages, partout dans l'appli.</p>
      <p><b>Tes droits :</b> accès, rectification, effacement, portabilité, opposition et retrait du consentement. Exporte ou supprime tes données depuis Réglages, ou écris-nous. Tu peux aussi saisir la CNIL (cnil.fr).</p>
      </div>`;
  }
  // consentement obligatoire avant d'utiliser l'appli (une fois par compte)
  function rgpdGate() {
    return new Promise((ok) => {
      $('modal-root').innerHTML = `<div class="veil"><div class="modal" role="dialog" aria-modal="true">${rgpdHtml()}
        <label class="rgpd-check"><input type="checkbox" id="g-ok"> J'ai lu et j'accepte la politique de confidentialité</label>
        <button class="btn btn-orange btn-block" id="g-go" disabled>Continuer</button></div></div>`;
      $('g-ok').onchange = () => { $('g-go').disabled = !$('g-ok').checked; };
      $('g-go').onclick = () => { $('modal-root').innerHTML = ''; ok(); };
    });
  }
  async function ensureConsent() {
    if (state.profile.rgpdAt) return;
    if (!$('rgpd-ok').checked) await rgpdGate();
    state.profile.rgpdAt = Date.now();
    await DB.saveProfile({ rgpdAt: state.profile.rgpdAt });
  }

  // ------------------------------------------------------------------ réglages (simples)
  function renderSettings() {
    const p = state.profile;
    const row = (id, icon, label, sub, extra = '', color = '#0b2a42') => `<button class="srow" id="${id}">${ico(icon, color, 22)}<span style="color:${color}">${label}${sub ? `<small>${sub}</small>` : ''}</span>${extra || ico('chev', '#9aaebd', 18)}</button>`;
    let h = `<div class="page-h"><h1 style="display:flex;align-items:center;gap:10px"><button class="ibtn" id="s-back" aria-label="Retour"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0b2a42" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>Réglages</h1></div>`;
    h += `<div class="sgroup">${row('s-edit', 'edit', 'Modifier le profil')}${row('s-geo', 'loc', 'Localisation', 'Une position à la fois, jamais de suivi', `<i class="switch ${p.geo ? 'on' : ''}"></i>`)}</div>`;
    h += `<div class="sgroup don" style="margin-top:14px">${row('s-don', 'heart', 'Faire un don à Surfrider', 'donate.surfrider.eu', '', '#d95c30')}</div>`;
    h += `<div class="sgroup" style="margin-top:14px">${row('s-rgpd', 'shield', 'Infos RGPD')}${row('s-export', 'dl', 'Exporter mes données')}</div>`;
    h += `<div class="sgroup" style="margin-top:14px">${row('s-out', 'out', 'Se déconnecter')}${row('s-del', 'trash', 'Supprimer mon profil', '', '', '#d94b2b')}</div>`;
    h += `<p class="src">Swellr · ${DB.mode === 'firebase' ? 'compte Google' : 'mode local : tes données restent dans ce navigateur'} · <a href="../index.html#mentions" target="_blank" rel="noopener">Mentions légales</a></p>`;
    $('reglages-in').innerHTML = h;
    $('s-back').onclick = () => switchTab('profil');
    $('s-edit').onclick = editProfile;
    $('s-geo').onclick = async () => { p.geo = !p.geo; await DB.saveProfile({ geo: p.geo }); renderSettings(); if (p.geo) { const ok = await locate(false); if (ok) { loadWeatherChip(); computeRecos(); } } toast(p.geo ? 'Localisation activée' : 'Localisation coupée : choisis ta plage à la main'); };
    $('s-don').onclick = () => window.open('https://donate.surfrider.eu/', '_blank', 'noopener');
    $('s-rgpd').onclick = () => modal(`<div class="grab"></div>${rgpdHtml()}<button class="btn btn-blue btn-block" id="r-ok">J'ai compris</button>`, (root, close) => { $('r-ok').onclick = close; });
    $('s-export').onclick = async () => {
      const data = await DB.exportAll();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'swellr-mes-donnees.json'; a.click();
      toast('Fichier swellr-mes-donnees.json téléchargé');
    };
    $('s-out').onclick = async () => { await DB.signOut(); location.hash = ''; location.reload(); };
    $('s-del').onclick = () => modal(`<div class="grab"></div><div class="qtitle" style="margin-top:4px">Supprimer ton profil ?</div><p class="muted" style="margin:8px 0 18px;line-height:1.5">Ton compte, ton profil public, tes points, tes objectifs, ton historique, <b>toutes tes photos et tous tes messages</b> publiés sur les spots seront effacés. Les questionnaires déjà envoyés restent chez Surfrider, mais ils sont anonymes et ne sont rattachés à personne. <b>C'est définitif.</b></p><button class="btn btn-block" style="background:#d94b2b;color:#fff" id="d-ok">Supprimer définitivement</button><button class="skip" id="d-cancel">Annuler</button>`, (root, close) => {
      $('d-cancel').onclick = close;
      $('d-ok').onclick = async () => { $('d-ok').disabled = true; try { await DB.deleteAccount(); location.reload(); } catch (e) { toast('Suppression impossible : ' + e.message); $('d-ok').disabled = false; } };
    });
  }

  // ------------------------------------------------------------------ connexion et démarrage
  function showLogin() {
    $('login').classList.remove('hidden'); $('app').classList.add('hidden');
    // RGPD : impossible de se connecter sans accepter la politique de confidentialité
    const sync = () => { const ok = $('rgpd-ok').checked; $('btn-google').disabled = !ok; $('btn-local').disabled = !ok; };
    $('rgpd-ok').onchange = sync; sync();
    $('rgpd-read').onclick = () => modal(`<div class="grab"></div>${rgpdHtml()}<button class="btn btn-blue btn-block" id="r-ok">Fermer</button>`, (root, close) => { $('r-ok').onclick = close; });
    if (DB.mode === 'firebase') { $('login-google').classList.remove('hidden'); $('btn-google').onclick = async () => { try { await DB.signIn(); } catch (e) { toast('Connexion Google impossible : ' + e.message, 5000); } }; }
    else {
      $('login-local').classList.remove('hidden');
      if (DB.reason === 'fichier') $('local-note').textContent = 'Firebase est configuré, mais la connexion Google ne marche pas sur un fichier ouvert en double-clic : mets Swellr en ligne (ou lance un petit serveur local). En attendant, mode local.';
      $('login-local').onsubmit = async (e) => { e.preventDefault(); await DB.signIn({ name: $('login-name').value }); };
    }
  }
  function showOnboard() {
    $('login').classList.add('hidden'); $('onboard').classList.remove('hidden');
    let pick = 0;
    const draw = () => { $('lvl-pick').innerHTML = LEVELS.map((l, i) => `<button class="lvl-opt${i === pick ? ' on' : ''}" data-i="${i}"><i style="background:${l.color}"></i><span><b>${l.label}</b><small>${l.desc}</small></span></button>`).join(''); $('lvl-pick').querySelectorAll('button').forEach((b) => (b.onclick = () => { pick = +b.dataset.i; draw(); })); };
    draw();
    $('btn-onboard').onclick = async () => {
      state.profile = Object.assign(state.profile || {}, { surfLevel: LEVELS[pick].key, points: (state.profile && state.profile.points) || 0, isNew: false, geo: true, notif: false, reportsCount: (state.profile && state.profile.reportsCount) || 0 });
      await DB.saveProfile({ name: state.profile.name || state.user.name, surfLevel: state.profile.surfLevel, points: state.profile.points, isNew: false, geo: true, notif: false, reportsCount: state.profile.reportsCount });
      $('onboard').classList.add('hidden');
      enterApp();
    };
  }
  let mapStarted = false;
  async function enterApp() {
    $('login').classList.add('hidden'); $('onboard').classList.add('hidden'); $('app').classList.remove('hidden');
    [state.sessions, state.userPhotos] = await Promise.all([DB.listSessions(), DB.listUserPhotos()]);
    syncPublic();
    if (!mapStarted) { initMap(); mapStarted = true; }
    await startMap();
    // lien direct vers un spot : app.html#Hossegor
    const h = decodeURIComponent(location.hash.slice(1));
    if (h) { const sp = spots.find((s) => norm(s.name) === norm(h)) || spots.find((s) => norm(s.name).includes(norm(h))); if (sp) openSpot(sp); }
  }

  // arrivée depuis le bouton « Télécharger » du site : marche à suivre pour installer l'appli
  if (/[?&]installer=1/.test(location.search)) {
    toast(/iphone|ipad|ipod/i.test(navigator.userAgent || '') ? "Pour installer Swellr : Partager › « Sur l'écran d'accueil »." : "Pour installer Swellr : icône d'installation dans la barre d'adresse, ou menu › « Installer Swellr ».", 8000);
  }
  (async function boot() {
    await window.SwellrDB.start();
    let handled = null;
    DB.onAuth(async (u) => {
      const key = u ? u.uid : 'none'; if (handled === key) { return; } handled = key;
      state.user = u;
      if (!u) { showLogin(); return; }
      state.profile = (await DB.getProfile()) || { name: u.name, isNew: true };
      if (!state.profile.name) state.profile.name = u.name;
      await ensureConsent();
      if (state.profile.isNew || (state.profile.points == null && !state.profile.surfLevel)) showOnboard();
      else enterApp();
    });
  })();

  window.Swellr = { state, spots, openSpot, switchTab, viewUser, viewPhoto, syncPublic, QUESTIONS, LEVELS, RANKS, GOALS }; // pour déboguer dans la console
})();
