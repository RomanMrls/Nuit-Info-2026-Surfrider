/* Installation de Swellr (appli web installable : ordinateur, Android, iPhone).
   Les boutons [data-install] ouvrent la fenêtre d'installation du navigateur quand elle est disponible
   (Chrome, Edge, Android) ; sinon ils affichent la marche à suivre puis ouvrent l'appli. */
(function () {
  var deferred = null;
  var APP = "swellr/app.html";
  function hint(text) {
    document.querySelectorAll("[data-install-hint]").forEach(function (el) { el.textContent = text; el.hidden = false; });
  }
  function isIos() { return /iphone|ipad|ipod/i.test(navigator.userAgent || ""); }
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferred = e;
  });
  window.addEventListener("appinstalled", function () {
    deferred = null;
    hint("Swellr est installé : retrouve-le dans tes applications.");
  });
  function install() {
    if (deferred) {
      var d = deferred;
      deferred = null;
      d.prompt();
      return d.userChoice.then(function (r) {
        hint(r && r.outcome === "accepted" ? "Installation en cours…" : "Installation annulée. Tu peux aussi utiliser Swellr directement dans le navigateur.");
      });
    }
    hint(isIos()
      ? "Sur iPhone : ouvre l'appli dans Safari, touche Partager puis « Sur l'écran d'accueil »."
      : "Pour l'installer : ouvre l'appli puis clique sur l'icône d'installation dans la barre d'adresse (Chrome, Edge) ou sur « Ajouter à l'écran d'accueil ».");
    window.Swellr_openApp(APP + "?installer=1");
    return Promise.resolve();
  }
  window.Swellr_openApp = window.Swellr_openApp || function (url) { window.location.href = url; };
  document.querySelectorAll("[data-install]").forEach(function (b) {
    b.addEventListener("click", function (e) { e.preventDefault(); install(); });
  });
  window.SwellrInstall = { install: install };
})();
