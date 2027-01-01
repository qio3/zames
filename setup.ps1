# Установка на Windows: powershell -ExecutionPolicy Bypass -File setup.ps1 [--no-voice] [--en] [--parts "4 5"] [--local-llm [--model имя]]
# --local-llm – запасной вариант без интернета: Ollama и модель по объёму памяти (4–10 ГБ). Обычно герои отвечают через DeepSeek, ключ спросит игра
# --en – озвучить диктора и по-английски (вдвое дольше; без этого английский текст идёт субтитрами)
# Ставит недостающее через winget, библиотеки, озвучку частей.
# Запускать можно сколько угодно раз: готовое не трогает, недостающее доделывает.
Set-Location $PSScriptRoot
[Console]::OutputEncoding = [Text.Encoding]::UTF8; $env:PYTHONUTF8 = '1'
$llm = $false; $voice = $true; $model = $env:LLM_MODEL; $parts = ''; $langs = @('--ru'); $fresh = $false; $bad = @()
for ($i = 0; $i -lt $args.Count; $i++) {
  switch -regex ($args[$i]) {
    '^--?local-?llm$' { $llm = $true } '^--?no-?voice$' { $voice = $false } '^--?en$' { $langs = @() } '^--?model$' { $model = $args[++$i] } '^--?parts$' { $parts = $args[++$i] }
    default { Write-Host "Не знаю параметра $($args[$i]). Есть: --no-voice --en --parts `"4 5`" --local-llm --model <имя>"; exit 1 }
  }
}
function Write-Step($t) { Write-Host "`n$t" -ForegroundColor Cyan }
function Test-Cmd($n) { [bool](Get-Command $n -ErrorAction SilentlyContinue) }
# winget меняет PATH в реестре, в этом окне его надо перечитать
function Update-Path { $env:Path = (@($env:Path) + [Environment]::GetEnvironmentVariable('Path', 'User') + [Environment]::GetEnvironmentVariable('Path', 'Machine')) -join ';' }
function Install-App($id, $name) {
  if (-not (Test-Cmd winget)) { Write-Host "Нет winget. Поставьте $name сами и запустите ещё раз."; $script:bad += $name; return }
  $script:fresh = $true; winget install --id $id -e --silent --accept-package-agreements --accept-source-agreements | Out-Host; Update-Path
}
function Test-Node { (Test-Cmd node) -and ([int](node -p 'process.versions.node.split(String.fromCharCode(46))[0]') -ge 20) }
function Test-Py($p) { if (-not $p) { return $false }; try { & $p -c 'import sys; sys.exit(sys.version_info < (3, 11))' 2>$null; $LASTEXITCODE -eq 0 } catch { $false } }
function Get-Env($x) { node -p "require('./core/env.js').$x||''" }

Write-Step 'Node.js'
if (-not (Test-Node)) { Install-App 'OpenJS.NodeJS.LTS' 'Node.js' }
if (-not (Test-Node)) { Write-Host 'Без Node.js 20+ дальше нельзя: https://nodejs.org'; exit 1 }
node -v

Write-Step 'Библиотеки игры'
cmd /c 'npm install --no-audit --no-fund'; if ($LASTEXITCODE) { $bad += 'npm install' }

Write-Step 'ffmpeg'
if (-not ((Test-Cmd ffmpeg) -and (Test-Cmd ffprobe))) { Install-App 'Gyan.FFmpeg' 'ffmpeg' }
if (Test-Cmd ffmpeg) { (ffmpeg -version)[0] } else { Write-Host 'ffmpeg не найден, озвучки не будет'; $bad += 'ffmpeg' }

Write-Step 'Python'
# свой Python из config.json с готовыми библиотеками не дублируем
$own = Get-Env "findPython()"; $vpy = Join-Path $PSScriptRoot 'core\venv\Scripts\python.exe'; $py = $null
if ((Test-Py $own) -and -not (Get-Env "pyMissing(require('./core/env.js').findPython(),['edge_tts','aiohttp','pychromecast']).join()")) { $py = $own }
if (-not $py) {
  if (-not (Test-Py $vpy)) {
    if (-not (Test-Py $own)) { Install-App 'Python.Python.3.13' 'Python'; $own = Get-Env "findPython()" }
    if (Test-Py $own) { & $own -m venv --clear core\venv }
  }
  if (Test-Py $vpy) { $py = $vpy; & $py -m pip install -q --disable-pip-version-check edge-tts aiohttp pychromecast; if ($LASTEXITCODE) { $bad += 'библиотеки Python' } }
}
if ($py) { Write-Host $py } else { Write-Host 'Нет Python: не будет голоса и вывода на телевизор по Wi-Fi.'; $bad += 'Python' }

Write-Step 'Chrome'
$chrome = Get-Env "findChrome()"; if ($chrome) { Write-Host $chrome } else { Write-Host 'Chrome не найден. Поставьте с https://www.google.com/chrome/'; $bad += 'Chrome' }

if ($voice -and $py -and (Test-Cmd ffmpeg)) {
  Write-Step 'Озвучка: по несколько минут на часть, нужен интернет'
  $list = if ($parts) { $parts -split '[ ,]+' } else { (Get-ChildItem parts -Directory).Name | Where-Object { $_ -ne '0' } }
  foreach ($n in $list) { & $py core/gen.py $n @langs; if ($LASTEXITCODE) { $bad += "озвучка части $n" } }
}

if ($llm) {
  Write-Step 'Местная модель'
  $ollama = Get-Env "findOllama()"; if (-not $ollama) { Install-App 'Ollama.Ollama' 'Ollama'; $ollama = Get-Env "findOllama()" }
  if ($ollama) {
    if ($model) { $env:LLM_MODEL = $model }; $model = Get-Env "pickModel().model"; $size = [int](Get-Env "pickModel().size")
    function Test-Up { try { [void](Invoke-RestMethod http://127.0.0.1:11434/api/version -TimeoutSec 3); $true } catch { $false } }
    $serve = $null; $was = $env:OLLAMA_MODELS; if ($ollama -like "$PSScriptRoot\live\*") { $env:OLLAMA_MODELS = "$PSScriptRoot\live\ollama\models" }
    if (-not (Test-Up)) { $serve = Start-Process $ollama serve -WindowStyle Hidden -PassThru; for ($i = 0; $i -lt 40 -and -not (Test-Up); $i++) { Start-Sleep -Milliseconds 500 } }
    $free = [int]((Get-Item $PSScriptRoot).PSDrive.Free / 1GB); $names = @(); try { $names = (Invoke-RestMethod http://127.0.0.1:11434/api/tags).models.name } catch { }
    if ($names -contains $model) { Write-Host "$model уже есть" }
    elseif ($free -lt $size + 5) { Write-Host "Для $model нужно $size ГБ и запас, свободно $free ГБ."; $bad += "модель $model" }
    else { Write-Host "Скачиваю $model, около $size ГБ"; & $ollama pull $model; if ($LASTEXITCODE) { $bad += "модель $model" } }
    if ($serve) { taskkill /PID $serve.Id /T /F | Out-Null }; $env:OLLAMA_MODELS = $was
  }
}

Write-Step 'Проверка'
node core/doctor.js; $ok = $LASTEXITCODE
if ($bad) { Write-Host "`nНе получилось: $($bad -join '; ')`nЗапустите setup.ps1 ещё раз: готовое он пропустит."; exit 1 }
if ($fresh) { Write-Host "`nПоставлены новые программы. Игру запускайте из нового окна, в этом их ещё не видно." }
exit $ok
