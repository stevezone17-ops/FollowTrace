<#
.SYNOPSIS
    Starts FollowTrace backend (FastAPI) and frontend (Next.js) in separate PowerShell windows.
#>

$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $PSScriptRoot

$BackendCmd = "Set-Location '$RootDir\backend'; .\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000"
$FrontendCmd = "Set-Location '$RootDir\frontend'; npm run dev:system-ca"

Write-Host "Starting FollowTrace Backend on http://127.0.0.1:8000 ..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", $BackendCmd -WindowStyle Hidden

Write-Host "Starting FollowTrace Frontend on http://localhost:3000 ..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", $FrontendCmd -WindowStyle Hidden
