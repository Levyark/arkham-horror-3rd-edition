@echo off
setlocal
cd /d "%~dp0"
title Cena de efeitos - Arkham Horror
where node >nul 2>&1 || (echo Instale o Node.js 22 ou mais recente e tente novamente.& pause & exit /b 1)
if not exist "..\..\node_modules\three\package.json" (echo Dependencias ausentes. Execute npm install no diretorio do projeto.& pause & exit /b 1)
if not exist "..\..\private\game.json" (echo Acervo local ausente na pasta private.& pause & exit /b 1)
start "Cena de efeitos - servidor" /min cmd /c "node servidor.mjs || pause"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:4190"
