// Физика «Накорми зверя»: круглая еда падает к центру, два одинаковых куска слипаются в следующий. Без картинки, чтобы гонять и в node.
// Виды по порядку: горошек, клюква, мандарин, снежок, ёлочный шар, диско-шар, луна. Две луны дают солнце, его зверь съедает.
export const R = [.36, .5, .68, .92, 1.2, 1.5, 1.85], TOP = R.length, COAL = .56, CORE = 1.3, RING = 5.75;
export function world(ev = {}) {
  const L = []; let id = 1; const rOf = k => k < 0 ? COAL : R[k];
  const add = (x, y, k, own, vx = 0, vy = 0) => { const f = { id: id++, x, y, vx, vy, k, r: rOf(k), s: 1, own, t: 0, out: 0 }; L.push(f); return f; };
  const drop = f => { const i = L.indexOf(f); if (i >= 0) { L.splice(i, 1); ev.gone && ev.gone(f); } };
  const merge = (a, b) => { // новый кусок встаёт посередине, очки тому, кто кинул позже
    const own = a.id > b.id ? a.own : b.own, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, k = a.k + 1; drop(a); drop(b); for (const c of L.filter(c => c.k < 0 && Math.hypot(c.x - x, c.y - y) < c.r + a.r + .9)) drop(c);
    if (k >= TOP) { ev.sun && ev.sun(x, y, own); for (const f of L) { const d = Math.hypot(f.x, f.y) || 1; f.vx -= f.x / d * 2; f.vy -= f.y / d * 2; } return; }
    const f = add(x, y, k, own, (a.vx + b.vx) / 2, (a.vy + b.vy) / 2); f.s = .55; f.t = 1; ev.merge && ev.merge(f, own);
  };
  const sub = h => {
    for (const f of L) { const d = Math.hypot(f.x, f.y) || .01, g = f.t < .9 ? 6 : 15; f.vx = (f.vx - f.x / d * g * h) * (1 - 1.1 * h); f.vy = (f.vy - f.y / d * g * h) * (1 - 1.1 * h); f.px = f.x; f.py = f.y; f.x += f.vx * h; f.y += f.vy * h; f.s = Math.min(1, f.s + h * 4); }
    const M = []; for (let q = 0; q < 3; q++) { for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = b.x - a.x, dy = b.y - a.y, s = a.r * a.s + b.r * b.s; if (Math.abs(dx) > s || Math.abs(dy) > s) continue; const d = Math.hypot(dx, dy) || .01; if (d >= s) continue; if (!q && a.k === b.k && a.k >= 0) M.push([a, b]); const wa = b.r * b.r / (a.r * a.r + b.r * b.r), k = (s - d) / d; a.x -= dx * k * wa; a.y -= dy * k * wa; b.x += dx * k * (1 - wa); b.y += dy * k * (1 - wa); } for (const f of L) { const d = Math.hypot(f.x, f.y) || .01, m = CORE + f.r * f.s * .92; if (d < m) { f.x *= m / d; f.y *= m / d; } } }
    for (const f of L) { f.vx = (f.x - f.px) / h; f.vy = (f.y - f.py) / h; const v = Math.hypot(f.vx, f.vy); if (v > 14) { f.vx *= 14 / v; f.vy *= 14 / v; } }
    const used = new Set(); for (const [a, b] of M) if (!used.has(a) && !used.has(b) && L.includes(a) && L.includes(b)) { used.add(a); used.add(b); merge(a, b); }
  };
  return {
    L, add, drop, rOf,
    kick(v, spin = 0) { for (const f of L) { const d = Math.hypot(f.x, f.y) || 1; f.vx += f.x / d * v - f.y / d * spin; f.vy += f.y / d * v + f.x / d * spin; } },
    // шаг; вернёт, насколько куча торчит за красный круг: 0..1, на единице зверь чихает
    step(dt) { const n = 4; for (let i = 0; i < n; i++) sub(dt / n); let w = 0; for (const f of L) { f.t += dt; const o = f.t > 1.3 && Math.hypot(f.x, f.y) + f.r * .6 > RING; f.out = o ? f.out + dt : Math.max(0, f.out - dt * 2); w = Math.max(w, f.out / 2.6); } return Math.min(1, w); },
    sneeze() { const o = L.filter(f => Math.hypot(f.x, f.y) + f.r > RING * .74); o.forEach(drop); this.kick(3); return o; },
  };
}
