// Сцена в Chrome: node core/stage.js [адрес] [порт отладки] [--tv | --hdmi | --window]
//   --tv      невидимый Chrome: вкладка захватывается и уходит на телевизор (по умолчанию)
//   --hdmi    на весь внешний экран, без рамок; внешнего нет – на основной
//   --window  обычное окно
// Окружение: CHROME – путь к браузеру, CHROME_FLAGS – добавить флаги, ANGLE – чем рисовать, SCREEN – какой экран (номер или часть названия), STAT – как часто писать статистику, мс.
const { WebSocket } = require('ws'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const { at, WIN, MAC, sleep, readConfig, findChrome, getJson, alive, cmdline, killTree } = require('./env.js');

const args = process.argv.slice(2), [URL_ = 'http://127.0.0.1:2027/stage.html', DP = 9555] = args.filter(a => !a.startsWith('--'));
const MODE = args.includes('--hdmi') ? 'hdmi' : args.includes('--window') ? 'window' : 'tv', SEEN = MODE !== 'tv';
const cfg = readConfig(), PROF = at('live', 'prof' + DP), PIDF = PROF + '.pid', ORIGIN = new URL(URL_).origin;
const tell = o => { if (process.send) process.send(o); }; // сообщения для start.js
let chrome = null, page = null, stop = false, fails = 0, noGpu = 0;

// ---------- флаги
const ANGLE = process.env.ANGLE || (MAC ? 'metal' : WIN ? 'd3d11' : '');
const FLAGS = [
  '--remote-debugging-port=' + DP, '--user-data-dir=' + PROF, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-crash-restore-bubble',
  // картинка ровно 1920×1080, даже если экран Retina
  '--force-device-scale-factor=1', '--hide-scrollbars', ...(ANGLE ? ['--use-angle=' + ANGLE] : []), '--enable-gpu', '--ignore-gpu-blocklist',
  // видеодрайвер сбросился – следующая сцена всё равно нарисуется
  '--disable-domain-blocking-for-3d-apis', '--disable-gpu-process-crash-limit',
  // звук и захват вкладки без кликов
  '--autoplay-policy=no-user-gesture-required', '--auto-accept-this-tab-capture',
  // не засыпать в фоне
  '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows',
  // MediaRouter ищет Chromecast и из-за этого macOS поверх игры спрашивает доступ к локальной сети
  '--disable-features=WebRtcHideLocalIpsWithMdns,CalculateNativeWinOcclusion,GlobalMediaControls,Translate,MediaRouter,DialMediaRouteProvider',
  ...(MAC ? ['--use-mock-keychain'] : []), // иначе новый профиль спросит доступ к связке ключей
  ...(SEEN ? ['--window-size=1280,720', '--app=' + URL_] : ['--headless=new', '--window-size=1920,1080', URL_]),
  ...(process.env.CHROME_FLAGS || '').split(/\s+(?=--)/).filter(Boolean),
];

// ---------- прошлый Chrome этой же игры: его выдаёт наш профиль
async function killOld() {
  try { // Chrome пишет в профиль порт и ключ отладки: если на порту отвечает тот же ключ, это он
    const [port, key] = fs.readFileSync(path.join(PROF, 'DevToolsActivePort'), 'utf8').trim().split('\n'), v = await getJson(`http://127.0.0.1:${port}/json/version`, 1500);
    if (v.webSocketDebuggerUrl.endsWith(key)) { const w = new WebSocket(v.webSocketDebuggerUrl); await new Promise((r, j) => { w.on('open', r); w.on('error', j); }); w.send('{"id":1,"method":"Browser.close"}'); await Promise.race([new Promise(r => w.on('close', r)), sleep(4000)]); await sleep(400); }
  } catch { }
  const pids = []; try { pids.push(+fs.readFileSync(PIDF, 'utf8')); } catch { } try { pids.push(+fs.readlinkSync(path.join(PROF, 'SingletonLock')).split('-').pop()); } catch { }
  for (const pid of new Set(pids)) if (pid && alive(pid) && cmdline(pid).includes(PROF)) { killTree(pid, 'SIGKILL'); await sleep(500); }
  fs.rmSync(PIDF, { force: true });
}

// без подсказки «Перевести страницу?» поверх игры: флагом она больше не выключается
function prefs() {
  const f = path.join(PROF, 'Default/Preferences'); let p = {}; try { p = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { }
  if (p.translate?.enabled === false) return; p.translate = { ...p.translate, enabled: false }; fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(p));
}

// ---------- управление вкладкой через протокол отладки
async function connect() {
  let tab; for (let i = 0; i < 80 && !tab && chrome; i++) { await sleep(300); try { tab = (await getJson(`http://127.0.0.1:${DP}/json`)).find(t => t.type === 'page' && t.url.startsWith(ORIGIN)); } catch { } }
  if (!tab) throw Error('Chrome открылся, но сцены в нём нет');
  const ws = new WebSocket(tab.webSocketDebuggerUrl, { maxPayload: 1e8 }), wait = new Map(); let id = 0;
  const cdp = (method, params = {}) => new Promise(r => { if (ws.readyState !== 1) return r({}); wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const P = {
    ws, cdp, loaded: null, get open() { return ws.readyState === 1; },
    // выполнить в странице; gesture – как будто человек кликнул
    ev: async (expression, gesture) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, userGesture: !!gesture, returnByValue: true }); return r.result?.value ?? (r.exceptionDetails ? 'ERR ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text) : undefined); },
  };
  ws.on('message', m => {
    const d = JSON.parse(m), p = d.params;
    if (d.id) { const f = wait.get(d.id); wait.delete(d.id); if (f) f(d.result || d.error || {}); }
    else if (d.method === 'Runtime.consoleAPICalled') console.log(p.type === 'error' ? 'ERR' : '>', p.args.map(a => a.value ?? a.description).join(' ').slice(0, 300));
    else if (d.method === 'Runtime.exceptionThrown') console.log('EXC', (p.exceptionDetails.exception?.description || p.exceptionDetails.text).slice(0, 400));
    else if (d.method === 'Inspector.targetCrashed') { console.log('вкладка упала'); killTree(chrome?.pid, 'SIGKILL'); }
    else if (d.method === 'Page.loadEventFired' && P.loaded) setTimeout(P.loaded, 900);
  });
  ws.on('error', () => { }); ws.on('close', () => { for (const f of wait.values()) f({}); wait.clear(); });
  await new Promise(r => ws.on('open', r)); await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Inspector.enable'); await cdp('Browser.setPermission', { origin: ORIGIN, permission: { name: 'microphone' }, setting: 'granted' }); // раунд «Уломай» слушает игрока через микрофон компьютера
  const { windowId } = await cdp('Browser.getWindowForTarget'); P.bounds = b => cdp('Browser.setWindowBounds', { windowId, bounds: b });
  for (let i = 0; i < 50 && await P.ev('location.origin+document.readyState') !== ORIGIN + 'complete'; i++) await sleep(200); // вкладка уже есть, а страница ещё грузится
  return P;
}

// ---------- невидимая сцена для телевизора
async function streamMode(P) {
  let w = 1920, h = 1080; // размер окна подбираем так, чтобы страница внутри была ровно 1920×1080
  const fit = async () => { for (let i = 0; i < 6 && P.open; i++) { const [iw, ih] = String(await P.ev('innerWidth+","+innerHeight')).split(',').map(Number); if (!iw || (iw === 1920 && ih === 1080)) return; w += 1920 - iw; h += 1080 - ih; await P.bounds({ width: w, height: h }); await sleep(450); } };
  const capture = async () => console.log('cap', await P.ev('window.startCap?startCap().catch(e=>"ERR "+e.name+" "+e.message):"no startCap"', true));
  await P.bounds({ windowState: 'normal' }); await P.bounds({ width: w, height: h }); await sleep(450); await fit(); await sleep(700);
  await capture(); P.loaded = capture; await sleep(900); await fit();
  tell({ ready: 1 }); return fit;
}

// ---------- видимая сцена
const SCREENS = `getScreenDetails().then(d=>d.screens.map(s=>({name:s.label,left:s.left,top:s.top,width:s.width,height:s.height,internal:s.isInternal,main:s.isPrimary})))`;
// внешний экран важнее встроенного, не основной важнее основного, больший важнее меньшего; want – номер или часть названия
function pickScreen(list, want) {
  if (want) { const s = list[+want - 1] || list.find(s => s.name.toLowerCase().includes(String(want).toLowerCase())); if (s) return s; }
  const w = s => (s.internal ? 0 : 4) + (s.main ? 0 : 2) + (s.width * s.height) / 1e9; return [...list].sort((a, b) => w(b) - w(a))[0];
}
async function screenMode(P) {
  let was = '';
  const full = async () => { // рамок быть не должно: если Chrome оставил панель, разворачиваем саму страницу
    await P.bounds({ windowState: 'fullscreen' }); await sleep(1600);
    if (await P.ev('innerHeight<screen.height-60||innerWidth<screen.width')) console.log('панель Chrome осталась, разворачиваю страницу:', await P.ev('document.fullscreenElement?1:document.documentElement.requestFullscreen({navigationUI:"hide"}).then(()=>1)', true));
  };
  const place = async () => {
    await P.cdp('Browser.setPermission', { origin: ORIGIN, permission: { name: 'window-management' }, setting: 'granted' });
    const list = await P.ev(SCREENS, true), key = JSON.stringify(list); if (!Array.isArray(list) || !list.length) { if (was === '') { console.log('экраны', list); await full(); tell({ ready: 1 }); was = '-'; } return; }
    if (key === was) return; was = key; const s = pickScreen(list, process.env.SCREEN || cfg.screen); console.log('экраны', key, '->', s.name);
    await P.bounds({ windowState: 'normal' }); await sleep(MAC ? 900 : 300);
    await P.bounds({ left: s.left + 40, top: s.top + 40, width: Math.min(1280, s.width - 80), height: Math.min(720, s.height - 120) }); await sleep(400);
    await full(); tell({ ready: 1, screen: s, screens: list });
  };
  await place(); P.loaded = async () => { if (await P.ev('innerHeight<screen.height-60||innerWidth<screen.width')) await full(); }; // после перезагрузки страницы
  return place; // экран подключили или отключили во время игры
}

// ---------- запуск
async function go() {
  await killOld(); if (stop) return; prefs(); const bin = findChrome(cfg); if (!bin) { console.log('Chrome не найден'); process.exit(3); }
  const t0 = Date.now(); chrome = spawn(bin, FLAGS, { stdio: 'ignore' }); fs.writeFileSync(PIDF, String(chrome.pid));
  const gone = code => {
    if (!chrome) return; chrome = null; page = null; fs.rmSync(PIDF, { force: true }); console.log('chrome exit', code); if (stop) return;
    fails = Date.now() - t0 < 15000 ? fails + 1 : 0; tell(fails > 2 ? { broken: code } : { closed: code === 0 }); setTimeout(go, Math.min(1500 * 2 ** fails, 30000));
  };
  chrome.on('error', e => { console.log(e.message); gone(-1); }); chrome.on('exit', gone);
  try {
    const P = page = await connect(), tick = MODE === 'tv' ? await streamMode(P) : MODE === 'hdmi' ? await screenMode(P) : (await P.bounds({ width: 1600, height: 940 }), tell({ ready: 1 }), null);
    if (SEEN) await P.ev('navigator.wakeLock.request("screen").then(()=>1)', true); // экран не гаснет
    const gpu = await P.ev('(()=>{const g=document.createElement("canvas").getContext("webgl2");if(!g)return "";const e=g.getExtension("WEBGL_debug_renderer_info"),n=g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER);g.getExtension("WEBGL_lose_context")?.loseContext();return n})()');
    console.log('win', await P.ev('innerWidth+"x"+innerHeight+" screen "+screen.width+"x"+screen.height+" dpr "+devicePixelRatio'), 'gpu', gpu || 'нет WebGL'); tell({ gpu });
    if (gpu === '' && noGpu++ < 2) { console.log('видеокарта не отвечает, перезапускаю Chrome'); return killTree(chrome?.pid, 'SIGKILL'); }
    // вкладка молчит минуту – зависла, начинаем заново; игра продолжится с того же места
    let mute = 0; const pulse = setInterval(async () => { if (!P.open) return clearInterval(pulse); mute = await Promise.race([P.ev('1'), sleep(25000)]) === 1 ? 0 : mute + 1; if (mute > 1 && P.open) { console.log('вкладка зависла, перезапускаю Chrome'); clearInterval(pulse); killTree(chrome?.pid, 'SIGKILL'); } }, 30000);
    if (tick) { const t = setInterval(() => P.open ? tick().catch(() => { }) : clearInterval(t), 7000); }
    if (MODE === 'tv') { const t = setInterval(async () => { if (!P.open) return clearInterval(t); console.log(await P.ev('window.txStats?txStats():""')); }, +process.env.STAT || 15000); }
  } catch (e) { console.log(e.message); killTree(chrome?.pid, 'SIGKILL'); }
}
async function bye() {
  if (stop) return; stop = true; const c = chrome;
  if (c) { if (page?.open) page.cdp('Browser.close'); else c.kill(); await Promise.race([new Promise(r => c.on('exit', r)), sleep(2500)]); if (c.exitCode === null && c.signalCode === null) killTree(c.pid, 'SIGKILL'); }
  fs.rmSync(PIDF, { force: true }); process.exit();
}
if (require.main === module) { for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, bye); process.on('disconnect', bye); process.on('message', m => m === 'stop' && bye()); go(); }
module.exports = { pickScreen };
