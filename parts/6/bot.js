// Боты части 6: в командных играх идут к чужой половине, чтобы проверка была похожа на людей
exports.pads = {
  stick(c, { k, i, inp, a, s, me }) { const T = (s.mem && s.mem.team) || {}, d = T[me] === 1 ? -1 : 1, g = s.g; if (g === 'race') return inp({ x: Math.sin(k / 7 + i * 2) * .9, y: 0, b: k % 50 === i * 3 ? 1 : 0 }); if (g === 'fort') return inp({ x: d * (k % 30 < 21 ? .95 : -.8), y: Math.sin(k / 9 + i * 1.7) * .8, b: k % 16 === i ? 1 : 0 }); inp({ x: Math.cos(a) * .8, y: Math.sin(a), b: k % 9 < 3 ? 1 : 0 }); },
  tap(c, { inp, i, k }) { if (Math.random() < .5 + i * .02) inp({ k: 'T' }); },
  sling(c, { k, i, inp, w }) { const q = (k + i * 2) % 12; if (q < 8) inp({ x: w * .3, y: q / 11, b: 1 }); else if (q === 8) inp({ k: 'S', x: w * .3, y: .42 + Math.random() * .26 }); },
  lrb(c, { k, i, inp }) { inp({ x: (k + i * 9) % 40 < 9 ? ((k / 40 | 0) + i) % 2 ? 1 : -1 : 0, b: 1 }); },
};
