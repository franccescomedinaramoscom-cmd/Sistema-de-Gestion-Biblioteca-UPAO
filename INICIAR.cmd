@echo off
cd /d "%~dp0"
node -e "if(process.version!=='v24.15.0')process.exit(1)"
if errorlevel 1 (echo Se requiere Node 24.15.0 & pause & exit /b 1)
call npm.cmd ci
if errorlevel 1 (pause & exit /b 1)
call npm.cmd run build
if errorlevel 1 (pause & exit /b 1)
echo Abre http://localhost:3000
call npm.cmd start
pause
