/*
 * Swellr — configuration Firebase (projet « Swellr »).
 *
 * Aucune clé n'est versionnée dans Git. Sur le site en ligne (swellr.me), ce fichier est remplacé
 * par le serveur web (voir le Caddyfile à la racine du dépôt), qui le fabrique à partir des variables
 * du service Railway : FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, FIREBASE_PROJECT_ID,
 * FIREBASE_STORAGE_BUCKET, FIREBASE_MESSAGING_SENDER_ID et FIREBASE_APP_ID.
 *
 * Ici (copie locale ou serveur de test), la valeur null fait démarrer l'appli en « mode local » :
 * comptes et données restent dans le navigateur. Pour tester la connexion Google en local, remplacer
 * null par l'objet de configuration de la console Firebase, sans committer ce changement.
 */
window.SWELLR_FIREBASE = null;
