@echo off
chcp 65001 >nul
cd /d "%~dp0"
if exist "%USERPROFILE%\ngrok-portable\ngrok.exe" set "PATH=%USERPROFILE%\ngrok-portable;%PATH%"
where ngrok >nul 2>nul
if errorlevel 1 (
 echo No se encontro ngrok. Inicia solo con INICIAR.bat.
 pause
 exit /b 1
)
start "Servidor Biblioteca UPAO" cmd /k call "%~dp0INICIAR.bat"
timeout /t 8 /nobreak >nul
start "NGROK Biblioteca" cmd /k ngrok http 3000
echo Ambas ventanas deben permanecer abiertas.
pause
