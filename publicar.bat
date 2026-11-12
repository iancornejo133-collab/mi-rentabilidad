@echo off
cd /d "%~dp0"
echo === Paso 1: deshacer el rebase ===
git rebase --abort
echo === Paso 2: guardar cambios viejos aparte ===
git stash
echo === Paso 3: traer lo de GitHub (queda tu version si hay choque) ===
git pull --no-rebase -X ours --no-edit
if errorlevel 1 goto error
echo === Paso 4: subir ===
git push
if errorlevel 1 goto error
echo.
echo LISTO: se subio bien. Vercel va a desplegar solo en 1 o 2 minutos.
goto fin
:error
echo.
echo ALGO FALLO. No cierres esto: sacale una captura a Claude.
:fin
echo.
git status -sb
pause
