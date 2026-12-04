// @vitest-environment jsdom
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '../..');
const NEWS = JSON.parse(fs.readFileSync(path.join(ROOT, 'actualites.json'), 'utf-8'));
const flush = () => new Promise((r) => setTimeout(r, 0));

/** Charge le <body> d'une page du site puis exécute les scripts demandés (dans l'ordre). */
async function openPage(html, scripts) {
  document.body.innerHTML = html;
  vi.resetModules();
  for (const s of scripts) await import(`../../js/${s}`);
  await flush();
  await flush();
}
const bodyOf = (file) => fs.readFileSync(path.join(ROOT, file), 'utf-8').replace(/^[\s\S]*<body[^>]*>|<\/body>[\s\S]*$/g, '');

beforeEach(() => {
  localStorage.clear();
  delete window.Actus;
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('actus.js', () => {
  test('charge, filtre et trie actualites.json', async () => {
    const data = [
      ...NEWS,
      { cat: 'Océan', title: 'Lien externe refusé', url: 'https://exemple.com/', date: '2026-12-01' },
      { cat: 'Océan', title: 'Date invalide', url: 'https://www.surfrider.fr/x/', date: 'hier' },
    ];
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => data })));
    await openPage('', ['actus.js']);
    const list = await window.Actus.load();
    expect(list).toHaveLength(NEWS.length);
    expect(list.map((n) => n.date)).toEqual([...list.map((n) => n.date)].sort().reverse());
    const card = window.Actus.card(list[0], 'card');
    expect(card.querySelector('a').href).toBe(list[0].url);
    expect(card.querySelector('a').rel).toBe('noopener');
    expect(card.querySelector('time').textContent).toMatch(/20\d\d/);
  });

  test('utilise le secours si le fichier est absent, mal formé ou vide', async () => {
    await openPage('', ['actus.js']);
    const fallback = () => ['secours'];
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false })));
    expect(await window.Actus.load(fallback)).toEqual(['secours']);
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ pas: 'un tableau' }) })));
    expect(await window.Actus.load(fallback)).toEqual(['secours']);
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => [] })));
    expect(await window.Actus.load()).toEqual([]);
  });
});

describe('pages Actualités et accueil', () => {
  test('actualites.html affiche les articles et filtre par catégorie', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => NEWS })));
    await openPage(bodyOf('actualites.html').replace(/<script[\s\S]*?<\/script>/g, ''), ['actus.js', 'actualites.js']);
    const cards = document.querySelectorAll('#news .card');
    expect(cards.length).toBe(NEWS.length);
    expect(document.getElementById('count').textContent).toMatch(/article/);
    const chips = document.querySelectorAll('#fc .fchip');
    expect(chips[0].textContent).toBe('Tout');
    chips[1].click();
    const cat = chips[1].getAttribute('data-f');
    const shown = document.querySelectorAll('#news .card');
    expect([...shown].every((c) => c.getAttribute('data-cat') === cat)).toBe(true);
    expect(document.querySelector('#fc .fchip[aria-pressed="true"]').getAttribute('data-f')).toBe(cat);
  });

  test('actualites.html garde les articles déjà présents dans la page si le JSON est indisponible', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('hors ligne'); }));
    const html = '<div id="fc"></div><p id="count"></p><div id="news">'
      + '<article class="card" data-cat="Océan"><a href="https://www.surfrider.fr/a/">Article A</a><time datetime="2026-11-02"></time></article>'
      + '</div>';
    await openPage(html, ['actus.js', 'actualites.js']);
    expect(document.querySelectorAll('#news .card')).toHaveLength(1);
    expect(document.getElementById('count').textContent).toBe('1 article');
  });

  test('accueil.js affiche les trois dernières actualités', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => NEWS })));
    await openPage('<div id="latest">chargement…</div>', ['actus.js', 'accueil.js']);
    expect(document.querySelectorAll('#latest .tile').length).toBe(Math.min(3, NEWS.length));
    // sans bloc #latest, le script ne fait rien
    await openPage('', ['actus.js', 'accueil.js']);
    // sans actualité, le texte d'attente reste
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => [] })));
    await openPage('<div id="latest">chargement…</div>', ['actus.js', 'accueil.js']);
    expect(document.getElementById('latest').textContent).toBe('chargement…');
  });
});

describe('consent.js', () => {
  const BANNER = '<div id="consent" hidden><button data-v="granted">Oui</button><button data-v="denied">Non</button></div>';

  test('affiche le bandeau puis mémorise le choix', async () => {
    await openPage(BANNER, ['consent.js']);
    const b = document.getElementById('consent');
    expect(b.hidden).toBe(false);
    b.querySelector('[data-v="denied"]').click();
    expect(b.hidden).toBe(true);
    expect(localStorage.getItem('swellr_geo_consent')).toBe('denied');
    await openPage(BANNER, ['consent.js']);
    expect(document.getElementById('consent').hidden).toBe(true);
  });

  test('reste masqué sans bandeau ou si le stockage est bloqué', async () => {
    await openPage('', ['consent.js']);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('bloqué'); });
    await openPage(BANNER, ['consent.js']);
    expect(document.getElementById('consent').hidden).toBe(true);
  });
});

describe('rgpd.js', () => {
  const rgpdBody = () => bodyOf('rgpd.html').replace(/<script[\s\S]*?<\/script>/g, '');

  test('enregistre le choix de localisation', async () => {
    await openPage(rgpdBody(), ['rgpd.js']);
    expect(document.getElementById('geo-s').textContent).toMatch(/Aucun choix/);
    document.querySelector('#geo button[data-v="granted"]').click();
    expect(localStorage.getItem('swellr_geo_consent')).toBe('granted');
    expect(document.getElementById('geo-s').textContent).toMatch(/autorisée/);
    document.querySelector('#geo button[data-v="denied"]').click();
    expect(document.getElementById('geo-s').textContent).toMatch(/refusée/);
  });

  test('exporte puis efface les données Swellr de l’appareil', async () => {
    localStorage.setItem('swellr_geo_consent', 'granted');
    localStorage.setItem('autre_site', 'garder');
    URL.createObjectURL = vi.fn(() => 'blob:export');
    const clicks = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await openPage(rgpdBody(), ['rgpd.js']);
    document.getElementById('exp').click();
    expect(clicks).toHaveBeenCalled();
    expect(document.getElementById('exp-s').textContent).toMatch(/1 élément/);

    document.getElementById('del').click();
    expect(document.getElementById('del-c').hidden).toBe(false);
    document.getElementById('del-n').click();
    expect(document.getElementById('del-c').hidden).toBe(true);
    document.getElementById('del').click();
    document.getElementById('del-y').click();
    expect(localStorage.getItem('swellr_geo_consent')).toBeNull();
    expect(localStorage.getItem('autre_site')).toBe('garder');
    expect(document.getElementById('del-s').textContent).toMatch(/effacées/);

    document.getElementById('exp').click();
    expect(document.getElementById('exp-s').textContent).toMatch(/Aucune donnée/);
  });

  test('prévient si le choix ne peut pas être enregistré', async () => {
    await openPage(rgpdBody(), ['rgpd.js']);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('plein'); });
    document.querySelector('#geo button[data-v="granted"]').click();
    expect(document.getElementById('geo-s').textContent).toMatch(/Impossible/);
  });
});

describe('install.js', () => {
  const PAGE = '<p data-install-hint hidden></p><a href="swellr/app.html" data-install id="pc">Télécharger pour PC</a>';

  test('ouvre la fenêtre d’installation du navigateur quand elle est proposée', async () => {
    await openPage(PAGE, ['install.js']);
    const evt = new Event('beforeinstallprompt', { cancelable: true });
    evt.prompt = vi.fn();
    evt.userChoice = Promise.resolve({ outcome: 'accepted' });
    window.dispatchEvent(evt);
    expect(evt.defaultPrevented).toBe(true);
    document.getElementById('pc').click();
    await flush();
    expect(evt.prompt).toHaveBeenCalled();
    expect(document.querySelector('[data-install-hint]').textContent).toMatch(/Installation en cours/);
    window.dispatchEvent(new Event('appinstalled'));
    expect(document.querySelector('[data-install-hint]').textContent).toMatch(/installé/);
  });

  test('annulation, puis marche à suivre et ouverture de l’appli sans fenêtre d’installation', async () => {
    await openPage(PAGE, ['install.js']);
    const evt = new Event('beforeinstallprompt', { cancelable: true });
    evt.prompt = vi.fn();
    evt.userChoice = Promise.resolve({ outcome: 'dismissed' });
    window.dispatchEvent(evt);
    await window.SwellrInstall.install();
    expect(document.querySelector('[data-install-hint]').textContent).toMatch(/annulée/);
    const opened = [];
    window.Swellr_openApp = (u) => opened.push(u);
    await window.SwellrInstall.install();
    expect(opened).toEqual(['swellr/app.html?installer=1']);
    expect(document.querySelector('[data-install-hint]').hidden).toBe(false);
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)');
    await window.SwellrInstall.install();
    expect(document.querySelector('[data-install-hint]').textContent).toMatch(/Sur l'écran d'accueil/);
    delete window.Swellr_openApp;
  });
});
