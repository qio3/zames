// Сага: память между частями. Кто победил, кто предал, какую концовку получили, с кем подружились, какие игрушки висят на ёлке.
// Игроки узнаются по имени: на другом компьютере у телефонов новые id.
const fs = require('fs');
module.exports = (file, R) => {
  const norm = s => String(s || '').toLowerCase().replace(/ё/g, 'е').trim(), fresh = () => ({ v: 1, parts: {}, toys: {}, seen: {}, hist: [] });
  let d = fresh(); try { d = { ...d, ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch { }
  let t = null; const save = () => { clearTimeout(t); t = setTimeout(() => fs.writeFile(file, JSON.stringify(d), () => { }), 200); };
  const before = n => Object.values(d.parts).filter(r => +n === 0 || +r.n < +n).sort((a, b) => a.n - b.n); // прошлые части по порядку
  return {
    get: n => d.parts[n] || null, before, norm,
    // флаг: сначала решения этой партии, потом прошлые части
    flag(k) { const m = R.mem.flags || {}; if (k in m) return m[k]; let v; for (const r of before(R.PARTN)) if (r.flags && k in r.flags) v = r.flags[k]; return v; },
    flags() { return Object.assign({}, ...before(R.PARTN).map(r => r.flags || {}), R.mem.flags || {}); },
    record(rec) { const old = d.parts[rec.n]; if (old) d.hist.push({ ...old, quotes: undefined }); if (d.hist.length > 40) d.hist.shift(); d.parts[rec.n] = rec; const s = d.seen[rec.n] = d.seen[rec.n] || []; if (!s.includes(rec.end)) s.push(rec.end); save(); },
    update(n, f) { if (d.parts[n]) { f(d.parts[n]); save(); } },
    seen: n => d.seen[n] || [],
    toy(name, x) { d.toys[norm(name)] = { name, ...x }; save(); }, toyOf: name => d.toys[norm(name)],
    // общий счёт: сумма очков всех частей и сколько раз был первым
    total(upTo = 99) { const T = {}; for (const r of Object.values(d.parts)) if (+r.n <= +upTo) for (const s of r.scores || []) { const k = norm(s.name), x = T[k] = T[k] || { name: s.name, color: s.color, score: 0, wins: 0, games: 0, rat: 0 }; x.score += s.score; x.games++; if (s.name === r.champ) x.wins++; if (s.role === 'traitor') x.rat++; } return { list: Object.values(T).sort((a, b) => b.score - a.score), good: Object.values(d.parts).filter(r => r.good > 0).length, bad: Object.values(d.parts).filter(r => r.good < 0).length, parts: Object.keys(d.parts).length }; },
    // то, что нужно экрану: коротко, без очков
    pub() { const P = [...R.all()], id = n => P.find(p => norm(p.name) === norm(n))?.id; return { parts: Object.fromEntries(Object.values(d.parts).map(r => [r.n, { end: r.end, good: r.good, endN: r.endN, champ: r.champ, won: r.won }])), toys: Object.values(d.toys).map(x => ({ id: id(x.name), name: x.name, color: x.color, art: x.art })), flags: this.flags() }; },
    reset() { d = { ...fresh(), toys: d.toys, seen: d.seen }; save(); }, get raw() { return d; },
  };
};
