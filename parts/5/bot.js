// Ботам: в «Официанте» бегают от холодильника к столу, в «Оливье» жмут реже случайного.
exports.pads = {
  stick(c, { k, i, inp, a, s }) { if (s.g === 'waiter') { const q = (k + i * 9) % 64, d = i % 2 ? 1 : -1; return inp({ x: (q < 30 ? 1 : -1) * d, y: Math.sin(k / 9 + i) * .35, b: k % 29 === i ? 1 : 0 }); } inp({ x: Math.cos(a), y: Math.sin(a), b: k % 23 === i ? 1 : 0 }); },
};
