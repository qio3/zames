// Запуск игры: node core/start.js [часть] [--hdmi | --tv | --window | --auto]
//   --hdmi    Chrome на весь внешний экран (по умолчанию)
//   --tv      невидимый Chrome, картинка уходит на Chromecast или Android TV по Wi-Fi
//   --window  обычное окно
//   --auto    --tv, если в config.json есть tvIp, иначе --hdmi
//   --stop    остановить запущенную игру
// При первом запуске спросит ключ DeepSeek, без него герои отвечают заготовками.
// Поднимает сервер, голос и сцену. Упавшее поднимается само, Ctrl+C гасит всё. Журналы: live/*.log
const fs = require('fs'), { spawn } = require('child_process');
const E = require('./env.js'), { at, WIN, MAC, sleep, exists } = E;

const args = process.argv.slice(2), has = a => args.includes(a), cfg = E.readConfig(), say = (...a) => console.log(...a);
if (has('--help') || has('-h')) { say(/^(\/\/.*\n)+/.exec(fs.readFileSync(__filename, 'utf8'))[0].replace(/^\/\/ /gm, '')); process.exit(); }
const odd = args.find(a => !/^\d+$/.test(a) && !['--hdmi', '--tv', '--window', '--auto', '--stop'].includes(a)); if (odd) { say(`Не знаю параметра ${odd}. Подсказка: node core/start.js --help`); process.exit(1); }
const MODE = ['tv', 'hdmi', 'window'].find(m => has('--' + m)) || (has('--auto') && cfg.tvIp ? 'tv' : 'hdmi'), part = args.find(a => /^\d+$/.test(a));
const PORT = +process.env.PORT || cfg.port || 2027, TTS = process.env.TTS || cfg.tts || 'http://127.0.0.1:2031', DP = process.env.DP || 9555, HOME = `http://127.0.0.1:${PORT}`;
// ключ из окружения достаётся только серверу, остальным программам он ни к чему
const KEYENV = process.env.DEEPSEEK_API_KEY; delete process.env.DEEPSEEK_API_KEY;
const RUN = at('live', `run-${PORT}.json`), kids = new Map(); let stop = false;
const status = () => E.getJson(HOME + '/status').catch(() => null);

// ---------- процессы
// поднимать заново, если упал. Сервер выходит с кодом 7, когда ведущий сменил часть
function keep(name, title, cmd, a, { env, ipc } = {}) {
  const logf = at('live', name + '.log'); let fails = 0; try { if (fs.statSync(logf).size > 3e6) fs.truncateSync(logf); } catch { }
  const run = () => {
    if (stop) return; const log = fs.openSync(logf, 'a'), t0 = Date.now();
    const k = spawn(cmd, a, { cwd: E.ROOT, stdio: ['ignore', log, log, ...(ipc ? ['ipc'] : [])], windowsHide: true, detached: !WIN, env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8', PYTHONUNBUFFERED: '1', ...env } });
    fs.closeSync(log); kids.set(name, k); note(); if (ipc) k.on('message', ipc);
    let over = false; const end = code => {
      if (over) return; over = true; kids.delete(name); if (stop) return; note(); fails = Date.now() - t0 < 15000 && code !== 7 ? fails + 1 : 0;
      if (fails === 3) say(`${title} не запускается, пробую дальше. Последнее в журнале live/${name}.log:\n  ${tail(logf)}`);
      setTimeout(run, code === 7 ? 200 : Math.min(2500 * Math.max(1, fails), 20000));
    };
    k.on('error', e => { fs.appendFileSync(logf, e.message + '\n'); end(-1); }); k.on('exit', end);
  };
  run();
}
const tail = f => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').slice(-2).join('\n  ').slice(0, 400); } catch { return ''; } };
// список своих процессов на случай, если запуск убьют без Ctrl+C
const note = () => { try { fs.writeFileSync(RUN, JSON.stringify({ pid: process.pid, kids: Object.fromEntries([...kids].map(([n, k]) => [n, k.pid])) })); } catch { } };
const OURS = { server: 'server.js', tts: 'ttsd.py', stage: 'stage.js', keep: 'keep.py', ollama: 'serve' };
// погасить остатки прошлого запуска; сам запуск, если он жив, не трогаем, пока не попросят
async function sweep(force) {
  let r; try { r = JSON.parse(fs.readFileSync(RUN, 'utf8')); } catch { return true; }
  if (E.alive(r.pid) && E.cmdline(r.pid).includes('start.js')) { if (!force) return false; if (!WIN) { process.kill(r.pid, 'SIGTERM'); for (let i = 0; i < 40 && E.alive(r.pid); i++) await sleep(200); } if (E.alive(r.pid)) E.killTree(r.pid, 'SIGKILL'); }
  for (const [n, pid] of Object.entries(r.kids || {})) if (E.alive(pid) && E.cmdline(pid).includes(OURS[n] || '\0')) E.killTree(pid);
  fs.rmSync(RUN, { force: true }); await sleep(500); return true;
}
async function bye(code = 0) {
  if (stop) { for (const k of kids.values()) E.killTree(k.pid, 'SIGKILL'); process.exit(code); } // второй Ctrl+C – сразу
  stop = true; say('\nОстанавливаю…'); const all = [...kids.values()], left = () => all.filter(k => k.exitCode === null && k.signalCode === null);
  for (const [n, k] of kids) if (WIN && n === 'stage' && k.connected) k.send('stop'); else E.killTree(k.pid);
  for (let i = 0; i < 40 && left().length; i++) await sleep(100);
  for (const k of left()) E.killTree(k.pid, 'SIGKILL');
  if (!WIN) for (const k of all) try { process.kill(-k.pid, 'SIGKILL'); } catch { } // и потомков, которые задержались в группе процесса
  fs.rmSync(RUN, { force: true }); process.exit(code);
}

// ---------- голос
function voice() {
  const py = E.findPython(cfg.ttsPython || cfg.python), miss = E.pyMissing(py, ['aiohttp', 'edge_tts']);
  if (!py || miss.length || !E.which('ffmpeg')) return say(`Ответы игроков будут только текстом: нет ${!py ? 'Python' : miss.length ? miss.join(', ') : 'ffmpeg'}. Поставить: ${SETUP}`);
  const late = E.pyMissing(py, ['piper', 'torch']); if (late.length) say('Ставлю местный голос, чтобы фразы звучали без интернета: один раз, в фоне, 5–10 минут. Играть можно сразу.');
  keep('tts', 'Голос', py, [at('core/ttsd.py')], { env: { P: new URL(TTS).port || '80' } });
}

// ---------- чем отвечают герои: DeepSeek по ключу, без ключа – местная модель, если она установлена, иначе заготовки
const TTY = process.stdin.isTTY && process.stdout.isTTY, SILENT = cfg.llm === false || process.env.NOLLM; // модель не нужна, про ключ не спрашивать
// ключ спрашиваем один раз и только у человека в терминале; вместо символов точки
const askKey = () => new Promise(done => {
  const I = process.stdin; if (SILENT || E.hasKey() || !TTY) return done();
  say('Герои отвечают живыми фразами через DeepSeek. Имена и фразы игроков уходят туда; без ключа – нет, герои отвечают заготовками.'); const ask = 'Вставь ключ DeepSeek (Enter – играть без него): '; let v = '';
  const end = () => { I.setRawMode(false); I.pause(); I.off('data', on); process.stdout.write('\n'); }, on = d => {
    for (const c of d.replace(/\x1b\[20[01]~/g, '')) {
      if (c === '\x03') { end(); return process.exit(130); }
      if (c === '\r' || c === '\n') {
        const key = v.trim(); v = ''; if (!key) { end(); return done(); }
        if (/^sk-[\w-]{16,}$/.test(key)) { end(); E.saveKey(key); say('Ключ сохранён в live/deepseek.key, больше не спрошу.'); return done(); }
        process.stdout.write('\nНа ключ не похоже: он начинается с sk-. Ещё раз.\n' + ask);
      } else if (c === '\x7f' || c === '\b') { if (v) { v = v.slice(0, -1); process.stdout.write('\b \b'); } } else if (c >= ' ') { v += c; process.stdout.write('•'); }
    }
  };
  process.stdout.write(ask); I.setEncoding('utf8'); I.setRawMode(true); I.resume(); I.on('data', on);
});
async function model() {
  if (SILENT) return; if (E.hasKey() || KEYENV) return;
  const url = E.ollamaUrl(), up = () => E.getJson(url + '/api/tags').catch(() => null), bin = E.findOllama();
  if (!TTY) say(`Ключа DeepSeek нет, герои будут отвечать ${bin ? 'местной моделью' : 'заготовками'}. Открой на этом компьютере ${HOME}/key и вставь ключ.`);
  if (!bin || await up()) return;
  const own = bin.startsWith(at('live')) && exists(at('live/ollama/models')) ? { OLLAMA_MODELS: at('live/ollama/models') } : {};
  keep('ollama', 'Местная модель', bin, ['serve'], { env: { OLLAMA_HOST: new URL(url).host, OLLAMA_KEEP_ALIVE: '2h', ...own } });
}

// ---------- телевизор
const py = a => new Promise(r => { const P = E.findPython(cfg.python); if (!P) return r({ code: 4, text: 'Нет Python.' }); const k = spawn(P, a, { cwd: E.ROOT, windowsHide: true, detached: !WIN, env: { ...process.env, PORT: String(PORT), PYTHONUTF8: '1' } }); let b = ''; kids.set('cast', k); k.stdout.on('data', d => b += d); k.stderr.on('data', d => b += d); const end = code => { kids.delete('cast'); r({ code, text: b.trim() }); }; k.on('error', () => end(4)); k.on('exit', end); });
async function television(ip) {
  let told = '', cast = false; const seen = async () => !!(await status())?.screens.length, hand = `Можно и без этого: откройте в браузере телевизора http://${ip}:${PORT}/tv`;
  for (let i = 0; !stop && !await seen(); i++) {
    const { code, text } = await py([at('core/cast.py')]); if (stop) return;
    if (text && text !== told) say(told = text); if (code === 4) return say(hand); // без pychromecast повторять незачем
    if (code !== 0) { if (!i) say(hand + '\nИщу дальше сам…'); for (let j = 0; j < 20 && !stop && !await seen(); j++) await sleep(1000); continue; }
    cast = true; for (let j = 0; j < 30 && !stop && !await seen(); j++) await sleep(1000);
    if (!stop && !await seen()) say(`Телевизор открыл страницу, но до компьютера не достучался. Проверьте: одна и та же сеть Wi-Fi, не гостевая${MAC ? '; брандмауэр в «Системные настройки» → «Сеть» не блокирует node' : '; брандмауэр Windows разрешает node'}.`);
  }
  if (stop) return; say('Картинка на телевизоре.'); if (!cast) return; const P = E.findPython(cfg.python); if (P) keep('keep', 'Слежение за телевизором', P, [at('core/keep.py')], { env: { PORT: String(PORT) } });
}

// ---------- экран
let shown = '', soundTold = false, brokenTold = false, gpuTold = 0;
function fromStage(m) {
  if (m.broken !== undefined) { if (!brokenTold) say(`Chrome не запускается (код ${m.broken}), пробую дальше. Проверьте, открывается ли он сам, и обновите его.`); brokenTold = true; return; }
  if (m.gpu === '' && ++gpuTold === 3) say('Chrome не видит видеокарту, 3D-игр не будет. Обновите Chrome и перезагрузите компьютер.');
  if (m.gpu && /swiftshader|llvmpipe|basic render/i.test(m.gpu) && !gpuTold++) say('Chrome рисует без видеокарты, игра будет тормозить. В настройках Chrome включите аппаратное ускорение.');
  if (m.closed) return MODE === 'tv' ? null : say('Окно с игрой закрыли, открываю снова. Остановить игру: Ctrl+C');
  if (MODE !== 'hdmi' || !m.ready || !m.screen) return; const s = m.screen, key = s.name + s.width; if (key === shown) return; shown = key;
  say(`Экран: ${s.name || 'основной'}, ${s.width}×${s.height}${m.screens.length > 1 ? `. Другой: "screen": "часть названия" в config.json (есть ещё ${m.screens.filter(x => x.left !== s.left || x.top !== s.top).map(x => x.name || x.width + '×' + x.height).join(', ')})` : ''}`);
  if (m.screens.length < 2 && s.internal) return say('Внешний экран не подключён. Вставьте кабель HDMI: игра переедет на телевизор сама. Если телевизор повторяет экран компьютера, так тоже можно играть.');
  const a = MAC && !soundTold ? E.macSound() : null; if (a && a.now && !a.now.screen) { soundTold = true; say(`Звук идёт в «${a.now.name}». Чтобы шёл в телевизор: «Системные настройки» → «Звук» → «Выход»${a.screens.length ? ` → «${a.screens[0].name}»` : ''}.`); }
}

// ---------- обновление: свежая версия из репозитория при каждом запуске. Есть свои правки или нет сети – играем на том, что есть
async function update() {
  if (process.env.NOUPDATE || !exists(at('.git')) || !E.which('git')) return false; const git = (...a) => new Promise(r => { const k = spawn('git', a, { cwd: E.ROOT, windowsHide: true, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' } }); let b = ''; k.stdout.on('data', d => b += d); const t = setTimeout(() => E.killTree(k.pid), 30000); k.on('error', () => { clearTimeout(t); r(null); }); k.on('exit', c => { clearTimeout(t); r(c === 0 ? b.trim() : null); }); });
  await git('checkout', '-q', '--', ':(glob)parts/*/vo/**'); if (await git('status', '--porcelain', '-uno')) return false; /* озвучку могла переписать установка; остальное – чьи-то правки, их не трогаем */
  const was = await git('rev-parse', 'HEAD'); if (await git('pull', '-q', '--ff-only') === null) { say('Обновление не скачалось, играем на прежней версии.'); return false; } const now = await git('rev-parse', 'HEAD'); if (!was || was === now) return false;
  const diff = await git('diff', '--name-only', was, now) || ''; say('Игра обновилась до свежей версии.'); if (/package-lock\.json/.test(diff)) await new Promise(r => { const k = spawn(WIN ? 'npm.cmd' : 'npm', ['install', '--no-audit', '--no-fund'], { cwd: E.ROOT, windowsHide: true, shell: WIN, stdio: 'ignore' }); k.on('exit', r); k.on('error', r); }); return /^core\//m.test(diff);
}
// ---------- история прошлых партий: забрать из репозитория, а с этого компьютера, если включено, отправить. Сети нет – играем с тем, что есть
const history = () => process.env.NOHISTORY ? null : new Promise(done => { const k = spawn(process.execPath, [at('core/history.js')], { cwd: E.ROOT, windowsHide: true }); let b = ''; k.stdout.on('data', d => b += d); const t = setTimeout(() => { E.killTree(k.pid); done(); }, 25000), end = () => { clearTimeout(t); if (b.trim()) say(b.trim()); done(); }; k.on('error', end); k.on('exit', end); });
const songs = () => fs.readdirSync(at('parts')).some(n => { try { return fs.readdirSync(at('parts', n, 'music')).some(f => f.endsWith('.mp3')); } catch { return false; } });

// ---------- запуск
const SETUP = WIN ? 'powershell -ExecutionPolicy Bypass -File setup.ps1' : 'bash setup.sh';
async function main() {
  fs.mkdirSync(at('live'), { recursive: true });
  if (has('--stop')) { say(exists(RUN) ? 'Останавливаю…' : 'Игра не запущена.'); await sweep(true); return process.exit(); }
  if (+process.versions.node.split('.')[0] < 20) { say(`Нужен Node.js 20 или новее, сейчас ${process.version}. Поставить: ${SETUP}`); return process.exit(1); }
  if (!exists(at('node_modules/ws')) || !exists(at('node_modules/three'))) { say(`Не установлены библиотеки. Выполните: ${SETUP} (или npm install)`); return process.exit(1); }
  if (part && !exists(at('parts', part, 'part.js'))) { say(`Части ${part} нет. Есть: ${fs.readdirSync(at('parts')).filter(n => n !== '0').join(', ')}`); return process.exit(1); }
  const chrome = E.findChrome(cfg); if (!chrome) { say(`Не найден Chrome. Поставьте с https://www.google.com/chrome/${MAC ? ' или командой: brew install --cask google-chrome' : ''}. Если он лежит в необычном месте, впишите путь в config.json: {"chrome": "…"}`); return process.exit(1); }
  if (!await sweep()) { say('Игра уже запущена. Остановить: node core/start.js --stop'); return process.exit(1); }
  if (await E.portBusy(PORT)) { const who = E.portOwner(PORT); say(`Порт ${PORT} занят${who ? ` (${who})` : ''}. Закройте эту программу или поменяйте "port" в config.json.`); return process.exit(1); }

  if (!process.env.UPDATED && await update().catch(e => say('Обновление не удалось, играем на прежней версии: ' + e.message))) { const k = spawn(process.execPath, [__filename, ...args], { stdio: 'inherit', env: { ...process.env, UPDATED: '1', ...(KEYENV ? { DEEPSEEK_API_KEY: KEYENV } : {}) } }); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.removeAllListeners(s), process.on(s, () => { }); k.on('exit', c => process.exit(c ?? 0)); return; } // запускаем уже обновлённый код
  if (!KEYENV) await askKey();
  if (part) fs.writeFileSync(at('live/part.txt'), part);
  if (MAC) { const c = spawn('caffeinate', ['-dims', '-w', String(process.pid)], { stdio: 'ignore' }); c.on('error', () => { }); kids.set('caffeinate', c); } // Mac не уснёт, пока идёт игра
  const ip = await E.gameIp(cfg), env = { PORT: String(PORT), TTS, ...(ip ? { IP: ip } : {}), ...(KEYENV ? { DEEPSEEK_API_KEY: KEYENV } : {}) };
  await history(); keep('server', 'Сервер игры', process.execPath, [at('core/server.js')], { env }); voice();
  let s = null; for (let i = 0; i < 60 && !s && !stop; i++) { await sleep(300); s = await status(); } if (stop) return;
  if (!s) { say(`Сервер не ответил. Журнал live/server.log:\n  ${tail(at('live/server.log'))}`); return bye(1); }

  let head = {}; try { head = require(at('parts', s.part, 'part.js')).head; } catch { }
  say(`\nЗамес, часть ${s.part}${head.sub ? `: ${head.sub.ru || head.sub}` : ''}`);
  say(ip ? `Телефоны: http://${ip}:${PORT} (в той же сети Wi-Fi, что и этот компьютер)` : 'Компьютер не в домашней сети: телефоны не подключатся. Подключите Wi-Fi и перезапустите игру.');
  const fw = E.firewall(); if (fw) say(fw.text);
  model(); if (require('./songs.js').missing()) say(`${songs() ? 'Есть новые песни и картинки-мемы' : 'Песен и картинок-мемов нет, играет простая музыка'}. Скачать: node core/songs.js get (спросит пароль архива)`);
  say('Остановить: Ctrl+C\n');
  keep('stage', 'Сцена', process.execPath, [at('core/stage.js'), HOME + '/stage.html', String(DP), '--' + MODE], { ipc: fromStage });
  if (MODE === 'tv') { say('Готовлю картинку для телевизора…'); for (let i = 0; i < 120 && !stop && !(await status())?.stage; i++) await sleep(500); await sleep(2500); if (!stop) television(ip); }
}
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => bye());
for (const s of [process.stdout, process.stderr]) s.on('error', () => { }); // окно терминала закрыли: писать некуда, но остановить всё надо
main();
