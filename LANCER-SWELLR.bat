@echo off
REM Lance Swellr sur http://localhost:8000 (necessaire pour la connexion Google / Firebase)
cd /d "%~dp0"
where python >nul 2>nul
if %errorlevel%==0 (
  start "Serveur Swellr - fermer cette fenetre pour arreter" python -m http.server 8000
) else (
  start "Serveur Swellr - fermer cette fenetre pour arreter" cmd /c npx --yes http-server -p 8000 -c-1
)
timeout /t 3 >nul
start "" http://localhost:8000/swellr/app.html
