@echo off
rem Masbahati on a PC: runs files\run.ps1 next to this file (works from a USB flash drive).
start "" powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0files\run.ps1"
