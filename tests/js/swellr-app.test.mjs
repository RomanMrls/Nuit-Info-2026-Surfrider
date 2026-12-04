// @vitest-environment jsdom
// Parcours complet de l'appli Swellr (swellr/app.js) dans un DOM simulé : vraie page app.html, vrais moteurs
// Météo Surf, vraie couche de données en mode local ; seuls le réseau, la carte Leaflet et le canvas sont simulés.
import { describe, test, expect, vi, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import SurfCore from '../../meteo-surf/surf-core.js';
import SurfRules from '../../meteo-surf/surf-rules.js';
import { fakeNetwork, fakeLeaflet, stubCanvas, FakeImage } from './helpers/fakes.mjs';

const ROOT = path.resolve(__dirname, '../..');
const APP_BODY = fs.readFileSync(path.join(ROOT, 'swellr/app.html'), 'utf-8')
  .replace(/^[\s\S]*<body[^>]*>|<\/body>[\s\S]*$/g, '')
  .replace(/<script[\s\S]*?<\/script>/g, '');

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(check, what, timeout = 8000) {
  const t0 = Date.now();
  for (;;) {
    let ok = false;
    try { ok = check(); } catch (e) { ok = false; }
    if (ok) return;
    if (Date.now() - t0 > timeout) throw new Error(`Délai dépassé : ${what}`);
    await sleep(20);
  }
}
const click = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
const visible = (id) => !$(id).classList.contains('hidden');

const toasts = []; // tous les messages affichés depuis le dernier démarrage
let leaflet;
let network;

/** Démarre l'appli comme le ferait app.html (scripts dans le même ordre). */
async function bootApp(hash = '') {
  document.body.innerHTML = APP_BODY;
  toasts.length = 0;
  new MutationObserver(() => toasts.push($('toast').textContent)).observe($('toast'), { childList: true, characterData: true, subtree: true });
  history.replaceState(null, '', `/swellr/app.html${hash}`);
  leaflet = fakeLeaflet();
  window.L = leaflet.L;
  window.SurfCore = SurfCore;
  window.SurfRules = SurfRules;
  vi.resetModules();
  await import('../../meteo-surf/spots.js');
  await import('../../meteo-surf/spots-infos.js');
  await import('../../swellr/swellr-db.js');
  await import('../../swellr/app.js');
  return window.Swellr;
}

beforeAll(() => {
  network = fakeNetwork();
  vi.stubGlobal('fetch', network);
  vi.stubGlobal('Image', FakeImage);
  stubCanvas();
  URL.createObjectURL = vi.fn(() => 'blob:swellr');
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  vi.spyOn(window, 'open').mockImplementation(() => null);
  vi.spyOn(console, 'error').mockImplementation(() => {}); // « navigation non implémentée » de jsdom (reload)
  localStorage.clear();
});
afterAll(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Swellr — parcours utilisateur en mode local', () => {
  let app;

  test('connexion locale puis choix du niveau', async () => {
    app = await bootApp();
    await waitFor(() => visible('login-local'), 'écran de connexion');
    expect(visible('login-google')).toBe(false);
    // RGPD : impossible de continuer sans accepter la politique de confidentialité
    expect($('btn-local').disabled).toBe(true);
    click($('rgpd-read'));
    expect($('modal-root').textContent).toMatch(/Politique de confidentialité/);
    expect($('modal-root').textContent).toMatch(/CNIL/);
    click($('r-ok'));
    $('rgpd-ok').checked = true;
    $('rgpd-ok').dispatchEvent(new Event('change'));
    expect($('btn-local').disabled).toBe(false);
    $('login-name').value = 'Maïa';
    $('login-local').dispatchEvent(new Event('submit', { cancelable: true }));
    await waitFor(() => visible('onboard'), 'choix du niveau');
    expect(app.state.profile.rgpdAt).toBeGreaterThan(0);
    const opts = $('lvl-pick').querySelectorAll('button');
    expect(opts).toHaveLength(4);
    click(opts[1]);
    expect($('lvl-pick').querySelectorAll('button')[1].classList.contains('on')).toBe(true);
    click($('btn-onboard'));
    await waitFor(() => visible('app'), 'ouverture de l’appli');
    // le niveau en surf est privé et ne donne aucun point : seules les contributions en rapportent
    expect(app.state.profile.surfLevel).toBe('intermediaire');
    expect(app.state.profile.points).toBe(0);
  });

  test('la carte propose des spots conseillés avec leurs conditions', async () => {
    await waitFor(() => app.state.recos.length > 0, 'calcul des recommandations', 15000);
    expect(app.state.pos).toEqual({ lat: 43.66, lon: -1.44 });
    expect($('sugg-title').textContent).toBe('Conseillés pour toi'); // le niveau du surfeur n'est jamais affiché
    // le panneau se ferme et se rouvre
    click($('sugg-close'));
    expect(visible('sugg')).toBe(false);
    expect(visible('sugg-open')).toBe(true);
    click($('sugg-open'));
    expect(visible('sugg')).toBe(true);
    await waitFor(() => $('sugg-row').querySelectorAll('.sg').length > 0, 'suggestions');
    await waitFor(() => $('w-temp').textContent === '16°', 'météo du lieu');
    // la carte bouge et zoome : les autres spots apparaissent en petit
    leaflet.map.setZoom(11);
    leaflet.map.handlers.zoomend();
    leaflet.map.handlers.moveend();
    leaflet.map.handlers.click();
    expect(JSON.parse(localStorage.getItem('swellr-app:view')).z).toBe(11);
  }, 20000);

  test('recherche d’un spot par son nom puis d’un lieu', async () => {
    const q = $('q');
    q.dispatchEvent(new Event('focus'));
    expect($('q-res').textContent).toMatch(/Conseillés pour toi/);
    q.value = 'hossegor';
    q.dispatchEvent(new Event('input'));
    expect($('q-res').querySelectorAll('[data-id]').length).toBeGreaterThan(0);
    q.value = 'zzzz';
    q.dispatchEvent(new Event('input'));
    expect($('q-res').textContent).toMatch(/Aucun spot/);
    q.value = 'Lacanau ville';
    q.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await waitFor(() => /Lacanau/.test($('toast').textContent), 'lieu trouvé');
    q.value = 'xyz';
    q.dispatchEvent(new Event('input'));
    click($('sr-geo'));
    q.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(visible('q-res')).toBe(false);
    click(document.body);
  });

  test('fiche d’un spot : conditions, jours, discussion et photo', async () => {
    const spot = app.spots.find((s) => /hossegor|gravi/i.test(s.name)) || app.spots[0];
    await app.openSpot(spot);
    expect($('sheet').classList.contains('closed')).toBe(false);
    expect($('sh-name').textContent).toBe(spot.name);
    await waitFor(() => spot.parkings && spot.external && spot.observations && spot.community, 'chargement de la fiche');
    const body = $('sheet-body');
    expect(body.textContent).toMatch(/Parking de la Gravière/);
    expect(body.textContent).not.toMatch(/7 jours/);
    expect(body.textContent).not.toMatch(/de terre/);
    for (const m of ['meteo', 'vagues', 'vent', 'eau', 'maree', 'note']) {
      click($('sheet-body').querySelector(`[data-metric="${m}"]`));
      expect($('sheet-body').querySelector('.dday')).not.toBeNull();
      expect($('sheet-body').querySelector(`[data-metric="${m}"]`).getAttribute('aria-expanded')).toBe('true');
    }
    click($('sheet-body').querySelector('[data-metric="note"]')); // second clic : referme
    expect($('sheet-body').querySelector('.dday')).toBeNull();

    // discussion publique
    const form = body.querySelector('[data-chat]');
    form.querySelector('input').value = 'Super session ce matin !';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await waitFor(() => $('sheet-body').textContent.includes('Super session ce matin !'), 'message publié');
    expect($('sheet-body').querySelector('.msg .rk').textContent).toBe('Goutte');
    expect(app.state.profile.messagesCount).toBe(1);
    expect(app.state.profile.spotsViewed).toContain(spot.id);
    $('sheet-body').querySelector('[data-chat]').dispatchEvent(new Event('submit', { cancelable: true })); // vide : ignoré

    // profil public de l'auteur d'un message
    click($('sheet-body').querySelector('.msg .uname'));
    await waitFor(() => $('u-close'), 'profil public');
    expect($('modal-root').textContent).toMatch(/Maïa/);
    expect($('modal-root').querySelector('.rank-banner')).not.toBeNull();
    click($('u-close'));

    // photo (redimensionnée puis publiée, +10 points)
    const pointsBefore = app.state.profile.points;
    const input = $('sheet-body').querySelector('[data-photo]');
    Object.defineProperty(input, 'files', { value: [new File(['img'], 'vague.jpg', { type: 'image/jpeg' })] });
    input.dispatchEvent(new Event('change'));
    await waitFor(() => $('lb'), 'aperçu de la photo');
    expect(app.state.profile.points).toBe(pointsBefore + 20); // +10 la photo, +10 l'objectif « Premier cliché »
    expect(app.state.profile.goalsDone).toContain('photo-1');
    click($('lb-share'));
    await waitFor(() => /Instagram/.test($('toast').textContent), 'partage');
    click($('lb'));
    expect($('modal-root').innerHTML).toBe('');
    const thumb = $('sheet-body').querySelector('[data-photo-id]');
    if (thumb) { click(thumb); click($('lb-close')); }

    // image illisible
    const bad = $('sheet-body').querySelector('[data-photo]');
    Object.defineProperty(bad, 'files', { value: [new File(['x'], 'casse.jpg')] });
    URL.createObjectURL.mockReturnValueOnce('blob:casse');
    bad.dispatchEvent(new Event('change'));
    await waitFor(() => /Photo non publiée/.test($('toast').textContent), 'erreur photo');
    $('photo-in').dispatchEvent(new Event('change'));

    // rouvrir la même fiche ne compte pas une deuxième visite (objectif « Explorateur »)
    const vus = app.state.profile.spotsViewed.length;
    await app.openSpot(spot);
    await waitFor(() => app.state.profile.spotsViewed.length === vus, 'visite déjà comptée');
    expect(app.state.profile.spotsViewed.filter((id) => id === spot.id)).toHaveLength(1);
    // fiche ouverte avant le chargement du profil : rien n'est compté
    const profil = app.state.profile;
    app.state.profile = null;
    await app.openSpot(spot);
    expect($('sh-name').textContent).toBe(spot.name);
    app.state.profile = profil;
  }, 20000);

  test('questionnaire pour Surfrider : réponses anonymes et points', async () => {
    const spot = app.state.current;
    const before = app.state.profile.points;
    click($('sheet-body').querySelector('[data-act="quiz"]'));
    await waitFor(() => $('q-send'), 'questionnaire');
    click($('q-send')); // aucune réponse
    expect($('toast').textContent).toMatch(/au moins une question/);
    document.querySelectorAll('#modal-root [data-q]').forEach((g) => {
      const btns = g.querySelectorAll('button');
      click(btns[btns.length - 1]);
      click(btns[1]);
      click(btns[0]);
    });
    click($('q-send'));
    await waitFor(() => /Merci/.test($('toast').textContent), 'envoi du questionnaire');
    expect(app.state.profile.points).toBe(before + 30); // +20 le questionnaire, +10 l'objectif « Premier avis »
    expect(app.state.profile.spotsReviewed).toEqual([spot.id]);
    const reports = JSON.parse(localStorage.getItem('swellr:reports'));
    expect(reports).toHaveLength(1);
    expect(reports[0]).not.toHaveProperty('uid');
    expect(reports[0].spotId).toBe(spot.id);
    // « Plus tard »
    click($('sheet-body').querySelector('[data-act="quiz"]'));
    await waitFor(() => $('q-skip'), 'questionnaire');
    click($('q-skip'));
    click($('sheet-close'));
    expect($('sheet').classList.contains('closed')).toBe(true);
  }, 20000);

  test('prévisions animées sur 48 h et couches en direct', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    click($('btn-play'));
    await waitFor(() => /maintenant|dans/.test($('fc-label').textContent), 'prévisions');
    vi.advanceTimersByTime(1500); // animation
    click($('fc-play')); // pause
    click($('fc-play')); // lecture
    $('fc-time').value = '5';
    $('fc-time').dispatchEvent(new Event('input'));
    expect($('fc-label').textContent).toMatch(/dans 5 h/);
    for (const k of ['wind', 'waves', 'clouds']) {
      click($('fc-chips').querySelector(`[data-k="${k}"]`));
      await sleep(30);
    }
    leaflet.map.handlers.moveend();
    click($('fc-close'));
    vi.useRealTimers();

    click($('btn-layer'));
    expect(visible('layers')).toBe(true);
    click($('layers').querySelector('[data-base="sat"]'));
    click($('layers').querySelector('[data-base="plan"]'));
    click($('layers').querySelector('[data-live="clouds"]'));
    click($('layers').querySelector('[data-live="clouds"]'));
    click($('layers').querySelector('[data-live="rain"]'));
    await sleep(30);
    click($('layers').querySelector('[data-live="rain"]'));
    click(document.body);
    expect(visible('layers')).toBe(false);
    click($('wchip'));
    click($('btn-play'));
  }, 20000);

  test('onglets Actus et Profil', async () => {
    click(document.querySelector('.tab[data-tab="actus"]'));
    expect($('actus-in').textContent).toMatch(/Conseillé pour toi aujourd'hui/);
    expect($('actus-in').querySelector('.wpill').textContent).toMatch(/16°/);
    expect($('actus-in').querySelector('.page-h .bdg')).toBeNull();
    expect($('actus-fx').className).toBe('fx fx-clair');
    expect($('actus-in').textContent).toMatch(/Soutenir Surfrider/);
    const open = $('actus-in').querySelector('[data-open]');
    click(open);
    await waitFor(() => app.state.tab === 'carte', 'retour sur la carte');

    click(document.querySelector('.tab[data-tab="profil"]'));
    expect($('profil-in').textContent).toMatch(/Maïa/);
    expect($('profil-in').querySelector('.rank-banner').textContent).toMatch(/Goutte/);
    expect($('profil-in').textContent).not.toMatch(/Intermédiaire|Débutant/);
    expect($('profil-in').querySelectorAll('[data-ph]').length).toBe(1);
    click($('profil-in').querySelector('[data-ph]'));
    click($('lb-close'));
    click($('profil-in').querySelector('[data-pt="quiz"]'));
    expect($('profil-in').querySelectorAll('[data-spot]').length).toBe(1);
    click($('profil-in').querySelector('[data-spot]'));
    click(document.querySelector('.tab[data-tab="profil"]'));

    // objectifs : 2 atteints (premier avis, premier cliché), les autres avec leur progression
    click($('profil-in').querySelector('[data-pt="objectifs"]'));
    expect($('profil-in').querySelectorAll('.goal')).toHaveLength(app.GOALS.length);
    expect($('profil-in').querySelectorAll('.goal.ok')).toHaveLength(2);
    expect($('profil-in').textContent).toMatch(/1 \/ 10/); // avis sur 10 spots différents
    click($('profil-in').querySelector('[data-pt="photos"]'));

    click($('p-edit'));
    $('e-name').value = 'Maïa B.';
    $('e-lvl').value = '2';
    click($('e-save'));
    await waitFor(() => app.state.profile.name === 'Maïa B.', 'profil modifié');
    expect(app.state.profile.surfLevel).toBe('confirme');
    expect(app.state.profile.points).toBe(50); // inchangés : photo 10 + questionnaire 20 + 2 objectifs 20
    click($('p-edit'));
    click($('e-cancel'));
  }, 20000);

  test('réglages : localisation, RGPD, export, déconnexion et suppression', async () => {
    click($('to-settings'));
    expect($('reglages-in').textContent).toMatch(/mode local/);
    // localisation refusée puis accordée
    const geo = { getCurrentPosition: vi.fn((ok) => ok({ coords: { latitude: 44.66, longitude: -1.17 } })) };
    Object.defineProperty(navigator, 'geolocation', { value: geo, configurable: true });
    click($('s-geo')); // coupe
    await waitFor(() => /coupée/.test($('toast').textContent), 'localisation coupée');
    click($('btn-locate'));
    expect($('toast').textContent).toMatch(/désactivée/);
    click($('s-geo')); // active
    await waitFor(() => /activée/.test($('toast').textContent), 'localisation activée');
    expect(app.state.pos).toEqual({ lat: 44.66, lon: -1.17 });
    click($('btn-locate'));
    geo.getCurrentPosition.mockImplementationOnce((ok, ko) => ko(new Error('refus')));
    click($('btn-locate'));

    click($('s-don'));
    expect(window.open).toHaveBeenCalledWith('https://donate.surfrider.eu/', '_blank', 'noopener');
    click($('s-rgpd'));
    click($('r-ok'));
    click($('s-export'));
    await waitFor(() => /téléchargé/.test($('toast').textContent), 'export');
    click($('s-edit'));
    click($('e-cancel'));
    click($('s-del'));
    click($('d-cancel'));
    click($('s-back'));
    expect(app.state.tab).toBe('profil');
    click($('to-settings'));
    click($('s-del'));
    const uid = app.state.user.uid;
    expect(JSON.stringify(localStorage)).toContain(uid);
    click($('d-ok'));
    await waitFor(() => localStorage.getItem('swellr:currentUser') === null, 'profil supprimé');
    // RGPD : plus aucune trace du compte (profil, profil public, photos et messages publiés sur les spots)
    expect(JSON.stringify(localStorage)).not.toContain(uid);
  }, 20000);
});

describe('Swellr — lien direct et services indisponibles', () => {
  test('un compte existant arrive directement sur le spot demandé dans l’adresse', async () => {
    localStorage.clear();
    localStorage.setItem('swellr:users', JSON.stringify({ u1: { uid: 'u1', name: 'Léo', points: 3200, geo: false } }));
    localStorage.setItem('swellr-app:suggClosed', 'true');
    localStorage.setItem('swellr:currentUser', JSON.stringify({ uid: 'u1', name: 'Léo' }));
    localStorage.setItem('swellr-app:pos', JSON.stringify({ lat: 43.48, lon: -1.56 }));
    localStorage.setItem('swellr-app:live', JSON.stringify({ base: 'sat', clouds: false, rain: true }));
    network = fakeNetwork({ weatherDown: true, rainDown: true, noPlace: true });
    vi.stubGlobal('fetch', network);
    const app = await bootApp('?installer=1#Biarritz');
    await sleep(0);
    expect(toasts.join(' | ')).toMatch(/installer Swellr/i);
    expect(visible('sugg')).toBe(false);
    // compte créé avant le consentement RGPD : il doit l'accepter une fois avant d'entrer
    await waitFor(() => $('g-go'), 'consentement RGPD demandé');
    expect($('g-go').disabled).toBe(true);
    $('g-ok').checked = true;
    $('g-ok').dispatchEvent(new Event('change'));
    click($('g-go'));
    await waitFor(() => visible('app'), 'appli ouverte sans écran de connexion');
    expect(app.state.profile.rgpdAt).toBeGreaterThan(0);
    expect(app.state.profile.points).toBe(3200);
    // profils publics des autres utilisateurs
    localStorage.setItem('swellr:pub:u2', JSON.stringify({ uid: 'u2', name: 'Ana', points: 1500, photosCount: 1, reportsCount: 12, messagesCount: 4, goalsDone: ['avis-1', 'avis-10'] }));
    localStorage.setItem('swellr:sp:osm_node_9:photos', JSON.stringify([
      { id: 'p9', uid: 'u2', userName: 'Ana', spotId: 'osm:node/9', spotName: 'La Nord', dataUrl: 'data:image/jpeg;base64,AAAA', createdAt: Date.now() },
      { id: 'p8', uid: 'u2', userName: 'Ana', spotId: 'osm:node/9', dataUrl: 'data:image/jpeg;base64,BBBB', createdAt: Date.now() - 1000 },
    ]));
    await app.viewUser('u2', 'Ana');
    expect($('modal-root').textContent).toMatch(/Ana/);
    expect($('modal-root').textContent).toMatch(/Tempête/);
    expect($('modal-root').textContent).toMatch(/Sentinelle de la côte/);
    expect($('modal-root').querySelectorAll('.gt')).toHaveLength(2);
    expect($('modal-root').querySelector('.gt b').textContent).toBe('La Nord'); // la plus récente d'abord
    click($('u-close'));
    await app.viewUser('inconnu', 'Zoé');
    expect($('modal-root').textContent).toMatch(/pas encore de profil public/);
    click($('u-close'));
    await app.viewUser('anonyme');
    expect($('modal-root').textContent).toMatch(/Surfeur/);
    click($('u-close'));
    // base inaccessible (règles non publiées, réseau coupé) : la fiche s'affiche quand même
    vi.spyOn(window.DB, 'getPublicProfile').mockRejectedValueOnce(new Error('permission-denied'));
    await app.viewUser('u2', 'Ana');
    expect($('modal-root').textContent).toMatch(/pas encore de profil public/);
    click($('u-close'));
    await app.viewUser('');
    // photo d'un autre surfeur : lien vers son profil ; nom du spot pris dans la fiche si la photo ne l'a pas
    await app.viewPhoto(null);
    app.viewPhoto({ uid: 'u2', userName: 'Ana', dataUrl: 'data:image/jpeg;base64,BBBB', createdAt: Date.now() }, { name: 'Les Cavaliers' });
    expect($('lb').textContent).toMatch(/Ana · Les Cavaliers/);
    click($('lb-user'));
    await waitFor(() => $('u-close'), 'profil depuis la photo');
    expect($('modal-root').textContent).toMatch(/Tempête/);
    click($('u-close'));
    app.viewPhoto({ uid: 'u1', userName: 'Léo', dataUrl: 'data:image/jpeg;base64,CCCC', createdAt: Date.now() });
    expect($('lb-share')).not.toBeNull(); // sa propre photo : partage plutôt que profil
    click($('lb-close'));
    // profil public publié même pour un compte sans prénom ni date d'inscription
    const saved = { name: app.state.profile.name, createdAt: app.state.profile.createdAt, rgpdAt: app.state.profile.rgpdAt };
    Object.assign(app.state.profile, { name: '', createdAt: 0, rgpdAt: 0 });
    await app.syncPublic();
    const pubU1 = JSON.parse(localStorage.getItem('swellr:pub:u1'));
    expect(pubU1.name).toBe('Léo');
    expect(pubU1.since).toBeGreaterThan(0);
    Object.assign(app.state.profile, saved);
    app.switchTab('profil');
    expect($('profil-in').querySelector('.rank-banner').className).toMatch(/t5/); // Légende de l'océan
    expect($('profil-in').textContent).toMatch(/Rang maximum/);
    app.switchTab('carte');
    await waitFor(() => app.state.current && /biarritz/i.test(app.state.current.name), 'spot ouvert depuis le lien');
    await waitFor(() => /indisponible/.test($('w-place').textContent), 'météo indisponible');
    await waitFor(() => app.state.current.condError, 'conditions en erreur');
    $('q').value = 'Atlantide';
    click($('q'));
    $('q').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await waitFor(() => /Aucun lieu trouvé/.test($('status').textContent), 'lieu introuvable');
    click($('btn-play'));
    await waitFor(() => /indisponibles/.test($('fc-status').textContent), 'prévisions indisponibles');
    click($('s-out') || document.body);
    app.switchTab('reglages');
    click($('s-out'));
    await waitFor(() => localStorage.getItem('swellr:currentUser') === null, 'déconnexion');
  }, 20000);
});

describe('Swellr — ambiance météo de la page Actus', () => {
  test.each([
    [61, 'fx-pluie', 36],
    [95, 'fx-orage', 36],
    [3, 'fx-couvert', 0],
  ])('code météo %i : %s', async (code, cls, drops) => {
    localStorage.clear();
    localStorage.setItem('swellr:users', JSON.stringify({ u1: { uid: 'u1', name: 'Léo', points: 80, surfLevel: 'debutant', geo: false, rgpdAt: 1 } }));
    localStorage.setItem('swellr:currentUser', JSON.stringify({ uid: 'u1', name: 'Léo' }));
    vi.stubGlobal('fetch', fakeNetwork({ forecast: { code } }));
    const app = await bootApp();
    await waitFor(() => visible('app'), 'appli ouverte');
    await waitFor(() => $('w-temp').textContent === '16°', 'météo du lieu');
    app.switchTab('actus');
    expect($('actus-fx').classList.contains(cls)).toBe(true);
    expect($('actus-fx').querySelectorAll('i')).toHaveLength(drops);
    app.switchTab('profil');
    expect($('profil-in').querySelector('.rank-banner').className).toMatch(/t1/); // 80 points : Vaguelette
  }, 20000);
});
