@echo off
cd /d "%~dp0"
git add src/app/actualizar-clave/page.tsx
git commit -m "Quitar bloque duplicado en actualizar-clave" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01GPKbzkSWPpDrbFr8F8MMmx"
git push
if errorlevel 1 (echo ALGO FALLO: mandale captura a Claude) else (echo LISTO: subido)
git status -sb
pause
