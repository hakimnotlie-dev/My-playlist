@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0LRC lyric\watch-embedded-lrc.ps1"
if errorlevel 1 pause
