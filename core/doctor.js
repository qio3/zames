// Проверка готовности: node core/doctor.js [--tv] [--json]
//   --tv    ещё и поискать телевизор в сети (ничего на нём не открывает)
//   --json  ответ для программы: {ok, ip, url, key: есть ли ключ DeepSeek, checks: [{id, state: ok | warn | bad, text, fix}]}
// Код выхода 0 – играть можно. «warn» игре не мешает: без озвучки идут субтитры, без песен – простая музыка, без ключа DeepSeek – заготовки вместо живых ответов.
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process'), E = require('./env.js'), { at, WIN, MAC, exists } = E;
const args = process.argv.slice(2), JSON_ = args.includes('--json'), cfg = E.readConfig(), PORT = +process.env.PORT || cfg.port || 2027, checks = [];
const SETUP = WIN ? 'powershell -ExecutionPolicy Bypass -File setup.ps1' : 'bash setup.sh', BREW = WIN ? 'winget install' : 'brew install';
const add = (id, state, text, fix) => { checks.push({ id, state, text, ...(fix && state !== 'ok' ? { fix } : {}) }); if (!JSON_) console.log(`${{ ok: '✓', warn: '!', bad: '✗' }[state]} ${text}${fix && state !== 'ok' ? `\n    → ${fix}` : ''}`); };
const json = (f, d = {}) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } }, has = f => { try { return fs.statSync(f).size > 1000; } catch { return false; } };

async function main() {
  // без этого игры не будет
  const major = +process.versions.node.split('.')[0]; add('node', major >= 20 ? 'ok' : 'bad', `Node.js ${process.versions.node}`, `нужен 20 или новее: ${BREW} ${WIN ? 'OpenJS.NodeJS.LTS' : 'node'}`);
  const mods = ['ws', 'three', 'qrcode'].filter(m => !exists(at('node_modules', m))); add('npm', mods.length ? 'bad' : 'ok', mods.length ? `Нет библиотек: ${mods.join(', ')}` : 'Библиотеки npm', 'npm install');
  const chrome = E.findChrome(cfg); add('chrome', chrome ? 'ok' : 'bad', chrome ? `Браузер: ${chrome}` : 'Chrome не найден', MAC ? 'brew install --cask google-chrome или https://www.google.com/chrome/' : 'https://www.google.com/chrome/');
  const game = await E.getJson(`http://127.0.0.1:${PORT}/status`).catch(() => null), busy = !game && await E.portBusy(PORT);
  add('port', busy ? 'bad' : 'ok', game ? `Игра уже запущена: часть ${game.part}, телефонов ${game.players}` : busy ? `Порт ${PORT} занят: ${E.portOwner(PORT) || 'другой программой'}` : `Порт ${PORT} свободен`, 'закройте эту программу или задайте другой "port" в config.json');
  const tts = new URL(process.env.TTS || cfg.tts || 'http://127.0.0.1:2031').port; if (!game && await E.portBusy(tts)) add('port-tts', 'warn', `Порт голоса ${tts} занят: ${E.portOwner(tts) || 'другой программой'}`, 'закройте эту программу или задайте "tts": "http://127.0.0.1:<другой порт>" в config.json');
  const ips = await E.lanIps(), ip = await E.gameIp(cfg); add('lan', ip ? 'ok' : 'bad', ip ? `Адрес для телефонов: http://${ip}:${PORT}` : 'Компьютер не в домашней сети', 'подключите Wi-Fi или кабель');
  const other = ips.filter(x => !x.virt && x.ip !== ip); if (other.length) add('lan-many', 'warn', `Сетей несколько, есть ещё ${other.map(x => `${x.ip} (${x.name})`).join(', ')}`, 'если телефоны не открывают игру, впишите нужный адрес в config.json: {"ip": "…"}');
  const fw = E.firewall(); if (MAC) add('firewall', fw ? fw.block ? 'bad' : 'warn' : 'ok', fw ? fw.text : 'Брандмауэр не мешает');

  // экран
  if (MAC) { const S = E.macScreens(), out = S.filter(s => !s.internal); add('screen', out.length ? 'ok' : 'warn', S.length ? `Экраны: ${S.map(s => `${s.name}${s.internal ? ' (встроенный)' : ''} ${s.size}`).join('; ')}` : 'Экраны не определились', 'для игры по HDMI подключите телевизор кабелем'); const a = E.macSound(); if (a.now) add('sound', out.length && a.screens.length && !a.now.screen ? 'warn' : 'ok', `Звук идёт в «${a.now.name}»`, `«Системные настройки» → «Звук» → «Выход» → «${a.screens[0]?.name}»`); }
  else if (WIN) { const n = E.out('powershell', ['-NoProfile', '-Command', 'Add-Type -AssemblyName System.Windows.Forms;([System.Windows.Forms.Screen]::AllScreens | % { "$($_.Bounds.Width)x$($_.Bounds.Height)" }) -join ", "']); add('screen', 'ok', `Экраны: ${n || 'не определились'}`); }

  // голос
  const ff = E.which('ffmpeg') && E.which('ffprobe'); add('ffmpeg', ff ? 'ok' : 'warn', ff ? 'ffmpeg' : 'Нет ffmpeg: не будет озвучки', `${BREW} ${WIN ? 'Gyan.FFmpeg' : 'ffmpeg'}`);
  const py = E.findPython(cfg.python), vpy = E.findPython(cfg.ttsPython || cfg.python), miss = E.pyMissing(vpy, ['edge_tts', 'aiohttp']), cast = E.pyMissing(py, ['pychromecast']);
  add('python', py ? 'ok' : 'warn', py ? `Python: ${py}` : 'Нет Python: не будет голоса и вывода на телевизор по Wi-Fi', SETUP);
  if (py) { add('voice-service', miss.length ? 'warn' : 'ok', miss.length ? `Ответы игроков не прочитать вслух, нет: ${miss.join(', ')}` : 'Чтение ответов вслух', SETUP); add('cast', cast.length ? 'warn' : 'ok', cast.length ? 'Нет pychromecast: игра не откроется на телевизоре по Wi-Fi' : 'Вывод на телевизор по Wi-Fi', SETUP); }
  const common = Object.keys(json(at('core/lines.json')));
  for (const n of fs.readdirSync(at('parts')).filter(n => n !== '0' && exists(at('parts', n, 'part.js')))) {
    const L = json(at('parts', n, 'lines.json')), keys = [...new Set([...common, ...Object.keys(L)])].filter(k => k !== '_voices'), voiced = l => keys.filter(k => has(at('parts', n, fs.existsSync(at('parts', n, 'vo')) ? 'vo' : 'voice', `${k}_${l}.mp3`))).length, v = voiced('ru'), en = voiced('en'), all = keys.length;
    add('voice-' + n, v >= all ? 'ok' : 'warn', `Часть ${n}: озвучено ${v} из ${all}${v ? '' : ', будут субтитры'}${en ? `, по-английски ${en}` : ''}`, `${!py ? 'python' : py.startsWith(at('core')) ? path.relative(E.ROOT, py) : path.basename(py)} core/gen.py ${n} --ru`);
    const T = (json(at('parts', n, 'songs.json')).tracks || []).map(t => t.id), m = T.filter(id => has(at('parts', n, 'music', id + '.mp3'))).length; add('music-' + n, m >= T.length ? 'ok' : 'warn', `Часть ${n}: песен ${m} из ${T.length}${m ? '' : ', будет простая музыка'}`, `node core/songs.js get (спросит пароль архива) или положить свои в parts/${n}/music`);
  }
  const fx = exists(at('core/sfx')) ? fs.readdirSync(at('core/sfx')).length : 0; add('sfx', fx ? 'ok' : 'warn', fx ? `Звуки: ${fx}` : 'Звуков нет, будут простые сигналы', 'входят в личный архив: node core/pack.js --share');

  // чем отвечают герои
  const key = E.hasKey(), bin = E.findOllama(), t = bin ? await E.getJson(E.ollamaUrl() + '/api/tags').catch(() => null) : null, models = t ? t.models.map(m => m.name) : bin ? installed(bin) : [];
  if (cfg.llm === false) add('llm', 'ok', 'Языковая модель выключена в config.json');
  else add('llm', key ? 'ok' : 'warn', key ? 'Ключ DeepSeek: есть' : `Ключ DeepSeek: нет, герои будут отвечать ${models.length ? 'местной моделью' : 'заготовками'}`, `человеку вставить ключ: при запуске в терминале игра спросит сама, или, когда она запущена, на странице http://127.0.0.1:${PORT}/key`);
  if (bin) add('ollama', models.length ? 'ok' : 'warn', models.length ? `Запасная модель без интернета: ${models.join(', ')}` : `Ollama есть, а модели нет, для этого компьютера подойдёт ${E.pickModel().model}`, `${SETUP} --local-llm`);

  // телевизор
  if (args.includes('--tv')) {
    if (await E.lanDenied()) add('lan-access', 'bad', 'macOS не пускает эту программу в домашнюю сеть', E.LAN_HINT);
    if (!cast.length && py) { const r = spawnSync(py, [at('core/cast.py'), '--list'], { encoding: 'utf8', windowsHide: true, timeout: 40000, env: { ...process.env, PYTHONUTF8: '1' } }), text = (r.stdout || '').trim(); add('tv', r.status === 0 ? 'ok' : 'bad', r.status === 0 ? text.replace(/\s*\n\s*/g, ' ') + (cfg.tvIp ? ` Выбран: ${cfg.tvName || cfg.tvIp}` : '') : 'Телевизора с Chromecast или Android TV не видно', 'включите телевизор, проверьте, что он в той же сети Wi-Fi, не в гостевой; запасной путь – открыть адрес игры с /tv в браузере телевизора'); }
  }
  const ok = !checks.some(c => c.state === 'bad');
  if (JSON_) console.log(JSON.stringify({ ok, ip, url: ip && `http://${ip}:${PORT}`, os: process.platform, key, models, checks }, null, 1));
  else console.log(ok ? `\nИграть можно: node core/start.js ${cfg.tvIp ? '--tv' : '--hdmi'}` : '\nИграть пока нельзя, исправьте отмеченное ✗.');
  process.exit(ok ? 0 : 1);
}
// модели, которые лежат на диске, когда Ollama не запущена
function installed(bin) {
  const dirs = [process.env.OLLAMA_MODELS, bin.startsWith(at('live')) && at('live/ollama/models'), path.join(require('os').homedir(), '.ollama/models')].filter(Boolean), r = [];
  for (const d of dirs) try { const lib = d + '/manifests/registry.ollama.ai/library'; for (const m of fs.readdirSync(lib)) for (const tag of fs.readdirSync(lib + '/' + m)) r.push(`${m}:${tag}`); } catch { }
  return [...new Set(r)];
}
main();
