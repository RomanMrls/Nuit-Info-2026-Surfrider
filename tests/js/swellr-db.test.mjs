// @vitest-environment jsdom
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';

/** Recharge swellr-db.js (script navigateur) et renvoie window.SwellrDB. */
async function loadSwellrDB() {
  vi.resetModules();
  await import('../../swellr/swellr-db.js');
  return window.SwellrDB;
}

// ------------------------------------------------------------------ faux Firebase (Firestore en mémoire)
function fakeFirebase({ popupError = null, deleteFails = false } = {}) {
  const store = new Map(); // chemin -> données
  let auto = 0;
  const docRef = (path) => ({
    id: path.split('/').pop(),
    path,
    async get() { return { exists: store.has(path), data: () => store.get(path) }; },
    async set(data, opts) {
      const prev = opts && opts.merge ? store.get(path) || {} : {};
      const next = { ...prev };
      for (const [k, v] of Object.entries(data)) next[k] = v && v.__inc != null ? (prev[k] || 0) + v.__inc : v;
      store.set(path, next);
    },
    async delete() { store.delete(path); },
    collection: (name) => collRef(`${path}/${name}`),
  });
  const query = (path, field, dir, n) => ({
    limit: (m) => query(path, field, dir, m),
    orderBy: (f, d) => query(path, f, d, n),
    async get() {
      const depth = path.split('/').length + 1;
      let docs = [...store.entries()]
        .filter(([p]) => p.startsWith(path + '/') && p.split('/').length === depth)
        .map(([p, data]) => ({ id: p.split('/').pop(), data: () => data, ref: docRef(p) }));
      if (field) docs.sort((a, b) => (dir === 'desc' ? -1 : 1) * ((a.data()[field] || 0) - (b.data()[field] || 0)));
      if (n) docs = docs.slice(0, n);
      return { docs };
    },
  });
  const collRef = (path) => ({
    doc: (id) => docRef(`${path}/${id}`),
    async add(data) { const ref = docRef(`${path}/auto${++auto}`); await ref.set(data); return ref; },
    orderBy: (f, d) => query(path, f, d),
    get: () => query(path).get(),
  });
  const listeners = [];
  const user = { uid: 'g-1', displayName: 'Maïa', photoURL: null, delete: vi.fn(async () => { if (deleteFails) throw new Error('reconnexion requise'); }) };
  const auth = {
    currentUser: user,
    onAuthStateChanged: (cb) => { listeners.push(cb); cb(null); },
    signInWithPopup: vi.fn(async () => {
      if (popupError) throw popupError;
      listeners.forEach((cb) => cb(user));
      return { user };
    }),
    signInWithRedirect: vi.fn(async () => {}),
    signOut: vi.fn(async () => listeners.forEach((cb) => cb(null))),
  };
  const firestore = () => ({ collection: collRef, settings: () => { throw new Error('déjà configuré'); } });
  firestore.FieldValue = { increment: (n) => ({ __inc: n }) };
  function GoogleAuthProvider() {}
  return {
    store,
    sdk: { initializeApp: vi.fn(), auth: Object.assign(() => auth, { GoogleAuthProvider }), firestore },
    auth,
  };
}

/** Simule le chargement des scripts du SDK : onload (ou onerror) est appelé au lieu d'un vrai téléchargement. */
function stubScriptLoading(fail = false) {
  const orig = document.head.appendChild.bind(document.head);
  return vi.spyOn(document.head, 'appendChild').mockImplementation((el) => {
    if (el.tagName === 'SCRIPT') { setTimeout(() => (fail ? el.onerror() : el.onload())); return el; }
    return orig(el);
  });
}

beforeEach(() => {
  localStorage.clear();
  delete window.SWELLR_FIREBASE;
  delete window.firebase;
  delete window.DB;
});
afterEach(() => vi.restoreAllMocks());

describe('SwellrDB — mode local', () => {
  test('démarre en mode local sans configuration et gère le compte', async () => {
    const SwellrDB = await loadSwellrDB();
    expect(SwellrDB.spotKey('osm:node/123')).toBe('osm_node_123');
    const DB = await SwellrDB.start();
    expect(DB.mode).toBe('local');
    expect(DB.reason).toBe('sans-config');
    expect(window.DB).toBe(DB);

    const seen = [];
    DB.onAuth((u) => seen.push(u && u.name));
    expect(await DB.getProfile()).toBeNull();
    const u = await DB.signIn({ name: '  Maïa ' });
    expect(u.name).toBe('Maïa');
    const again = await DB.signIn({ name: 'maïa' });
    expect(again.uid).toBe(u.uid);
    expect(seen).toEqual([null, 'Maïa', 'Maïa']);

    expect((await DB.getProfile()).isNew).toBe(true);
    await DB.saveProfile({ name: 'Maïa L.', points: 20 });
    expect((await DB.getProfile()).points).toBe(20);

    const sid = await DB.addSession({ spotId: 'osm:node/1', start: 1 });
    await DB.updateSession(sid, { quizDone: true });
    await DB.updateSession('inconnue', { quizDone: true });
    expect((await DB.listSessions())[0]).toMatchObject({ id: sid, quizDone: true });

    await DB.sendReport({ spotId: 'osm:node/1', answers: [1, 2, 3] });
    await DB.addPhoto('osm:node/1', { dataUrl: 'data:image/jpeg;base64,AAAA' });
    expect(await DB.listPhotos('osm:node/1')).toHaveLength(1);
    expect(await DB.listUserPhotos()).toHaveLength(1);
    await DB.addMessage('osm:node/1', 'x'.repeat(400));
    expect((await DB.listMessages('osm:node/1'))[0].text).toHaveLength(300);
    expect(await DB.getRating('osm:node/1')).toEqual({ sum: 0, count: 0 });
    await DB.rateSpot('osm:node/1', 4);
    await DB.rateSpot('osm:node/1', 5);
    expect(await DB.getRating('osm:node/1')).toEqual({ sum: 9, count: 2 });

    await DB.publishProfile({ name: 'Maïa L.', points: 20 });
    expect(await DB.getPublicProfile(u.uid)).toMatchObject({ name: 'Maïa L.', points: 20 });
    expect(await DB.listPublicPhotos(u.uid)).toHaveLength(1);
    const exp = await DB.exportAll();
    expect(exp.profil.name).toBe('Maïa L.');
    expect(exp.profilPublic.points).toBe(20);
    expect(exp.photos[0].dataUrl).toBe('(image)');

    await DB.deleteAccount();
    expect(DB._user).toBeNull();
    expect(await DB.listPhotos('osm:node/1')).toEqual([]);
    expect(await DB.listMessages('osm:node/1')).toEqual([]);
  });

  test('signale un stockage plein et tolère un localStorage illisible', async () => {
    const SwellrDB = await loadSwellrDB();
    const DB = await SwellrDB.start();
    await DB.signIn({});
    expect(DB._user.name).toBe('Surfeur');
    localStorage.setItem('swellr:users', '{pas du json');
    expect(await DB.getProfile()).toBeNull();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
    await expect(DB.addPhoto('spot', { dataUrl: 'x' })).rejects.toThrow('Stockage du navigateur plein');
  });

  test('reste en mode local quand la page est ouverte comme fichier', async () => {
    window.SWELLR_FIREBASE = { apiKey: 'cle-publique' };
    const SwellrDB = await loadSwellrDB();
    // jsdom sert les pages en http://localhost : on simule file://
    const loc = vi.spyOn(window, 'location', 'get').mockReturnValue({ protocol: 'file:' });
    const DB = await SwellrDB.start();
    loc.mockRestore();
    expect(DB.mode).toBe('local');
    expect(DB.reason).toBe('fichier');
  });
});

describe('SwellrDB — mode Firebase', () => {
  test('passe en mode local si le SDK Firebase ne se charge pas', async () => {
    window.SWELLR_FIREBASE = { apiKey: 'cle-publique' };
    stubScriptLoading(true);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const SwellrDB = await loadSwellrDB();
    const DB = await SwellrDB.start();
    expect(DB.mode).toBe('local');
  });

  test('utilise Firestore et la connexion Google quand la configuration est présente', async () => {
    window.SWELLR_FIREBASE = { apiKey: 'cle-publique', projectId: 'swellr-test' };
    const fb = fakeFirebase();
    window.firebase = fb.sdk;
    stubScriptLoading();
    const SwellrDB = await loadSwellrDB();
    const DB = await SwellrDB.start();
    expect(DB.mode).toBe('firebase');
    expect(fb.sdk.initializeApp).toHaveBeenCalledWith(window.SWELLR_FIREBASE);

    const users = [];
    DB.onAuth((u) => users.push(u && u.name));
    await DB.signIn();
    expect(users).toEqual([null, 'Maïa']);
    expect(fb.store.get('users/g-1')).toMatchObject({ name: 'Maïa', isNew: true });
    await DB.signIn(); // profil déjà créé : pas de réécriture

    await DB.saveProfile({ name: 'Maïa B.', points: 40 });
    expect((await DB.getProfile()).points).toBe(40);
    expect(DB._user.name).toBe('Maïa B.');

    const sid = await DB.addSession({ spotId: 'osm:node/9', start: 5 });
    await DB.updateSession(sid, { quizDone: true });
    expect((await DB.listSessions())[0]).toMatchObject({ id: sid, quizDone: true });

    await DB.sendReport({ spotId: 'osm:node/9' });
    const photo = await DB.addPhoto('osm:node/9', { dataUrl: 'data:x', createdAt: 10 });
    expect((await DB.listPhotos('osm:node/9'))[0].id).toBe(photo.id);
    expect(await DB.listUserPhotos()).toHaveLength(1);
    await DB.addMessage('osm:node/9', 'Belle session !');
    expect((await DB.listMessages('osm:node/9'))[0].text).toBe('Belle session !');
    expect(await DB.getRating('osm:node/9')).toEqual({ sum: 0, count: 0 });
    await DB.rateSpot('osm:node/9', 5);
    await DB.rateSpot('osm:node/9', 3);
    expect(await DB.getRating('osm:node/9')).toEqual({ sum: 8, count: 2 });
    expect((await DB.exportAll()).photos[0].dataUrl).toBe('(image)');

    // profil public : lisible par tous, avec la copie publique des photos
    await DB.publishProfile({ name: 'Maïa B.', points: 40 });
    expect(await DB.getPublicProfile('g-1')).toMatchObject({ uid: 'g-1', name: 'Maïa B.', points: 40 });
    expect(await DB.getPublicProfile('personne')).toBeNull();
    expect((await DB.listPublicPhotos('g-1'))[0].id).toBe(photo.id);

    // suppression du compte : photos et messages publiés sur les spots, profil public, tout disparaît
    await DB.deleteAccount();
    const left = [...fb.store.keys()];
    expect(left.filter((k) => k.includes('/photos/') || k.includes('/messages/'))).toEqual([]);
    expect(left.some((k) => k.startsWith('profiles/'))).toBe(false);
    expect(left.some((k) => k.startsWith('users/g-1'))).toBe(false);
    expect(left).toContain('spots/osm_node_9'); // la note du spot (total anonyme) reste
    expect(fb.store.has('users/g-1')).toBe(false);
    expect(fb.auth.currentUser.delete).toHaveBeenCalled();
    await DB.signOut();
    expect(fb.auth.signOut).toHaveBeenCalled();
  });

  test('bascule sur une redirection si la fenêtre de connexion est bloquée', async () => {
    window.SWELLR_FIREBASE = { apiKey: 'cle-publique' };
    const fb = fakeFirebase({ popupError: Object.assign(new Error('bloquée'), { code: 'auth/popup-blocked' }), deleteFails: true });
    window.firebase = fb.sdk;
    stubScriptLoading();
    const DB = await (await loadSwellrDB()).start();
    expect(await DB.signIn()).toBeNull();
    expect(fb.auth.signInWithRedirect).toHaveBeenCalled();

    fb.auth.signInWithPopup.mockRejectedValueOnce(Object.assign(new Error('réseau'), { code: 'auth/network' }));
    await expect(DB.signIn()).rejects.toThrow('réseau');

    // suppression du compte Google refusée (connexion trop ancienne) : on se déconnecte quand même
    DB.onAuth(() => {});
    DB._user = { uid: 'g-1', name: 'Maïa' };
    await DB.deleteAccount();
    expect(fb.auth.signOut).toHaveBeenCalled();
  });
});
