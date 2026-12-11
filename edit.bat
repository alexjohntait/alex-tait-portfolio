@echo off
REM Launch the Alex Tait Studio visual editor and open it in the browser.
cd /d "%~dp0"
start "" http://localhost:4000
node editor\server.mjs
