// Сюжетные раунды: пересказ прошлых частей, решения, разговоры с героями, тост, концовка с эпилогом. Описание – docs/STORY.md.
// Пол игроков неизвестен, поэтому все фразы про них в настоящем времени: «моет посуду», а не «мыл» или «мыла».
module.exports = (R, part, X) => { // X: {saga, llm, roles(), starSum(), log}
  const { B, rnd, shuffle, clamp } = R, { saga, llm } = X, nm = id => R.name(id), N = R.PARTN;
  const say = async (k, tail = 900, ms) => { if (!k) return R.wait(ms || 2500); R.say(k); await R.wait(ms || (R.durOf(k) * 1000 + tail)); };
  const RULE = 'Пиши грамотно по-русски, коротко, живо и смешно, как остроумный друг за новогодним столом. Шути через конкретные предметы и неожиданные сравнения, не объясняй шутку, избегай общих слов и пожеланий. Имена игроков не склоняй, пол игроков неизвестен: говори о них в настоящем времени («моет посуду»), без «победил» и «победила». Можно дерзко, без оскорблений по внешности, национальности, вере и болезням. Без эмодзи, разметки и английских слов.';

  // ---------- состояние истории внутри партии
  const init = () => { const m = R.mem; if (m.spirit === undefined) { const p = saga.before(N).pop(); m.spirit = 50 + (p ? (p.good > 0 ? 10 : p.good < 0 ? -10 : 0) : 0); } for (const k of ['ch', 'each', 'talk', 'flags']) m[k] = m[k] || {}; m.facts = m.facts || []; m.quotes = m.quotes || []; return m; };
  const fact = t => { const m = init(); m.facts.push(t); if (m.facts.length > 40) m.facts.shift(); };
  const quote = (name, t) => { const m = init(); t = String(t || '').trim(); if (t.length > 3 && m.quotes.length < 24) m.quotes.push({ name, t: t.slice(0, 120) }); };
  const spirit = (d, why) => { d = Math.round(d); if (!d) return; const m = init(); m.spirit = clamp(m.spirit + d, 0, 100); R.toStage({ t: 'spirit', d, v: m.spirit, why }); R.push(); };
  const onTeam = (x, label) => spirit(x >= .8 ? 5 : x >= .5 ? 2 : x >= .2 ? -3 : -6, label);
  const setFlag = f => { if (!f) return; const m = init(); for (const [k, v] of Array.isArray(f[0]) ? f : [f]) m.flags[k] = v; };
  const ctx = () => { const m = init(); return { won: !!m.won, evil: X.roles().freeCount() > 0, spirit: m.spirit, ch: m.ch, each: m.each, talk: m.talk, stars: X.starSum(), saga, mem: m }; };
  const compact = () => { const m = init(); return { ch: m.ch, spirit: m.spirit, end: m.end, talk: m.talk, saga: { ...saga.pub(), recs: Object.fromEntries(saga.before(N).map(r => [r.n, { champ: r.champ, last: r.last, traitors: r.traitors, end: r.end, good: r.good, won: r.won }])) } }; };

  // ---------- решение
  async function choice(r) {
    init(); const c = part.choices[r.c], mode = c.mode || 'all', l = R.ids(); if (!l.length) return; const ranked = R.live().sort((a, b) => b.score - a.score).map(p => p.id), who = mode !== 'solo' ? null : c.who === 'top' ? ranked[0] : c.who === 'random' ? rnd(l) : ranked[ranked.length - 1];
    const base = { phase: 'choice', c: r.c, mode, icon: c.icon, q: c.q, p: c.p, who, opts: c.opts.map(o => ({ k: o.k, icon: o.icon, n: o.n, d: o.d, pts: mode === 'each' ? o.pts : undefined })) };
    R.set({ ...base, st: 'intro' }); R.tree({ k: 'spin', a: '#ffb020', b: '#7a2bff' }); await say(c.say, 1200, c.say ? 0 : 4500); const n = c.opts.length, tips = {};
    const v = await R.collect({ ...base, st: 'ask', tips }, c.time || (mode === 'solo' ? 24000 : 20000), { acc: 'num', ids: l, check: (_, x) => x >= 0 && x < n, until: mode === 'solo' ? c => c.picks[who] !== undefined : undefined, on: mode === 'solo' ? (id, x) => { if (id !== who) { tips[id] = x; R.push(); } } : undefined }); R.tree(null);
    const m = R.mem, T = R.tally(v.picks, n), g = {}; let k, greedy = null;
    if (mode === 'each') { const bad = l.filter(id => v.picks[id] === 1); l.forEach(id => { const o = c.opts[v.picks[id] ?? 0]; if (v.picks[id] !== undefined && o.pts) R.gain(id, o.pts, g); }); const d = l.reduce((s, id) => s + (c.opts[v.picks[id] ?? 0].spirit || 0), 0); greedy = bad.length; m.each[r.c] = bad; k = bad.length * 2 < l.length ? 'good' : 'greedy'; R.set({ ...base, st: 'res', greedy, n: l.length, good: k === 'good' }); fact(`${c.q.ru} Жадных: ${greedy} из ${l.length}`); await say(c[k === 'good' ? 'sayGood' : 'sayBad'] || (k === 'good' ? 'ch_good' : 'ch_greedy'), 2200); spirit(clamp(d, -18, 18), c.q); }
    else {
      const mx = Math.max(...T.map(x => x.n)), top = T.map((x, i) => i).filter(i => T[i].n === mx); let i = mode === 'solo' ? v.picks[who] : mx ? (top.length === 1 ? top[0] : top.find(i => ranked.some((id, j) => j < 3 && v.picks[id] === i)) ?? top[0]) : Math.random() * n | 0; if (i === undefined) { const a = Object.values(tips); i = a.length ? rnd(a) : Math.random() * n | 0; }
      const o = c.opts[i]; k = o.k; if (mode === 'solo' && o.pts) R.gain(who, o.pts, g); R.set({ ...base, st: 'res', pick: i, votes: T.map(x => ({ v: x.v, x: x.x })), tips }); setFlag(o.flag); fact(`Решение: ${c.q.ru} Выбрали: ${o.n.ru}${who ? `, решает ${nm(who)}` : ''}`); R.tree({ k: 'party' }); await say(o.say, 2600, o.say ? 0 : 5000); R.tree(null); if (o.spirit) spirit(o.spirit, o.n);
    }
    m.ch[r.c] = k; if (c.after) c.after(R, k);
  }

  // ---------- разговор с героем
  const SCH = { type: 'object', properties: { reply: { type: 'string' }, mood: { type: 'integer', minimum: -2, maximum: 2 }, best: { type: 'integer' }, worst: { type: 'integer' } }, required: ['reply', 'mood', 'best', 'worst'] };
  async function judge(T, it, mood, hist, i, n) {
    const now = mood < -.5 ? 'злой' : mood < 0 ? 'недоверчивый' : mood < .5 ? 'заинтересованный' : 'почти согласен', o = await llm.ask({
      sys: `${T.persona}\n${RULE}\nТы разговариваешь с компанией игроков. Они хотят: ${T.goal.ru}. Ты упрямый: соглашаешься, только если уговаривают смешно, тепло или изобретательно. Лесть, угрозы и пустые слова тебя злят. Никогда не говори об игре, ходах, правилах и «попробуйте ещё»: ты живой персонаж, а не ведущий.\nОтветь JSON: reply – твой ответ вслух, 1–2 коротких предложения, до 170 знаков, в характере, обязательно обыграй конкретные слова игроков и назови по имени одного-двух; mood – как изменилось настроение от -2 до 2; best – номер самой удачной фразы; worst – номер самой неудачной.`,
      user: `${T.knows ? T.knows(R.mem) + '\n' : ''}${hist.length ? 'Раньше ты сказал: ' + hist.map(h => h.reply).join(' / ') + '\n' : ''}Сейчас ты ${now}. Ход ${i} из ${n}${i === n ? ', последний: прими решение' : ''}.\nФразы игроков:\n${it.map((x, k) => `${k + 1}. ${nm(x.id)}: ${x.t}`).join('\n')}`, schema: SCH, max: 170, ms: 16000, temp: .9,
    }); if (!o) return null; const reply = llm.clean(o.reply, 220, { whole: 1 }); if (!reply) return null; const idx = x => clamp((x | 0) - 1, 0, it.length - 1); return { reply, d: clamp(o.mood | 0, -2, 2), best: it[idx(o.best)].id, worst: it.length > 1 ? it[idx(o.worst)].id : null };
  }
  async function talk(r) {
    init(); const T = part.talks[r.c], n = T.turns || 2, m = R.mem, hist = [], total = {}; let mood = T.mood ?? -.25; const base = { phase: 'talk', c: r.c, who: T.who, icon: T.icon, goal: T.goal, n }; if (!R.ids().length) return;
    R.set({ ...base, st: 'start', i: 0, mood }); await say(T.start, 1200);
    for (let i = 1; i <= n; i++) {
      const c = await R.collect({ ...base, st: 'ask', i, mood, last: hist.length ? hist[hist.length - 1].reply : null }, 42000, { acc: 'text', max: 90, tamper: 1 }), it = shuffle(Object.keys(c.picks)).map(id => ({ id, t: c.picks[id] })); if (!it.length) { mood -= .3; R.set({ ...base, st: 'reply', i, mood, items: [], reply: B('Молчите? Ну-ну.', 'Silent? I see.') }); await R.wait(4000); continue; }
      R.set({ ...base, st: 'think', i, mood, items: it }); let a = await judge(T, it, mood, hist, i, n), voted = null;
      if (!a) { // модели нет: лучшую фразу выбирают игроки, ответ – из заготовок
        if (it.length > 1) { const v = await R.collect({ phase: 'pick', kind: 'talk', i, q: B(`Чья фраза проймёт? (${T.who.ru})`, `Whose line will work? (${T.who.en})`), opts: it.map(x => ({ n: B(x.t) })) }, 16000, { own: it.map(x => x.id) }), q = R.tally(v.picks, it.length), mx = Math.max(...q.map(x => x.n)); voted = it[q.findIndex(x => x.n === mx)].id; const share = mx / Math.max(1, Object.keys(v.picks).length), d = share > .5 ? 2 : share > .3 ? 1 : Math.random() < .5 ? 0 : -1; a = { d, best: voted, worst: null }; } else a = { d: Math.random() < .5 ? 1 : -1, best: it[0].id, worst: null };
        const k = a.d > 0 ? 'up' : a.d < 0 ? 'down' : 'mid', bank = T.bank?.[k] || T.bank?.mid || [B('Хм.', 'Hm.')]; a.reply = R.take(`bank_${r.c}_${k}`, bank, 1)[0]; }
      const text = typeof a.reply === 'object' ? a.reply : B(a.reply), p = await R.prep(text.ru, T.voice), g = {}; mood = clamp(mood + a.d * .33, -1, 1); hist.push({ reply: text.ru });
      it.forEach(x => R.gain(x.id, x.id === a.best ? 400 : x.id === a.worst ? 20 : 90, g)); if (a.worst && a.d < 0 && X.roles().is(a.worst, 'traitor')) X.roles().pay(200); for (const id in g) total[id] = (total[id] || 0) + g[id];
      const bt = it.find(x => x.id === a.best); if (bt) quote(nm(bt.id), bt.t); R.set({ ...base, st: 'reply', i, mood, items: it, best: a.best, worst: a.worst, d: a.d, reply: R.en() ? B(text.ru, p.en || text.en) : text, url: p.url, gains: g }); R.tree({ k: 'solid', c: a.d > 0 ? '#30ff70' : a.d < 0 ? '#ff2030' : '#ffb020' }); await R.wait((p.dur + 3.2) * 1000); R.tree(null);
    }
    const ok = (mood + 1) / 2 >= (T.need ?? .55); m.talk[r.c] = (mood + 1) / 2; m.ch['talk_' + r.c] = ok ? 'good' : 'bad'; fact(`Разговор, ${T.who.ru}: ${ok ? 'получилось, ' + T.goal.ru : 'не получилось, герой обиделся'}`); R.set({ ...base, st: 'res', i: n + 1, mood, ok, gains: total }); R.team(ok ? 1 : mood > -.4 ? .5 : .1, part.names[r.c]?.n || T.who, 2); setFlag(ok ? T.flag : T.flagBad); await say(ok ? T.win : T.lose, 1800);
  }

  // ---------- тост: каждый даёт слово, герой собирает тост, потом все чокаются в один миг
  const TO = [w => `Дорогие мои! Пусть в новом году у вас будет ${w[0]}, а под ёлкой найдётся ${w[1] || 'запасной план'}.${w.slice(2).length ? ` И чтобы ${w.slice(2, -1).concat(w.slice(-1)).join(', ')} всегда были рядом, но не в салате.` : ''} Ну, вздрогнули!`, w => `Поднимаю бокал! Слова дали такие: ${w.join(', ')}. Я ничего не понимаю, но звучит как отличный год. За нас!`, w => `Говорят, как встретишь год, так его и проведёшь. Значит, нас ждёт ${w.join(', ')}. Я бы на это посмотрел. До дна!`, w => `Бабушка учила: счастье простое. ${w.map(x => x[0].toUpperCase() + x.slice(1)).join('. ')}. Остальное купим. С праздником!`];
  async function toast(r) {
    init(); const H = part.toast || {}, base = { phase: 'toast', who: H.who || B('Коза', 'The goat'), icon: H.icon || '🐐' }; const c = await R.collect({ ...base, st: 'ask', q: H.q || B('За что пьём? Дай одно слово', 'What do we drink to? Give one word') }, 24000, { acc: 'text', max: 22 }), ids = Object.keys(c.picks), w = ids.map(id => c.picks[id].trim().toLowerCase().replace(/[.,!?]+$/, '')); if (!w.length) return;
    R.set({ ...base, st: 'think', words: ids.map((id, i) => ({ id, t: w[i] })) }); R.say('toast_think'); const t0 = Date.now(), o = await llm.ask({ sys: `${H.persona || 'Ты – коза-тамада: ехидная, но добрая, любишь мандарины и салат.'}\n${RULE}\nТебе дают слова. Расскажи один новогодний тост-историю: 3–4 предложения, до 330 знаков. Это маленькая нелепая история с началом и развязкой, в которой по делу встречаются ВСЕ слова (форму можно менять), а потом вывод «Так выпьем же за то, чтобы…». Пример тона: «Один сосед всю жизнь копил на ёлку, а купил носки. Надел – и прослезился: тёплые, как ипотека, и такие же на тридцать лет. Так выпьем же за то, чтобы грело нас что-нибудь подешевле!» Пример не повторяй.`, user: `${H.about ? H.about + '\n' : ''}Слова: ${w.join(', ')}`, schema: { type: 'object', properties: { toast: { type: 'string' } }, required: ['toast'] }, max: 230, ms: 17000, temp: .95 });
    const t = (o && llm.clean(o.toast, 380)) || rnd(TO)(w), p = await R.prep(t, H.voice || 'goat'); const d = 2200 - (Date.now() - t0); if (d > 0) await R.sleep(d); R.set({ ...base, st: 'say', words: ids.map((id, i) => ({ id, t: w[i] })), text: R.en() ? B(t, p.en) : B(t), url: p.url, id: Date.now() }); R.tree({ k: 'party' }); await R.wait((p.dur + 1.4) * 1000); quote('Тост', t);
    const at = Date.now() + 5200 / R.FAST, k = await R.collect({ ...base, st: 'clink', at }, 7600, { acc: 'num' }), ok = Object.keys(k.picks).filter(id => Math.abs(k.picks[id]) <= 420), g = {}; ok.forEach(id => R.gain(id, Math.abs(k.picks[id]) < 130 ? 250 : 150, g)); const sh = ok.length / Math.max(1, R.ids().length); R.set({ ...base, st: 'res', ok, off: k.picks, gains: g }); R.flash('#ffe9a0', 1200); R.say(sh >= .6 ? 'toast_ok' : 'toast_bad', 500); R.team(sh, B('Тост', 'Toast'), 1); spirit(sh * 6, B('Чокнулись', 'Cheers')); fact(`Тост со словами: ${w.join(', ')}. Чокнулись вовремя ${ok.length} из ${R.ids().length}`); R.tree(null); await R.wait(5200);
  }

  // ---------- концовка
  function setEnd() { const m = init(), c = ctx(), E = part.endings || [{ k: m.won ? 'good' : 'bad', good: m.won ? 1 : -1, icon: m.won ? '🎉' : '🌑', n: m.won ? B('Праздник спасён', 'The holiday is saved') : B('Праздник отменён', 'The holiday is cancelled'), d: B('') }], e = E.find(e => { try { return !e.if || e.if(c); } catch { return false; } }) || E[E.length - 1]; m.end = e.k; setFlag(e.flag); return e; }
  function makeRec() {
    const m = init(), e = (part.endings || []).find(e => e.k === m.end) || {}, L = R.all().filter(p => p.on || p.score).sort((a, b) => b.score - a.score), ro = X.roles(), rolesOf = ro.reveal(), T = L.filter(p => rolesOf[p.id]?.k === 'traitor');
    return { n: N, at: Date.now(), won: !!m.won, end: m.end, good: e.good ?? (m.won ? 1 : -1), endN: e.n, spirit: m.spirit, stars: (({ got, max }) => ({ got, max }))(X.starSum()), champ: L[0]?.name, last: L.length > 1 ? L[L.length - 1].name : undefined, traitors: T.map(p => p.name), jailed: L.filter(p => rolesOf[p.id]?.jail).map(p => p.name), caught: ro.caught, scores: L.map(p => ({ id: p.id, name: p.name, color: p.color, emoji: p.emoji, face: p.face || 0, score: p.score, role: rolesOf[p.id]?.k, jail: !!rolesOf[p.id]?.jail })), ch: { ...m.ch }, each: Object.fromEntries(Object.entries(m.each).map(([k, v]) => [k, v.map(nm)])), flags: { ...m.flags }, quotes: m.quotes.slice(-10) };
  }
  // эпилог: что стало с каждым. Сначала модель, потом заготовки по роли в игре
  const EP = {
    top: ['забирает корону и спит в ней до десятого января.', 'раздаёт автографы на мандариновых корках.', 'ставит кубок в холодильник, чтобы не испортился.', 'требует называть себя «ваше сиятельство» до весны.'],
    last: ['моет посуду, но делает это с достоинством.', 'утверждает, что так и задумано, и требует пересчёта.', 'уходит в тень. Точнее, в кухню, к оливье.', 'получает утешительный приз: контейнер с холодцом.'],
    traitor: ['чистит табличку «Самый честный человек года».', 'до сих пор говорит, что это был брат-близнец.', 'меняет имя, причёску и чат в телефоне.', 'пишет мемуары «Как я всех люблю».'],
    jail: ['сидит, вяжет носки и ждёт амнистии к Рождеству.', 'открывает в камере кружок по настольным играм.', 'выходит по амнистии за примерное поедание салата.'],
    greedy: ['объясняет всем, что последний мандарин упал в карман сам.', 'прячет лишнее под подушку и громко удивляется.', 'покупает на украденное хлопушку и случайно в ней признаётся.'],
    any: ['клянётся начать новую жизнь. С понедельника. Какого-нибудь.', 'находит в кармане чужую варежку и чью-то судьбу.', 'обнимает ёлку и отказывается её отпускать.', 'остаётся на ещё один чай. До марта.', 'учит козу играть в шахматы. Коза выигрывает.', 'доедает салат прямо из миски и ни о чём не жалеет.', 'звонит маме и врёт, что лежит в шапке.', 'засыпает под ёлкой среди подарков. На лбу записка: «Не кантовать».'],
  };
  const epTag = (rec, s, i) => { const gr = Object.values(rec.each).flat().includes(s.name); return s.role === 'traitor' ? 'traitor' : s.jail ? 'jail' : i === 0 ? 'top' : gr ? 'greedy' : i === rec.scores.length - 1 && i > 1 ? 'last' : 'any'; };
  async function epilogue(rec, e) {
    const L = rec.scores.slice(0, 8), tags = L.map((s, i) => epTag(rec, s, i)), W = { top: 'победитель вечера', last: 'последнее место', traitor: 'тайный предатель', jail: 'напрасно сидит в тюрьме', greedy: 'тайком берёт лишнее', any: 'просто хороший человек' };
    const o = await llm.ask({ sys: `Ты рассказчик финальных титров новогодней игры. ${RULE}\nОтветь JSON: ключ – имя игрока, значение – что с ним стало после праздника. Одна фраза 6–13 слов, продолжение после имени: начинается с глагола в настоящем времени, имя не повторяй. Абсурдно, конкретно, по-доброму, про каждого разное, с намёком на сюжет. Примеры тона: «открывает музей одного носка и сам стоит на кассе», «учит голубей играть в домино и проигрывает им квартиру». Примеры не повторяй.`, user: `Часть: ${part.names?.title?.ru || ''} ${partTitle()}\nЧем кончилось: ${e.n?.ru || ''}. ${e.d?.ru || ''}\nФакты: ${R.mem.facts.slice(-14).join('; ')}\nИгроки:\n${L.map((s, i) => `${i + 1}. ${s.name} – ${W[tags[i]]}`).join('\n')}`, schema: { type: 'object', properties: Object.fromEntries(L.map(s => [s.name, { type: 'string' }])), required: L.map(s => s.name) }, max: 60 * L.length + 40, ms: 30000, temp: .95 }), used = {};
    return L.map((s, i) => { let t = o && llm.clean(o[s.name], 130); if (t) { t = t.replace(new RegExp('^' + s.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*[:,–—-]*\\s*', 'i'), ''); t = t[0].toLowerCase() + t.slice(1); } if (!t) { const k = EP[tags[i]].filter(x => !used[x]); t = rnd(k.length ? k : EP.any); used[t] = 1; } return { id: s.id, name: s.name, tag: tags[i], t }; });
  }
  const partTitle = () => X.meta().sub?.ru || '';
  let epP = null; const epStart = () => { const m = init(); if (!m.end) setEnd(); const e = (part.endings || []).find(e => e.k === m.end) || {}; epP = epilogue(makeRec(), e).then(async L => { for (const x of L) x.p = R.prep(`${x.name} ${x.t}`, 'n'); return L; }); return epP; };
  async function ending() {
    const m = init(); if (!m.end) setEnd(); const E = part.endings || [], e = E.find(x => x.k === m.end) || {}, ep = epP || epStart(); saga.record(makeRec()); const seen = saga.seen(N); // запись обновится ещё раз после финальных выплат
    R.set({ phase: 'ending', st: 'card', end: m.end, icon: e.icon, good: e.good ?? 1, n: e.n, d: e.d, spirit: m.spirit, list: E.map(x => ({ icon: x.icon, open: seen.includes(x.k), me: x.k === m.end, n: seen.includes(x.k) ? x.n : null, hint: x.hint })) }); R.tree(e.good > 0 ? { k: 'party' } : e.good < 0 ? { k: 'dark' } : { k: 'snow' }); if (e.say) await say(e.say, 3500); else await R.wait(10500); R.tree(null);
    const L = await ep; epP = null; R.say('ep_start'); R.set({ phase: 'ending', st: 'ep', i: 0, items: L.map(x => ({ id: x.id })) }); await R.wait(3200); for (let i = 0; i < L.length; i++) { const p = await L[i].p; R.set({ phase: 'ending', st: 'ep', i: i + 1, items: L.map((x, j) => ({ id: x.id, t: j <= i ? x.t : null, tag: x.tag })), url: p.url, who: L[i].id }); await R.wait((p.dur + .9) * 1000); } await R.wait(2500);
    await lights();
  }
  // телефоны вместо гирлянды: экран гаснет, телефоны светят вместе
  async function lights() { const e = (part.endings || []).find(x => x.k === init().end), script = part.lights || (e && e.good < 0 ? 'sad' : 'finale'), d = { finale: 46000, short: 27000, sad: 22000 }[script] || 46000; R.set({ phase: 'lights', st: 'up', script }); R.say('lights_up'); await R.wait(6500); const t0 = Date.now() + 1500; R.set({ phase: 'lights', st: 'go', script, t0, d }); await R.wait(d + 2500); }

  // ---------- «В предыдущих сериях»
  const def = n => { try { return n === '3' ? require('./part3.js') : require(X.at('parts', n, 'part.js')); } catch { return {}; } }, ready = {};
  function chapter(rec) { // фразы пересказа: заготовки части и одна шутка от модели. Готовятся заранее, в лобби
    return ready[rec.n + ':' + rec.at] = ready[rec.n + ':' + rec.at] || (async () => { const c = (def(rec.n).chronicle || (() => ({ facts: [], say: [] })))(rec), L = c.say.filter(Boolean).slice(0, 3);
      const o = await llm.ask({ bg: true, ms: 60000, sys: `Ты коза-рассказчица, ведёшь рубрику «В предыдущих сериях» новогодней игры. ${RULE}\nСкажи ОДНУ ехидную фразу до 120 знаков про то, что было: одно имя, один факт, одна неожиданная деталь. Пример тона: «Крампус ушёл в слезах и с контейнером холодца, холодец просил не искать». Пример не повторяй.`, user: `Факты: ${(c.facts || []).join('; ')}. Победитель: ${rec.champ}. Последнее место: ${rec.last}. Предатели: ${(rec.traitors || []).join(', ') || 'неизвестны'}. ${rec.quotes?.length ? 'Цитаты: ' + rec.quotes.slice(-4).map(q => `${q.name}: ${q.t}`).join('; ') : ''}`, schema: { type: 'object', properties: { joke: { type: 'string' } }, required: ['joke'] }, max: 80, temp: .95 }), j = o && llm.clean(o.joke, 150); if (j) L.push(B(j));
      return Promise.all(L.map(async t => { const p = await R.prep(t.ru, 'goat'); return { tr: R.en() ? B(t.ru, p.en || t.en) : t, url: p.url, dur: p.dur }; })); })();
  }
  const prepare = () => { init(); saga.before(N).slice(-4).forEach(chapter); };
  async function recap() {
    const P = saga.before(N).slice(-4); R.set({ phase: 'recap', st: 'open', n: P.length }); R.say(P.length ? 'recap' : 'recap_none'); await R.wait(Math.max(4200, R.durOf(P.length ? 'recap' : 'recap_none') * 1000 + 700)); if (!P.length) return;
    for (const rec of P) { const lines = await chapter(rec), id = Date.now(); R.set({ phase: 'recap', st: 'ch', n: rec.n, id, rec: { ...rec, quotes: undefined, hist: undefined }, lines }); await R.wait(40000 * R.FAST, () => R.cutDone === id); }
    const T = saga.total(+N ? +N - 1 : 99); if (T.parts > 0) { R.set({ phase: 'recap', st: 'sum', list: T.list.slice(0, 8), good: T.good, bad: T.bad }); R.say(T.bad > T.good ? 'recap_bad' : 'recap_good'); await R.wait(7500); }
  }

  // ---------- шутка ведущего перед таблицей: про то, что только что было
  let rst = null; const roast = () => { const F = init().facts.slice(-9), L = [...R.live()].sort((a, b) => b.score - a.score); if (!F.length || L.length < 2) return; rst = llm.ask({ bg: true, ms: 40000, sys: `Ты ведущий новогодней игры: ехидный, добрый. ${RULE}\nСкажи ОДНУ фразу до 130 знаков: подколи одного игрока за один факт. Пример тона: «Глеб так бережно нёс звезду команды, что донёс её до помойки». Пример не повторяй, факты не пересказывай.`, user: `Факты: ${F.join('; ')}. Первое место: ${L[0].name}. Последнее: ${L[L.length - 1].name}.`, schema: { type: 'object', properties: { joke: { type: 'string' } }, required: ['joke'] }, max: 80, temp: .95 }).then(async o => { const j = o && llm.clean(o.joke, 160); return j ? { t: j, p: await R.prep(j, 'n') } : null; }); rst.v = undefined; rst.then(v => { rst && (rst.v = v); }); };
  const takeRoast = () => { const v = rst && rst.v; if (v) rst = null; return v || null; };
  return { init, spirit, onTeam, fact, quote, ctx, compact, setEnd, epStart, makeRec, prepare, roast, takeRoast, _: { judge, epilogue, RULE }, rounds: { choice, talk, toast, ending, recap }, final: () => saga.update(N, r => Object.assign(r, makeRec())) };
};
