@echo off
cd /d "%~dp0"
start "" http://127.0.0.1:8511
py -3 -m http.server 8511 --bind 127.0.0.1 --directory docs
if errorlevel 1 pause
