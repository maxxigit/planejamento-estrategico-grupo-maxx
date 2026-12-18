# Inicia o Planejamento Estratégico Grupo Maxx localmente no notebook (acessível na rede local)
Set-Location "$PSScriptRoot\backend"
$lanIp = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } | Select-Object -First 1 -ExpandProperty IPAddress)
Write-Host "Planejamento Estrategico Grupo Maxx iniciado!" -ForegroundColor DarkYellow
Write-Host "  Neste notebook: http://localhost:8000" -ForegroundColor Green
if ($lanIp) {
    Write-Host "  Na rede local:  http://$($lanIp):8000" -ForegroundColor Cyan
}
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000
