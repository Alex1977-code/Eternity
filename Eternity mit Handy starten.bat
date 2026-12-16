@echo off
title Eternity mit Handy
cd /d "%~dp0"
where node >nul 2>nul || (echo Bitte zuerst Node.js installieren: https://nodejs.org ^& pause ^& exit /b 1)
echo Fragt Windows nach der Firewall, erlaube den Zugriff fuer private Netzwerke.
node server.mjs --netz --oeffnen
pause
