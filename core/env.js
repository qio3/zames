// Общее для запуска, установки и проверки: настройки, поиск программ, адрес в домашней сети, процессы.
const fs = require('fs'), path = require('path'), os = require('os'), net = require('net'), http = require('http'), dgram = require('dgram');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..'), at = (...p) => path.join(ROOT, ...p);
const WIN = process.platform === 'win32', MAC = process.platform === 'darwin';
const exists = f => { try { return !!f && fs.existsSync(f); } catch { return false; } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Homebrew кладёт программы туда, где их не видно при запуске двойным щелчком
if (MAC) process.env.PATH = [...new Set([...(process.env.PATH || '').split(':'), '/opt/homebrew/bin', '/usr/local/bin'])].filter(Boolean).join(':');

// ---------- настройки
const CONFIG = at('config.json');
function readConfig() {
  if (!exists(CONFIG)) return {};
  try { return JSON.parse(fs.readFileSync(CONFIG, 'utf8').replace(/^\uFEFF/, '')); }
  catch (e) { console.log(`config.json не читается (${e.message}). Беру настройки по умолчанию.`); return {}; }
}

// ---------- ключ DeepSeek: герои отвечают через него. Само значение здесь не читаем и нигде не печатаем, только есть или нет
const KEY = at('live/deepseek.key');
const hasKey = () => { if (process.env.DEEPSEEK_API_KEY) return true; try { return fs.statSync(KEY).size > 10; } catch { return false; } };
function saveKey(v) { fs.mkdirSync(path.dirname(KEY), { recursive: true }); fs.writeFileSync(KEY, v, { mode: 0o600 }); fs.chmodSync(KEY, 0o600); }

// ---------- поиск программ
function which(name) {
  if (!name) return null;
  if (/[\\/]/.test(name)) return exists(name) ? name : null;
  const ext = WIN && !path.extname(name) ? (process.env.PATHEXT || '.EXE;.CMD').split(';') : [''];
  for (const dir of (process.env.PATH || '').split(path.delimiter)) for (const e of ext) { const f = path.join(dir, name + e); if (dir && exists(f) && fs.statSync(f).isFile()) return f; }
  return null;
}
const first = list => list.find(exists) || null;
const out = (cmd, args, o) => { const r = spawnSync(cmd, args, { encoding: 'utf8', windowsHide: true, timeout: 20000, ...o }); return r.error || r.status !== 0 ? null : r.stdout.trim(); };

function findChrome(cfg = readConfig()) {
  for (const own of [process.env.CHROME, cfg.chrome]) if (own) return which(own); // задан вручную – только он
  if (MAC) return first(['/Applications', path.join(os.homedir(), 'Applications')].flatMap(d => ['Google Chrome', 'Microsoft Edge', 'Chromium'].map(n => `${d}/${n}.app/Contents/MacOS/${n}`)));
  if (WIN) { const pf = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean); return first([...pf.map(d => path.join(d, 'Google/Chrome/Application/chrome.exe')), ...pf.map(d => path.join(d, 'Microsoft/Edge/Application/msedge.exe'))]); }
  return ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].map(which).find(Boolean) || null;
}
// Python: полный путь из config.json, потом core/venv от установщика, потом системный
function findPython(own = readConfig().python) {
  const venv = at('core/venv', WIN ? 'Scripts/python.exe' : 'bin/python3');
  const list = [own && /[\\/]/.test(own) ? own : null, exists(venv) ? venv : null, own, ...(WIN ? ['python', 'py'] : ['python3', 'python'])];
  // без инструментов разработчика /usr/bin/python3 на Mac – заглушка, которая открывает окно установки
  const stub = f => MAC && f === '/usr/bin/python3' && !out('xcode-select', ['-p']);
  return list.map(which).find(f => f && !stub(f) && out(f, ['-c', 'print(1)']) === '1') || null; // заглушка Microsoft Store не отвечает
}
// каких модулей не хватает
const pyMissing = (py, mods) => py ? mods.filter(m => out(py, ['-c', `import importlib.util,sys;sys.exit(0 if importlib.util.find_spec("${m}") else 1)`]) === null) : mods;
const findOllama = () => which('ollama') || first([MAC && '/Applications/Ollama.app/Contents/Resources/ollama', MAC && path.join(os.homedir(), 'Applications/Ollama.app/Contents/Resources/ollama'), WIN && process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs/Ollama/ollama.exe'), at('live/ollama', WIN ? 'ollama.exe' : 'ollama'), at('live/ollama/bin/ollama')]);
const ollamaUrl = () => { const h = process.env.OLLAMA_HOST || '127.0.0.1:11434', u = new URL(/^https?:/.test(h) ? h : 'http://' + h); return `http://${u.hostname === '0.0.0.0' ? '127.0.0.1' : u.hostname}:${u.port || 11434}`; };

// Сколько памяти есть под модель, ГБ. На Mac она общая: в ней живут и система, и игра, и модель. На ПК модель занимает видеокарту почти целиком,
// поэтому её память считается за две. Без видеокарты NVIDIA – 0, самая маленькая модель
function memoryGb() {
  if (MAC) return Math.round(os.totalmem() / 2 ** 30);
  const v = out(which('nvidia-smi') || 'nvidia-smi', ['--query-gpu=memory.total', '--format=csv,noheader,nounits']); return v ? Math.round(parseInt(v, 10) / 1024) * 2 : 0;
}
// core/models.json: от лучшей к худшей, minGb – от скольких ГБ памяти ставить, size – сколько места на диске. Игра берёт первую установленную из этого списка
function pickModel(cfg = readConfig()) {
  const own = process.env.LLM_MODEL || (cfg.llm && cfg.llm.model), list = JSON.parse(fs.readFileSync(at('core/models.json'), 'utf8')), gb = memoryGb();
  return own ? list.find(m => m.model === own) || { model: own, size: 2 } : list.find(m => gb >= m.minGb) || list[list.length - 1];
}

// ---------- сеть
const PRIVATE = /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/, VIRTUAL = /^(utun|tun|tap|wg|bridge|vmnet|vnic|vboxnet|docker|br-|veth|feth|awdl|llw|ap\d)|vethernet|virtualbox|vmware|tailscale|wireguard|radmin|hamachi/i;
const routeIp = (to = '1.1.1.1') => new Promise(r => { const s = dgram.createSocket('udp4'), done = v => { try { s.close(); } catch { } r(v); }; s.on('error', () => done(null)); s.connect(9, to, () => done(s.address().address)); }); // пакетов не шлёт, только спрашивает у системы маршрут
// адреса в домашней сети, самый вероятный первый: виртуальные сети и VPN в конце
async function lanIps() {
  const main = await routeIp(), L = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) for (const a of list) {
    if (a.family !== 'IPv4' || a.internal || !PRIVATE.test(a.address)) continue;
    const virt = VIRTUAL.test(name) || a.netmask === '255.255.255.255' || a.address.startsWith('192.168.56.');
    L.push({ ip: a.address, name, virt, w: (virt ? -10 : 0) + (a.address === main ? 3 : 0) + (a.address.startsWith('192.168.') ? 4 : 0) });
  }
  return L.sort((a, b) => b.w - a.w);
}
const gameIp = async (cfg = readConfig()) => process.env.IP || cfg.ip || (await lanIps())[0]?.ip || null;
const getJson = (url, ms = 2500) => new Promise((s, j) => { const q = http.get(url, { timeout: ms }, r => { let b = ''; r.on('data', d => b += d); r.on('end', () => { try { s(JSON.parse(b)); } catch (e) { j(e); } }); }); q.on('error', j); q.on('timeout', () => q.destroy(new Error('нет ответа'))); });
const portBusy = port => new Promise(r => { const s = net.connect({ port, host: '127.0.0.1' }), done = v => { s.destroy(); r(v); }; s.on('connect', () => done(true)); s.on('error', () => done(false)); s.setTimeout(1500, () => done(false)); });
function portOwner(port) {
  if (WIN) return out('powershell', ['-NoProfile', '-Command', `(Get-Process -Id (Get-NetTCPConnection -State Listen -LocalPort ${port} -ErrorAction Stop)[0].OwningProcess).Name`]) || '';
  const r = out('lsof', ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN', '-Fpc']) || ''; return [/^c(.+)/m.exec(r)?.[1], /^p(\d+)/m.exec(r)?.[1]].filter(Boolean).join(', процесс ');
}
// macOS 15+: без разрешения «Локальная сеть» пакеты в домашнюю сеть не уходят
const lanDenied = () => new Promise(r => {
  if (!MAC) return r(false); const s = dgram.createSocket('udp4'), done = v => { try { s.close(); } catch { } r(v); };
  s.on('error', e => done(e.code === 'EHOSTUNREACH')); s.send(Buffer.from([0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 11, ...Buffer.from('_googlecast'), 4, ...Buffer.from('_tcp'), 5, ...Buffer.from('local'), 0, 0, 12, 0, 1]), 5353, '224.0.0.251', e => done(!!e && e.code === 'EHOSTUNREACH'));
});
const LAN_HINT = 'Разрешите доступ: «Системные настройки» → «Конфиденциальность и безопасность» → «Локальная сеть», включите программу, из которой запущена игра, и перезапустите её. Из программы «Терминал» (Играть.command) разрешение не нужно.';
// брандмауэр macOS: null – выключен или не мешает
function firewall() {
  if (!MAC) return null; const fw = '/usr/libexec/ApplicationFirewall/socketfilterfw', node = fs.realpathSync(process.execPath);
  if (!/enabled|State = [12]/i.test(out(fw, ['--getglobalstate']) || '')) return null;
  if (/block all.*enabled|State = 2/i.test((out(fw, ['--getblockall']) || '') + (out(fw, ['--getglobalstate']) || ''))) return { block: true, text: 'Брандмауэр macOS блокирует все входящие подключения, телефоны не зайдут. «Системные настройки» → «Сеть» → «Брандмауэр» → «Параметры»: снимите «Блокировать все входящие подключения».' };
  if (/\bblocked\b/i.test(out(fw, ['--getappblocked', node]) || '')) return { block: true, text: `Брандмауэр macOS не пускает телефоны. «Системные настройки» → «Сеть» → «Брандмауэр» → «Параметры»: для node поставьте «Разрешить входящие подключения» (${node}).` };
  return { block: false, text: 'Включён брандмауэр macOS. Если он спросит, можно ли программе node принимать входящие подключения, нажмите «Разрешить».' };
}

// ---------- процессы
const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const cmdline = pid => (WIN ? out('powershell', ['-NoProfile', '-Command', `(Get-CimInstance Win32_Process -Filter 'ProcessId=${+pid}').CommandLine`]) : out('ps', ['-ww', '-o', 'command=', '-p', String(+pid)])) || '';
// снять процесс вместе с потомками. На mac и linux свои процессы запускаются отдельной группой
function killTree(pid, sig = 'SIGTERM') {
  if (!pid) return; if (WIN) { spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' }); return; }
  try { process.kill(-pid, sig); } catch { try { process.kill(pid, sig); } catch { } }
}

// ---------- экраны и звук Mac
const profiler = type => { if (!MAC) return []; try { return JSON.parse(out('system_profiler', [type, '-json']))[type] || []; } catch { return []; } };
const macScreens = () => profiler('SPDisplaysDataType').flatMap(g => g.spdisplays_ndrvs || []).map(d => ({ name: d._name, internal: d.spdisplays_connection_type === 'spdisplays_internal', size: d._spdisplays_resolution || d._spdisplays_pixels || '' }));
// куда сейчас идёт звук и какие выходы есть у экранов
function macSound() {
  const L = profiler('SPAudioDataType').flatMap(g => g._items || []).filter(d => d.coreaudio_device_output).map(d => ({ name: d._name, now: d.coreaudio_default_audio_output_device === 'spaudio_yes', screen: /hdmi|displayport|airplay/i.test(d.coreaudio_device_transport || '') }));
  return { now: L.find(d => d.now) || null, screens: L.filter(d => d.screen) };
}

module.exports = { ROOT, at, WIN, MAC, CONFIG, KEY, hasKey, saveKey, LAN_HINT, exists, sleep, readConfig, which, out, findChrome, findPython, pyMissing, findOllama, ollamaUrl, memoryGb, pickModel, lanIps, gameIp, getJson, portBusy, portOwner, lanDenied, firewall, alive, cmdline, killTree, macScreens, macSound };
