@echo off
rem Double-click this file on a new PC.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup.ps1" %*
set code=%errorlevel%
echo.
if not defined NOPAUSE pause
exit /b %code%
