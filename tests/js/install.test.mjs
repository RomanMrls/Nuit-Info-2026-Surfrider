// @vitest-environment jsdom
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';

const flush = () => new Promise((r) => setTimeout(r, 0));

/** Charge un fragment de page puis exécute les scripts demandés (dans l'ordre). */
async function openPage(html, scripts) {
  document.body.innerHTML = html;
  vi.resetModules();
  for (const s of scripts) await import(`../../js/${s}`);
  await flush();
}

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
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
