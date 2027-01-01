// Боты части: джойстик водят кругами, чтобы не уезжать с арены, а «держи» отпускают почаще.
exports.pads = {
  stick(c, { k, i, inp }) { const a = k / (4.2 + i % 3) * (i % 2 ? 1 : -1) + i * 1.7, r = .55 + .45 * Math.sin(k / 23 + i * 2); inp({ x: Math.cos(a) * r, y: Math.sin(a) * r, b: (k + i * 3) % 17 === 0 ? 1 : 0 }); },
  hold(c, { k, i, inp }) { const q = (k + i * 4) % 32; if (q === 0) inp({ b: 1 }); if (q === 19 + i % 4) { inp({ k: 'H', x: .1 }); inp({ b: 0 }); } },
  tap(c, { k, i, inp }) { if ((k + i) % (9 - (k > 150 ? 2 : 0)) === 0 && Math.random() < .9) inp({ k: 'T' }); },
};
