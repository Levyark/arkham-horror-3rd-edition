@echo off
setlocal
cd /d "%~dp0"
title Arkham Horror Experimental
where node >nul 2>&1 || (echo Instale o Node.js 22 ou mais recente e tente novamente.& pause & exit /b 1)
if not exist "node_modules\three\package.json" (echo Dependencias ausentes. Execute npm install no diretorio do projeto.& pause & exit /b 1)
if not exist "private\catalog.json" (echo Acervo local ausente. Consulte README.md para importar os arquivos originais.& pause & exit /b 1)
start "Arkham Horror Experimental · servidor" /min cmd /c "node server\main.js"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:4173"
