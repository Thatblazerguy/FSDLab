@echo off
rem Double-click to open FSD Lab Practice on Windows. Keep this window open while you practise; close it (or press Ctrl+C) to stop.
title FSD Lab Practice
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is needed. Install the LTS version from https://nodejs.org and double-click this file again.
  pause
  exit /b 1
)

if not exist "app\node_modules" (
  echo First run: installing the editor's packages ^(one time only^)...
  pushd app
  call npm install
  if errorlevel 1 (
    popd
    echo npm install failed.
    pause
    exit /b 1
  )
  popd
)

if not exist "%ProgramFiles%\Git\bin\bash.exe" if not exist "%LOCALAPPDATA%\Programs\Git\bin\bash.exe" (
  echo.
  echo Tip: install Git for Windows from https://git-scm.com so the terminal is bash and
  echo "sh setup.sh", "sh start.sh" and "./test" work exactly like the lab. Without it the terminal is PowerShell.
  echo.
)

rem open the editor in its own window once the server answers (Edge app window, else the default browser)
start "" /b powershell -NoProfile -ExecutionPolicy Bypass -Command "$u='http://localhost:4321'; for($i=0;$i -lt 120;$i++){ try { Invoke-WebRequest -UseBasicParsing ($u+'/api/info') | Out-Null; break } catch { Start-Sleep -Milliseconds 500 } }; try { Start-Process msedge -ArgumentList ('--app='+$u) -ErrorAction Stop } catch { Start-Process $u }"

cd app
node server.js
pause
