// Тайные роли. Предатели копят чёрную кассу, портят игры, подменяют чужие ответы, подставляют невиновных, вербуют новых.
// Кого не посадили до финала, тот управляет боссом. У остальных свои способности и свои цели.
module.exports = (R, part, stars) => {
  const { B, rnd, shuffle } = R, TEST = process.env.TESTROLE;
  const CARDS = { // общие диверсии; свои добавляет каждая мини-игра: names[g].sab
    dark: { n: B('Вырубить свет', 'Kill the lights'), icon: '🌑', cost: 2, all: 1 }, drunk: { n: B('Управление наоборот всем', 'Flip everyone’s controls'), icon: '🥴', cost: 3, all: 1 },
    invert: { n: B('Управление наоборот', 'Flip controls'), icon: '🙃', cost: 1 }, freeze: { n: B('Заморозить', 'Freeze'), icon: '🧊', cost: 2 }, tomato: { n: B('Залепить экран', 'Splat the screen'), icon: '🍅', cost: 1 },
    swap: { n: B('Поменять телами', 'Swap bodies'), icon: '🔀', cost: 2 }, rob: { n: B('Обчистить карманы', 'Pick pockets'), icon: '💰', cost: 2 }, lag: { n: B('Замедлить', 'Slow down'), icon: '🐌', cost: 1 },
  }, FUN = [{ k: 'cheer', n: B('Подбодрить', 'Cheer'), icon: '📣', cost: 1 }, { k: 'boo', n: B('Освистать', 'Boo'), icon: '👎', cost: 1 }, { k: 'snow', n: B('Кинуть снежок', 'Throw a snowball'), icon: '❄️', cost: 1 }];
  const ROLE = {
    traitor: { icon: '🐀', n: B('Предатель', 'Traitor'), s: B('портит игры, копит чёрную кассу, в финале станет боссом', 'ruins games, fills the black fund, becomes the boss in the finale'), goal: B('Не дай команде набрать звёзды и не попадись. Каждая потерянная звезда и каждая диверсия кладут деньги в чёрную кассу. Доживёшь на свободе до финала – станешь боссом и заберёшь кассу.', 'Keep the crew from earning stars and stay hidden. Every lost star and every sabotage fills the black fund. Stay free until the finale and you become the boss and take the fund.') },
    detective: { icon: '🔎', n: B('Детектив', 'Detective'), s: B('раз в акт проверяет одного игрока', 'checks one player per act'), goal: B('Раз в акт можешь проверить одного игрока: чист или подозрителен. Шут тоже выглядит подозрительно.', 'Once per act you can check one player: clean or suspicious. The jester looks suspicious too.') },
    guard: { icon: '🛡️', n: B('Телохранитель', 'Bodyguard'), s: B('прикрывает от диверсий', 'protects from sabotage'), goal: B('Перед каждой игрой прикрой кого-то. Диверсия против него отскочит и даст точную улику, а тебе – очки.', 'Before each game protect someone. A sabotage against them bounces back, leaves a hard clue and earns you points.') },
    jester: { icon: '🃏', n: B('Шут', 'Jester'), s: B('мечтает сесть в тюрьму', 'dreams of going to jail'), goal: B('Твоя мечта – сесть в тюрьму. Веди себя подозрительно! Посадят на собрании – получишь 1500.', 'Your dream is to go to jail. Act suspicious! If the meeting jails you, you get 1500.') },
    reporter: { icon: '📰', n: B('Репортёр', 'Reporter'), s: B('узнаёт правдивые факты', 'gets true facts'), goal: B('Перед каждым собранием получаешь один правдивый факт о предателях. Решай, делиться или нет.', 'Before every meeting you get one true fact about the traitors. Share it or keep it.') },
    citizen: { icon: '🙂', n: B('Свой', 'Loyal'), s: B('голосует за двоих: верный голос дороже', 'a correct vote pays double'), goal: B('Собирай звёзды и ищи крысу. Верный голос на собрании приносит тебе вдвое больше.', 'Earn stars and hunt the rat. A correct vote at a meeting pays you double.') },
  };
  for (const k in part.roles || {}) ROLE[k] = { ...ROLE[k], ...part.roles[k] };
  const WORDS = part.data?.words || [B('кабачок', 'zucchini'), B('пылесос', 'vacuum'), B('сосед', 'neighbor'), B('бабушка', 'grandma'), B('носок', 'sock'), B('пингвин', 'penguin'), B('холодец', 'jelly'), B('юрист', 'lawyer'), B('шашлык', 'barbecue'), B('ипотека', 'mortgage'), B('батарея', 'radiator'), B('тапок', 'slipper')];
  const fresh = () => ({ r: {}, jail: {}, pot: 0, act: 0, log: [], seen: 0, checks: {}, known: {}, frames: {}, frame: null, protect: null, bets: {}, mis: {}, word: {}, black: {}, alibi: {}, right: {}, unmasked: false, offers: 0, spent: 0, caught: 0 });
  let st = fresh(), started = false, en = {}, cool = {}, ready = new Set(), rob = [], tam = [], col = null, pr = null, t0 = 0, tick = null, gname = null, offer = null;
  const is = (id, r) => st.r[id] === r, free = id => !st.jail[id], alive = () => R.ids(), traitors = () => Object.keys(st.r).filter(id => is(id, 'traitor')), freeT = () => traitors().filter(free), face = id => ({ id, name: R.name(id) }), others = id => alive().filter(x => x !== id);
  const note = (id, t, icon = '🤫', ms = 5000) => R.toPhone(id, { t: 'note', m: t, icon, ms });
  const view = id => { const r = st.r[id]; if (!r) return null; const d = ROLE[r], T = r === 'traitor'; return { t: 'role', r, icon: d.icon, n: d.n, goal: d.goal, jail: !!st.jail[id], mates: T ? traitors().filter(x => x !== id).map(face) : [], pot: T ? st.pot : undefined, known: st.known[id] || [], check: r === 'detective' ? Math.max(0, st.act + 1 - (st.checks[id] || 0)) : undefined, frame: T ? Math.max(0, st.act + 1 - (st.frames[id] || 0)) : undefined, shop: T ? SHOP.map(s => ({ ...s, f: undefined })) : undefined }; };
  const tell = (id, x) => { const v = view(id); if (v) R.toPhone(id, { ...v, ...x }); }, tellAll = x => alive().forEach(id => tell(id, x)), tellT = x => traitors().forEach(id => tell(id, { quiet: 1, ...x }));
  // ---------- чёрный рынок: касса общая, траты уменьшают будущий куш
  const SHOP = [
    { k: 'alibi', n: B('Алиби: детектив увидит «чист»', 'Alibi: the detective sees “clean”'), icon: '🧾', cost: 250, f: id => { st.alibi[id] = 1; } },
    { k: 'black', n: B('Чёрный голос: твой следующий голос считается за два', 'Black vote: your next vote counts twice'), icon: '🗳️', cost: 200, f: id => { st.black[id] = 1; } },
    { k: 'leader', n: B('Обобрать лидера на 12% очков', 'Rob the leader of 12% of the score'), icon: '🏴‍☠️', cost: 300, f: () => { const l = R.live().filter(p => !is(p.id, 'traitor')).sort((a, b) => b.score - a.score)[0]; if (!l) return; const x = Math.round(l.score * .12); R.gain(l.id, -x); st.pot += x; clue('leader', null, null); note(l.id, B(`Тебя обокрали на ${x}!`, `You were robbed of ${x}!`), '🏴‍☠️'); } },
    { k: 'rumor', n: B('Пустить слух: ложная улика на жертву', 'Spread a rumour: a false clue on a victim'), icon: '🗞️', cost: 150, target: 1, f: (id, v) => { st.log.push({ g: B('Анонимка', 'Anonymous letter'), k: 'rumor', icon: '🗞️', n: B('Кто-то прислал донос', 'Someone sent a tip'), sus: shuffle([v, ...shuffle(others(v).filter(x => !is(x, 'traitor'))).slice(0, 1)]) }); } },
  ];
  // улика: предатель среди 3 подозреваемых; если кого-то подставили, предателя в списке нет
  function clue(k, by, card, hard) { const c = card || CARDS[k] || {}, pool = alive().filter(free), T = by || rnd(freeT().length ? freeT() : traitors()), fr = st.frame && pool.includes(st.frame) ? st.frame : null, loyal = shuffle(pool.filter(x => !is(x, 'traitor') && x !== fr)); if (!T) return; const n = hard ? 1 : pool.length > 5 ? 2 : 1, sus = fr && !hard ? [fr, ...loyal.slice(0, n)] : [T, ...loyal.slice(0, n)]; st.log.push({ g: gname || B(''), k, icon: c.icon || '💥', n: c.n || B('Диверсия', 'Sabotage'), sus: shuffle(sus), hard: !!hard }); }
  const pay = x => { st.pot += x; tellT(); };

  function assign(list) {
    const n = list.length, T = TEST ? 2 : n >= 10 ? 3 : n >= 6 ? 2 : 1, set = [...Array(Math.min(T, Math.max(1, n - 2))).fill('traitor'), 'detective', ...(n >= 4 ? ['guard'] : []), ...(n >= 5 ? ['jester'] : []), ...(n >= 7 ? ['reporter'] : [])]; while (set.length < n) set.push('citizen');
    const l = shuffle(list), last = R.mem.lastT || []; l.sort((a, b) => last.includes(a) - last.includes(b)); st.r = {}; const s2 = set.slice(0, n); l.forEach((id, i) => { st.r[id] = s2[i]; }); R.mem.lastT = traitors(); // прошлые предатели реже становятся ими снова
  }
  async function deal() { assign(alive()); ready.clear(); R.set({ phase: 'roles', n: alive().length, t: traitors().length, roles: [...new Set(Object.values(st.r))].map(k => ({ icon: ROLE[k].icon, n: ROLE[k].n, s: ROLE[k].s })) }); R.say('roles'); tellAll({ show: 1 }); await R.wait(40000, () => alive().every(id => ready.has(id))); tellAll({ hide: 1, quiet: 1 }); }

  // ---------- подготовка перед раундом: у каждого есть тайное дело, поэтому в телефон смотрят все
  function prep(r) {
    ready.clear(); st.bets = {}; st.protect = null; st.mis = {}; t0 = Date.now(); if (!Object.keys(st.r).length || !r.g) { pr = null; return; } pr = r; const l = alive();
    l.forEach((id, i) => {
      const T = is(id, 'traitor') && free(id), o = shuffle(others(id)), v = o.find(x => !is(x, 'traitor')) || o[0]; let m;
      if (r.boss) m = null; else if (T) m = rnd([{ k: 'sink', id: v, pay: 300, n: B(`Пусть ${R.name(v)} окажется в последней тройке`, `Make ${R.name(v)} finish in the bottom three`) }, { k: 'low', pay: 400, n: B('Пусть команда получит не больше одной звезды', 'Keep the crew at one star or less') }, { k: 'hide', pay: 300, n: B('Сделай диверсию и сам окажись в первой половине', 'Sabotage and still finish in the top half') }]);
      else m = rnd([{ k: 'beat', id: o[0], pay: 200, n: B(`Обойди игрока ${R.name(o[0])}`, `Finish above ${R.name(o[0])}`) }, { k: 'spot', at: 2 + Math.random() * Math.max(1, l.length - 2) | 0, pay: 350, n: null }, { k: 'top', pay: 200, n: B('Войди в первую тройку', 'Finish in the top three') }]);
      if (m && m.k === 'spot') m.n = B(`Займи ровно ${m.at + 1}-е место`, `Finish exactly #${m.at + 1}`); st.mis[id] = m; R.toPhone(id, { t: 'prep', mis: m && { n: m.n, pay: m.pay }, bet: !r.boss, protect: is(id, 'guard') && free(id), check: is(id, 'detective') && free(id) && (st.checks[id] || 0) <= st.act, frame: T && (st.frames[id] || 0) <= st.act, mates: T ? traitors().filter(x => x !== id).map(face) : undefined });
    });
  }
  const prepDone = () => pr && Date.now() - t0 > 6500 / R.FAST && alive().every(id => ready.has(id)), prepEnd = () => { alive().forEach(id => R.toPhone(id, { t: 'prep', end: 1 })); pr = null; };

  // ---------- мини-игра
  function miniStart(g, N, boss) {
    gname = N.n; started = false; rob = []; en = {}; cool = {}; const own = Object.entries(N.sab || {}).map(([k, c]) => ({ k, own: 1, cost: 2, ...c }));
    if (boss) return; alive().forEach(id => { const T = is(id, 'traitor') && free(id); en[id] = 3; const deck = T ? [...own, ...shuffle(Object.keys(CARDS).filter(k => !(N.nosab || []).includes(k))).slice(0, 5 - Math.min(2, own.length)).map(k => ({ k, ...CARDS[k] }))] : FUN; st['d_' + id] = deck; R.toPhone(id, { t: 'deck', cards: deck, e: 3 }); });
    clearInterval(tick); tick = setInterval(() => { for (const id in en) if (en[id] < 5) { en[id] = Math.min(5, en[id] + .125); if (en[id] % .5 === 0) R.toPhone(id, { t: 'deck', e: en[id] }); } }, 1000 / R.FAST);
  }
  const miniEnd = () => { clearInterval(tick); alive().forEach(id => R.toPhone(id, { t: 'deck', end: 1 })); for (const k in st) if (k.startsWith('d_')) delete st[k]; };
  function sab(id, m) {
    const deck = st['d_' + id]; if (!deck || R.S.phase !== 'mini') return; const c = deck.find(c => c.k === m.k); if (!c || en[id] < c.cost || Date.now() < (cool[id] || 0)) return; if (!started) return note(id, B('Рано! Дождись старта', 'Too early! Wait for the start'), '⏳'); cool[id] = Date.now() + 2500; en[id] -= c.cost; R.toPhone(id, { t: 'deck', e: en[id], cd: 2500 }); const pool = others(id).filter(x => !is(x, 'traitor')), tid = c.all ? null : alive().includes(m.id) ? m.id : rnd(pool.length ? pool : others(id));
    if (!is(id, 'traitor') || !free(id)) { R.toStage({ t: 'fun', k: c.k, id, to: tid }); return; }
    const used = st.mis[id]; if (used) used.did = 1;
    if (tid && st.protect === tid) { const g = Object.keys(st.r).find(x => is(x, 'guard')); clue(c.k, id, c, true); R.toStage({ t: 'sab', k: 'block', id: tid }); if (g) { R.gain(g, 300); note(g, B(`Ты отбил диверсию! +300`, 'You blocked a sabotage! +300'), '🛡️'); } note(id, B('Жертву прикрыли! Осталась точная улика', 'The victim was protected! You left a hard clue'), '⚠️'); return; }
    if (c.k === 'rob') rob.push({ by: id, id: tid }); if (c.k === 'tomato') R.toPhone(tid, { t: 'fx', k: 'tomato', ms: 6000 }); if (['invert', 'freeze', 'lag', 'swap'].includes(c.k)) R.toPhone(tid, { t: 'fx', k: c.k, ms: 5000 });
    R.toStage({ t: 'sab', k: c.k, id: tid, icon: c.icon, n: c.n, own: c.own }); R.flash('#ff0000', 700); clue(c.k, id, c); pay(60 * c.cost);
  }
  function afterMini(res, g, who) {
    const ord = res.ranks.flat(), top = res.ranks[0] || [], out = { robbed: [], bets: [] }, pos = id => ord.indexOf(id), last = stars()[stars().length - 1];
    for (const x of rob) { const s = Math.round((g[x.id] || 0) * .35 / 10) * 10; if (s > 0) { R.gain(x.id, -s, g); st.pot += s; out.robbed.push(x.id); } }
    for (const id of who) { const b = st.bets[id]; if (b && top.includes(b)) { R.gain(id, 200, g); out.bets.push(id); } const m = st.mis[id]; if (!m) continue; const T = m.k === 'sink' ? pos(m.id) >= ord.length - 3 : m.k === 'low' ? last && last.got <= 1 : m.k === 'hide' ? m.did && pos(id) < ord.length / 2 : m.k === 'beat' ? pos(id) >= 0 && pos(id) < pos(m.id) : m.k === 'spot' ? pos(id) === m.at : pos(id) < 3; if (T) { if (is(id, 'traitor')) { st.pot += m.pay; note(id, B(`Задание выполнено: +${m.pay} в кассу`, `Mission done: +${m.pay} to the fund`), '😈'); } else { R.gain(id, m.pay); note(id, B(`Тайное задание выполнено: +${m.pay}`, `Secret mission done: +${m.pay}`), '✅'); } } }
    st.mis = {}; tellT(); return out;
  }
  const onStars = (got, max) => { if (Object.keys(st.r).length) { st.pot += (max - got) * 120; tellT(); } };

  // ---------- тексты: подмена чужого ответа и тайные слова
  function onCollect(c, s) {
    col = c; tam = []; st.word = {}; if (c.acc !== 'text' || !(c.speak || c.tamper) || !Object.keys(st.r).length) return; c.ids.forEach(id => { if (is(id, 'traitor') ? true : Math.random() < .45) { const w = rnd(WORDS); st.word[id] = w; R.toPhone(id, { t: 'word', w, pay: 200 }); } }); freeT().filter(id => c.ids.includes(id)).forEach(id => R.toPhone(id, { t: 'tamper', open: 1, to: c.ids.filter(x => x !== id && !is(x, 'traitor')).map(face) }));
  }
  function tamper(c) {
    c.tampered = {}; if (c.acc === 'text') {
      for (const x of tam) if (c.picks[x.id] !== undefined && !c.tampered[x.id]) { c.tampered[x.id] = c.picks[x.id]; c.picks[x.id] = x.v; if (c.speak) c.pr[x.id] = R.prep(x.v); gname = R.round || R.S.q; clue('tamper', x.by, { icon: '✂️', n: B('Подменил чужой ответ', 'Swapped someone’s answer') }); pay(150); note(x.id, B('Твой ответ кто-то подменил!', 'Somebody swapped your answer!'), '✂️', 7000); }
      for (const id in st.word) { const t = String(c.picks[id] || '').toLowerCase(), w = st.word[id]; if (t && !c.tampered[id] && [w.ru, w.en].some(k => t.includes(k.toLowerCase().slice(0, Math.max(3, k.length - 2))))) { if (is(id, 'traitor')) st.pot += 200; else R.gain(id, 200); note(id, B('Тайное слово вставлено: +200', 'Secret word used: +200'), '✅'); } }
      alive().forEach(id => R.toPhone(id, { t: 'tamper', open: 0 }));
    } col = null; return c;
  }
  const extraVotes = (votes, k) => traitors().filter(id => st.black[id] === 1 && votes[id] === k).length;

  // ---------- собрание: улики, спор, голосование, тюрьма
  async function meet() {
    if (!Object.keys(st.r).length) ensure(); const n = alive().length, clues = st.log.slice(st.seen).slice(-6); st.seen = st.log.length; ready.clear(); const base = { phase: 'meet', act: st.act + 1, clues };
    Object.keys(st.r).filter(id => is(id, 'reporter') && free(id) && R.P(id)?.on).forEach(id => note(id, fact(), '📰', 14000));
    R.say('meet'); R.set({ ...base, st: 'clues', i: 0 }); await R.wait(3800); for (let i = 1; i <= clues.length; i++) { R.set({ ...base, st: 'clues', i }); await R.wait(3000); } if (!clues.length) await R.wait(2500);
    ready.clear(); R.set({ ...base, st: 'talk', i: clues.length, ready: [] }); await R.wait(55000, () => alive().every(id => ready.has(id))); const opts = alive().filter(free), voters = opts.length > 1 ? opts : alive();
    R.say('mvote'); const c = await R.collect({ ...base, st: 'vote', i: clues.length, opts: [...opts, 'skip'] }, 30000, { acc: 'num', ids: voters, own: [...opts, null] }), T = R.tally(c.picks, opts.length + 1), mx = Math.max(...T.slice(0, -1).map(x => x.n)), win = T.slice(0, -1).filter(x => x.n === mx), who = mx > 0 && win.length === 1 && mx > T[opts.length].n ? opts[T.indexOf(win[0])] : null; for (const id in st.black) delete st.black[id];
    const votes = T.map(x => ({ v: x.v, x: x.x })), g = {}; R.say('drum'); R.set({ ...base, st: 'drum', opts: [...opts, 'skip'], votes, who }); await R.wait(4300); let real = false, role = null, hunt = false;
    if (who) { role = st.r[who]; real = role === 'traitor'; st.jail[who] = 1; voters.forEach(id => { if (c.picks[id] === opts.indexOf(who)) { if (real) { R.gain(id, is(id, 'citizen') ? 700 : 400, g); st.right[id] = (st.right[id] || 0) + 1; } else if (role !== 'jester') R.gain(id, -100, g); } }); if (real) { st.caught++; st.pot = Math.round(st.pot * .6 / 10) * 10; } else if (role === 'jester') R.gain(who, 1500, g); else { st.pot += 400; R.gain(who, 300, g); } }
    if (who) R.fact(`Собрание сажает игрока ${R.name(who)}: ${real ? 'это предатель' : role === 'jester' ? 'это шут, он счастлив' : 'невиновный человек'}`); if (who) R.team(real ? 1 : 0, B('Собрание', 'Meeting'), 1); st.act++; st.frame = null; if (real && !freeT().length) hunt = true; R.set({ ...base, st: 'res', who, real, role: role && { icon: ROLE[role].icon, n: ROLE[role].n, k: role }, votes, opts: [...opts, 'skip'], gains: g, hunt }); R.say(!who ? 'm_none' : real ? 'm_real' : role === 'jester' ? 'm_jester' : 'm_wrong', 300); tellAll({ quiet: 1 }); if (hunt) recruit(); await R.wait(9500);
  }
  function fact() { const T = traitors(), L = alive().filter(free), s = [...R.live()].sort((a, b) => b.score - a.score).map(p => p.id), F = []; if (!freeT().length) return B('Источник молчит: свободных предателей сейчас нет', 'The source is silent: no traitors are free right now'); const t = rnd(freeT()), h = s.indexOf(t) < s.length / 2, c = rnd(L.filter(x => !is(x, 'traitor'))), v = R.name(t); F.push(h ? B('Один из предателей сейчас в верхней половине таблицы', 'One of the traitors is in the top half of the scoreboard') : B('Один из предателей сейчас в нижней половине таблицы', 'One of the traitors is in the bottom half of the scoreboard')); if (c) F.push(B(`${R.name(c)} точно не предатель`, `${R.name(c)} is definitely not a traitor`)); if (L.length > 4) { const a = shuffle([t, ...shuffle(L.filter(x => !is(x, 'traitor'))).slice(0, 2)]); F.push(B(`Один из этих троих предатель: ${a.map(R.name).join(', ')}`, `One of these three is a traitor: ${a.map(R.name).join(', ')}`)); } F.push(B(`Чёрная касса: ${st.pot}. Предателей на свободе: ${freeT().length}`, `The black fund holds ${st.pot}. Traitors at large: ${freeT().length}`)); return rnd(F); }
  // всех предателей поймали: злодей тайно предлагает сделку тому, кто ниже всех в таблице
  function recruit() { clearTimeout(offer && offer.t); if (st.offers >= 3 || freeT().length) return; st.offers++; const asked = offer ? offer.asked : [], c = R.live().filter(p => free(p.id) && !is(p.id, 'traitor') && !asked.includes(p.id)).sort((a, b) => a.score - b.score)[0]; if (!c) return; asked.push(c.id); offer = { id: c.id, asked, t: setTimeout(recruit, 22000 / R.FAST) }; R.toPhone(c.id, { t: 'offer', pay: 800 }); }
  function act(id, m) {
    if (m.a === 'ready') { ready.add(id); if (R.S.phase === 'meet' && R.S.st === 'talk') { R.S.ready = [...ready]; R.push(); } return; } if (m.a === 'sab') return sab(id, m); const o = alive().includes(m.id) && m.id !== id ? m.id : null;
    if (m.a === 'bet' && pr && o) st.bets[id] = o; else if (m.a === 'protect' && pr && is(id, 'guard') && free(id) && alive().includes(m.id)) st.protect = m.id;
    else if (m.a === 'check' && is(id, 'detective') && free(id) && o && (st.checks[id] || 0) <= st.act) { st.checks[id] = st.act + 1; const bad = (is(o, 'traitor') && !st.alibi[o]) || is(o, 'jester'); delete st.alibi[o]; (st.known[id] = st.known[id] || []).push({ id: o, name: R.name(o), bad }); tell(id, { quiet: 1 }); note(id, bad ? B(`${R.name(o)}: ПОДОЗРИТЕЛЬНО`, `${R.name(o)}: SUSPICIOUS`) : B(`${R.name(o)}: чист`, `${R.name(o)}: clean`), '🔎', 7000); }
    else if (m.a === 'frame' && is(id, 'traitor') && free(id) && o && (st.frames[id] || 0) <= st.act) { st.frames[id] = st.act + 1; st.frame = o; note(id, B(`До собрания улики укажут на игрока ${R.name(o)}`, `Until the meeting the clues will point at ${R.name(o)}`), '🎭'); tellT(); }
    else if (m.a === 'tamper' && is(id, 'traitor') && free(id) && col && o && !tam.some(x => x.by === id)) { const v = String(m.v || '').trim().slice(0, 120); if (v && !is(o, 'traitor')) { tam.push({ by: id, id: o, v }); note(id, B(`${R.name(o)} «скажет» это`, `${R.name(o)} will “say” that`), '✂️'); } }
    else if (m.a === 'shop' && is(id, 'traitor') && free(id)) { const s = SHOP.find(s => s.k === m.k); if (!s || st.pot < s.cost || (s.target && !o)) return note(id, B('В кассе не хватает', 'Not enough in the fund'), '💸'); st.pot -= s.cost; gname = R.round || B('Чёрный рынок', 'Black market'); s.f(id, o); note(id, s.n, s.icon); tellT(); }
    else if (m.a === 'whisper' && is(id, 'traitor')) { const t = String(m.v || '').slice(0, 90); if (t) traitors().filter(x => x !== id).forEach(x => note(x, B(`${R.name(id)}: ${t}`), '🤫', 7000)); }
    else if (m.a === 'deal' && offer && offer.id === id) { clearTimeout(offer.t); if (m.v) { st.r[id] = 'traitor'; st.pot += 800; offer = null; tell(id, { show: 1 }); } else { R.gain(id, 150); recruit(); } }
  }
  // ---------- финал
  function unmask(who) { const e = freeT().filter(id => who.includes(id)); if (!e.length || who.length - e.length < 2) return []; st.unmasked = true; return e; }
  function finish() { if (!Object.keys(st.r).length) return; const won = R.mem.won; st.fin = {}; const add = (id, x) => { R.gain(id, x); st.fin[id] = (st.fin[id] || 0) + x; }; if (won) alive().forEach(id => { if (!is(id, 'traitor')) add(id, 400 + 250 * (st.right[id] || 0)); }); else { const f = freeT(); f.forEach(id => add(id, Math.round(st.pot / f.length / 10) * 10)); traitors().filter(id => !free(id)).forEach(id => add(id, Math.round(st.pot / 4 / 10) * 10)); } }
  const reveal = () => Object.fromEntries(Object.keys(st.r).map(id => [id, { icon: ROLE[st.r[id]].icon, n: ROLE[st.r[id]].n, k: st.r[id], jail: !!st.jail[id], fin: (st.fin || {})[id] || 0 }])), ensure = () => { const l = alive(), no = l.filter(id => !st.r[id]); if (!no.length) return; if (!Object.keys(st.r).length) { assign(l); tellAll({ quiet: 1 }); } else no.forEach(id => { st.r[id] = 'citizen'; tell(id, { quiet: 1 }); }); };
  return { go: () => { started = true; }, pay, freeCount: () => freeT().length, deal, meet, act, prep, prepDone, prepEnd, miniStart, miniEnd, afterMini, onStars, onCollect, tamper, extraVotes, unmask, finish, reveal, ensure, evilIds: () => st.unmasked ? freeT() : [], publicJail: () => Object.keys(st.jail), hello: id => { if (Object.keys(st.r).length && !st.r[id] && R.S.phase !== 'lobby') st.r[id] = 'citizen'; tell(id, { quiet: 1 }); if (offer && offer.id === id) R.toPhone(id, { t: 'offer', pay: 800 }); }, reset: () => { clearTimeout(offer && offer.t); offer = null; st = fresh(); }, dump: () => st, load: s => { st = { ...fresh(), ...s }; }, of: id => st.r[id], is, get pot() { return st.pot; }, clue, note, get caught() { return st.caught; } };
};
