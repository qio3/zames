# закрыть невидимый Chrome именно этой игры
param([int]$dp=0)
$p=[regex]::Escape((Join-Path (Resolve-Path "$PSScriptRoot\..").Path 'live\prof'))+$(if($dp){$dp})
Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | ?{ $_.CommandLine -match $p } | %{ Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
