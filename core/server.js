// Замес: сервер игры. Телефоны ходят по http://<ip>:<port>, сцена рисуется в Chrome на ПК (/stage.html), телевизор принимает поток (/tv).
// node core/server.js   часть берётся из PART или live/part.txt; её можно сменить в лобби с телефона ведущего.
const crypto = require('crypto'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { WebSocketServer } = require('ws'), QR = require('qrcode');
const ROOT = path.join(__dirname, '..'), at = (...p) => path.join(ROOT, ...p), readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const cfg = { port: 2027, ip: null, tts: 'http://127.0.0.1:2031', tree: null, ...readJ(at('config.json'), {}) };
for (const d of ['live', 'live/faces', 'live/art', 'live/voice', 'live/toys']) fs.mkdirSync(at(d), { recursive: true });
const PORT = +process.env.PORT || cfg.port, FAST = +process.env.FAST || 1, TTS = process.env.TTS || cfg.tts, BOOT = Date.now();
const lanIp = () => Object.values(os.networkInterfaces()).flat().filter(a => a.family === 'IPv4' && /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))/.test(a.address)).sort((a, b) => b.address.startsWith('192.168') - a.address.startsWith('192.168'))[0]?.address;
const URL_ = `http://${process.env.IP || cfg.ip || lanIp() || '127.0.0.1'}:${PORT}`; let qr = ''; QR.toString(URL_, { type: 'svg', margin: 1 }).then(s => { qr = s; });
const PARTS = fs.readdirSync(at('parts')).filter(d => fs.existsSync(at('parts', d, 'part.js'))).sort((a, b) => a - b);
let PARTN = String(process.env.PART || (fs.existsSync(at('live/part.txt')) ? fs.readFileSync(at('live/part.txt'), 'utf8').trim() : '') || ''); if (!PARTS.includes(PARTN)) PARTN = PARTS.find(n => n !== '0') || PARTS[0]; // 0 – песочница, в лобби её не предлагаем
const PD = (...p) => at('parts', PARTN, ...p), VER = (() => { try { return require(at('parts', PARTN, 'part.js')).head.ver; } catch { return 0; } })(), SAVE = process.env.SAVE || at('live', `save-${PARTN}${VER ? '-v' + VER : ''}.json`), PEOPLE = process.env.SAVE ? process.env.SAVE + '.people' : at('live/people.json');

// ---------- мелочи
const B = (ru, en) => ({ ru, en: en ?? ru }), rnd = a => a[Math.random() * a.length | 0], shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; }, sleep = ms => new Promise(r => setTimeout(r, ms / FAST)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const COLORS = ['#ff4757', '#2ed573', '#1e90ff', '#ffa502', '#e056fd', '#18dcff', '#ff7eb6', '#c4e538', '#f5f6fa', '#b8860b', '#00b894', '#a29bfe'], PLACE = [1000, 780, 600, 450, 340, 250, 170, 100, 80, 60, 50, 40];

// ---------- состояние
let players = new Map(), S = { phase: 'lobby' }, used = {}, paused = false, runId = 0, progPos = 0, waiter = null, stage = null, wsn = 0, mem = {}, stars = [], col = null, doneEnd = false;
const screens = new Map(), dims = {};
for (const p of readJ(PEOPLE, [])) players.set(p.id, { ...p, score: 0, on: false });
{ const s = readJ(SAVE, null); if (s) { used = s.used || {}; progPos = s.progPos || 0; mem = s.mem || {}; stars = s.stars || []; for (const id in s.scores || {}) if (players.has(id)) players.get(id).score = s.scores[id]; } }
let saveT = null; const save = () => { if (saveT) return; saveT = setTimeout(() => { saveT = null; const L = [...players.values()]; fs.writeFile(SAVE, JSON.stringify({ at: Date.now(), used, progPos, mem, stars, roles: roles && roles.dump(), fin: doneEnd, scores: Object.fromEntries(L.map(p => [p.id, p.score])) }), () => { }); fs.writeFile(PEOPLE, JSON.stringify(L.map(({ id, name, emoji, color, face, lang, joined }) => ({ id, name, emoji, color, face, lang, joined }))), () => { }); }, 250); };
const live = () => [...players.values()].filter(p => p.on).sort((a, b) => a.joined - b.joined), hostId = () => (live()[0] || {}).id, name = id => id === 'ai' ? 'Железяка' : players.get(id)?.name || '?', ids = () => live().map(p => p.id);
const send = (ws, o) => { if (ws && ws.readyState === 1) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); }, toStage = o => send(stage, o), toPhone = (id, o) => send(players.get(id)?.ws, o), buzz = (id, ms, c) => toPhone(id, { t: 'buzz', ms, c });
const SET = { en: false, ...readJ(at('live/settings.json'), {}) }, bilingual = () => SET.en || live().some(p => p.lang === 'en'); // английский включается сам, если его выбрал хоть один игрок; ведущий может включить его насовсем
const starSum = () => ({ got: stars.reduce((s, x) => s + x.got, 0), max: stars.reduce((s, x) => s + x.max, 0), list: stars });
// доска почёта по последней сыгранной части: первый, второй, третий и последний
const hall = () => { const r = Object.values(saga.raw.parts).sort((a, b) => (b.at || 0) - (a.at || 0))[0], L = (r && r.scores) || [], n = L.length; if (n < 2) return null; const who = s => { const p = [...players.values()].find(p => saga.norm(p.name) === saga.norm(s.name)) || s; return { id: p.id, name: s.name, color: p.color || s.color, emoji: p.emoji || s.emoji, face: p.face && fs.existsSync(at('live/faces', p.id + '.jpg')) ? p.face : 0 }; }; return { 1: who(L[0]), 2: n > 2 ? who(L[1]) : null, 3: n > 3 ? who(L[2]) : null, last: who(L[n - 1]) }; };
const pub = () => ({ t: 's', v: BOOT, now: Date.now(), s: S, paused, host: hostId(), url: URL_, qr, en: bilingual(), set: SET, part: PARTN, parts: PARTS.filter(n => n !== '0' || PARTN === '0').map(n => ({ n, ...headOf(n) })), meta: META, progPos, prog: PROGRAM.map(r => part.names[r.g || r.k]?.n || B(r.k)), hide: PROGRAM.map(r => part.names[r.g || r.k] ? 0 : 1), stars: starSum(), need: NEED, simple: SIMPLE, spirit: SIMPLE ? undefined : mem.spirit, saga: saga.pub(), hall: SIMPLE ? hall() : undefined, llm: llm.ok, known: S.phase === 'lobby' ? [...players.values()].filter(p => !p.on && p.name).slice(0, 30).map(p => ({ id: p.id, name: p.name, emoji: p.emoji, color: p.color, face: p.face })) : undefined, tree: TREE.ok, jail: roles.publicJail(), players: [...players.values()].filter(p => p.on || p.score).map(p => ({ id: p.id, name: p.name, emoji: p.emoji, color: p.color, face: p.face || 0, score: p.score, on: p.on, lang: p.lang })) });
let dirty = false; const push = () => { if (dirty) return; dirty = true; setTimeout(() => { dirty = false; const m = JSON.stringify(pub()); wss.clients.forEach(w => send(w, m)); save(); }, 12); };

// ---------- время: ожидание с паузой и пропуском
function wait(ms, cond) { const my = runId; ms /= FAST; S.end = Date.now() + ms; S.dur = ms; push(); return new Promise((res, rej) => { waiter = { my, cond, res, rej, skip: false }; }); }
setInterval(() => { const n = Date.now(), w = waiter; if (!w) return; if (w.my !== runId) { waiter = null; w.rej('cancel'); return; } if (paused) { S.end += 60; return; } if (w.skip || n >= S.end || (w.cond && w.cond())) { waiter = null; w.res(); } }, 60);
const set = o => { S = o; push(); autoVoice(S); return S; };

// ---------- очки и звёзды команды
const gain = (id, pts, g) => { pts = Math.round(pts / 10) * 10; const p = players.get(id); if (p && pts) { p.score = Math.max(0, p.score + pts); if (g) g[id] = (g[id] || 0) + pts; } return pts; };
const place = (ranks, g, k = 1) => { let pl = 0; ranks.forEach(gr => { gr.forEach(id => gain(id, PLACE[Math.min(pl, PLACE.length - 1)] * k, g)); pl += gr.length; }); };
// доля успеха команды 0..1 -> 0..3 звезды. Потерянные звёзды уходят предателям в чёрную кассу
function team(x, label, max = 3) { if (SIMPLE) return 0; const got = x >= .8 ? max : x >= .5 ? Math.ceil(max * .6) : x >= .2 && max > 1 ? 1 : 0; stars.push({ got, max, n: label || S.n || B('') }); roles.onStars(got, max); story.onTeam(x, label || S.n || B('')); return got; }

// ---------- голос и перевод чужих фраз
const getJ = (u, ms = 23000) => new Promise((s, j) => { const q = http.get(TTS + u, { timeout: ms }, r => { let b = ''; r.on('data', d => b += d); r.on('end', () => { try { s(JSON.parse(b)); } catch (e) { j(e); } }); }); q.on('error', j); q.on('timeout', () => q.destroy(new Error('timeout'))); });
// голос и перевод фразы. v – голос героя (тогда без перевода), en – готовый английский текст. Фразы игроков при двух языках звучат дважды: оригинал и перевод
const uDur = new Map(), voice1 = (text, v, ms) => getJ('/read?t=' + encodeURIComponent(text) + (v ? `&v=${v}&p=${PARTN}` : '') + (ms ? '&ms=' + ms : '')).then(r => { if (r.url) uDur.set(r.url, r.dur); else console.log('tts пусто:', text.slice(0, 60)); return r; }).catch(e => { console.log('tts', e.message); return { ru: text, en: text, src: /[а-яё]/i.test(text) ? 'ru' : 'en', url: null, dur: 2.5 }; });
async function prep(text, v, en, ms) {
  const st = spoken(text, v); if (st) return { ru: text, en: en || text, src: 'ru', ...st };   const two = !v && bilingual(), cloud = two && !en && llm.kind === 'ds' ? story.trs([text]) : null, r = await voice1(text, v, ms); if (!two) return r; const [c] = cloud ? await cloud : []; // переводит DeepSeek, без него – местный переводчик или модель
  if (en) { r.ru = text; r.en = en; r.src = 'ru'; } else if (c) { r.ru = c.ru; r.en = c.en; r.src = /[а-яё]/i.test(text) ? 'ru' : 'en'; } else if (r.ru === r.en) { const [t] = await story.trs([text]); if (t) { r.ru = t.ru; r.en = t.en; } }
  const other = r.src === 'en' ? r.ru : r.en; if (other && other !== text && r.url) { const q = await voice1(other); if (q.url) { r.url += '|' + q.url; r.dur += q.dur + .25; } } return r;
}
const line = async (pr, text) => { const r = await (pr || prep(text)); return { orig: text, tr: B(r.ru, r.en), lang: r.src || 'ru', url: r.url, dur: r.dur || Math.max(2, text.length / 14) }; };
// speech.until – до какого времени занят голос: новая реплика ждёт, а экран не уходит раньше времени
const speech = { until: 0, seen: new Map() }, hold = (sec, w = 0) => { speech.until = Math.max(speech.until, Date.now() + w + sec * 1000 + 250); };
const say = (v, w = 0) => { toStage({ t: 'say', v, w }); speech.until = 0; hold(durOf(v), w); }, play = url => { if (!url) return; toStage({ t: 'play', url }); speech.until = 0; hold(String(url).split('|').reduce((s, u) => s + (uDur.get(u) ?? 2.5) + .1, 0)); };
// прочитать вслух то, что появилось на экране. Одно и то же второй раз подряд не читается
async function speak(list, o = {}) {
  const S1 = S, L = list.filter(x => x && x.ru && !/\{\}/.test(x.ru) && /[\p{L}\d]/u.test(x.ru)); if (!L.length) return; const key = L.map(x => x.ru).join('|'); if (!o.again && Date.now() - (speech.seen.get(key) || 0) < 180000) return; speech.seen.set(key, Date.now());
  const P = (await Promise.all(L.map(x => prep(x.ru, x.v || 'n', x.en, 3500)))).filter(p => p.url); if (!P.length || S !== S1) return; P.forEach(p => uDur.set(p.url, p.dur)); const dur = P.reduce((s, p) => s + p.dur + .1, 0), w = Math.max(0, speech.until - Date.now()); if (o.stay) { S.end = Math.max(S.end || 0, Date.now() + w + (dur + .9) * 1000); push(); } if (w) await sleep(w); if (S === S1) play(P.map(p => p.url).join('|'));
}
const ASKS = ['text', 'multi', 'draw', 'photo', 'q', 'number', 'who', 'micro', 'hand', 'duel', 'croc'], nameB = id => { const n = id === 'ai' ? 'Железяка' : players.get(id)?.name; return n ? B(n, n) : null; };
const fact = s => s.fact && { ...s.fact, v: 'k' };
function autoVoice(s) {
  if (!SIMPLE) return; const top = s.items && s.items.length && s.items.every(x => x.v) && s.items.some(x => x.v.length) ? s.items.reduce((a, b) => b.v.length > a.v.length ? b : a).id : null;
  if (s.phase === 'reveal') return speak([s.kind === 'emoji' ? s.a[s.c] : ['zoom', 'wrote', 'bleat'].includes(s.kind) ? s.a[s.c] : null, fact(s)], { stay: 1, again: 1 }); if (s.phase === 'numres') return speak([fact(s)], { stay: 1, again: 1 });
  if (s.phase === 'whores') return speak(s.who.slice(0, 3).map(nameB), { stay: 1, again: 1 }); if (s.phase === 'mugres') return speak([nameB(s.who)], { stay: 1, again: 1 }); if (s.phase === 'textres' && top) return speak([nameB(top)], { again: 1 }); if (s.phase === 'croc' && s.st === 'res') return speak([s.w], { again: 1 });
  if (s.phase === 'chain3' && s.st === 2) return speak([B('Рисует', 'Drawn by'), nameB(s.who[1])], { again: 1 }); if (s.phase === 'croc' && s.st === 'choose') return speak([B('Показывает', 'Acting now:'), nameB(s.who)], { again: 1 });
  if (s.phase === 'duel' && s.st === 'vote') return speak([B('Кто смешнее?', 'Who is funnier?')], { again: 1 }); if (s.phase === 'duel' && s.st === 'res' && top) return speak([nameB(top)], { again: 1 });
  if (s.phase === 'groups' && s.groups[0] && s.groups[0].ids.length > 1) return speak([B(s.groups[0].t, s.groups[0].t)], { again: 1 });
  if (s.phase === 'wheel' && s.st === 'fate') return speak([nameB(s.who), s.text], { stay: 1, again: 1 }); if (!ASKS.includes(s.phase) || s.kind === 'melody' || s.kind === 'beast' || (s.phase === 'duel' && s.st !== 'q') || (s.phase === 'croc' && s.st !== 'go')) return; speak([s.phase === 'croc' ? B('Что это?', 'What is it?') : s.q]);
}
const spoken = (text, v) => { const k = 'q_' + crypto.createHash('md5').update(text + '|' + (v || 'n')).digest('hex').slice(0, 10), d = DUR[k]; if (!d) return null; const url = `/voice/${k}_ru.mp3`; uDur.set(url, d[0]); return { url, dur: d[0] }; }; // озвучено заранее: core/texts.js и gen.py
const VDIR = fs.existsSync(PD('vo')) ? 'vo' : 'voice', DUR = readJ(PD(VDIR, 'dur.json'), {}), durOf = k => { const d = DUR[k]; return d ? d[0] + (bilingual() ? .7 : 0) : 4; }; // секунды озвучки реплики

// ---------- сбор ответов с телефонов
// acc: text | multi | img | num | json. ids – кто отвечает, speak – сразу озвучивать, own[v] – чей это вариант (за себя нельзя)
async function collect(st, ms, o = {}) {
  const who = o.ids || ids(), c = { acc: o.acc || 'num', picks: {}, pr: {}, at: {}, ids: who, own: o.own, speak: o.speak, tamper: o.tamper, check: o.check, on: o.on, max: o.max || 140 }; S = { ...st, acc: c.acc, need: who, done: [] }; col = c; roles.onCollect(c, st); autoVoice(S);
  const all = () => { const l = who.filter(id => players.get(id)?.on); return l.length > 0 && l.every(id => c.picks[id] !== undefined); };
  try { await wait(ms, () => o.until ? o.until(c) : all()); if (['img', 'text', 'multi'].includes(c.acc) && !all()) await sleep(1400); } finally { col = null; if (c.speak) getJ('/hurry', 2000).catch(() => { }); } // телефоны досылают начатое сами
  return roles.tamper(c);
}
function answer(p, v) {
  const c = col; if (!c || !c.ids.includes(p.id) || c.picks[p.id] !== undefined) return;
  if (c.acc === 'text') { v = String(v || '').trim().slice(0, c.max); if (!v) return; if (c.speak) c.pr[p.id] = prep(v); }
  else if (c.acc === 'multi') { v = (Array.isArray(v) ? v : []).slice(0, 4).map(t => String(t || '').trim().slice(0, c.max)); if (!v.some(Boolean)) return; if (c.speak) c.pr[p.id] = v.map(t => t ? prep(t) : null); }
  else if (c.acc === 'img') { const f = /^data:image\/(jpeg|png);base64,(.+)$/.exec(v || ''); if (!f) return; const n = `d${Date.now()}_${p.id}.${f[1] === 'png' ? 'png' : 'jpg'}`; fs.writeFileSync(at('live/art', n), Buffer.from(f[2], 'base64')); v = 'art/' + n; }
  else if (c.acc === 'num') { v = +v; if (!isFinite(v)) return; if (c.own && c.own[v] === p.id) return toPhone(p.id, { t: 'own' }); }
  if (c.check && !c.check(p.id, v)) return toPhone(p.id, { t: 'bad' });
  c.picks[p.id] = v; c.at[p.id] = Date.now(); S.done = Object.keys(c.picks); if (c.on) c.on(p.id, v); flash(p.color, 550, 'up'); push();
}
// подсчёт голосов с учётом чёрных голосов предателей: [{v:[id], x:лишние}]
const tally = (votes, n) => Array.from({ length: n }, (_, k) => { const v = Object.keys(votes).filter(id => votes[id] === k); return { v, x: roles.extraVotes(votes, k), get n() { return this.v.length + this.x; } }; });

// ---------- выбор из запаса без повторов между играми
function take(key, list, n = 1) { const u = used[key] = used[key] || []; let free = list.map((_, i) => i).filter(i => !u.includes(i)); if (free.length < n) { used[key] = []; free = list.map((_, i) => i); } const g = shuffle(free).slice(0, n); used[key].push(...g); while (g.length < n && list.length) g.push(Math.random() * list.length | 0); return g.map(i => typeof list[i] === 'object' && !Array.isArray(list[i]) ? { ...list[i], _i: i } : list[i]); }
const J = (f, d) => readJ(PD(f), d);

// ---------- память между частями и языковая модель
const llm = require('./llm.js')(cfg.llm, () => S.phase === 'mini'), saga = require('./saga.js')(process.env.SAGA || (process.env.SAVE ? process.env.SAVE + '.saga' : at('live/saga.json')), { get mem() { return mem; }, PARTN, all: () => [...players.values()] });

// ---------- среда для раундов
const R = {
  get S() { return S; }, set, wait, sleep, live, ids, name, P: id => players.get(id), host: hostId, collect, gain, place, team, say, play, speak, prep, line, busy: () => Math.max(0, speech.until - Date.now()), hold, spoken, take, J, B, rnd, shuffle, clamp, tally, durOf, toStage, toPhone, buzz, push, PARTN, FAST,
  get mem() { return mem; }, get stars() { return starSum(); }, get roles() { return roles; }, tree: o => light({ t: 'tr', o }, () => TREE.fx('tr', o)), flash: (...a) => flash(...a), en: bilingual, all: () => [...players.values()], fact: t => story.fact(t), quote: (n, t) => story.quote(n, t), spirit: (d, w) => story.spirit(d, w), llm: o => llm.ask(o), get saga() { return saga; },
  get cutDone() { return cutDone; }, // id последней доигранной сцены
  input: f => { R._in = f; }, // сырые сообщения телефонов {id,x,y,b,k} для раундов вне мини-игр
};
const TREE = cfg.tree && !process.env.NOTREE ? require('./tree.js')(cfg.tree, at) : { ok: false, flash() { }, fx() { }, music() { }, start() { } };
// свет: настоящая ёлка, гирлянда на экране и телефоны-лампочки получают одни и те же команды
const light = (m, real) => { if (real) real(); toStage(m); if (S.phase !== 'mini') wss.clients.forEach(w => w.pid && send(w, m)); }, flash = (c, ms = 450, kind = 'all') => light({ t: 'gl', c, ms, kind }, () => TREE.flash(c, ms, kind));
const headOf = n => { try { return require(at('parts', n, 'part.js')).head; } catch { return {}; } }, partDef = require(PD('part.js')), part = partDef.make(R), PROGRAM = partDef.head.simple && process.env.NOMIX !== '1' ? require('./absurd.js').mix(part) : part.program, META = { ...partDef.head, roles: part.roles || {} }, NEED = part.need ?? .6;
const SIMPLE = !!partDef.head.simple, roles = require('./roles.js')(R, part, () => stars), LIB = require('./rounds.js')(R, part); { const s = readJ(SAVE, null); if (s && s.roles) roles.load(s.roles); if (s) doneEnd = !!s.fin; }
// кто играл раньше (в том числе на другом компьютере), того можно выбрать при входе
for (const r of [...saga.raw.hist, ...Object.values(saga.raw.parts)]) for (const s of r.scores || []) if (s.name && s.id && !players.has(s.id) && ![...players.values()].some(p => saga.norm(p.name) === saga.norm(s.name))) players.set(s.id, { id: s.id, name: s.name, emoji: s.emoji || '🎅', color: s.color, score: 0, on: false });
const party = require('./party.js')(R, part, { llm, saga, at, dir: PD(), lib: LIB._, trs: l => story.trs(l), mini: r => mini(r) });
const HIST = process.env.SAVE ? { later() { } } : require('./history.js')(at, { push: cfg.historyPush });
const story = require('./story.js')(R, part, { saga, llm, at, roles: () => roles, starSum, meta: () => META });

// ---------- раунды движка
let miniDone = null, cutDone = null;
async function title(r) { const N = part.names[r.t || r.g || r.k] || {}; R.round = N.n; set({ phase: 'title', ...N, g: r.g, k: r.k }); if (SIMPLE) { say('t_' + (r.t || r.g || r.k)); return wait(Math.max(7000, (durOf('t_' + (r.t || r.g || r.k)) + 1.6) * 1000)); } roles.prep(r); say('t_' + (r.t || r.g || r.k)); await wait(Math.max(r.g ? 15000 : 10500, (durOf('t_' + (r.t || r.g || r.k)) + 1.5) * 1000), () => roles.prepDone()); roles.prepEnd(); }
async function mini(r) {
  story.init(); const who = ids(); if (!who.length) return; const N = part.names[r.g], mid = Date.now(), evil = r.boss && !SIMPLE ? roles.unmask(who) : []; if (evil.length) { set({ phase: 'info', faces: evil, big: B('МАСКИ СОРВАНЫ!', 'THE MASKS ARE OFF!'), h: B('Боссом управляют предатели', 'The traitors control the boss'), sfx: 'fbi', mus: 'boss' }); say('unmask'); evil.forEach(id => buzz(id, 400, '#ff0000')); await wait(6500); } miniDone = null; if (!SIMPLE) roles.miniStart(r.g, N, !!r.boss);
  set({ phase: 'mini', g: r.g, mid, ids: who, ctl: N.ctl, evil, boss: !!r.boss, mem: r.g === 'cars' ? mem.cars : part.miniMem ? part.miniMem(r.g) : undefined, story: story.compact(), ctls: evil.length ? Object.fromEntries(evil.map(id => [id, { t: 'evil', cards: (N.evil || []) }])) : undefined });
  await wait((r.boss ? 260000 : 185000) * FAST, () => miniDone && miniDone.mid === mid); const res = miniDone && miniDone.mid === mid ? miniDone : { ranks: [shuffle(who)], note: {}, team: .5 }, g = {}; if (!SIMPLE) roles.miniEnd();
  const t = res.team ?? (res.win ? 1 : 0), got = r.boss ? 0 : team(t, N.n); if (r.boss) { mem.won = !!res.win; if (!SIMPLE) { story.setEnd(); story.epStart(); } who.forEach(id => gain(id, evil.includes(id) ? (res.win ? 0 : 1500) : res.win ? 800 : 0, g)); }
  place(res.ranks.map(x => x.filter(id => !evil.includes(id))).filter(x => x.length), g, r.boss ? 1.1 : 1); const extra = SIMPLE ? {} : roles.afterMini(res, g, who); { const o = res.ranks.flat(); if (o.length > 1) story.fact(`${r.boss ? 'Финальный бой' : 'Игра'} «${N.n.ru}»: ${r.boss ? (res.win ? 'команда победила' : 'команда проиграла') : `первое место ${name(o[0])}, последнее ${name(o[o.length - 1])}${SIMPLE ? '' : `, звёзд ${got} из 3`}`}`); }
  set({ phase: 'minires', ...N, g: r.g, ranks: res.ranks, note: res.note || {}, gains: g, win: res.win, team: t, got, max: 3, boss: !!r.boss, ...extra }); if (SIMPLE) { const S1 = S, o = res.ranks.flat(); party.quip(r.boss ? `Финальный бой «${N.n.ru}»: ${res.win ? 'команда побеждает' : 'команда проигрывает'}. Больше всех пользы от игрока ${name(o[0])}, меньше всех от игрока ${name(o[o.length - 1])}.` : `Игра «${N.n.ru}» (${N.how?.ru || ''}). Первое место ${name(o[0])}, последнее ${name(o[o.length - 1])}.`, () => S === S1); return wait(r.boss ? 8000 : 7500); } await wait(r.boss ? 9000 : 9500);
}
async function cut(r) { cutDone = null; const id = Date.now(); set({ phase: 'cut', c: r.c, id, won: mem.won, ids: ids(), evil: roles.evilIds(), mem: part.cutMem ? part.cutMem(r.c) : {}, story: story.compact() }); R.tree({ k: 'cut', c: r.c, t0: Date.now() }); await wait(150000 * FAST, () => cutDone === id); R.tree(null); }
// общая таблица после каждого раунда с очками: коротко, с обгонами. was – очки на прошлой таблице
let was = {}; const nowScores = () => Object.fromEntries([...players.values()].map(p => [p.id, p.score]));
async function board(r, next) { if (!SIMPLE || r.boss || ['last', 'cut', 'gag', 'scores'].includes(r.k) || !next || next.k === 'scores' || ![...players.values()].some(p => p.score !== (was[p.id] || 0))) return; set({ phase: 'scores', quick: 1, was }); was = nowScores(); await wait(5600); }
async function scores() { const j = story.takeRoast(); set({ phase: 'scores', was }); was = nowScores(); if (j && j.p.url) { toStage({ t: 'play', url: j.p.url, sub: j.t }); await wait(Math.max(7500, (j.p.dur + 2) * 1000)); } else { say('sc_' + (Math.random() * (part.scoreLines || 4) | 0)); await wait(7500); } }
const ENGINE = { cut, mini, scores, roles: () => roles.deal(), meet: r => roles.meet(r) };
// ---------- сцена после титров: звезда, снеговик, коза и последний на вертеле. Висит, пока ведущий не вернётся в лобби
async function after() {
  const h = hall(), nm = k => h[k] && h[k].name; R.tree(null); set({ phase: 'after', st: 0, cast: [nm(1) && [B('В главной роли', 'Starring'), nm(1)], nm(2) && [B('Снеговик', 'Snowman'), nm(2)], nm(3) && [B('Коза', 'Goat'), nm(3)], [B('Шашлык', 'Barbecue'), nm('last')], [B('Консультант по абсурду', 'Absurdity consultant'), 'Черемша'], [B('Кредит на мандарины', 'Tangerine loan'), B('не выдан', 'denied')], [B('Ни одна коза не пострадала', 'No goats were harmed'), B('Почти', 'Almost')]].filter(Boolean) }); say('after_0', 5200); await wait(10500);
  for (const k of [1, 2, 3]) if (h[k]) { set({ phase: 'after', st: k, who: h[k].id, name: h[k].name }); say('after_' + k, 500); await wait(6800); }
  set({ phase: 'after', st: 4, who: h.last.id, name: h.last.name }); say('after_4', 700); const S1 = S; setTimeout(() => S === S1 && party.quip(`Сцена после титров. Последнее место: ${h.last.name}, за это он крутится на вертеле над костром в шапке Деда Мороза и с яблоком во рту, остальные смотрят. Подколи его, как шеф-повар.`, () => S === S1), 6500);
}
async function run(from, only) {
  const my = ++runId; paused = false; col = null; R._in = null; await new Promise(r => setTimeout(r, 120)); was = from === 0 ? {} : nowScores(); if (from === 0) { players.forEach(p => p.score = 0); mem = {}; stars = []; roles.reset(); doneEnd = false; } story.init(); if (SIMPLE) party.warm(); else story.prepare();
  try {
    for (let i = from; i < PROGRAM.length; i++) { progPos = i; const r = SIMPLE && PROGRAM[i].k === 'persuade' && !llm.ok ? { k: 'joke', n: 1 } : PROGRAM[i], f = (part.rounds || {})[r.k] || (SIMPLE && party.rounds[r.k]) || story.rounds[r.k] || LIB[r.k] || ENGINE[r.k]; if (r.if && !r.if(mem)) continue; if (!f) { console.error('ERR нет раунда', r.k); continue; } if (i >= 1 && from > 0 && r.k !== 'roles' && !SIMPLE) roles.ensure(); if (r.k === 'mini' || (part.names[r.k] && !r.notitle)) await title(r); await f(r); R._in = null; if (!only) await board(r, PROGRAM[i + 1]); if (['mini', 'meet', 'choice', 'talk'].includes(r.k) && PROGRAM.slice(i + 1, i + 4).some(x => x.k === 'scores')) story.roast(); progPos = i + 1 < PROGRAM.length ? i + 1 : 0; if (only) break; }
    if (SIMPLE && !doneEnd) { set({ phase: 'wait' }); mem.end = mem.won ? 'win' : 'lose'; mem.aw = await party.awards(); doneEnd = true; story.record(); HIST.later(`Часть ${PARTN}: первое место ${[...players.values()].sort((a, b) => b.score - a.score)[0]?.name || ''}`); } if (!doneEnd) { roles.finish(); doneEnd = true; if (PROGRAM.some(r => r.k === 'ending')) { story.final(); HIST.later(`Часть ${PARTN}: концовка «${(part.endings || []).find(e => e.k === mem.end)?.n?.ru || mem.end}»`); } } set({ phase: 'podium', evil: roles.evilIds(), rolesOf: SIMPLE ? mem.aw || {} : roles.reveal(), won: mem.won }); R.tree(null); say('podium', 800); R.tree({ k: 'party' }); if (SIMPLE && hall()) { await wait(22000); await after(); } await wait(1e9);
  } catch (e) { if (e !== 'cancel') { console.error('ERR', e); if (my === runId) set({ phase: 'lobby' }); } }
}
function lobby(reset) { ++runId; paused = false; col = null; R.tree(null); if (reset) { players.forEach(p => p.score = 0); progPos = 0; mem = {}; stars = []; roles.reset(); doneEnd = false; } setTimeout(() => set({ phase: 'lobby' }), 150); }

// ---------- файлы
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', json: 'application/json', mp3: 'audio/mpeg', wav: 'audio/wav', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2' };
const ROOTS = { part: PD(), three: at('node_modules/three'), face: at('live/faces'), art: at('live/art'), tts: at('live/voice'), toys: at('live/toys'), sfx: at('core/sfx'), music: PD('music'), voice: PD(VDIR), fx: at('core/fx'), partof: at('parts') };
const srv = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/status') { r.writeHead(200, { 'Content-Type': 'application/json' }); return r.end(JSON.stringify({ stage: !!stage, screens: [...screens.values()].map(w => w.ip), part: PARTN, phase: S.phase + '/' + (S.g || S.kind || S.c || S.st || ''), prog: progPos, players: live().length, stars: starSum().got + '/' + starSum().max, tree: TREE.ok, dims })); }
  if (u === '/key' || u === '/key/state' || u === '/key.html') { // ключ модели: только с этого же компьютера, не по сети
    const loc = /^(::1|127\.|::ffff:127\.)/.test(q.socket.remoteAddress) && /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(q.headers.host || ''); if (!loc) { r.writeHead(403, { 'Content-Type': MIME.html }); return r.end('Открой эту страницу на компьютере с игрой: http://127.0.0.1:' + PORT + '/key'); }
    const out = o => { r.writeHead(200, { 'Content-Type': MIME.json, 'Cache-Control': 'no-store' }); r.end(JSON.stringify(o)); }; if (u === '/key/state') return out({ state: llm.state, on: llm.ok });
    if (q.method === 'POST') { if (!/^application\/json/.test(q.headers['content-type'] || '') || (q.headers.origin && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(q.headers.origin))) { r.writeHead(403); return r.end(); } let b = ''; q.on('data', d => { b += d; if (b.length > 2000) q.destroy(); }); q.on('end', async () => { let k = ''; try { k = JSON.parse(b).key; } catch { } out({ state: await llm.setKey(k) }); }); return; }
    u = '/key.html';
  }
  if (u === '/vo') { r.writeHead(200, { 'Content-Type': MIME.json, 'Cache-Control': 'no-cache' }); const L = { ...readJ(at('core/lines.json'), {}), ...readJ(PD('lines.json'), {}) }; delete L._voices; return r.end(JSON.stringify(Object.fromEntries(Object.entries(L).map(([k, v]) => [k, v.slice(0, 2)])))); } if (u === '/favicon.ico') { r.writeHead(204); return r.end(); } if (u === '/') u = '/phone.html'; if (u === '/tv') u = '/tv.html'; const [, a, ...rest] = u.split('/'), base = ROOTS[a] || at('core/public'); let f = path.normalize(path.join(base, ROOTS[a] ? rest.join('/') : u)); if (!f.startsWith(base)) { r.writeHead(403); return r.end(); }
  if (a === 'sfx' && !fs.existsSync(f)) f = PD('sfx', rest.join('/')); if (a === 'sfx' && !fs.existsSync(f)) f = at('core/fx', rest.join('/')); // звуки части дополняют общие
  fs.stat(f, (e, st) => { if (e || !st.isFile()) { r.writeHead(404); return r.end('нет такого'); } const h = { 'Content-Type': MIME[f.split('.').pop().toLowerCase()] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': a === 'three' || a === 'fonts' ? 'max-age=86400' : 'no-cache' }, m = /bytes=(\d*)-(\d*)/.exec(q.headers.range || ''); if (m && st.size) { const s = +m[1] || 0, en = m[2] ? Math.min(+m[2], st.size - 1) : st.size - 1; r.writeHead(206, { ...h, 'Content-Range': `bytes ${s}-${en}/${st.size}`, 'Content-Length': en - s + 1 }); fs.createReadStream(f, { start: s, end: en }).pipe(r); } else { r.writeHead(200, { ...h, 'Content-Length': st.size }); fs.createReadStream(f).pipe(r); } });
});

// ---------- связь
const wss = new WebSocketServer({ server: srv, maxPayload: 4e6 });
wss.on('connection', (ws, rq) => {
  ws.wid = 'w' + ++wsn; ws.ip = rq.socket.remoteAddress.replace('::ffff:', ''); ws.alive = true; ws.on('pong', () => ws.alive = true); ws.on('error', () => { }); send(ws, pub());
  ws.on('close', () => { if (ws === stage) stage = null; if (screens.delete(ws.wid)) toStage({ t: 'rtc', from: ws.wid, bye: 1 }); const p = players.get(ws.pid); if (p && p.ws === ws) { p.on = false; p.ws = null; push(); } });
  ws.on('message', raw => { let m; try { m = JSON.parse(raw); } catch { return; } try { handle(ws, m); } catch (e) { console.error('ERR msg', m && m.t, e); } });
});
function handle(ws, m) {
  const p = players.get(ws.pid);
  if (m.t === 'stage') { stage = ws; screens.forEach(w => send(w, { t: 'stageup' })); return; } if (m.t === 'screen') { screens.set(ws.wid, ws); return; } if (m.t === 'dim') { dims[ws.ip] = m.d; return; }
  if (m.t === 'rtc') { if (ws === stage) send(screens.get(m.to), m); else toStage({ ...m, from: ws.wid }); return; }
  if (ws === stage) return fromStage(m);
  if (m.t === 'hi') { const x = players.get(m.id); if (!x) return send(ws, { t: 'me', id: null }); if (x.ws && x.ws !== ws) x.ws.pid = null; ws.pid = x.id; x.ws = ws; x.on = true; x.joined = x.joined || Date.now(); if (m.lang) x.lang = m.lang; send(ws, { t: 'me', id: x.id }); roles.hello(x.id); push(); return; }
  if (m.t === 'join') {
    let x = p || (m.as && players.has(m.as) && !players.get(m.as).on ? players.get(m.as) : null) || [...players.values()].find(q => !q.on && q.name && saga.norm(q.name) === saga.norm(m.name)); if (!x) { const id = Math.random().toString(36).slice(2, 9), uc = [...players.values()].filter(p => p.on || p.score).map(p => p.color); x = { id, score: 0, joined: Date.now(), color: COLORS.find(c => !uc.includes(c)) || COLORS[players.size % COLORS.length] }; players.set(id, x); }
    x.joined = x.joined || Date.now(); x.name = String(m.name || '?').trim().slice(0, 14) || '?'; x.emoji = String(m.emoji || '🎅').slice(0, 8); x.lang = m.lang; x.on = true; x.ws = ws; ws.pid = x.id; const f = /^data:image\/jpeg;base64,(.+)$/.exec(m.face || ''); if (f) { fs.writeFileSync(at('live/faces', x.id + '.jpg'), Buffer.from(f[1], 'base64')); x.face = Date.now(); }
    send(ws, { t: 'me', id: x.id }); toStage({ t: 'joined', id: x.id }); flash(x.color, 1200, 'up'); roles.hello(x.id); push(); return;
  }
  if (!p) return;
  if (m.t === 'in') { const o = { t: 'in', id: p.id, x: +m.x || 0, y: +m.y || 0, b: m.b ? 1 : 0, k: m.k ? String(m.k).slice(0, 24) : undefined, d: m.d }; if (S.phase === 'mini') toStage(o); else if (R._in) R._in(o); return; }
  if (m.t === 'ans') return answer(p, m.v); if (m.t === 'act') return roles.act(p.id, m);
  if (m.t === 'emo') { toStage({ t: 'emo', id: p.id, e: String(m.e).slice(0, 8) }); if (R._emo) R._emo(p.id, m.e); flash(p.color, 500, 'up'); return; }
  if (m.t === 'snow' && S.phase === 'lobby') { toStage({ t: 'snow', id: p.id, to: players.get(m.id)?.on ? m.id : null }); return; } // снежок в лобби
  if (m.t === 'toy') { const f = /^data:image\/png;base64,(.+)$/.exec(m.v || ''); if (!f || f[1].length > 14e5) return; const n = `${Date.now()}_${p.id}.png`; fs.writeFileSync(at('live/toys', n), Buffer.from(f[1], 'base64')); saga.toy(p.name, { color: p.color, art: 'toys/' + n }); toStage({ t: 'toy', id: p.id, name: p.name, color: p.color, art: 'toys/' + n }); flash(p.color, 1500, 'up'); push(); return; }
  if (p.id !== hostId()) return;
  if (m.t === 'start') run(m.from ?? progPos, m.only); if (m.t === 'skip' && waiter) waiter.skip = true; if (m.t === 'pause') { paused = !paused; push(); } if (m.t === 'set') { if ('en' in m) SET.en = !!m.en; fs.writeFile(at('live/settings.json'), JSON.stringify(SET), () => { }); push(); } if (m.t === 'lobby') lobby(m.reset);
  if (m.t === 'kick' && players.has(m.id) && m.id !== p.id) { toPhone(m.id, { t: 'me', id: null }); players.delete(m.id); push(); }
  if (m.t === 'part' && PARTS.includes(String(m.n)) && S.phase === 'lobby') { fs.writeFileSync(at('live/part.txt'), String(m.n)); console.log('часть', m.n); setTimeout(() => process.exit(7), 300); } // цикл запуска поднимет сервер с новой частью
}
function fromStage(m) {
  if (m.t === 'mini' && S.phase === 'mini' && m.mid === S.mid) miniDone = m; else if (m.t === 'cut') cutDone = m.id; else if (m.t === 'go') roles.go(); else if (m.t === 'ctl' && S.phase === 'mini') { if (m.id) { S.ctls = { ...S.ctls, [m.id]: m.ctl }; } else S.ctl = m.ctl; push(); }
  else if (m.t === 'buzz') { const x = players.get(m.id); if (x) { send(x.ws, m); if (m.ms >= 150 && !S.boss) flash(x.color, 350, m.ms >= 300 ? 'up' : 'all'); } } else if (m.t === 'phone') toPhone(m.id, { t: 'fx', ...m.o }); // мини-игра пишет на телефон игрока
  else if (m.t === 'mus') TREE.music(m.id ? m : null); else if (m.t === 'tr') R.tree(m.o); else if (m.t === 'key') { if (S.phase === 'lobby') { if (live().length) run(progPos); } else if (waiter) waiter.skip = true; }
}
setInterval(() => wss.clients.forEach(w => { if (!w.alive) return w.terminate(); w.alive = false; w.ping(); }), 8000);
TREE.start(() => ({ S, players: [...players.values()], paused, stars: starSum() }), PD('music/env.json')); srv.listen(PORT, '0.0.0.0', () => { console.log(`Замес ${PARTN}: ${URL_}`); setTimeout(() => { if (!llm.ok && !process.env.NOLLM) console.log(`Ключ DeepSeek можно вставить здесь: http://127.0.0.1:${PORT}/key`); }, 4000); });
process.on('uncaughtException', e => console.error('ERR', e)); process.on('unhandledRejection', e => console.error('REJ', e));
