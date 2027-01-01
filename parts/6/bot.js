// Боты для своих пультов части 6
const chance = p => Math.random() < p;
exports.pads = {
  // рельсы: боты бродят к середине и колотят всё подряд; IDLE=1 – стоять, если ими управляет проверочный скрипт
  stick(c, { k, i, inp, a }) { if (process.env.IDLE) return; inp({ x: Math.cos(a) + .25, y: Math.sin(a), b: k % 9 < 5 ? 1 : 0 }); },
  tap(c, { inp }) { if (chance(/МИ/.test((c.l || {}).ru || '') ? .5 : .035)) inp({ k: 'T' }); }, // в дуэли стреляет редко, в общем залпе частит
  poker(c, { k, i, inp }) {
    if (k % 12 !== i) return;
    if (c.st === 'turn') { if (c.last && chance(.34)) return inp({ k: 'LIE' }); const h = c.cards, good = h.filter(x => x.ok), from = good.length && chance(.6) ? good : h; return inp({ k: 'PUT', d: from.slice(0, 1 + (Math.random() * 2 | 0)).map(x => x.i) }); }
    if (c.st === 'out') return inp(c.bet ? { k: 'TOM', d: c.alive[Math.random() * c.alive.length | 0] } : { k: 'BET', d: c.alive[0] });
    if (c.last && chance(.5)) inp({ k: chance(.5) ? 'G1' : 'G0' });
  },
  brawl(c, { k, inp, w }) { inp({ x: k % 40 < 9 ? (k / 40 | 0) % 2 ? 1 : -1 : 0, y: k % 50 > 42 ? 1 : 0, b: 0 }); if (chance(.07)) inp({ k: 'J' }); if (chance(.3)) inp({ k: 'H' }); },
  // подкоп: к середине, вниз с динамитом, в хранилище и обратно наверх
  dpad(c, { k, i, inp, s }) { const n = Math.max(1, s.ids.length - 1), c0 = Math.round(2 + i * 16 / n), q = k % 150, d = 10 - c0, L = Math.abs(d) * 2.2; const go = (x, y, b) => { inp({ x, y, b: b ? 1 : 0 }); }; if (k < L) return go(Math.sign(d), 0); if (q < 45) go(0, 1, q % 14 === 0); else if (q < 62) go(0, -1); else if (q < 75) go(0, 0); else if (q < 110) go(0, 1); else if (q < 114) go(i % 2 ? 1 : -1, 0); else go(0, -1); },
};
