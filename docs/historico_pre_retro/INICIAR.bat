@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo ================================================
echo    BIBLIOTECA UPAO - ENTREGA SPRINTS 1 Y 2
echo ================================================
echo.
if exist "%USERPROFILE%\node-portable\node-v24.21.0-win-x64\node.exe" set "PATH=%USERPROFILE%\node-portable\node-v24.21.0-win-x64;%PATH%"
where node >nul 2>nul
if errorlevel 1 (
 echo No se encontro Node.js. Instala Node.js 22 o posterior desde https://nodejs.org/
 pause
 exit /b 1
)
if exist "node_modules\express\package.json" if exist "node_modules\.bin\vite.cmd" goto dependencias_ok
 echo Instalando las dependencias necesarias...
 call npm.cmd install
 if errorlevel 1 (echo No se pudieron instalar las dependencias. & pause & exit /b 1)
:dependencias_ok
echo Actualizando la pagina con los ultimos cambios...
call npm.cmd run build
if errorlevel 1 (echo No se pudo preparar la pagina. & pause & exit /b 1)
echo.
echo Abre http://localhost:3000 en tu navegador
start "" http://localhost:3000
echo Para detener la aplicacion pulsa Ctrl+C
call npm.cmd start
pause
