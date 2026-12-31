@echo off
setlocal
cd /d "%~dp0"
title Arkham Horror Experimental

where node >nul 2>&1 || (
  echo Instale o Node.js 22.13 ou mais recente e tente novamente.
  pause
  exit /b 1
)

if not exist "node_modules\three\package.json" (
  echo Primeira execucao: instalando dependencias com npm install...
  call npm.cmd install || (
    echo Falha ao instalar dependencias. Verifique sua conexao e tente novamente.
    pause
    exit /b 1
  )
)

powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 'http://127.0.0.1:4173/api/assets/status'; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
if %ERRORLEVEL%==0 (
  echo O servidor Arkham Web ja esta rodando. Abrindo o navegador...
  start "" "http://127.0.0.1:4173"
  exit /b 0
)

start "Arkham Horror Experimental · servidor" /min cmd /c "node server\main.js"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:4173"
