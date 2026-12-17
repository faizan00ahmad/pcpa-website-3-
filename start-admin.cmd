@echo off
rem Starts the PCPA website on this computer and opens the admin sign-in page.
rem Double-click this file. Close the black window to stop the site.
cd /d "%~dp0"
title PCPA website (admin)

if not exist node_modules (
  echo Installing packages, this happens once...
  call npm install || goto :failed
)

if not exist .env.local (
  echo No admin login yet. Let's create one.
  call npm run set-admin || goto :failed
)

if not exist .next\BUILD_ID (
  echo Building the site, this takes a minute...
  call npm run build || goto :failed
)

set PORT_NO=3000
echo.
echo Starting the site at http://localhost:%PORT_NO%/admin
echo (Do not submit the public forms here: this computer's settings send real emails.)
echo.
if not defined NO_OPEN start "" /b cmd /c "timeout /t 6 /nobreak >nul & start http://localhost:%PORT_NO%/admin"
call npm run start -- -p %PORT_NO%
goto :eof

:failed
echo.
echo Something went wrong. Please read the message above.
pause
