@echo off
chcp 65001 >nul
cd /d "%~dp0"
node core\start.js %1 --tv
pause
