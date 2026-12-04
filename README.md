# Nuit-Info-2026-Surfrider

## Lancer le site et les paramètres

La page Paramètres enregistre les préférences dans MySQL via un petit serveur Node.js. Le navigateur ne reçoit jamais les identifiants de la base.

1. Installer Node.js et MySQL.
2. Créer la base et l’utilisateur (adapter le mot de passe). Depuis le dossier du projet, ouvrir le client MySQL puis exécuter le script :

   ```sh
   mysql -u root -p
   ```

   ```sql
   SOURCE database.sql;
   ```

3. Copier `.env.example` vers `.env`, puis renseigner les identifiants MySQL correspondants.
4. Installer les dépendances et lancer le serveur :

   ```sh
   npm install
   npm start
   ```

5. Ouvrir `http://localhost:3000`.

Les paramètres sont associés à un cookie aléatoire HttpOnly de cet appareil. Effacer les données supprime la ligne MySQL et le cookie. Pour un déploiement public, ajouter un vrai système de compte et servir le site en HTTPS.