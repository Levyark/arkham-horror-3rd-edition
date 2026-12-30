@echo off
setlocal
cd /d "%~dp0"
title Mesa de ensaio - Arkham Horror
where node >nul 2>&1 || (echo Instale o Node.js 22 ou mais recente e tente novamente.& pause & exit /b 1)
if not exist "..\..\node_modules\three\package.json" (echo Dependencias ausentes. Execute npm install no diretorio do projeto.& pause & exit /b 1)
if not exist "..\..\private\game.json" (echo Acervo local ausente na pasta private.& pause & exit /b 1)
start "Jogo com efeitos - servidor" /min cmd /c "node jogo\servidor.mjs || pause"
timeout /t 4 /nobreak >nul
start "" "http://127.0.0.1:4191/?teste"
