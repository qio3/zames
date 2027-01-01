// Боты для проверки части 7: рисуют каракули, лезут по цепи, печатают слова.
const zlib = require('zlib'), crc = b => { let c, r = ~0; for (const x of b) { c = (r ^ x) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xedb88320 : c >>> 1; r = r >>> 8 ^ c; } return ~r >>> 0; }, chunk = (t, d) => { const h = Buffer.alloc(4), e = Buffer.alloc(4), q = Buffer.concat([Buffer.from(t), d]); h.writeUInt32BE(d.length); e.writeUInt32BE(crc(q)); return Buffer.concat([h, q, e]); };
// каракуля 200×200: тело до чёрточек, голова с глазами или ноги
function doodle(top, seed) {
  const N = 200, px = Buffer.alloc((N * 3 + 1) * N, 255), R = k => Math.abs(Math.sin(seed * 12.9 + k * 78.2) * 43758.5) % 1, col = k => [60 + R(k) * 190 | 0, 60 + R(k + 1) * 170 | 0, 60 + R(k + 2) * 190 | 0]; for (let y = 0; y < N; y++) px[y * (N * 3 + 1)] = 0; const dot = (x, y, r, c, o = 1) => { for (let j = Math.max(0, y - r | 0); j < Math.min(N, y + r + 1); j++) for (let i = Math.max(0, x - r | 0); i < Math.min(N, x + r + 1); i++) { const d = Math.hypot(i - x, j - y); if (d < r) { const q = j * (N * 3 + 1) + 1 + i * 3, v = o && d > r - 3 ? [15, 15, 20] : c; px[q] = v[0]; px[q + 1] = v[1]; px[q + 2] = v[2]; } } }, line = (x, y, X, Y, r, c) => { for (let u = 0; u <= 1; u += .02) dot(x + (X - x) * u, y + (Y - y) * u, r, c, 0); }; const A = col(1), C = col(5);
  if (top) { line(100, 190, 100, 120, 30, A); line(70, 140, 20 + R(7) * 30, 90, 7, C); line(130, 140, 180 - R(8) * 30, 90, 7, C); dot(100, 75, 46 + R(3) * 10, A); dot(82, 66, 14, [255, 255, 255]); dot(118, 66, 12, [255, 255, 255]); dot(84, 68, 5, [0, 0, 0]); dot(116, 64, 5, [0, 0, 0]); line(78, 98, 122, 98 + R(9) * 8, 4, [200, 20, 40]); line(70, 34, 58, 8, 5, C); line(130, 34, 142, 8, 5, C); } else { line(100, 10, 100, 70, 30, A); dot(100, 78, 36, A); const n = 2 + (R(4) * 3 | 0); for (let i = 0; i < n; i++) { const x = 70 + i * 60 / Math.max(1, n - 1); line(x, 100, x - 12 + R(i) * 24, 180, 7, C); dot(x - 12 + R(i) * 24 + 6, 184, 11, [30, 20, 30]); } }
  const h = Buffer.alloc(13); h.writeUInt32BE(N, 0); h.writeUInt32BE(N, 4); h[8] = 8; h[9] = 2; return 'data:image/png;base64,' + Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(px)), chunk('IEND', Buffer.alloc(0))]).toString('base64');
}
const NAMES = ['Тапкозавр', 'Ужас Петрович', 'Гриша', 'Бабайка', 'Холодчик', 'Мордоворот', 'Пузо', 'Кракозябра'], W = ['тост', 'холодец', 'мандарин', 'пельмени', 'носок', 'ёлка', 'икра', 'салат', 'бутерброд', 'гирлянда', 'диван', 'оливье', 'лось', 'караоке', 'снеговик'];
exports.phases = {
  draw: (s, { ans, d, me, i }) => d(() => ans(doodle(s.guide?.[me] !== 'bottom', i + 1 + (Date.now() % 97)))),
  mon: (s, { ans, d, i }) => { if (s.st === 'name') d(() => ans([NAMES[i], NAMES[(i + 3) % 8]])); else if (s.acc === 'num') d(() => { for (let v = 0; v < s.opts.length; v++) ans((v + i) % s.opts.length); }); },
};
exports.pads = {
  chain: (c, { k, i, inp }) => inp({ x: [1, 1, -1, 0, -1, -1, 1, 0][((k / 9 | 0) + i) % 8], b: k % 7 < 4 ? 1 : 0 }),
  type: (c, { k, i, inp }) => { if (k % 17 === i * 2) inp({ k: 'W', d: W[Math.random() * W.length | 0] }); },
};
