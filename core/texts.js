// Что в части читается вслух, кроме реплик из lines.json: вопросы, факты, фразы, задания. Печатает [[текст, английский, голос], …] для gen.py
// Ключ файла считается из текста и голоса так же, как в server.js (spoken). Фразы с именами игроков ({}) читаются на ходу.
const fs = require('fs'), path = require('path'), n = process.argv[2], dir = path.join(__dirname, '../parts', n), B = (ru, en) => ({ ru, en: en ?? ru });
const R = new Proxy({ B, mem: {}, rnd: a => a[0], shuffle: a => a, J: (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { return d; } }, PARTN: n }, { get: (t, k) => k in t ? t[k] : () => { } });
const part = require(path.join(dir, 'part.js')).make(R), D = part.data || {}, K = new Set(part.program.map(r => r.k)), out = new Map(), file = k => D[k] && D[k].length ? D[k] : R.J(`data/${k}.json`, []);
const add = (x, v = 'n') => { if (Array.isArray(x)) return x.forEach(y => add(y, v)); if (!x || !x.ru || /\{\}|\{p\}/.test(x.ru) || !/[\p{L}\d]/u.test(x.ru)) return; out.set(x.ru + '|' + v, [x.ru, x.en ?? x.ru, v]); };
for (const k of ['quiz', 'memes', 'tf', 'number', 'mempic']) if (K.has(k)) for (const q of file(k === 'mempic' ? 'mempics' : k)) { add(q.q || q.s); add(q.fact, 'k'); }
if (K.has('emoji')) for (const q of file('emoji')) add(q.a[q.c]);
for (const k of ['who', 'wheel', 'sync', 'wrote', 'photo', 'cardsq', 'cardsa', 'croc']) if (K.has(k.replace(/[qa]$/, m => k.startsWith('cards') ? '' : m))) add(D[k]); if (K.has('joke') || K.has('duel')) add(D.jokes); if (K.has('mug') && D.mug) add([D.mug.q, D.mug.win]);
if (D.persuade && K.has('persuade')) { const p = D.persuade; add([p.start, p.win, p.lose], p.voice || 'n'); add(p.goal); }
for (const t of K.has('letter') ? D.letter || R.J('data/letter.json', []) : []) { t.slots.forEach(s => add(s.pre)); add(t.end, 'goat'); }
add(B('Кто смешнее?', 'Who is funnier?')); add(B('Рисует', 'Drawn by')); add(B('Показывает', 'Acting now:')); add(B('Что это?', 'What is it?'));
const A = require('./absurd.js')(R); add(A.INTRO, 'doc'); add(A.SALON, 'doc');
for (const f of ['party.js', 'rounds.js']) for (const m of fs.readFileSync(path.join(__dirname, f), 'utf8').matchAll(/(?:q: |\w+: )B\('([^'{}$]{6,90})', '((?:[^'\\]|\\.)*)'\)/g)) if (/^(Чья|Что|Чей|Чей|Напиши|Нарисуй|Теперь|Дуэль|Допиши|Придумай|Как зовут|Тапни|НЕ|Найди|Жми|Держи|Нажми|Смахни|Лопни|Сколько|Тапай)/.test(m[1])) add(B(m[1], m[2]));
process.stdout.write(JSON.stringify([...out.values()]));
