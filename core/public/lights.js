// Цвета огней: одна логика для гирлянды на экране, 3D-ёлки и телефонов-лампочек. Перенос core/tree.js в браузер.
// Лампа задана высотой z 0..1, местом по кругу a 0..1 и номером i. На выходе [r, g, b] 0..255 уже с учётом яркости (массив общий, копируйте).
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), fr = x => x - Math.floor(x), ease = u => (u = clamp(u, 0, 1), u * u * (3 - 2 * u));
const hexC = {}; export const hex = c => hexC[c] || (hexC[c] = [1, 3, 5].map(i => parseInt(String(c).slice(i, i + 2), 16) || 0));
export const hsv = (h, s, v) => { h = fr(h) * 6; const i = h | 0, f = h - i, p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f)); return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i].map(x => x * 255); };
export const hash = (a, b = 0) => fr(Math.sin(a * 127.1 + b * 311.7 + 1.3) * 43758.5453);
// искра: доля p ламп вспыхивает rate раз в секунду и плавно гаснет, 0..1
export const spark = (i, t, rate, p) => { const x = t * rate + hash(i, 7) * 9, n = Math.floor(x); return hash(i, n) < p ? 1 - (x - n) : 0; };
const WHITE = [255, 255, 255], DEF = ['#ff3b50', '#ffc030', '#2ed573', '#38a0ff', '#e056fd'], out = [0, 0, 0];
const put = (c, k, w = 0) => { k = clamp(k, 0, 1); for (let j = 0; j < 3; j++) out[j] = (c[j] + (255 - c[j]) * w) * (k + (1 - k) * w); return out; }; // w – доля белой искры

// D – состояние с сервера, tr – команда из игры или сцены, now – серверное время, lv – громкость музыки 0..1 (null, если не слышно)
export function mood(D, tr, now, lv = null) {
  const S = (D && D.s) || {}, pl = (D && D.players) || [], on = pl.filter(p => p.on), cols = (on.length ? on.length < 3 ? [...on.map(p => p.color), '#ffc030', '#ffe9b0'] : on.map(p => p.color) : DEF).map(hex), K = cols.length, ph = S.phase, t = now / 1000 % 86400, low = lv ?? .45 + .35 * Math.sin(t * 2.6);
  const col = id => hex((pl.find(p => p.id === id) || { color: '#ffffff' }).color), left = S.end && S.dur ? clamp((S.end - now) / S.dur, 0, 1) : 0, sin = Math.sin;
  if (D && D.paused) return z => put([40, 90, 255], .25 + .2 * sin(t * 1.4 + z * 3));
  if (tr) { // команды из игр и сцен: o.tree({k:...})
    const A = hex(tr.c || '#ffc020'), a1 = hex(tr.a || '#ff0030'), b1 = hex(tr.b || '#ffe0a0'), bl = Math.min(tr.bl || 0, 2.5), sec = tr.t0 ? (now - tr.t0) / 1000 : t;
    switch (tr.k) {
      case 'solid': case 'flash': return (z, a, i) => put(A, bl ? (sin(t * bl * 6.28) > 0 ? 1 : .15) : .8 + .2 * sin(t * 2 + i));
      case 'bar': return z => z < tr.v ? z > tr.v - .05 ? put(WHITE, 1) : put(A, .9) : put([30, 22, 70], .35);
      case 'alarm': { const k = .5 + .5 * sin(t * 7.8); return (z, a, i) => put([255, 0, 0], .12 + .88 * k * k, spark(i, t, 2, .04)); }
      case 'dark': return (z, a, i) => put([255, 10, 0], .7 * spark(i, t, 1.5, .035));
      case 'snow': return (z, a, i) => put([190, 215, 255], .1 + .9 * spark(i, t, 1.6, .3));
      case 'party': return (z, a, i) => put(hsv(a + z * .8 - t * .5, 1, 1), .5 + .5 * Math.abs(sin(t * 4 + z * 6)), spark(i, t, 2.5, .12));
      case 'spin': return (z, a) => put(Math.floor((a * 2 + z - t) * 2) & 1 ? a1 : b1, .95);
      default: return (z, a, i) => put(hsv(.075 + a * .06, .8, 1), .45 + .3 * sin(sec * 1.6 + z * 5 + a * 6), spark(i, t, 1.2, .07)); // катсцена: тёплое дыхание
    }
  }
  if (ph === 'mini' && S.boss) return (z, a) => put(Math.floor(z * 6 - t * 3) & 1 ? [255, 0, 20] : [110, 0, 0], .35 + .65 * low);
  if (ph === 'mini' || ph === 'lobby') return (z, a, i) => put(cols[Math.floor(fr(a + z * 1.2 - t * .07) * K) % K], .42 + .58 * Math.max(low * (.75 + .25 * sin(i * 2.4)), fr(a * 3 + z * 2 - t * .35) < .14 ? .95 : 0), spark(i, t, 1.5, .05));
  if (ph === 'podium') { const w = [...pl].sort((a, b) => b.score - a.score)[0]; return (z, a, i) => put(z > .55 && w ? hex(w.color) : hsv(a + t * .3, 1, 1), .5 + .5 * Math.max(low, sin(t * 3.5 + z * 9)), spark(i, t, 2, .12)); }
  if (ph === 'scores') { const st = (D && D.stars) || {}, v = st.max ? st.got / st.max : 0, R = [...on].sort((a, b) => b.score - a.score), T = R.reduce((s, p) => s + p.score, 0) || 1; return (z, a) => { if (Math.abs(a - v) < .012) return put(WHITE, 1); let y = 0; for (const p of R) { y += p.score / T; if (a <= y) return put(hex(p.color), .9); } return put(cols[0], .5); }; }
  if (ph === 'meet') { if (S.st === 'res' && S.who) { const q = .5 + .5 * sin(t * 9), c = col(S.who), d = S.real ? WHITE : [255, 0, 0]; return () => put(c.map((x, j) => x + (d[j] - x) * q), .9); } return S.st === 'vote' || S.st === 'talk' ? (z, a, i) => put([255, 0, 0], z < left ? .75 + .25 * sin(t * 3 + i) : .07) : z => put([255, 0, 0], .2 + .6 * Math.max(0, sin(t * 4 - z * 3))); }
  if (ph === 'roles') return (z, a) => put([130, 20, 255], .18 + .6 * Math.max(0, sin(t * 2 + z * 7)));
  if (S.acc) { const c = hsv(left * .33, 1, 1), k = left < .25 ? .6 + .4 * sin(t * 12) : .9; return z => z < left ? z > left - .05 ? put(WHITE, 1) : put(c, k) : put([30, 40, 110], .28); } // пока отвечают, свет стекает вниз как таймер
  if (S.gains) { const w = Object.keys(S.gains).filter(x => S.gains[x] > 0); return w.length ? (z, a) => put(col(w[Math.floor(fr(a + t * .3 + z * .6) * w.length) % w.length]), .4 + .6 * Math.abs(sin(t * 2.5 + z * 6))) : () => put([255, 0, 0], .55 + .25 * sin(t * 3)); }
  return (z, a, i) => put(hsv(.09 + z * .05, .78, 1), .3 + .7 * Math.max(0, 1 - Math.abs(z - (t * .5) % 1.4) * 4), spark(i, t, 1, .05));
}
// вспышки поверх: kind 'up' – волна снизу вверх, 'all' – всё разом. Общих не больше двух в секунду, остальные бегут волной: так безопасно для глаз
export function flashes() {
  let L = [], lastAll = 0; return {
    add(c, ms = 450, kind = 'all') { const n = performance.now(); if (kind !== 'up') { if (n - lastAll < 500) kind = 'up'; else lastAll = n; } L.push({ c: hex(c || '#ffffff'), t: n, ms: kind === 'up' ? Math.max(ms, 500) : ms, kind }); if (L.length > 12) L.shift(); },
    tick() { const n = performance.now(); L = L.filter(f => n - f.t < f.ms); for (const f of L) f.q = (n - f.t) / f.ms; return L.length; },
    mix(o, z) { for (const f of L) { const k = f.kind === 'up' ? Math.max(0, 1 - Math.abs(z - f.q * 1.3 + .05) * 5) : 1 - f.q; for (let j = 0; j < 3; j++) o[j] = o[j] * (1 - k) + f.c[j] * k; } return o; },
  };
}

// ---------- светошоу: телефоны подняты в тёмной комнате, телевизор горит с ними в такт.
// Всё считается из времени, номера телефона и их числа, поэтому телефонам не нужно переговариваться.
// Вспышек по всему экрану меньше трёх в секунду (проверка: test/flash.mjs)
export const BELL = 1, SHOWS = {
  finale: [['call', 4], ['wave', 5], ['snow', 4], ['fir', 5], ['heart', 4], ['bell', 12 * BELL], ['count', 5], ['boom', 7]], // 46 секунд с боем часов
  short: [['call', 4], ['wave', 5], ['fir', 5], ['count', 5], ['boom', 8]], // хорошая концовка части
  sad: [['call', 4], ['fade', 9], ['last', 9]], // плохая: огни гаснут по одному, последний держится
};
const segs = s => SHOWS[(s && s.k) || s] || SHOWS.finale; export const showLen = s => segs(s).reduce((a, x) => a + x[1], 0);
export function showSeg(s, t) { const L = segs(s); for (const [k, d] of L) { if (t < d) return { k, t, d, u: t / d }; t -= d; } const [k, d] = L[L.length - 1]; return { k, t: d, d, u: 1, end: 1 }; }
const mix = (a, b, u) => a.map((x, j) => x + (b[j] - x) * u), GOLD = [255, 196, 70], GREEN = [20, 200, 80], RED = [255, 24, 50], BLUE = [40, 90, 255], gauss = (x, w) => Math.exp(-x * x / w / w), near = (x, n) => { x = fr(x / n) * n; return Math.min(x, n - x); };
// один телефон: {seg, c:[r,g,b] 0..1 готовая яркость, num?, act?}. i из n, cols – цвета всех (rgb)
export function showPhone(s, t, i, n, cols) {
  const q = showSeg(s, t), me = cols[i % cols.length] || WHITE, T = q.t; let c = me, k = 0, o = {};
  switch (q.k) {
    case 'call': { const a = i * (q.d - 1.4) / n, x = T - a; k = x < 0 ? .015 : Math.max(.3, Math.min(1, x / .25) * gauss(Math.max(0, x - .5), .7)); k = Math.max(k, ease((T - q.d + .9) / .8)); break; } // перекличка: загораются по одному
    case 'wave': { const f = T < q.d / 2 ? .55 : -.8, x = near(T * f * n - i, n); k = .05 + .95 * gauss(x, .28 * n); if (T > q.d / 2) c = hsv(i / n + T * .12, 1, 1); break; }
    case 'snow': { const x = T / .85 + (i % 3) * .33, m = Math.floor(x), f = x - m, on = n < 3 || (i * 5 + m * 3 + Math.floor(hash(m) * n)) % n < n * .5; c = mix(BLUE, WHITE, .75); k = .1 + (on ? .9 * Math.sin(f * Math.PI) ** 2 : 0); break; } // каждый миг светится примерно половина
    case 'fir': { const r = q.u * 1.25 * n - i, top = i === n - 1; c = top ? GOLD : GREEN; k = .03 + .97 * ease(r); o.rows = clamp(q.u * 1.25, 0, 1); break; } // ёлочка растёт снизу вверх, последний телефон – звезда
    case 'heart': { const b = fr(T * 1.05), p = gauss(b - .18, .16); c = RED; k = .22 + .78 * p; o.beat = p; break; }
    case 'bell': { const m = Math.min(11, Math.floor(T / BELL)), f = T - m * BELL, hit = (m % n) === i; c = hit ? WHITE : GOLD; k = Math.min(1, f / .05) * ((hit ? 1 : .55) * Math.exp(-f * 2.1)) + .06; o.num = m + 1; o.act = hit; break; }
    case 'count': { const m = Math.min(4, Math.floor(T)), f = T - m, hit = n < 5 ? (m % n) === i : (i % 5) === m; c = WHITE; k = hit ? Math.min(1, f / .08) * (1 - .55 * ease((f - .45) / .55)) : .03; o.num = 5 - m; o.act = hit; break; }
    case 'boom': if (T < 2.4) { c = WHITE; k = Math.min(1, T / .12); } else { const x = ease((T - 2.4) / 1.2), e = ease((T - q.d + 2.6) / 1.2); c = mix(mix(WHITE, hsv(i / n + T * .16, .9, 1), x), GOLD, e); k = 1 - .35 * x * (.5 + .5 * Math.sin(T * 4 - i / n * 6.28)) * (1 - e); } o.text = T > 2.2; break;
    case 'fade': { const a = (i + .5) / n * (q.d - 2); k = T < a ? .5 + .2 * Math.sin(T * 3 + i) : T < a + .9 ? .5 * (1 - (T - a) / .9) * (.6 + .4 * Math.sin(T * 9)) : .01; if (i === n - 1) k = Math.max(k, .35); break; }
    case 'last': { const u = ease((T - 1.5) / (q.d - 2.5)); c = mix(me, GOLD, .5); k = i === n - 1 ? .35 + .5 * u + .1 * Math.sin(T * 4) : .01 + .2 * ease((u * n - (n - 1 - i)) / 1.2) * .8; break; }
  }
  k = clamp(k, 0, 1); return { ...o, seg: q, c: c.map(x => x / 255 * k), k };
}
// лампа большой ёлки в том же шоу: z – высота, a – угол, j – номер
export function showLamp(s, t, z, a, j, n, cols) {
  const q = showSeg(s, t), T = q.t, i = Math.floor(fr(a + z * 1.2) * n) % n;
  switch (q.k) {
    case 'call': { const at = i * (q.d - 1.4) / n; return put(cols[i % cols.length], T < at ? 0 : .35 + .65 * gauss(Math.max(0, T - at - .5), .7) + ease((T - q.d + .9) / .8), 0); }
    case 'wave': { const f = T < q.d / 2 ? .55 : -.8, x = near((fr(T * f) - fr(a + z * .5)) * 1, 1); return put(T > q.d / 2 ? hsv(a + T * .12, 1, 1) : cols[i % cols.length], .06 + .94 * gauss(x, .2)); }
    case 'snow': return put([170, 205, 255], .05 + .95 * spark(j, T, 1.3, .35), spark(j, T, 1.1, .1));
    case 'fir': { const v = q.u * 1.25; return z < v ? put(z > v - .06 ? WHITE : z > .93 ? GOLD : mix(GREEN, GOLD, hash(j) < .25 ? 1 : 0), .95) : put(GREEN, .02); }
    case 'heart': { const b = fr(T * 1.05), p = gauss(b - .18, .16), hx = (fr(a + .5) - .5) * 3.4, hy = (z - .42) * 3.1, h = (hx * hx + hy * hy - 1) ** 3 - hx * hx * hy ** 3 < 0; return put(RED, h ? .35 + .65 * p : .04 + .12 * p, h ? p * .25 : 0); } // на ёлке загорается сердце
    case 'bell': { const m = Math.min(11, Math.floor(T / BELL)), f = T - m * BELL, v = (m + 1) / 12; return z < v ? put(GOLD, .3 + .7 * Math.exp(-f * 2), z > v - 1 / 12 ? Math.exp(-f * 3) : 0) : put(GOLD, .02); }
    case 'count': { const m = Math.min(4, Math.floor(T)), f = T - m, v = 1 - (m + ease(f)) / 5; return z < v ? put([255, 120, 40], .25 + .5 * (1 - f)) : put(GOLD, .02); }
    case 'boom': return T < .9 ? put(WHITE, 1) : put(hsv(a + z * .8 - T * .35, .85, 1), .6 + .4 * Math.sin(T * 4 + z * 8), spark(j, T, 2, .18));
    case 'fade': return put(cols[i % cols.length], T < (1 - z) * (q.d - 2) ? .5 + .2 * Math.sin(T * 3 + j) : T < (1 - z) * (q.d - 2) + .5 ? .25 : .01);
    default: return j % 37 === 0 ? put(GOLD, .5 + .2 * Math.sin(T * 4 + j)) : put(GOLD, .35 * ease((q.u * 1.3 - z) * 3) * (hash(j) < .3 ? 1 : 0));
  }
}
