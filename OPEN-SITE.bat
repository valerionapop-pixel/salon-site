@echo off
REM Просмотр внутри Cursor: Ctrl+Shift+P -> Tasks: Run Task -> "Salon: локальный сервер"
REM Затем Ctrl+Shift+P -> "Simple Browser: Show" -> http://127.0.0.1:8080
cd /d "%~dp0"
set "NODE=%LOCALAPPDATA%\Programs\cursor\resources\app\resources\helpers\node.exe"
if not exist "%NODE%" set "NODE=node"
start /min cmd /c "timeout /t 1 /nobreak >nul && start \"\" http://127.0.0.1:8080/"
echo Запуск сервера... Если браузер пустой — обновите страницу (F5).
"%NODE%" server.cjs
pause
