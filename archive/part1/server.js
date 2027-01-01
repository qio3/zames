// Новогодний замес: сервер. node server.js  ->  http://<ip>:2027 (телефоны), /tv (телевизор)
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { WebSocketServer } = require('ws'), QR = require('qrcode');
const TREE = require('./tree.js');
const PORT = +process.env.PORT || 2027, D = __dirname, FAST = +process.env.FAST || 1;
const J = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(D, 'data', f), 'utf8')); } catch { return d; } };
const ip = process.env.IP || Object.values(os.networkInterfaces()).flat().filter(a => a.family === 'IPv4' && a.address.startsWith('192.168.')).map(a => a.address)[0] || '127.0.0.1';
const URL_ = `http://${ip}:${PORT}`; let qr = ''; QR.toString(URL_, { type: 'svg', margin: 1 }).then(s => { qr = s; });
const COLORS = ['#ff4757', '#2ed573', '#1e90ff', '#ffa502', '#e056fd', '#18dcff', '#ff7eb6', '#c4e538', '#ffffff', '#b8860b'];
const BOOT = Date.now();
let CLK = 0; try { CLK = +fs.readFileSync(path.join(D, 'data/clk.txt'), 'utf8') || 0; } catch { } // на сколько мс часы ПК отстают от точного времени
const NY = -CLK + (process.env.NY ? +process.env.NY : new Date(new Date().getMonth() === 11 ? new Date().getFullYear() + 1 : new Date().getFullYear(), 0, 1).getTime());

const SAVE = path.join(D, process.env.SAVE || 'save.json');
let players = new Map(), used = {}, S = { phase: 'lobby' }, paused = false, runId = 0, progPos = 0, waiter = null, tvs = new Set(), nyOn = false;
try { const s = JSON.parse(fs.readFileSync(SAVE, 'utf8')); if (Date.now() - s.at < 60 * 864e5) { s.players.forEach(p => players.set(p.id, { ...p, on: false })); used = s.used; progPos = s.progPos || 0; } } catch { }
const save = () => fs.writeFile(SAVE, JSON.stringify({ at: Date.now(), used, progPos, players: [...players.values()].map(({ ws, ...p }) => p) }), () => { });

const live = () => [...players.values()].filter(p => p.on);
const hostId = () => (live().sort((a, b) => a.joined - b.joined)[0] || {}).id;
const pub = () => ({ t: 's', v: BOOT, now: Date.now(), s: S, paused, host: hostId(), url: URL_, qr, ny: NY, nyOn, progPos, prog: PROGRAM.map(r => NAMES[r.g || r.k + (r.set || '')].name), players: [...players.values()].map(p => ({ id: p.id, name: p.name, emoji: p.emoji, color: p.color, face: p.face || 0, score: p.score, on: p.on })) });
const send = (ws, o) => { if (ws && ws.readyState === 1) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); };
let dirty = false; const push = () => { if (dirty) return; dirty = true; setTimeout(() => { dirty = false; const m = JSON.stringify(pub()); wss.clients.forEach(w => send(w, m)); save(); }, 15); };
const toTV = o => tvs.forEach(w => send(w, o));

const NAMES = {
  race: { name: 'Кто первый до оливье', icon: '🥗', how: 'Жми ЛЕВАЯ – ПРАВАЯ по очереди как можно быстрее. Одной ногой далеко не убежишь!' },
  sumo: { name: 'Ледяное побоище', icon: '🧊', how: 'Джойстик – скользить, кнопка – РЫВОК. Вытолкни всех со льдины. Коза может прийти в любой момент.' },
  red: { name: 'Дед Мороз смотрит', icon: '🎅', how: 'Держи кнопку – бежишь. Дед обернулся – ОТПУСКАЙ. Попался – на старт.' },
  snow: { name: 'Снежная бойня', icon: '☃️', how: 'Джойстик – бегать, кнопка – кидать снежок туда, куда смотришь. Попал – очко.' },
  rain: { name: 'Мандариновый дождь', icon: '🍊', how: 'Води джойстиком влево-вправо. Лови мандарины и подарки. Петарды не лови.' },
  gifts: { name: 'Коза и подарки', icon: '🐐', how: 'Бегай по деревне и собирай подарки, кнопка – ускорение. Коза бодает того, кто богаче всех.' },
  quizmemes: { name: 'Мемный экзамен', icon: '💀', how: 'Настоящие мемы 2026 года. Чем быстрее ответ, тем больше очков.' },
  quizquiz: { name: 'Новогодний квиз', icon: '🎄', how: 'Факты, которые стыдно не знать, и факты, которые стыдно знать.' },
  melody: { name: 'Угадай мелодию', icon: '🎵', how: 'Слушай и жми. Подпевать можно, подсказывать нельзя.' },
  who: { name: 'Кто из нас', icon: '👀', how: 'Голосуй за того, кто больше подходит. Угадал большинство – очки. Обижаться завтра.' },
  caption: { name: 'Подпиши мем', icon: '✍️', how: 'Придумай подпись к мему. Потом голосуем за самую смешную.' },
  joke: { name: 'Добей фразу', icon: '🤡', how: 'Допиши фразу так, чтобы все легли. Потом голосуем.' },
  tree: { name: 'Битва за ёлку', icon: '🎄', how: 'Каждый тап красит лампочку на НАСТОЯЩЕЙ ёлке в твой цвет. Захвати ёлку за 30 секунд!' },
  bomb: { name: 'Горячая коза', icon: '💣', how: 'Коза с фитилём у тебя? Кидай другому! У кого рванёт – вылетает. Ёлка мигает цветом того, у кого коза.' },
  call: { name: 'Звонок от Деда Мороза', icon: '📞', how: 'У кого-то сейчас зазвонит телефон. Возьми трубку и выполни приказ. Остальные – жюри.' },
  hack: { name: 'Коза-хакер', icon: '🐐', how: '' },
  show: { name: 'Шоу на ёлке', icon: '🎄', how: '' },
  number: { name: 'Плюс-минус лапоть', icon: '🎯', how: 'Угадай число. Побеждает тот, кто ближе всех.' },
};
const PROGRAM = [ // около 28 минут
  { k: 'mini', g: 'race' }, { k: 'quiz', set: 'memes', n: 4 }, { k: 'mini', g: 'sumo' }, { k: 'who', n: 3 }, { k: 'melody', n: 4 }, { k: 'call' }, { k: 'tree' }, { k: 'caption', n: 1 }, { k: 'mini', g: 'red' },
  { k: 'quiz', set: 'quiz', n: 4 }, { k: 'mini', g: 'snow' }, { k: 'bomb' }, { k: 'hack' }, { k: 'number', n: 2 }, { k: 'mini', g: 'rain' }, { k: 'joke', n: 1 }, { k: 'mini', g: 'gifts' }, { k: 'quiz', set: 'memes', n: 4 }, { k: 'call' }, { k: 'mini', g: 'sumo', x2: true }, { k: 'show' }];

const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
function take(key, list, n, spice = 1e9) { // без повторов, пока не кончатся
  const u = used[key] = used[key] || []; let free = list.map((_, i) => i).filter(i => !u.includes(i)); if (free.length < n) { used[key] = []; free = list.map((_, i) => i); }
  const hot = shuffle(free.filter(i => i >= spice)), rest = shuffle(free.filter(i => i < spice)), got = spice < 1e9 ? shuffle([...hot.slice(0, Math.ceil(n * .67)), ...rest, ...hot.slice(Math.ceil(n * .67))].slice(0, n)) : rest.slice(0, n); used[key].push(...got); return got.map(i => ({ ...list[i], _i: i }));
}
function wait(ms, cond) { const my = runId; ms /= FAST; S.end = Date.now() + ms; S.dur = ms; push(); return new Promise((res, rej) => { waiter = { my, cond, res, rej, skip: false }; }); }
setInterval(() => {
  const n = Date.now(); if (!nyOn && n > NY - 60000 && n < NY + 75000) { nyOn = true; push(); } else if (nyOn && (n > NY + 75000)) { nyOn = false; push(); }
  const w = waiter; if (!w) return; if (paused || nyOn) { S.end += 100; return; }
  if (w.my !== runId) { waiter = null; w.rej('cancel'); return; }
  if (w.skip || n >= S.end || (w.cond && w.cond())) { waiter = null; w.res(); }
}, 100);
const gain = (id, pts, g) => { pts = Math.round(pts / 10) * 10; const p = players.get(id); if (p && pts) { p.score += pts; g[id] = (g[id] || 0) + pts; } };
const allIn = o => { const l = live(); return l.length > 0 && l.every(p => o[p.id] !== undefined); };
const PLACE = [1000, 700, 500, 350, 200, 100, 80, 60, 40, 20];

async function title(r, extra) { const N = NAMES[r.g || r.k + (r.set || '')]; S = { phase: 'title', ...N, g: r.g, k: r.k, x2: r.x2, voice: 'title_' + (r.g || r.k + (r.set || '')), ...extra }; await wait(r.k === 'mini' ? 9000 : 7000); }
async function scores() { S = { phase: 'scores' }; await wait(7000); }

async function rQuiz(r) {
  const list = r.set === 'memes' ? J('memes.json', []) : J('quiz.json', []); const qs = take(r.set, list, r.n); if (!qs.length) return;
  for (let i = 0; i < qs.length; i++) {
    const q = qs[i], ord = shuffle([0, 1, 2, 3]), a = ord.map(x => q.a[x]), c = ord.indexOf(q.c), picks = {}, at = {};
    S = { phase: 'q', kind: 'quiz', img: q.img || null, q: q.q, a, i: i + 1, n: qs.length, done: [], voice: r.set + '_' + q._i }; S_.picks = picks; S_.at = at;
    await wait(q.img ? 24000 : 21000, () => allIn(picks)); await finishQ(q, a, c, picks, at);
  }
}
async function finishQ(q, a, c, picks, at) {
  const g = {}, dur = S.dur, start = S.end - dur; for (const id in picks) if (picks[id] === c) gain(id, 500 + 500 * Math.max(0, 1 - (at[id] - start) / dur), g);
  const right = Object.values(picks).filter(x => x === c).length;
  S = { ...S, phase: 'reveal', c, picks: { ...picks }, gains: g, fact: q.fact || '', right }; await wait(q.fact ? 9000 : 6500);
}
const S_ = { picks: {}, at: {} }; // закрытая часть: ответы не видны до показа
async function rMelody(r) {
  const have = [...J('../songs.json', []), ...J('meme_songs.json', []).map((s, i) => ({ id: 'meme' + String(i).padStart(2, '0'), ...s }))].filter(s => s.artist && fs.existsSync(path.join(D, 'music', s.id + '.mp3'))); const qs = take('melody', have, r.n);
  const nm = s => `${s.artist} – ${s.title}`;
  for (let i = 0; i < qs.length; i++) {
    const q = qs[i], wrong = shuffle(have.filter(s => s.id !== q.id)).slice(0, 3), all = shuffle([q, ...wrong]), a = all.map(nm), c = all.indexOf(q), picks = {}, at = {};
    S = { phase: 'q', kind: 'melody', q: 'Что играет?', audio: `/music/${q.id}.mp3`, from: q.from ?? 20 + Math.random() * 25 | 0, a, i: i + 1, n: qs.length, done: [] }; S_.picks = picks; S_.at = at;
    await wait(22000, () => allIn(picks)); await finishQ({ fact: '' }, a, c, picks, at);
  }
}
async function rWho(r) {
  for (const [i, q] of take('who', J('who.json', []).map(q => ({ q })), r.n, 26).entries()) {
    const picks = {}; S = { phase: 'q', kind: 'who', q: q.q, i: i + 1, n: r.n, done: [], opts: [...players.values()].filter(p => p.on || p.score).map(p => p.id), voice: 'who_' + q._i }; S_.picks = picks; S_.at = {};
    await wait(22000, () => allIn(picks)); const cnt = {}; Object.values(picks).forEach(v => cnt[v] = (cnt[v] || 0) + 1); const mx = Math.max(0, ...Object.values(cnt)), win = Object.keys(cnt).filter(k => cnt[k] === mx), g = {};
    for (const id in picks) if (win.includes(picks[id])) gain(id, 400, g); win.forEach(id => gain(id, 200, g));
    S = { ...S, phase: 'reveal', picks: { ...picks }, cnt, win, gains: g }; await wait(8500);
  }
}
async function rNumber(r) {
  const qs = take('number', J('number.json', []), r.n);
  for (let i = 0; i < qs.length; i++) {
    const q = qs[i], picks = {}; S = { phase: 'q', kind: 'number', q: q.q, min: q.min, max: q.max, unit: q.unit || '', i: i + 1, n: qs.length, done: [], voice: 'number_' + q._i }; S_.picks = picks; S_.at = {};
    await wait(32000, () => allIn(picks)); const g = {}, o = Object.keys(picks).sort((a, b) => Math.abs(picks[a] - q.n) - Math.abs(picks[b] - q.n)); let pl = -1, last = null;
    o.forEach(id => { const d = Math.abs(picks[id] - q.n); if (d !== last) pl++; last = d; gain(id, PLACE[pl] + (d === 0 ? 500 : 0), g); });
    S = { ...S, phase: 'reveal', picks: { ...picks }, order: o, answer: q.n, gains: g, fact: q.fact }; await wait(10000);
  }
}
async function rText(r) {
  const cap = r.k === 'caption', src = cap ? J('memes_caption.json', []).map(img => ({ img })) : J('jokes.json', []).map(q => ({ q })); const qs = take(r.k, src, r.n, cap ? undefined : 16);
  for (let i = 0; i < qs.length; i++) {
    const q = qs[i], picks = {}; S = { phase: 'text', kind: r.k, img: q.img || null, q: q.q || 'Придумай подпись к этому мему', i: i + 1, n: qs.length, done: [], voice: cap ? null : 'joke_' + q._i }; S_.picks = picks; S_.at = {};
    await wait(60000, () => allIn(picks)); const items = shuffle(Object.keys(picks).filter(id => picks[id])).map(id => ({ id, text: picks[id] })); if (!items.length) continue;
    if (items.length === 1) { const g = {}; gain(items[0].id, 500, g); S = { ...S, phase: 'textres', items: [{ ...items[0], v: [] }], gains: g }; await wait(7000); continue; }
    const votes = {}; S = { ...S, phase: 'vote', items: items.map(x => ({ text: x.text })), done: [] }; S_.picks = votes; S_.own = items.map(x => x.id);
    await wait(12000 + items.length * 4000, () => allIn(votes)); const g = {}; items.forEach((x, k) => { x.v = Object.keys(votes).filter(v => votes[v] === k); gain(x.id, x.v.length * 400, g); }); items.sort((a, b) => b.v.length - a.v.length); if (items[0].v.length) items.filter(x => x.v.length === items[0].v.length).forEach(x => gain(x.id, 300, g));
    S = { ...S, phase: 'textres', items, gains: g }; await wait(6000 + items.length * 1500);
  }
}
let miniDone = null;
async function rMini(r) {
  const ids = live().map(p => p.id); if (!ids.length) return; miniDone = null; const mid = Date.now(); S = { phase: 'mini', g: r.g, mid, ids, x2: r.x2 }; const keep = FAST; await wait(125000 * keep, () => miniDone && miniDone.mid === mid);
  const res = miniDone && miniDone.mid === mid ? miniDone : { ranks: [shuffle(ids)], note: {} }; const g = {}; let pl = 0; res.ranks.forEach(gr => { gr.forEach(id => gain(id, PLACE[Math.min(pl, 9)] * (r.x2 ? 2 : 1), g)); pl += gr.length; });
  S = { phase: 'minires', ...NAMES[r.g], ranks: res.ranks, note: res.note || {}, gains: g }; await wait(8500);
}
async function rTree(r) {
  const ids = live().map(p => p.id); if (!ids.length) return; const M = TREE.map(), n = M.length, own = new Int16Array(n).fill(-1), seeds = ids.map((_, i) => { const a = i / ids.length * 6.283; return [Math.cos(a) * .3, Math.sin(a) * .3, .25 + (i % 2) * .3]; }), lt = {}, hops = new Set(), taps = {}; const D2 = ids.map((_, k) => M.map(m => (m[0] - seeds[k][0]) ** 2 + (m[1] - seeds[k][1]) ** 2 + ((m[2] - seeds[k][2]) * .8) ** 2));
  S = { phase: 'mini', g: 'tree', mid: Date.now(), ids, map: M.map(m => m.map(v => +v.toFixed(3))) }; Object.defineProperty(S, 'own', { value: own, enumerable: false }); const t0 = Date.now() + 3600, T = 30000;
  S_.tap = id => { const k = ids.indexOf(id), now = Date.now(); if (k < 0 || now < t0 || paused || now - (lt[id] || 0) < 45) return; lt[id] = now; taps[id] = (taps[id] || 0) + 1; hops.add(k); for (let q = 0; q < 2; q++) { let b = -1, bd = 1e9; for (let c = 0; c < 26; c++) { const i = Math.random() * n | 0; if (own[i] === k) continue; const d = D2[k][i] * (own[i] < 0 ? .5 : 1) + Math.random() * .03; if (d < bd) { bd = d; b = i; } } if (b >= 0 && (own[b] < 0 || q === 0)) own[b] = k; } };
  const end = t0 + T, tick = setInterval(() => { toTV({ t: 'tree', o: [...own], l: Math.max(0, Math.ceil((S.end - 1500 - Date.now()) / 1000)), h: [...hops] }); hops.clear(); }, 100);
  try { await wait((end - Date.now() + 1500) * FAST); } finally { clearInterval(tick); S_.tap = null; }
  const c = ids.map((_, k) => own.reduce((s, o) => s + (o === k), 0)), m = new Map(); ids.forEach((id, k) => m.set(c[k], [...(m.get(c[k]) || []), id])); const ranks = [...m.keys()].sort((a, b) => b - a).map(k => m.get(k)), g = {}; let pl = 0; ranks.forEach(gr => { gr.forEach(id => gain(id, PLACE[Math.min(pl, 9)], g)); pl += gr.length; });
  S = { phase: 'minires', ...NAMES.tree, ranks, note: Object.fromEntries(ids.map((id, k) => [id, `${Math.round(c[k] / n * 100)}% ёлки`])), gains: g }; await wait(8500);
}
async function rBomb(r) {
  let al = shuffle(live().map(p => p.id)); if (al.length < 2) return; const out = [];
  while (al.length > 1) {
    const T = 9000 + Math.random() * 11000, t0 = Date.now(); let lock = t0 + 900; const cur = { phase: 'bomb', i: out.length + 1, holder: al[Math.random() * al.length | 0], al: [...al], out: [...out], heat: 1 }; S = cur; S_.pass = (id, to) => { if (S !== cur || cur.boom || cur.holder !== id || Date.now() < lock || !cur.al.includes(to) || to === id) return; cur.holder = to; lock = Date.now() + 350; const x = players.get(to); if (x) send(x.ws, { t: 'buzz', ms: 200, c: '#ff4757' }); push(); };
    const hot = setInterval(() => { cur.heat = Math.max(0, 1 - (Date.now() - t0) / T); }, 100); { const x = players.get(cur.holder); if (x) send(x.ws, { t: 'buzz', ms: 200, c: '#ff4757' }); }
    try { await wait(T, () => al.some(id => !players.get(id)?.on)); } finally { clearInterval(hot); }
    const dead = al.find(id => !players.get(id)?.on) || cur.holder; cur.holder = dead; cur.boom = true; al = al.filter(x => x !== dead); out.unshift(dead); const x = players.get(dead); if (x) send(x.ws, { t: 'buzz', ms: 900, c: '#ff0000' }); TREE.flash('#ff5a00', 1200); await wait(3200);
  }
  S_.pass = null; const ranks = [[al[0]], ...out.map(i => [i])], g = {}; ranks.forEach((a, i) => gain(a[0], PLACE[Math.min(i, 9)], g)); S = { phase: 'minires', ...NAMES.bomb, ranks, note: { [al[0]]: 'повелитель козы' }, gains: g }; await wait(8000);
}
async function rCall(r) {
  const l = live(); if (!l.length) return; const u = used.callees = (used.callees || []).filter(id => players.has(id)); let c = l.filter(p => !u.includes(p.id)); if (!c.length) { used.callees = []; c = l; } const p = shuffle(c)[0]; used.callees.push(p.id); const [q] = take('call', J('calls.json', []).map(q => ({ q })), 1, 14); if (!q) return;
  S = { phase: 'call', st: 'ring', who: p.id, i: p.id }; S_.up = false; const bz = setInterval(() => send(p.ws, { t: 'buzz', ms: 600, c: '#2ed573' }), 1500); try { await wait(20000, () => S_.up); } finally { clearInterval(bz); }
  S = { phase: 'call', st: 'task', who: p.id, i: p.id, q: q.q, voice: 'call_' + q._i }; await wait(60000, () => S_.up === 2);
  const v = {}; S = { phase: 'q', kind: 'judge', who: p.id, q: `Ну что, ${p.name} – молодец?`, a: ['👍 Огонь', '👎 Уголь'], i: 1, n: 1, done: [] }; S_.picks = v; S_.at = {}; v[p.id] = 0; await wait(15000, () => allIn(v)); delete v[p.id]; const up = Object.values(v).filter(x => x === 0).length, dn = Object.values(v).length - up, okk = up >= dn, g = {}; gain(p.id, okk ? 700 : 100, g);
  S = { phase: 'call', st: 'done', who: p.id, i: p.id, ok: okk, up, dn, gains: g, voice: okk ? 'call_ok' : 'call_no' }; await wait(6500);
}
async function rHack() { // коза ломает телевизор и грабит лидера
  S = { phase: 'hack', st: 'nosignal' }; await wait(4200); const b = live().sort((a, b) => b.score - a.score); if (b.length < 2) return; const from = b[0], to = b[b.length - 1], pts = Math.max(200, Math.round(from.score * .12 / 10) * 10), bz = setInterval(() => live().forEach(p => send(p.ws, { t: 'buzz', ms: 140, c: '#ff0000' })), 1100);
  S = { phase: 'hack', st: 'goat', voice: 'hack_1' }; try { await wait(6500); } finally { clearInterval(bz); }
  from.score -= pts; to.score += pts; S = { phase: 'hack', st: 'rob', voice: 'hack_2', from: from.id, to: to.id, pts }; await wait(8500);
}
let showOff = +(process.env.SHOWOFF || 0);
async function rShow() { // записанное шоу самой ёлки (id 2) под ту же запись
  S = { phase: 'podium' }; await wait(26000); S = { phase: 'show', st: 'intro' }; await wait(15000); S = { phase: 'show', st: 'dark' }; await wait(3500); S_.showEnd = false; S = { phase: 'show', st: 'play' };
  try { await wait(275000 * FAST, () => S_.showEnd); } finally { TREE.showStop(); } S = { phase: 'show', st: 'end' }; await wait(4000);
}
const RUN = { hack: rHack, show: rShow, tree: rTree, bomb: rBomb, call: rCall, mini: rMini, quiz: rQuiz, melody: rMelody, who: rWho, number: rNumber, caption: rText, joke: rText };
async function run(from, only) {
  const my = ++runId; paused = false; await new Promise(r => setTimeout(r, 160));
  try {
    for (let i = from; i < PROGRAM.length; i++) { progPos = i; const r = PROGRAM[i]; if (r.k !== 'hack' && r.k !== 'show') await title(r); await RUN[r.k](r); progPos = i + 1 < PROGRAM.length ? i + 1 : 0; if (r.k !== 'show' && r.k !== 'hack' && (i % 2 || i > PROGRAM.length - 4)) await scores(); if (only) break; }
    progPos = 0; S = { phase: 'podium' }; await wait(1e9);
  } catch (e) { if (e !== 'cancel') { console.error(e); if (my === runId) { S = { phase: 'lobby' }; push(); } } }
}
function lobby(reset) { ++runId; paused = false; if (reset) { players.forEach(p => p.score = 0); progPos = 0; } setTimeout(() => { S = { phase: 'lobby' }; push(); }, 200); }

const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', mp4: 'video/mp4', mp3: 'audio/mpeg', m4a: 'audio/mp4', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', woff2: 'font/woff2', svg: 'image/svg+xml' };
const ROOTS = { music2: 'music2', video: 'video', music: 'music', sfx: 'sfx', voice: 'voice', memes: 'data/memes', face: 'faces', three: 'node_modules/three/build' };
fs.mkdirSync(path.join(D, 'faces'), { recursive: true });
const srv = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/time') { r.writeHead(200, { 'Cache-Control': 'no-store' }); return r.end(JSON.stringify({ now: Date.now(), ny: NY })); } if (u === '/status') { r.writeHead(200, { 'Content-Type': 'application/json' }); return r.end(JSON.stringify({ tv: [...tvs].map(w => w.ip), phase: S.phase, perf: S_.perf, dim: S_.dim, players: live().length, tree: TREE.ok })); } if (u === '/') u = '/phone.html'; if (u === '/tv') u = '/tv.html'; const [, a, ...rest] = u.split('/'); const base = path.join(D, ROOTS[a] || 'public'), f = path.normalize(path.join(base, ROOTS[a] ? rest.join('/') : u));
  if (!f.startsWith(base)) { r.writeHead(403); return r.end(); }
  fs.stat(f, (e, st) => {
    if (e || !st.isFile()) { r.writeHead(404); return r.end('нет такого'); }
    const h = { 'Content-Type': MIME[f.split('.').pop().toLowerCase()] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': a === 'three' || a === 'fonts' || a === 'music' ? 'max-age=86400' : 'no-cache' }; const m = /bytes=(\d*)-(\d*)/.exec(q.headers.range || '');
    if (m) { const s = m[1] ? +m[1] : 0, en = m[2] ? Math.min(+m[2], st.size - 1) : st.size - 1; if (s >= st.size) { r.writeHead(416); return r.end(); } r.writeHead(206, { ...h, 'Content-Range': `bytes ${s}-${en}/${st.size}`, 'Content-Length': en - s + 1 }); fs.createReadStream(f, { start: s, end: en }).pipe(r); }
    else { r.writeHead(200, { ...h, 'Content-Length': st.size }); fs.createReadStream(f).pipe(r); }
  });
});
const wss = new WebSocketServer({ server: srv, maxPayload: 2e6 });
wss.on('connection', (ws, rq) => { ws.ip = rq.socket.remoteAddress.replace('::ffff:', '');
  ws.alive = true; ws.on('pong', () => ws.alive = true); ws.on('error', () => { }); send(ws, pub());
  ws.on('close', () => { tvs.delete(ws); const p = players.get(ws.pid); if (p && p.ws === ws) { p.on = false; p.ws = null; push(); } });
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; } const p = players.get(ws.pid);
    if (m.t === 'tv') { tvs.add(ws); return; }
    if (m.t === 'mini' && tvs.has(ws) && S.phase === 'mini' && m.mid === S.mid) { miniDone = m; return; }
    if (m.t === 'buzz' && tvs.has(ws)) { const x = players.get(m.id); if (x) { send(x.ws, m); if (m.ms >= 150) TREE.flash(x.color, 350, m.ms >= 300 ? 'up' : 'all'); } return; }
    if (m.t === 'mus' && tvs.has(ws)) { TREE.music(m.id ? m : null); return; }
    if (m.t === 'show' && tvs.has(ws)) { if (S.phase === 'show' && S.st === 'play') { if (m.end) S_.showEnd = true; else TREE.show(2, Math.max(0, m.pos * 1000 + showOff), m.play && !nyOn && !paused); } return; }
    if (m.t === 'dim' && tvs.has(ws)) { S_.dim = m.d; console.log('ТВ экран', ws.ip, m.d, m.ua); return; }
    if (m.t === 'perf' && tvs.has(ws)) { S_.perf = `${S.g} ${m.fps}fps x${m.sc}`; if (ws.ip === process.env.TV_IP) console.log('ТВ', S_.perf); return; }
    if (m.t === 'fx' && tvs.has(ws)) { TREE.fx(m.k, m.v); return; }
    if (m.t === 'hud' && tvs.has(ws)) { for (const id in m.h) { const x = players.get(id); if (x) send(x.ws, { t: 'hud', v: m.h[id] }); } return; }
    if (m.t === 'tvkey' && tvs.has(ws)) { if (S.phase === 'lobby') { if (live().length) run(progPos); } else if (waiter) waiter.skip = true; return; }
    if (m.t === 'hi') { const x = players.get(m.id); if (x) { if (x.ws && x.ws !== ws) { x.ws.pid = null; } ws.pid = x.id; x.ws = ws; x.on = true; x.joined = x.joined || Date.now(); send(ws, { t: 'me', id: x.id }); push(); } else send(ws, { t: 'me', id: null }); return; }
    if (m.t === 'join') {
      let x = p; if (!x) { const id = Math.random().toString(36).slice(2, 9); const usedC = [...players.values()].map(p => p.color); x = { id, score: 0, joined: Date.now(), color: COLORS.find(c => !usedC.includes(c)) || COLORS[players.size % COLORS.length] }; players.set(id, x); }
      x.name = String(m.name || 'Гость').trim().slice(0, 14) || 'Гость'; x.emoji = String(m.emoji || '🎅').slice(0, 8); x.on = true; x.ws = ws; ws.pid = x.id;
      const f = /^data:image\/jpeg;base64,(.+)$/.exec(m.face || ''); if (f) { fs.writeFileSync(path.join(D, 'faces', x.id + '.jpg'), Buffer.from(f[1], 'base64')); x.face = Date.now(); }
      send(ws, { t: 'me', id: x.id }); toTV({ t: 'joined', id: x.id }); TREE.flash(x.color, 1200, 'up'); push(); return;
    }
    if (!p) return;
    if (m.t === 'in' && m.k === 'T') { S_.tap && S_.tap(p.id); return; }
    if (m.t === 'pass') { S_.pass && S_.pass(p.id, String(m.to)); return; }
    if (m.t === 'up') { if (S.phase === 'call' && S.who === p.id) S_.up = S.st === 'task' ? 2 : S_.up || 1; return; }
    if (m.t === 'in') { toTV({ t: 'in', id: p.id, x: +m.x || 0, y: +m.y || 0, b: m.b ? 1 : 0, k: m.k }); return; }
    if (m.t === 'emo') { toTV({ t: 'emo', id: p.id, e: String(m.e).slice(0, 8) }); TREE.flash(p.color, 500, 'up'); return; }
    if (m.t === 'ans') {
      const pk = S_.picks; if (!['q', 'text', 'vote'].includes(S.phase) || pk[p.id] !== undefined) return; let v = m.v;
      if (S.phase === 'text') v = String(v || '').trim().slice(0, 110); else if (S.kind === 'who' && S.phase === 'q') { v = String(v); if (!S.opts.includes(v)) return; } else { v = +v; if (!isFinite(v)) return; if (S.phase === 'vote' && (!S.items[v] || S_.own[v] === p.id)) return send(ws, { t: 'own' }); }
      pk[p.id] = v; S_.at[p.id] = Date.now(); S.done = Object.keys(pk); TREE.flash(p.color, 550, 'up'); push(); return;
    }
    if (p.id === hostId()) {
      if (m.t === 'start') run(m.from ?? progPos, m.only); if (m.t === 'skip' && waiter) waiter.skip = true; if (m.t === 'off') { showOff = Math.max(-1500, Math.min(1500, showOff + (+m.d || 0))); send(ws, { t: 'off', v: showOff }); } if (m.t === 'pause') { paused = !paused; toTV({ t: 'say', v: paused ? 'pause' : 'back' }); push(); } if (m.t === 'lobby') lobby(m.reset); if (m.t === 'kick' && players.has(m.id) && m.id !== p.id) { const k = players.get(m.id); send(k.ws, { t: 'me', id: null }); players.delete(m.id); push(); }
    }
  });
});
setInterval(() => wss.clients.forEach(w => { if (!w.alive) return w.terminate(); w.alive = false; w.ping(); }), 8000);
TREE.start(() => ({ S, players: [...players.values()], paused, nyOn, NY }));
srv.listen(PORT, '0.0.0.0', () => console.log('Игра:', URL_, ' ТВ:', URL_ + '/tv'));
process.on('uncaughtException', e => console.error('ERR', e)); process.on('unhandledRejection', e => console.error('REJ', e));
