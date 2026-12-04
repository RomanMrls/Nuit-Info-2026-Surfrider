/*
 * swellr-db.js — couche de données de Swellr.
 *
 * Deux moteurs avec exactement les mêmes fonctions :
 *  - « local »    : tout est gardé dans le navigateur (localStorage). Marche sans rien installer.
 *  - « firebase » : Firestore + connexion Google (Firebase Auth). Activé dès que firebase-config.js est rempli.
 *
 * Organisation des données (identique dans les deux modes) :
 *   users/{uid}                    profil : name, level, points, notif, geo, pendingQuiz, activeSession
 *   users/{uid}/sessions/{id}      sessions : spotId, spotName, start, end, minutes, points, quizDone
 *   users/{uid}/photos/{id}        photos publiées par l'utilisateur (copie pour son profil)
 *   spots/{spotKey}                note moyenne : ratingSum, ratingCount
 *   spots/{spotKey}/photos/{id}    photos de la communauté : uid, userName, dataUrl, createdAt
 *   spots/{spotKey}/messages/{id}  discussion publique : uid, userName, text, createdAt
 *   reports/{id}                   questionnaires envoyés à Surfrider, SANS uid (anonymes)
 */
(function () {
  'use strict';

  const now = () => Date.now();
  // identifiant aléatoire non devinable (crypto) + horodatage
  const uid4 = () => crypto.getRandomValues(new Uint32Array(2)).reduce((s, n) => s + n.toString(36), '') + now().toString(36);
  // les identifiants de spots contiennent « : » et « / » (ex. osm:node/123) : interdits dans un chemin Firestore
  const spotKey = (id) => String(id).replace(/[^a-zA-Z0-9_-]/g, '_');

  // ------------------------------------------------------------------ mode local
  const LS = 'swellr:';
  const lget = (k, d) => { try { const v = JSON.parse(localStorage.getItem(LS + k)); return v == null ? d : v; } catch (e) { return d; } };
  const lset = (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  const Local = {
    mode: 'local',
    _user: null,
    _listeners: [],
    async init() { this._user = lget('currentUser', null); },
    onAuth(cb) { this._listeners.push(cb); cb(this._user); },
    _emit() { this._listeners.forEach((cb) => cb(this._user)); },
    async signIn(opts = {}) {
      const users = lget('users', {});
      // en mode local, on retrouve le compte par son nom
      let id = Object.keys(users).find((k) => users[k].name.toLowerCase() === String(opts.name || '').trim().toLowerCase());
      if (!id) { id = 'local-' + uid4(); users[id] = { uid: id, name: String(opts.name || 'Surfeur').trim(), createdAt: now(), isNew: true }; lset('users', users); }
      this._user = { uid: id, name: users[id].name };
      lset('currentUser', this._user);
      this._emit();
      return this._user;
    },
    async signOut() { this._user = null; localStorage.removeItem(LS + 'currentUser'); this._emit(); },
    async getProfile() {
      if (!this._user) return null;
      const users = lget('users', {});
      return users[this._user.uid] || null;
    },
    async saveProfile(patch) {
      const users = lget('users', {});
      const u = users[this._user.uid] || { uid: this._user.uid };
      Object.assign(u, patch);
      users[this._user.uid] = u; lset('users', users);
      if (patch.name) { this._user.name = patch.name; lset('currentUser', this._user); }
      return u;
    },
    async deleteAccount() {
      const id = this._user.uid;
      const users = lget('users', {}); delete users[id]; lset('users', users);
      localStorage.removeItem(LS + 'sessions:' + id);
      localStorage.removeItem(LS + 'uphotos:' + id);
      localStorage.removeItem(LS + 'pub:' + id);
      // ses photos et messages publics sont retirés
      Object.keys(localStorage).filter((k) => k.startsWith(LS + 'sp:')).forEach((k) => {
        const list = lget(k.slice(LS.length), []);
        // les notes (sp:…:rating) sont des totaux anonymes, pas des listes : on les garde
        if (Array.isArray(list)) lset(k.slice(LS.length), list.filter((x) => x.uid !== id));
      });
      await this.signOut();
    },
    async addSession(s) { const k = 'sessions:' + this._user.uid; const l = lget(k, []); const d = Object.assign({ id: uid4() }, s); l.unshift(d); lset(k, l); return d.id; },
    async updateSession(id, patch) { const k = 'sessions:' + this._user.uid; const l = lget(k, []); const s = l.find((x) => x.id === id); if (s) { Object.assign(s, patch); } lset(k, l); },
    async listSessions() { return lget('sessions:' + this._user.uid, []); },
    async sendReport(r) { const l = lget('reports', []); l.push(Object.assign({ id: uid4(), createdAt: now() }, r)); lset('reports', l); },
    async listPhotos(spotId, limit = 12) { return lget('sp:' + spotKey(spotId) + ':photos', []).slice(0, limit); },
    async addPhoto(spotId, p) {
      const d = Object.assign({ id: uid4(), uid: this._user.uid, userName: this._user.name, spotId, createdAt: now() }, p);
      const k = 'sp:' + spotKey(spotId) + ':photos';
      const l = lget(k, []); l.unshift(d);
      if (!lset(k, l.slice(0, 30))) throw new Error('Stockage du navigateur plein');
      const uk = 'uphotos:' + this._user.uid; const ul = lget(uk, []); ul.unshift(d); lset(uk, ul.slice(0, 60));
      return d;
    },
    async listUserPhotos() { return lget('uphotos:' + this._user.uid, []); },
    async listMessages(spotId, limit = 30) { return lget('sp:' + spotKey(spotId) + ':messages', []).slice(0, limit); },
    async addMessage(spotId, text, points = 0) {
      const d = { id: uid4(), uid: this._user.uid, userName: this._user.name, userPoints: Number(points) || 0, text: String(text).slice(0, 300), createdAt: now() };
      const k = 'sp:' + spotKey(spotId) + ':messages'; const l = lget(k, []); l.unshift(d); lset(k, l.slice(0, 100));
      return d;
    },
    async getRating(spotId) { return lget('sp:' + spotKey(spotId) + ':rating', { sum: 0, count: 0 }); },
    async rateSpot(spotId, stars) { const k = 'sp:' + spotKey(spotId) + ':rating'; const r = lget(k, { sum: 0, count: 0 }); r.sum += stars; r.count += 1; lset(k, r); },
    // profil public : prénom, rang et compteurs de contribution (jamais le niveau en surf ni la position)
    async publishProfile(pub) { lset('pub:' + this._user.uid, Object.assign({ uid: this._user.uid }, pub)); },
    async getPublicProfile(uid) { return lget('pub:' + uid, null); },
    async listPublicPhotos(uid, limit = 12) {
      return Object.keys(localStorage).filter((k) => /^swellr:sp:.*:photos$/.test(k))
        .flatMap((k) => lget(k.slice(LS.length), [])).filter((p) => p.uid === uid)
        .sort((a, b) => b.createdAt - a.createdAt).slice(0, limit);
    },
    async exportAll() {
      return { profil: await this.getProfile(), profilPublic: await this.getPublicProfile(this._user.uid), sessions: await this.listSessions(), photos: (await this.listUserPhotos()).map((p) => Object.assign({}, p, { dataUrl: '(image)' })) };
    },
  };

  // ------------------------------------------------------------------ mode Firebase
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const loadScript = (src) => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ko(new Error('Chargement impossible : ' + src)); document.head.appendChild(s); });

  const Fire = {
    mode: 'firebase',
    _user: null,
    async init(config) {
      await loadScript(SDK + 'firebase-app-compat.js');
      await Promise.all([loadScript(SDK + 'firebase-auth-compat.js'), loadScript(SDK + 'firebase-firestore-compat.js')]);
      firebase.initializeApp(config);
      this.auth = firebase.auth();
      this.db = firebase.firestore();
      try { this.db.settings({ ignoreUndefinedProperties: true, merge: true }); } catch (e) { /* déjà configuré */ }
      this.FV = firebase.firestore.FieldValue;
    },
    onAuth(cb) {
      this.auth.onAuthStateChanged((u) => { this._user = u ? { uid: u.uid, name: u.displayName || 'Surfeur', photoURL: u.photoURL || null } : null; cb(this._user); });
    },
    async signIn() {
      const provider = new firebase.auth.GoogleAuthProvider();
      let res;
      try { res = await this.auth.signInWithPopup(provider); }
      catch (e) {
        // fenêtre bloquée (navigateur, appli intégrée) : on passe par une redirection
        if (e && /popup-blocked|operation-not-supported|popup-closed-by-user/.test(e.code || '')) { await this.auth.signInWithRedirect(provider); return null; }
        throw e;
      }
      const ref = this.db.collection('users').doc(res.user.uid);
      const snap = await ref.get();
      if (!snap.exists) await ref.set({ uid: res.user.uid, name: res.user.displayName || 'Surfeur', createdAt: now(), isNew: true });
      return this._user;
    },
    async signOut() { await this.auth.signOut(); },
    _u() { return this.db.collection('users').doc(this._user.uid); },
    async getProfile() { const s = await this._u().get(); return s.exists ? s.data() : null; },
    async saveProfile(patch) { await this._u().set(patch, { merge: true }); if (patch.name) { this._user.name = patch.name; } return this.getProfile(); },
    _pub(uid) { return this.db.collection('profiles').doc(uid || this._user.uid); },
    /**
     * Suppression complète (RGPD) : photos et messages publiés sur les spots, profil public et ses photos,
     * historique, profil privé, puis le compte Google lui-même. Les notes de spots (totaux anonymes) et les
     * questionnaires (sans identifiant) ne sont rattachés à personne et restent.
     */
    async deleteAccount() {
      const u = this._u(), pub = this._pub();
      const del = (refs) => Promise.allSettled(refs.map((r) => r.delete()));
      const photos = await u.collection('photos').get();
      await del(photos.docs.map((d) => this._sp(d.data().spotId).collection('photos').doc(d.id)));
      const msgs = await u.collection('messages').get();
      await del(msgs.docs.map((d) => this._sp(d.data().spotId).collection('messages').doc(d.id)));
      await del((await pub.collection('photos').get()).docs.map((d) => d.ref));
      await del([pub]);
      for (const sub of ['sessions', 'photos', 'messages']) {
        const docs = await u.collection(sub).get();
        await Promise.all(docs.docs.map((d) => d.ref.delete()));
      }
      await u.delete();
      try { await this.auth.currentUser.delete(); } catch (e) { await this.auth.signOut(); }
    },
    async addSession(s) { const r = await this._u().collection('sessions').add(s); return r.id; },
    async updateSession(id, patch) { await this._u().collection('sessions').doc(id).set(patch, { merge: true }); },
    async listSessions() { const q = await this._u().collection('sessions').orderBy('start', 'desc').limit(60).get(); return q.docs.map((d) => Object.assign({ id: d.id }, d.data())); },
    async sendReport(r) { await this.db.collection('reports').add(Object.assign({ createdAt: now() }, r)); },
    _sp(spotId) { return this.db.collection('spots').doc(spotKey(spotId)); },
    async listPhotos(spotId, limit = 12) { const q = await this._sp(spotId).collection('photos').orderBy('createdAt', 'desc').limit(limit).get(); return q.docs.map((d) => Object.assign({ id: d.id }, d.data())); },
    async addPhoto(spotId, p) {
      const d = Object.assign({ uid: this._user.uid, userName: this._user.name, spotId, createdAt: now() }, p);
      const r = await this._sp(spotId).collection('photos').add(d);
      await this._u().collection('photos').doc(r.id).set(d);
      await this._pub().collection('photos').doc(r.id).set(d); // copie publique, visible sur son profil
      return Object.assign({ id: r.id }, d);
    },
    async listUserPhotos() { const q = await this._u().collection('photos').orderBy('createdAt', 'desc').limit(60).get(); return q.docs.map((d) => Object.assign({ id: d.id }, d.data())); },
    async listMessages(spotId, limit = 30) { const q = await this._sp(spotId).collection('messages').orderBy('createdAt', 'desc').limit(limit).get(); return q.docs.map((d) => Object.assign({ id: d.id }, d.data())); },
    async addMessage(spotId, text, points = 0) {
      const d = { uid: this._user.uid, userName: this._user.name, userPoints: Number(points) || 0, text: String(text).slice(0, 300), createdAt: now() };
      const r = await this._sp(spotId).collection('messages').add(d);
      // trace privée pour pouvoir effacer ses messages si le compte est supprimé
      await this._u().collection('messages').doc(r.id).set({ spotId, createdAt: d.createdAt });
      return Object.assign({ id: r.id }, d);
    },
    async getRating(spotId) { const s = await this._sp(spotId).get(); const d = s.exists ? s.data() : {}; return { sum: d.ratingSum || 0, count: d.ratingCount || 0 }; },
    async rateSpot(spotId, stars) { await this._sp(spotId).set({ ratingSum: this.FV.increment(stars), ratingCount: this.FV.increment(1) }, { merge: true }); },
    async publishProfile(pub) { await this._pub().set(Object.assign({ uid: this._user.uid }, pub), { merge: true }); },
    async getPublicProfile(uid) { const s = await this._pub(uid).get(); return s.exists ? s.data() : null; },
    async listPublicPhotos(uid, limit = 12) { const q = await this._pub(uid).collection('photos').orderBy('createdAt', 'desc').limit(limit).get(); return q.docs.map((d) => Object.assign({ id: d.id }, d.data())); },
    async exportAll() {
      return { profil: await this.getProfile(), profilPublic: await this.getPublicProfile(this._user.uid), sessions: await this.listSessions(), photos: (await this.listUserPhotos()).map((p) => Object.assign({}, p, { dataUrl: '(image)' })) };
    },
  };

  // ------------------------------------------------------------------ choix du moteur
  window.SwellrDB = {
    spotKey,
    async start() {
      const cfg = window.SWELLR_FIREBASE;
      const isWeb = location.protocol === 'http:' || location.protocol === 'https:';
      if (cfg && cfg.apiKey && isWeb) {
        try { await Fire.init(cfg); window.DB = Fire; return Fire; }
        catch (e) { console.warn('Firebase indisponible, passage en mode local :', e.message); }
      }
      await Local.init(); window.DB = Local;
      Local.reason = cfg && cfg.apiKey && !isWeb ? 'fichier' : 'sans-config';
      return Local;
    },
  };
})();
