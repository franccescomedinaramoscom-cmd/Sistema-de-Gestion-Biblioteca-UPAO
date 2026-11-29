@echo off
cd /d "%~dp0"
call npm.cmd ci
if errorlevel 1 goto error
call npm.cmd ci --prefix navegador
if errorlevel 1 goto error
call node navegador/node_modules/playwright-core/cli.js install chromium
if errorlevel 1 goto error
call npm.cmd run test:trazabilidad
if errorlevel 1 goto error
call npm.cmd run release:verify
if errorlevel 1 goto error
echo Validacion local completa. No equivale a despliegue QA.
pause
exit /b 0
:error
echo Validacion incompleta; revisa salida y evidencias.
pause
exit /b 1
