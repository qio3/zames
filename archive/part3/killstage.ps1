param([int]$dp=0)
Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | ?{ $_.CommandLine -match "live.prof$(if($dp){$dp})" } | %{ Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
