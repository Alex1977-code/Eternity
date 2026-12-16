@echo off
chcp 65001 >nul
title Eternity Handy-App bauen
cd /d "%~dp0"
where node >nul 2>nul || (echo Bitte zuerst Node.js installieren: https://nodejs.org & pause & exit /b 1)
echo Baue die Handy-Apps, das dauert bis zu einer Minute ...
echo.
node app\baue.mjs
if errorlevel 1 (echo. & echo Hinweise stehen in app\LIESMICH.md) else (start "" "app\fertig")
pause
