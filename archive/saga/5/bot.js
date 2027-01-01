// Как ботам играть в свои раунды и пульты этой части. AI=1 – ввод идёт со стороны (см. проверочные прогоны), боты в мини-играх молчат.
const ai = process.env.AI, no = () => { }, r = n => Math.random() * n | 0;
exports.pads = ai ? { stick: no, cook: no, slider: no, crank: no, swing: no, aim: no } : {
  // лупа: боты не видят коридора, поэтому водят медленно и жмут изредка
  aim(c, { k, i, inp }) { inp({ x: Math.sin(k / 31 + i * 1.3) * .8, y: Math.sin(k / 23 + i * 2.1) * .55, b: (k + i * 7) % 34 === 0 ? 1 : 0 }); },
  cook(c, { k, i, inp }) { if (k % 14 === i && c.h && c.h.length) inp({ k: 'T' + r(c.h.length) + r(c.pots) }); if (k % 160 === i * 5) inp({ k: 'R' }); },
  swing(c, { k, i, inp }) { const q = (k + i * 3) % 24; inp({ x: 0, y: 0, b: q < 18 ? 1 : 0 }); },
  crank(c, { k, i, inp }) { inp({ x: Math.sin(k / 26 + i) * 1.6 }); },
};
exports.phases = {
  case(s, { ans, tx, me, i, d }) {
    if (s.st === 'ask') { d(() => ans(r(3))); const q = s.sec && s.sec[me]; setTimeout(() => tx(q && q.x && Math.random() < .5 ? { t: 'in', k: 'tamp', d: [Math.random() < .5 ? 'cut' : 'back', r(3)] } : q && q.y && Math.random() < .6 ? { t: 'in', k: 'yeast' } : { t: 'in', k: 'grum' }), 1500 + i * 900); }
    if (s.st === 'retry' && !s.wait) { const l = s.brd[s.r].it.map((z, j) => z.o ? -1 : j).filter(j => j >= 0); d(() => ans(l.length ? l[r(l.length)] : r(6))); }
    if (s.st === 'accuse') { const v = s.brd.map(c => { const l = c.it.map((z, j) => z.o ? -1 : j).filter(j => j >= 0); return l.length ? l[r(l.length)] : r(6); }); v.forEach((x, j) => setTimeout(() => tx({ t: 'in', k: 'v', d: [j, x] }), 900 + j * 900 + i * 200)); setTimeout(() => ans(v), 4200 + i * 300); }
  },
};
