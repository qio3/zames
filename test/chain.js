// Проверка запуска целиком, без людей и телевизора: node test/chain.js [--tv | --hdmi | --window] [--part 4] [--sec 90] [--faketv] [--screen <имя>] [--out <папка>] [--no-voice]
// Запускает core/start.js на свободных портах, подключает ботов, для --tv открывает приёмник /tv в невидимом Chrome.
// Проверяет: телефоны подключились, дошли до мини-игры, поток 1920×1080 идёт, ошибок в сцене нет, голос отвечает, после Ctrl+C процессов не осталось.
// Снимки и журналы: test/out/chain-<режим>/. Сохранения настоящей игры не трогает. Код выхода 0 – всё хорошо.
const fs = require('fs'), path = require('path'), { spawn, execFileSync } = require('child_process'), { WebSocket } = require('ws');
const E = require('../core/env.js'), { at, sleep, WIN, MAC, getJson } = E, args = process.argv.slice(2), opt = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const MODE = args.includes('--hdmi') ? 'hdmi' : args.includes('--window') ? 'window' : 'tv', PART = opt('--part', '4'), SEC = +opt('--sec', 90), FAKE = args.includes('--faketv'), OUT = at('test/out', opt('--out', 'chain-' + MODE));
const res = [], check = (name, ok, note = '') => { res.push(!!ok); console.log(`${ok ? '✓' : '✗'} ${name}${note !== '' ? ': ' + note : ''}`); return !!ok; }, kids = [];
const free = () => new Promise(r => { const s = require('net').createServer(); let p = 2401 + Math.floor(Math.random() * 48); s.on('error', () => r(free())); s.listen(p, '127.0.0.1', () => s.close(() => r(p))); });
const until = async (f, sec, step = 500) => { for (const t = Date.now(); Date.now() - t < sec * 1000; await sleep(step)) { const v = await f().catch(() => null); if (v) return v; } return null; };

async function tab(port, match) { // вкладка по протоколу отладки
  const t = await until(async () => (await getJson(`http://127.0.0.1:${port}/json`)).find(t => t.type === 'page' && t.url.includes(match)), 40); if (!t) throw Error('нет вкладки ' + match);
  const w = new WebSocket(t.webSocketDebuggerUrl, { maxPayload: 1e8 }), wait = {}; let id = 0; await new Promise((r, j) => { w.on('open', r); w.on('error', j); }); w.on('message', m => { const d = JSON.parse(m); if (d.id) wait[d.id]?.(d.result || d.error); });
  const cdp = (method, params = {}) => new Promise(r => { wait[++id] = r; w.send(JSON.stringify({ id, method, params })); setTimeout(r, 20000, {}).unref(); });
  return { cdp, ev: async x => (await cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true })).result?.value, shot: async f => { const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 75 }); if (r.data) fs.writeFileSync(path.join(OUT, f), Buffer.from(r.data, 'base64')); } };
}
function browser(port, url, size) { const k = spawn(E.findChrome(), ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + at('live', 'test-prof' + port), '--window-size=' + size, '--force-device-scale-factor=1', '--no-first-run', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--use-mock-keychain', '--disable-features=WebRtcHideLocalIpsWithMdns', ...(WIN ? ['--use-angle=d3d11'] : []), url], { stdio: 'ignore' }); kids.push(k); return k; }
// первый игрок – ведущий: начинает игру и проматывает всё до мини-игры, что бы ни стояло в программе
function host(port) { let s = null, id = null, go = false; const w = new WebSocket('ws://127.0.0.1:' + port), tx = o => w.readyState === 1 && w.send(JSON.stringify(o)); w.on('error', () => { }); w.on('open', () => tx({ t: 'join', name: 'Ведущий', emoji: '🎩', lang: 'ru' })); w.on('message', r => { const m = JSON.parse(r); if (m.t === 'me') id = m.id; if (m.t === 's') s = m.s; if (m.t === 'role' || m.t === 'prep') setTimeout(() => tx({ t: 'act', a: 'ready' }), 500); }); setInterval(() => { if (go && s && !['mini', 'lobby', 'podium'].includes(s.phase)) tx({ t: 'skip' }); }, 2500).unref(); return { start: () => { go = true; tx({ t: 'start', from: 0 }); }, close: () => w.close() }; }
const KNOWN = /setValueAtTime.*non-finite/; // простая музыка без песен иногда берёт ноту мимо, на игру не влияет
const all = () => WIN ? '' : execFileSync('ps', ['-axww', '-o', 'pid=,command='], { encoding: 'utf8' });

async function main() {
  fs.mkdirSync(OUT, { recursive: true }); const [PORT, TP, DP, RP, PP, FP] = [await free(), await free(), await free(), await free(), await free(), await free()]; if (new Set([PORT, TP, DP, RP, PP, FP]).size < 6) return main();
  const save = path.join(OUT, 'save.json'); for (const f of [save, save + '.people']) fs.rmSync(f, { force: true }); const logs = ['server', 'tts', 'stage', 'ollama', 'keep'].map(n => at('live', n + '.log')); for (const f of logs) fs.rmSync(f, { force: true });
  let loaded = null; // что велели открыть поддельному телевизору
  const env = { ...process.env, PORT, DP, TTS: 'http://127.0.0.1:' + TP, SAVE: save, STAT: 4000, NOTREE: 1, TV_WAIT: 0 };
  if (FAKE) { // на раннере ищем телевизор по-настоящему, по mDNS (порт 8009: с другим портом это группа колонок); дома – только локально, чтобы не тронуть свой
    const py = E.findPython(), mdns = !!process.env.CI, k = spawn(py, [at('test/faketv.py'), mdns ? 8009 : FP, ...(mdns ? ['--mdns'] : [])], { env: { ...process.env, PYTHONUTF8: 1 } }); kids.push(k); let up = false; k.stderr.on('data', d => process.stdout.write('faketv: ' + d)); k.stdout.on('data', d => { const s = String(d); fs.appendFileSync(path.join(OUT, 'faketv.log'), s); if (s.includes('READY')) up = true; const m = /LOAD (\S+)/.exec(s); if (m) loaded = m[1]; }); await until(async () => up, 20);
    if (mdns) delete env.TV_WAIT; else env.TV_IP = '127.0.0.1:' + FP;
  }
  const partWas = E.exists(at('live/part.txt')) ? fs.readFileSync(at('live/part.txt')) : null, cfgWas = E.exists(E.CONFIG) ? fs.readFileSync(E.CONFIG, 'utf8') : null, outf = fs.openSync(path.join(OUT, 'start.log'), 'w'), game = spawn(process.execPath, [at('core/start.js'), PART, '--' + MODE], { cwd: E.ROOT, env, stdio: ['ignore', outf, outf], detached: !WIN }); let over = false; game.on('exit', () => over = true);
  const llmUp = () => getJson(E.ollamaUrl() + '/api/tags'), llmWas = await llmUp().catch(() => null);
  const status = () => getJson(`http://127.0.0.1:${PORT}/status`);
  try {
    if (!check('сервер и сцена поднялись', await until(async () => over ? 'x' : (await status()).stage, 75) === true)) return;
    const stage = await tab(DP, '/stage.html');
    if (MODE === 'tv') {
      if (FAKE) { await until(async () => loaded, 60); check('core/cast.py нашёл телевизор и открыл на нём игру', loaded && new URL(loaded).port === String(PORT) && loaded.includes('/tv'), loaded ? 'адрес передан' : 'нет'); }
      browser(RP, loaded || `http://127.0.0.1:${PORT}/tv`, '1920,1080');
    }
    browser(PP, `http://127.0.0.1:${PORT}/`, '390,844');
    const tv = MODE === 'tv' ? await tab(RP, '/tv') : null, phone = await tab(PP, `:${PORT}/`); await sleep(2500); await phone.shot('phone-join.jpg');
    const lead = host(PORT); await sleep(600); const bots = spawn(process.execPath, [at('test/bots.js'), PORT, 4, 'x'], { cwd: E.ROOT, env: { ...process.env, PART }, stdio: ['ignore', fs.openSync(path.join(OUT, 'bots.log'), 'w'), 'ignore'] }); kids.push(bots);
    let n = 0; await until(async () => (n = Math.max(n, (await status()).players)) >= 5, 20); check('телефоны подключились', n >= 5, n); await stage.shot('1-lobby.jpg'); lead.start();
    const vid = () => tv.ev('(()=>{const v=document.getElementById("v"),q=v.getVideoPlaybackQuality();return {w:v.videoWidth,h:v.videoHeight,n:q.totalVideoFrames,t:v.currentTime}})()').then(x => x || { w: 0, h: 0, n: 0 });
    if (tv) { const a = await until(async () => { const x = await vid(); return x.w ? x : null; }, 30); await sleep(5000); const b = await vid(); check('поток доходит до приёмника', a && b.n > a.n, `${b.w}×${b.h}, ${((b.n - (a?.n || 0)) / 5).toFixed(0)} кадр/с`); }
    const seen = new Set(); let mini = false; await until(async () => { const p = (await status()).phase; if (!seen.has(p)) { seen.add(p); await sleep(1800); if (seen.size < 9) await (tv || stage).shot(`2-${String(seen.size).padStart(2, '0')}-${p.replace(/\W+/g, '-')}.jpg`); } return mini = p.startsWith('mini/'); }, SEC);
    check('дошли до мини-игры', mini, [...seen].join(' → ')); if (mini) { await sleep(12000); await stage.shot('3-mini-stage.jpg'); if (tv) await tv.shot('3-mini-tv.jpg'); await phone.shot('3-mini-phone.jpg'); }
    if (tv) { const v = await until(async () => { const x = await vid(); return x.w === 1920 && x.h === 1080 ? x : null; }, 15) || await vid(); check('поток 1920×1080', v.w === 1920 && v.h === 1080, `${v.w}×${v.h}`); }
    const win = await stage.ev('[innerWidth,innerHeight,screen.width,screen.height,devicePixelRatio,document.getElementById("three").width]') || []; if (MODE === 'tv') check('сцена рисуется 1920×1080', win[0] === 1920 && win[1] === 1080 && win[5] === 1920, win.join(' ')); if (MODE === 'hdmi') check('сцена на весь экран, без рамок', win[0] === win[2] && win[3] - win[1] < 60, `страница ${win[0]}×${win[1]}, экран ${win[2]}×${win[3]}, плотность ${win[4]}`); if (opt('--screen')) { const l = (fs.readFileSync(path.join(OUT, 'start.log'), 'utf8').match(/^Экран: .*/m) || ['экран не назван'])[0]; check('игра на внешнем экране', l.includes(opt('--screen')), l); } if (MODE === 'window') check('сцена в окне', win[0] > 800, win.slice(0, 4).join(' '));
    if (SEEN() && MAC) { try { const sc = execFileSync('system_profiler', ['SPDisplaysDataType', '-json'], { encoding: 'utf8' }); fs.writeFileSync(path.join(OUT, 'displays.json'), sc); const k = (sc.match(/"_spdisplays_displayID"/g) || [1]).length; execFileSync('screencapture', ['-x', ...Array.from({ length: k }, (_, i) => path.join(OUT, `screen-${i + 1}.png`))]); } catch (e) { console.log('screencapture:', e.message.slice(0, 200)); } }
    if (!E.hasKey() && !process.env.NOLLM && (E.findOllama() || llmWas)) { const t = await until(llmUp, 15); check('местная модель запущена', t && t.models.length, t ? t.models.map(m => m.name).join(', ') : 'нет ответа'); }
    if (!args.includes('--no-voice')) {
      const r = await until(async () => { const x = await getJson(`http://127.0.0.1:${TP}/read?` + new URLSearchParams({ t: 'Коза съела салат и ушла гулять', v: 'goat', p: PART }), 20000); return x.url ? x : null; }, 40); let size = 0; if (r && r.url) { const b = Buffer.from(await (await fetch(`http://127.0.0.1:${PORT}${r.url}`)).arrayBuffer()); size = b.length; fs.writeFileSync(path.join(OUT, 'goat.mp3'), b); }
      check('голос /read?v=goat отдаёт mp3', size > 3000 && r.dur > .5, r ? `${size} байт, ${r.dur} с` : 'нет ответа');
    }
    const lines = fs.readFileSync(at('live/stage.log'), 'utf8').split('\n').filter(l => /^(ERR|EXC)|вкладка упала|chrome exit/.test(l)), bad = lines.filter(l => !KNOWN.test(l)); if (lines.length > bad.length) console.log(`! известная ошибка простой музыки: ${lines.length - bad.length} раз`); check('в сцене нет ошибок', !bad.length, bad.slice(0, 5).join(' | ')); const se = fs.readFileSync(at('live/server.log'), 'utf8').split('\n').filter(l => /^(ERR|REJ)/.test(l)); check('на сервере нет ошибок', !se.length, se.slice(0, 3).join(' | '));
    console.log('сцена:', (fs.readFileSync(at('live/stage.log'), 'utf8').match(/^win .*/m) || [''])[0]); if (tv) console.log('поток:', fs.readFileSync(at('live/stage.log'), 'utf8').trim().split('\n').filter(l => /fps/.test(l)).pop() || '-');
  } finally {
    const run = (() => { try { return JSON.parse(fs.readFileSync(at('live', `run-${PORT}.json`), 'utf8')); } catch { return { kids: {} }; } })(), t = Date.now();
    if (!over) { if (WIN) execFileSync(process.execPath, [at('core/start.js'), '--stop'], { env, stdio: 'ignore' }); else process.kill(game.pid, 'SIGINT'); await until(async () => over, 12, 200); }
    const ours = () => [...Object.entries(run.kids).filter(([, p]) => E.alive(p)).map(x => x[0]), ...all().split('\n').filter(l => l.includes(at('live', 'prof' + DP)) || (l.includes(at('core')) && !l.includes('test/'))).map(l => l.trim().slice(0, 120))]; let left = ours(); for (let i = 0; i < 15 && left.length; i++) { await sleep(200); left = ours(); }
    if (!llmWas && await llmUp().catch(() => null)) left.push('ollama');
    check('после Ctrl+C процессов не осталось', over && !left.length, left.join(' | ') || `${((Date.now() - t) / 1000).toFixed(1)} с`);
    if (partWas) fs.writeFileSync(at('live/part.txt'), partWas);
    for (const k of kids) k.kill('SIGKILL'); for (const f of logs) if (E.exists(f)) fs.copyFileSync(f, path.join(OUT, path.basename(f))); if (FAKE && cfgWas === null) { if (E.exists(E.CONFIG)) check('выбор телевизора записан в config.json', /"tvIp"/.test(fs.readFileSync(E.CONFIG, 'utf8'))); fs.rmSync(E.CONFIG, { force: true }); } else if (cfgWas !== null) fs.writeFileSync(E.CONFIG, cfgWas);
  }
}
setTimeout(() => { console.log('✗ проверка зависла'); process.exit(1); }, (SEC * 2 + 240) * 1000).unref();
const SEEN = () => MODE !== 'tv';
main().catch(e => { console.log(e); res.push(false); }).then(() => { const ok = res.length > 3 && res.every(Boolean); console.log(ok ? 'Всё работает.' : `Не прошло проверок: ${res.filter(x => !x).length}`); process.exit(ok ? 0 : 1); });
