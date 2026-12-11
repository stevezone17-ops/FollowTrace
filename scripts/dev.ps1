param([switch]$Stop)
$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $PSScriptRoot
$RunDir = Join-Path $RootDir ".dev"
New-Item -ItemType Directory -Path $RunDir -Force | Out-Null
$services = @(
    @{ Name="backend"; Port=8000; Url="http://127.0.0.1:8000/health"; Dir="backend"; Exe=(Join-Path $RootDir "backend\.venv\Scripts\python.exe"); Args=@("-m","uvicorn","app.main:app","--host","127.0.0.1","--port","8000") },
    @{ Name="frontend"; Port=3000; Url="http://localhost:3000/sign-in"; Dir="frontend"; Exe="cmd.exe"; Args=@("/d","/c","npm run dev:system-ca") }
)
foreach ($service in $services) {
    $pidFile = Join-Path $RunDir ($service.Name + ".pid")
    if ($Stop) {
        if (Test-Path -LiteralPath $pidFile) {
            $saved = Get-Content -LiteralPath $pidFile | ConvertFrom-Json
            $process = Get-Process -Id $saved.Id -ErrorAction SilentlyContinue
            if ($process -and $process.StartTime.ToUniversalTime().Ticks -eq $saved.Ticks) {
                & taskkill.exe /PID $process.Id /T /F | Out-Null
            }
            Remove-Item -LiteralPath $pidFile
        }
        continue
    }
    $existing = Get-NetTCPConnection -LocalPort $service.Port -State Listen -ErrorAction SilentlyContinue
    if ($existing) {
        $owner = Get-CimInstance Win32_Process -Filter "ProcessId = $($existing[0].OwningProcess)"
        $managed = $false
        if (Test-Path -LiteralPath $pidFile) {
            $saved = Get-Content -LiteralPath $pidFile | ConvertFrom-Json
            $running = Get-Process -Id $saved.Id -ErrorAction SilentlyContinue
            $managed = $running -and ($saved.Id -eq $owner.ProcessId -or $saved.Id -eq $owner.ParentProcessId) -and $saved.Ticks -eq $running.StartTime.ToUniversalTime().Ticks
        }
        if (-not $managed -and $owner.CommandLine -notlike "*$RootDir*") {
            throw "Port $($service.Port) belongs to another application. Stop it or change the port."
        }
        try { Invoke-WebRequest $service.Url -UseBasicParsing -TimeoutSec 15 | Out-Null }
        catch { throw "$($service.Name) is listening but failed readiness. Inspect .dev logs and the Next.js dev log before restarting it." }
        Write-Host "$($service.Name) is already ready at $($service.Url)"
        continue
    }
    $log = Join-Path $RunDir $service.Name
    $process = Start-Process -FilePath $service.Exe -ArgumentList $service.Args -WorkingDirectory (Join-Path $RootDir $service.Dir) -WindowStyle Hidden -RedirectStandardOutput "$log.out.log" -RedirectStandardError "$log.err.log" -PassThru
    @{Id=$process.Id;Ticks=$process.StartTime.ToUniversalTime().Ticks} | ConvertTo-Json | Set-Content -LiteralPath $pidFile
    $ready = $false
    for ($attempt=0; $attempt -lt 40; $attempt++) {
        $process.Refresh()
        if ($process.HasExited) { throw "$($service.Name) exited. Inspect $log.err.log and $log.out.log." }
        try { Invoke-WebRequest $service.Url -UseBasicParsing -TimeoutSec 5 | Out-Null; $ready=$true; break }
        catch { Start-Sleep -Seconds 1 }
    }
    if (-not $ready) { throw "$($service.Name) did not become ready. Inspect $log.err.log and $log.out.log. Run scripts/dev.ps1 -Stop to stop script-owned processes." }
    Write-Host "$($service.Name) ready at $($service.Url)"
}
if (-not $Stop) { Write-Host "Stop managed services with .\scripts\dev.ps1 -Stop. Existing services are reused." }
