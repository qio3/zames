// Боты для своего пульта: «слышат» чужие команды и с задержкой жмут нужный прибор, иногда мимо.
const heard = {};
exports.pads = {
  panel(c, { k, i, inp, s, me }) {
    if (c.all) { if (k % 9 === i) inp({ k: 'ALL' }); return; } if (!c.g || !c.g.length || k % 10 !== i) return; const mine = new Map(c.g.map(g => [g.k, g])); if (Math.random() < .04) { const g = c.g[Math.random() * c.g.length | 0]; inp({ k: g.k + ':' + (g.t === 'dial' ? 1 + (Math.random() * 4 | 0) : g.v ? 0 : 1) }); }
    for (const id in s.ctls || {}) { const q = s.ctls[id].cmd; if (!q || !q.g || !mine.has(q.g)) continue; const key = me + q.i; heard[key] = heard[key] || Date.now() + 2200 + Math.random() * 5200; if (Date.now() > heard[key]) { heard[key] = Infinity; inp({ k: q.g + ':' + q.v }); } }
  },
};
